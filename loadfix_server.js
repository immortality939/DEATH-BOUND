/* ONLINE VERSION of loadfix.js - upload this file to GitHub (online game only).
   The offline app keeps using loadfix.js. Edit the two files separately on purpose. */
/* ===== LOAD FIX: a stage can no longer get stuck on "Loading stage…" =====
   Before: if ONE picture of a stage was missing / blocked / never answered, the whole stage start failed silently and the loading screen stayed forever
   (this is what happened on Void Rift HEROIC, Soul Rift boss).
   Now: (1) a missing or slow picture (20 s) is replaced by a blank 1x1 picture, is listed in window.__missingImgs and in the console, and the stage still starts;
        (2) if anything else throws while a stage starts, the loading screen shows the error text and a tap takes you back to the Adventure map. */
/* ===== FIRST-RUN LAG FIX (decode pictures BEFORE the game needs them) =====
   Before: a picture was only "loaded". The phone decodes a loaded picture the first time it is DRAWN, on the main thread, so the first Free Play battle
   froze for ~3 s (map + background + robots + effects all decoded in the first frames) and every screen (shop, adventure, ...) hitched the first time it opened.
   Now: loadImage() also waits for img.decode() (max 4 s, never blocks forever) so "await loadImage(...)" = the picture is ready to draw.
   While the game boots (Assets.lazy) pictures are only loaded, not decoded, so the splash stays fast; they are decoded when a battle / stage needs them. */
const DECODE_CAP_MS = 4000;
function decodeOnce(entry) {
  const im = entry.im;
  if (entry.dec || !im || typeof im.decode !== 'function') return Promise.resolve(im);
  entry.dec = Promise.race([im.decode().catch(() => { }), new Promise(r => setTimeout(r, DECODE_CAP_MS))]).then(() => im);
  return entry.dec;
}
function loadImage(path) {
  const ex = Assets.img[path], lazy = !!Assets.lazy;
  if (ex) return lazy ? ex.promise : ex.promise.then(() => decodeOnce(ex));
  const im = new Image(), entry = { im, promise: null, dec: null };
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
  im.src = 'assets/' + path; Assets.img[path] = entry;
  return lazy ? entry.promise : entry.promise.then(() => decodeOnce(entry));
}
// boot (loadCore) only loads, the decoding happens when the pictures are needed
{ const _lc = loadCore; loadCore = async function (p) { Assets.lazy = true; try { return await _lc(p); } finally { Assets.lazy = false; } }; }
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
/* ===== PRE-DECODE THE BATTLE'S PICTURES (Adventure / Arena / Free Play) =====
   Free Play decoded the effect + weapon pictures before the battle, but Adventure and Arena did NOT: every effect, weapon and projectile picture was decoded the
   first time it showed on screen (a hitch each), so the lag only went away after you had seen everything once.
   preDecodeBattle() is called after newGame() while the loading screen is still up: it decodes every effect sheet, every projectile picture and the weapon picture (at the
   right upgrade look) of every team in this battle. Never blocks longer than DECODE_CAP_MS. */
window.preDecodeBattle = function () {
  const P = new Set();
  try {
    if (Assets.fx) for (const k in Assets.fx) if (Assets.fx[k] && Assets.fx[k].file) P.add(Assets.fx[k].file);
    const tiers = new Set((G.teams || []).map(t => { try { return teamWTier(t); } catch (e) { return 0; } })); if (!tiers.size) tiers.add(0);
    for (const w of WEAPONS) {
      if (w.boss) continue;
      if (typeof SIG_WMETA !== 'undefined' && SIG_WMETA[w.id]) tiers.forEach(t => P.add(wpath(w.id, t))); else P.add(wpath(w.id));
      const s = w.proj && w.proj.spr; if (typeof s === 'string' && /^c?img:/.test(s)) P.add(s.replace(/^c?img:/, ''));
    }
  } catch (e) { }
  return Promise.all([...P].map(p => loadImage(p).catch(() => { })));
};
console.log('loadfix.js loaded - stages never hang on a missing picture');
