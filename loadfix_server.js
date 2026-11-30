/* ONLINE VERSION of loadfix.js - upload this file to GitHub (online game only).
   The offline app keeps using loadfix.js. Edit the two files separately on purpose. */
/* ===== LOAD FIX: a stage can no longer get stuck on "Loading stage…" =====
   Before: if ONE picture of a stage was missing / blocked / never answered, the whole stage start failed silently and the loading screen stayed forever
   (this is what happened on Void Rift HEROIC, Soul Rift boss).
   Now: (1) a missing or slow picture (20 s) is replaced by a blank 1x1 picture, is listed in window.__missingImgs and in the console, and the stage still starts;
        (2) if anything else throws while a stage starts, the loading screen shows the error text and a tap takes you back to the Adventure map. */
function loadImage(path) {
  if (Assets.img[path]) return Assets.img[path].promise;
  const im = new Image(), entry = { im, promise: null };
  entry.promise = new Promise(res => {
    let done = false, t = 0;
    const fin = ok => {
      if (done) return; done = true; clearTimeout(t);
      if (ok) return res(im);
      (window.__missingImgs = window.__missingImgs || []).push(path); console.warn('Robo Warlings: picture missing or too slow: assets/' + path);
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; entry.im = cv; res(cv);
    };
    t = setTimeout(() => fin(false), 20000);
    im.onload = () => fin(true); im.onerror = () => fin(false);
  });
  im.src = 'assets/' + path; Assets.img[path] = entry; return entry.promise;
}
window.addEventListener('load', () => {
  if (typeof Adventure === 'undefined' || Adventure.__lf) return; Adventure.__lf = true;
  const _s = Adventure.start;
  Adventure.start = async function (mi, si) {
    try { return await _s.call(this, mi, si); }
    catch (e) {
      console.error(e); this.active = false;
      const tx = document.getElementById('loadtxt'), sc = document.getElementById('loading');
      if (tx) tx.textContent = 'Could not start this stage: ' + (e && e.message || e) + (window.__missingImgs && window.__missingImgs.length ? ' · missing: ' + window.__missingImgs.slice(-4).join(', ') : '') + '  (tap to go back)';
      if (sc) { const back = () => { sc.removeEventListener('click', back); try { UI.show('adventure'); } catch (x) { UI.show('title'); } }; sc.addEventListener('click', back); }
    }
  };
});
console.log('loadfix.js loaded - stages never hang on a missing picture');

// PRE-WARM: a picture is only decoded AND uploaded to the graphics chip the first time it is drawn, which made the first fights of a fresh install very slow (screen updating ~10 times/s on a weak tablet, then smooth after a few fights).
// prewarmImages() does both steps on the loading screen: decode every picture the fight needs, then draw each one once into a hidden 2x2 canvas so the phone prepares it now. Waits at most maxMs (default 25 s), never fails.
window.prewarmImages = function (paths, maxMs) {
  const limit = maxMs || 25000, t0 = performance.now(), seen = new Set(), ims = [];
  for (const p of paths || []) { if (!p || seen.has(p)) continue; seen.add(p); const e = Assets.img[p], im = e && e.im; if (im && im.tagName === 'IMG') ims.push(im); }
  const left = () => limit - (performance.now() - t0);
  const decodeAll = Promise.race([Promise.all(ims.map(im => im.decode ? im.decode().catch(() => { }) : 0)), new Promise(r => setTimeout(r, limit))]);
  return decodeAll.then(async () => {
    let c = null;
    try {
      c = document.createElement('canvas'); c.width = c.height = 2; c.style.cssText = 'position:fixed;right:0;bottom:0;width:2px;height:2px;opacity:.02;pointer-events:none;z-index:1';
      document.body.appendChild(c); const g = c.getContext('2d');
      for (let i = 0; i < ims.length && left() > 0; i += 3) {
        for (let k = i; k < Math.min(i + 3, ims.length); k++) { const im = ims[k]; if (im.complete && im.naturalWidth) { try { g.clearRect(0, 0, 2, 2); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, 0, 0, 2, 2); } catch (_) { } } }
        await new Promise(r => requestAnimationFrame(() => r()));
      }
    } catch (_) { }
    if (c && c.parentNode) c.parentNode.removeChild(c);
  });
};
