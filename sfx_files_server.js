// ============================================================================================================
//  sfx_files.js  -  plays the real sound-effect files (assets/sound effect/*.mp3 / *.ogg) for the bosses and weapons.
//  Load it right AFTER core.js. Everything that has no file keeps its old synthesised sound (fallback), so a missing /
//  not-yet-loaded file can never make the game silent or crash.
//  Use:  Snd.play('mp3_<key>')   -> plays the file, or the old sound if the file is not ready
//        Snd.file('<key>')       -> plays the file only, returns true if it played
//        Snd.has('<key>')        -> true when the file is loaded and ready
//  To add a new sound: put the file in assets/sound effect/ and add one line to FILES (and FALL if it replaces an old sound).
// ============================================================================================================
(function () {
  const DIR = 'assets/sound effect/';
  // the sounds live only in the APK (offline game's assets/sound effect/); the online code reads them from there, like the images
  const BASES = [''];
  const FILES = {
    rp_blast: 'death reaper blast.mp3', rp_slash: 'death reaper slash attack.mp3',
    dd_fire: 'demon dragon and lava hound basick attack fire.mp3', wing_fly: 'demon dragon and lava hound flying.mp3', dd_roar: 'demon dragon roar.mp3',
    gm_walk: 'golem footstep walking.mp3', slime_near: 'king slime near attack.mp3', slime_smash: 'king slime smash ground.mp3',
    lh_flame: 'lava hound floor flame.wav', lh_up: 'lava hound power up flame.mp3', lh_rock_fall: 'flaming rock falling.mp3', lh_rock_hit: 'flaming rock hit.mp3', orc_spear_hit: 'orc spear hit impact.mp3',
    sk_poison: 'scorpion king poison shoot.wav', sk_slam: 'scorpion king slam player attack.mp3', ww_claw: 'werewolf basic attack.mp3', ww_berserk: 'werewolf_berserker_attack.mp3',
    kk_pound: 'king kong pounding his chest.mp3', kk_roar: 'kingkong roar.ogg',             kk_smash: 'king kong smash ground.mp3',
    gm_smash: 'golem smash ground.mp3',        gm_land: 'golem jump land hit impact.mp3',
    mino_attack: 'minotaur attack axe.mp3',    mino_smash: 'minotaur axe smash ground.mp3',
    cen_attack: 'centaur basic attack.mp3',    cen_smash: 'centaur smash ground.mp3',
    sk_smash: 'skeleton king smash ground.mp3',
    slime_jump: 'slime jump.mp3',
    orc_roar: 'orc roar.ogg',                  orc_axe: 'orc axe hit ground.mp3',       orc_spear: 'orc spear shoot.mp3',
    zeus_attack: 'zeus basic attack lightning.mp3', zeus_thunder: 'zeus thunder strike.mp3', zeus_levitate: 'zeus while levitate.mp3',
    shuriken_shoot: 'shuriken shoot.mp3',      shuriken_hit: 'shuriken hit impact.mp3',
    tempest_shoot: 'tempest arc shoot.mp3',    tempest_hit: 'tempest arc hit.mp3',
    titan_fire: 'titan cannon fire.mp3',   titan_hit: 'titan cannon hit effect.mp3',
    cen_run: 'centaur running.mp3',            doom_hit: 'doom axe hit sound.mp3',      forge_fail: 'failed upgrade.mp3',   forge_win: 'upgrade success.mp3',
    gm_rock_hit: 'golem rock hit.mp3',         gm_rock_throw: 'golem rock throw shoot.mp3',
    kslime_land: 'king slime jump land.mp3',   kk_land: 'kingkong jump land.mp3',       mk_land: 'minotaur and skeleton king jump land.mp3',
    bz_hit: 'mythic bazooka hit effect.mp3',   bz_shoot: 'mythic bazooka shoot.mp3',    robo_jump: 'robo jump.mp3',
    bone_throw: 'skeleton king bone throw shoot.mp3', bone_hit: 'skeletone king bone hit impact.mp3',
    powering_up: 'powering up.mp3',
    ge_shoot: 'axy eye shoot.mp3',   ge_hit: 'axy eye hit.mp3',   dk_shoot: 'dragon king shoot.mp3',   dk_hit: 'dragonking hit.mp3',   axe_throw: 'legendary axe throw.mp3',   mb_hit: 'mythic boomerang hit.mp3',   mb_shoot: 'mythic boomerang shoot.mp3',   mh_hit: 'mythic hammer hit.mp3',   mh_throw: 'mythical hammer throw.mp3',   ms_hit: 'mythic soccer hit.mp3',   ms_throw: 'mythic soccer throw.mp3',   msp_hit: 'mythic spear hit.mp3',   msp_throw: 'mythic spear throw.mp3',   sun_hit: 'solar sunbreaker hit.mp3',   sun_shoot: 'solar sunbreaker shoot.mp3',   vd_hit: 'void devourer hit.mp3',   vd_shoot: 'void devourer shoot.mp3',
    btn_all: 'all button.mp3',   btn_back: 'cancel or back button.mp3',   common_hit: 'common weapon hit.mp3',   common_shoot: 'common weapon shoot.mp3',   rare_hit: 'rare weapon hit.mp3',   rare_shoot: 'rare weapon shoot.mp3',   epic_hit: 'epic weapon hit.mp3',   epic_shoot: 'epic weapon shoot.mp3',   divine_hit: 'all divine heal hit.mp3',   divine_shoot: 'all divine heal shoot.mp3',   heal_self: 'fifty percent heal.mp3',   heal_team: 'team heal.mp3',   fly_launch: 'robo fly launch.mp3',   rpa_shoot: 'death reaper aura shoot.mp3',   rpa_hit: 'death reaper aura hit.mp3'
  };
  // the old sound each file replaces (played only while the file is not ready). 'name' or ['name', arg]; no arg = the caller's arg
  const FALL = {
    rp_blast: ['rp_scream', ['boom', 1.3]], rp_slash: [['slash', 1]], dd_fire: [['rocket']], wing_fly: [], dd_roar: [['boom', 1.2], ['rp_scream', .9]],
    gm_walk: ['gm_step'], slime_near: [['boom', 1.2]], slime_smash: [['boom', 1.5], ['boom', 1]], lh_flame: [['flame', .9]], lh_up: [['flame', .8]], lh_rock_fall: [], lh_rock_hit: [['boom', .55]], orc_spear_hit: [],
    sk_poison: [['slash']], sk_slam: [['boom', 1.5], ['boom', 1]], ww_claw: [['slash', 1]], ww_berserk: [['slash', 1.3]],
    kk_pound: [], kk_roar: ['kk_roar', ['boom', 1.2]], kk_smash: [['boom', 1.4], ['boom', 1]],
    gm_smash: ['gm_stomp', ['boom', 1.3]], gm_land: ['gm_stomp', ['boom', 1.4], ['boom', 1]],
    mino_attack: [['slash', 1]], mino_smash: [['boom', 1.4], ['boom', 1]],
    cen_attack: [['slash', 1]], cen_smash: [['boom', 1.5], ['boom', 1]],
    sk_smash: [['boom', 1.4], ['boom', 1]],
    slime_jump: ['boom'],
    orc_roar: [['boom', 1.5]], orc_axe: ['axe'], orc_spear: ['rocket'],
    zeus_attack: [], zeus_thunder: [['freeze', 1]], zeus_levitate: [['freeze', .8]],
    shuriken_shoot: ['plasma'], shuriken_hit: [], tempest_shoot: ['plasma'], tempest_hit: [], titan_fire: ['shotgun'], titan_hit: [],
    cen_run: [], doom_hit: [], forge_fail: ['dud'], forge_win: ['win'], gm_rock_hit: [['boom', 1.2]], gm_rock_throw: [['boom', .7], ['slash', .8]],
    kslime_land: ['boom'], kk_land: ['boom'], mk_land: ['boom'], bz_hit: [], bz_shoot: ['rocket'], robo_jump: ['jump'],
    bone_throw: [['slash', .7]], bone_hit: [], powering_up: ['powcharge'],
    ge_shoot: ['plasma'], ge_hit: [], dk_shoot: ['rocket'], dk_hit: [], axe_throw: ['axe'], mb_hit: [], mb_shoot: ['axe'], mh_hit: [], mh_throw: ['axe'], ms_hit: [], ms_throw: ['shotgun'], msp_hit: [], msp_throw: ['axe'], sun_hit: [], sun_shoot: ['rocket'], vd_hit: [], vd_shoot: ['plasma'],
    btn_all: [], btn_back: [], common_hit: [], common_shoot: ['rocket'], rare_hit: [], rare_shoot: ['plasma'], epic_hit: [], epic_shoot: ['rocket'], divine_hit: ['divine'], divine_shoot: ['wing'], heal_self: ['heal'], heal_team: ['heal'], fly_launch: ['fly'], rpa_shoot: [['boom', .22]], rpa_hit: [['boom', .35]]
  };
  const GAIN = {};          // optional per-file loudness (default below); e.g. GAIN.kk_roar = 2
  const DEF_GAIN = 1.6;     // the game's master volume is 0.5, so 1.6 here = about 0.8 overall
  const ST = {};            // key -> { buf, el, ready }

  function viaElement(st, f) {   // last resort: a normal <audio> element (works everywhere, but starts a little later)
    try { const a = new Audio(); a.preload = 'auto'; a.addEventListener('canplaythrough', () => { st.el = a; st.ready = true; }, { once: true }); a.src = encodeURI(DIR + f); a.load(); } catch (e) { }
  }
  function getBytes(url) {   // XMLHttpRequest first: it reads files inside the APK (file:// / android_asset) where fetch() is often blocked
    return new Promise((res, rej) => {
      try {
        const x = new XMLHttpRequest(); x.open('GET', url, true); x.responseType = 'arraybuffer';
        x.onload = () => { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength > 100) res(x.response); else rej(0); };
        x.onerror = () => rej(0); x.send();
      } catch (e) { rej(0); }
    }).catch(() => typeof fetch === 'function' ? fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }) : Promise.reject(0));
  }
  // PERFORMANCE: the ~90 sound files used to be fetched + decoded ALL AT ONCE at the moment the first fight started (fresh install = nothing cached yet), which stalled the start and hurt the frame rate.
  // Now: the audio engine starts on the very first tap in the menus, and the files load 2 at a time with short pauses (Q below). A sound that is needed before it is loaded jumps to the front of the line
  // (until it is ready the old synthesised sound plays, as before).
  const Q = []; let busy = 0;
  const pump = () => { while (busy < 2 && Q.length) { const k = Q.shift(); busy++; load(k, () => { busy--; setTimeout(pump, (typeof G !== 'undefined' && G.mode === 'play') ? 160 : 40); }); } };
  const bump = key => { const i = Q.indexOf(key); if (i > 0) { Q.splice(i, 1); Q.unshift(key); } };
  function load(key, done) {
    const f = FILES[key]; if (!f || ST[key]) { done && done(); return; } const st = ST[key] = { buf: null, el: null, ready: false };
    let fin = false; const end = () => { if (!fin) { fin = true; done && done(); } };
    const ctx = Snd.ctx;
    const tryBase = i => {
      if (!ctx || i >= BASES.length) { end(); return viaElement(st, f); }
      getBytes(BASES[i] + encodeURI(DIR + f))
        .then(ab => new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }))
        .then(buf => {
          let pk = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let k = 0; k < d.length; k += 8) { const v = d[k] < 0 ? -d[k] : d[k]; if (v > pk) pk = v; } }
          st.peak = pk; st.buf = buf; st.ready = true; end();   // peak is used below so a very loud file can never clip
        })
        .catch(() => tryBase(i + 1));
    };
    tryBase(0);
  }
  let loaded = false;
  const _init = Snd.init;
  Snd.init = function () { _init.apply(this, arguments); if (!loaded && this.ctx) { loaded = true; const first = ['btn_all', 'btn_back', 'common_shoot', 'common_hit', 'robo_jump', 'powering_up']; Q.push(...first.filter(k => FILES[k]), ...Object.keys(FILES).filter(k => !first.includes(k))); pump(); } };
  ['pointerup', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, function () { try { Snd.init(); } catch (e) { } }, { once: true, passive: true, capture: true }));   // first tap in the menu = audio engine + sound loading start now, not when the fight starts

  // Snd.stopFile('<key>', fadeSeconds): stops a long file that is still playing (a short fade so it does not click). Used for the Divine Heal shoot sound when the heal lands, and the POW charge sound
  Snd.stopFile = function (key, fade) {
    const L = this._live && this._live[key]; if (!L || !this.ctx) return; delete this._live[key]; fade = fade == null ? .1 : fade;
    try { const t = this.ctx.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setValueAtTime(L.g.gain.value, t); L.g.gain.linearRampToValueAtTime(0, t + fade); L.s.stop(t + fade + .02); } catch (e) { }
  };
  Snd.has = function (key) { const st = ST[key]; return !!(st && st.ready); };
  Snd.file = function (key, vol) {
    const st = ST[key]; if (!st) { bump(key); return false; } if (!st.ready) return false;
    if (this.muted) return true;   // muted: nothing should play, and the old sound must not play either
    try {
      if (st.buf && this.ctx) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = st.buf; let gn = GAIN[key] || DEF_GAIN; if (st.peak && st.peak * gn * .5 > .95) gn = .95 / (st.peak * .5);   // keep loud files under full scale
      g.gain.value = gn * (vol == null ? 1 : vol); s.connect(g); g.connect(this.master); s.start(); const lv = (this._live = this._live || {}); lv[key] = { s, g }; s.onended = () => { if (lv[key] && lv[key].s === s) delete lv[key]; }; }
      else if (st.el) { const c = st.el.cloneNode(); c.volume = Math.min(1, .8 * (vol == null ? 1 : vol)); const p = c.play(); if (p && p.catch) p.catch(() => { }); }
      else return false;
    } catch (e) { return false; }
    return true;
  };

  const _play = Snd.play;
  Snd.play = function (n, a) {
    if (typeof n === 'string' && n.charCodeAt(0) === 109 && n.slice(0, 4) === 'mp3_') {   // 'mp3_<key>'
      const key = n.slice(4);
      if (this.file(key)) return;
      if (!this.ctx || this.muted) return;
      (FALL[key] || []).forEach(e => { const nm = Array.isArray(e) ? e[0] : e, ar = Array.isArray(e) && e.length > 1 ? e[1] : a; this.play(nm, ar); });
      return;
    }
    return _play.call(this, n, a);
  };
  // Snd.mp3('<key>', vol): plays the file at that volume (1 = normal, .5 = half, used for the small enemies); if the file is not ready the old sound plays instead
  Snd.mp3 = function (key, vol) {
    if (this.file(key, vol)) return;
    if (!this.ctx || this.muted) return;
    (FALL[key] || []).forEach(e => { const nm = Array.isArray(e) ? e[0] : e, ar = Array.isArray(e) && e.length > 1 ? e[1] : vol; this.play(nm, ar); });
  };

  // ---- BUTTON SOUNDS: one listener for every button in the game (menus, shop, profile, forge, adventure, battle buttons) ----
  //  'cancel or back button.mp3' for Back / Cancel / Close / Exit / Quit buttons, 'all button.mp3' for every other button.
  //  The touch pad (move / jump / fire) and the two heal-item boxes (they have their own heal sound) are left out.
  let lastBtn = -1e9;
  const isBackBtn = el => {
    const tx = (el.textContent || '').trim().slice(0, 24);
    return /(back|cancel|close|exit|quit)(?![a-z])/i.test((el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.title || ''))
      || (tx.length > 0 && (/^[\u2190\u2039<\u2715\u2716\u00d7xX]$/.test(tx) || /^[\u2190\u2039<\u2715\u2716\u00d7]?\s*(back|cancel|close|exit|quit|return|not now|no)$/i.test(tx)));
  };
  document.addEventListener('click', e => {
    try {
      let el = e.target;
      for (let i = 0; el && el.nodeType === 1 && el !== document.body && i < 6; i++, el = el.parentElement) {
        if (el.matches('button, .btn, [role="button"]') || typeof el.onclick === 'function') break;
      }
      if (!el || el.nodeType !== 1 || el === document.body) return;
      if (el.closest('.tb, canvas, #pb1, #pb2') || el.disabled || el.hidden) return;
      if (Snd.file(isBackBtn(el) ? 'btn_back' : 'btn_all')) lastBtn = performance.now();   // the old 'beep' of this tap is skipped when a file played
    } catch (err) { }
  }, true);
  const _play2 = Snd.play;
  Snd.play = function (n, a) { if (n === 'beep' && performance.now() - lastBtn < 150) return; return _play2.call(this, n, a); };
  console.log('sfx_files.js loaded - ' + Object.keys(FILES).length + ' sound files');
})();
