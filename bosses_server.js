/* BOSSES (online) - all the boss / Adventure patch files in ONE file, in the SAME order the game loaded them before.
   Sections: boss3_server, slimeboss_server, minocentaur_server, orcboss_server, scorpion_server, zeus_server, werewolf_server, reaper_server, demondragon_server, lavahound_server, skeletonking_server, kong_server, golem_server, platfix_server, balance_server, bluedivine_server, mythdivine_server.
   Keep this order: balance runs after every boss, bluedivine/mythdivine after balance. */


/* ======================================================================== */
/* ===== boss3_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of boss3.js - upload this file to GitHub (online game only).
   The offline app keeps using boss3.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  HEROIC THIRD BOSSES  (Adventure mode, HEROIC difficulty only, last 5 maps)
//  After the robot boss AND the creature boss, HEROIC adds ONE more stage: a much stronger boss on its own flat arena.
//    dunes  -> SCORPION KING   (tail poison x3 · special: grabs every grounded player and smashes them)
//    marble -> MIGHTY ZEUS     (direct bouncing lightning · special: thunder from above on everyone)
//    bog    -> CENTAUR WARCHIEF(rock throw · every 2nd turn a fast charge · special: stomp shockwaves)
//    prism  -> LAVA HOUND      (flying, new spot every turn, lava balls · special: burns the whole floor)
//    void   -> DEATH REAPER    (flying, scythe slash on a random player · special: 2 exploding ghosts)
//  Art: assets/adventure/boss_<key>_hold|act|death.webp + portrait/<key>.webp, assets/proj/C11..C15, assets/fx/b3_*.webp, assets/bg/b3_*, assets/adventure/arena_*.png
//  Hooks: ai.js (BOSS3.think / BOSS3.step / swarmStep ghost), world.js (bossSpecialStep, update, newGame), render.js (BOSS3.draw), adventure.js (stage list), weapons.js (C11..C15)
// ============================================================================================================
const B3_ANCH = /*anchors of the hold-sheet frames (512-space), made by the sprite renderer*/{"warchief":[{"n":[376.8,167.2],"f":[437.9,148.1]},{"n":[376.8,163.8],"f":[437.9,144.7]},{"n":[376.8,167.2],"f":[437.9,148.1]},{"n":[376.8,170.7],"f":[437.9,151.6]},{"n":[376.8,167.3],"f":[437.9,148.2]},{"n":[376.8,163.8],"f":[437.9,144.7]},{"n":[376.8,167.2],"f":[437.9,148.1]},{"n":[376.8,170.7],"f":[437.9,151.6]},{"n":[376.8,163.8],"f":[437.9,144.7]}],"deathreaper":[{"n":[281.8,249.3],"f":[297.0,276.3]},{"n":[281.8,243.4],"f":[297.0,270.3]},{"n":[281.8,240.9],"f":[297.0,267.8]},{"n":[281.8,243.4],"f":[297.0,270.3]},{"n":[281.8,249.3],"f":[297.0,276.3]},{"n":[281.8,255.3],"f":[297.0,282.3]},{"n":[281.8,257.8],"f":[297.0,284.7]},{"n":[281.8,255.3],"f":[297.0,282.3]},{"n":[281.8,249.3],"f":[297.0,276.3]}],"scorpionking":[{"n":[274.9,253.3],"f":[274.9,253.3]},{"n":[275.2,250.8],"f":[275.2,250.8]},{"n":[274.9,250.0],"f":[274.9,250.0]},{"n":[274.2,251.3],"f":[274.2,251.3]},{"n":[273.5,253.9],"f":[273.5,253.9]},{"n":[273.2,256.3],"f":[273.2,256.3]},{"n":[273.5,257.1],"f":[273.5,257.1]},{"n":[274.2,255.9],"f":[274.2,255.9]},{"n":[274.9,253.3],"f":[274.9,253.3]}],"lavahound":[{"n":[398.8,262.6],"f":[398.8,262.6]},{"n":[398.8,256.4],"f":[398.8,256.4]},{"n":[398.8,253.9],"f":[398.8,253.9]},{"n":[398.8,256.4],"f":[398.8,256.4]},{"n":[398.8,262.6],"f":[398.8,262.6]},{"n":[398.8,268.8],"f":[398.8,268.8]},{"n":[398.8,271.3],"f":[398.8,271.3]},{"n":[398.8,268.8],"f":[398.8,268.8]},{"n":[398.8,262.6],"f":[398.8,262.6]}],"zeus":[{"n":[235.6,266.0],"f":[290.1,249.0]},{"n":[252.0,265.2],"f":[273.7,246.1]},{"n":[258.8,267.4],"f":[266.9,247.5]},{"n":[252.0,268.8],"f":[273.7,249.7]},{"n":[235.6,266.0],"f":[290.1,249.0]},{"n":[219.2,263.2],"f":[306.5,248.2]},{"n":[212.4,264.6],"f":[313.3,250.4]},{"n":[219.2,266.8],"f":[306.5,251.8]},{"n":[235.6,267.8],"f":[290.1,250.7]}],"ghost":[{"n":[268.8,320.0],"f":[294.9,311.9]},{"n":[268.8,315.5],"f":[294.9,307.4]},{"n":[268.8,313.7],"f":[294.9,305.6]},{"n":[268.8,315.5],"f":[294.9,307.4]},{"n":[268.8,320.0],"f":[294.9,311.9]},{"n":[268.8,324.5],"f":[294.9,316.4]},{"n":[268.8,326.4],"f":[294.9,318.2]},{"n":[268.8,324.5],"f":[294.9,316.4]},{"n":[268.8,320.0],"f":[294.9,311.9]}]};
const B3 = {
  dunes:  { key: 'scorpionking', name: 'Scorpion King',    stage: 'Scorpion Den',    kind: 'scorpion', spec: 'grab',    bg: 'sunset',  img: 'adventure/arena_scorpion.png', arena: 'Scorpion Den',     glow: '#7dff4a', sc: 3.0, wide: 2.1 },
  marble: { key: 'zeus',         name: 'Mighty Zeus',      stage: 'Olympus Arena',   kind: 'zeus',     spec: 'thunder', bg: 'day', img: 'adventure/arena_zeus.png',     arena: 'Olympus Arena',    glow: '#8fe4ff', sc: 3.0, wide: 1.0 },
  bog:    { key: 'warchief',     name: 'Centaur Warchief', stage: "Warchief's Camp", kind: 'centaur',  spec: 'cwave',   bg: 'day',    img: 'adventure/arena_warchief.png', arena: "Warchief's Camp",  glow: '#ffb347', sc: 3.3, wide: 1.9 },
  prism:  { key: 'lavahound',    name: 'Lava Hound',       stage: 'Magma Geode',     kind: 'hound',    spec: 'burn',    bg: 'sunset',  img: 'adventure/arena_hound.png',    arena: 'Magma Geode',      glow: '#ff7a2a', sc: 3.0, wide: 1.8, fly: 130 },
  void:   { key: 'deathreaper',  name: 'Death Reaper',     stage: 'Soul Rift',       kind: 'reaper',   spec: 'ghosts',  bg: 'night',   img: 'adventure/arena_reaper.png',   arena: 'Soul Rift',        glow: '#6dffa0', sc: 3.0, wide: 1.3, fly: 120 },
};
const B3_HP = 1.8, B3_DEF = 10, B3_POW = 14;   // vs the map's robot boss: health x, armor +, attack bonus + (percent)
const B3_GHOST_RANGE = 230, B3_GHOST_TOUCH = 58, B3_BOUNCE_R = 300, B3_CHARGE_SPEED = 22;
const B3_FLAT = 800;   // the arenas have a flat floor (no hills / pillars / platforms in the walkway); the edges slope down into the sea like the other arenas

// ---- arena shapes (same numbers the arena PNGs were painted with) ----
(function () {
  const top = x => x < 260 ? 800 + Math.pow((260 - x) / 260, 1.7) * 150 : x > 2540 ? 800 + Math.pow((x - 2540) / 260, 1.7) * 150 : 800;
  const runs = Array.from({ length: 2800 }, (_, x) => [Math.round(top(x)), 1000]);
  ADV_MAPS.forEach(M => {
    const c = B3[M.id], f = M.stages.find(s => s.boss); if (!c || !f) return;
    const mp = { id: 'adv_' + M.id + '_b3', name: c.arena, bg: c.bg, img: c.img }; M.maps.arena3 = mp;
    M.boss3 = { name: c.stage, map: 'arena3', boss: true, boss2: true, boss3: true, b3: c.kind, noMinions: true, spec: c.spec, act: 'adventure/boss_' + c.key + '_act.webp', n: 1,
      hp: Math.round(f.hp * B3_HP), sc: c.sc, diff: 2, def: (f.def || 0) + B3_DEF, pow: (f.pow || 0) + B3_POW, px: f.px, ex: [1975],
      bossName: c.name, bossId: 'boss_' + c.key, sheet: 'adventure/boss_' + c.key + '_hold.webp', death: 'adventure/boss_' + c.key + '_death.webp', anchors: B3_ANCH[c.key] };
    BOSS_GLOW[c.key] = c.glow;
  });
  // background themes for the 5 new arenas
  const bgs = typeof GAME_DATA !== 'undefined' ? GAME_DATA['bg.json'] : null;
  Object.assign(BG_FILL, { b3_dunes: [[150, 80, 70], [120, 60, 55], [80, 40, 38]], b3_marble: [[150, 168, 205], [120, 140, 185], [90, 108, 150]], b3_bog: [[34, 60, 52], [24, 44, 38], [16, 30, 24]], b3_prism: [[70, 28, 62], [48, 20, 46], [30, 12, 28]], b3_void: [[44, 30, 70], [30, 20, 52], [18, 12, 34]] });
  const W3 = { b3_dunes: 'sunset', b3_marble: 'day', b3_bog: 'night', b3_prism: 'sunset', b3_void: 'night' }, _dw = drawWater; drawWater = (ctx, t, th) => _dw(ctx, t, W3[th] || th);   // water colours for the new themes
  const _bs = bodyShapes; bodyShapes = w => { const s = _bs(w); const k = w.rob && w.rob.b3 && B3_BY_KIND[w.rob.b3]; if (k && k.wide > 1) { s[0][2] *= k.wide; if (s[1]) s[1][2] *= Math.min(1.5, k.wide); } return s; };   // wide creatures are easier to hit
})();
const B3_BY_KIND = {}; for (const k in B3) B3_BY_KIND[B3[k].kind] = B3[k];

// ---- effect sheets (hit sparks etc.) ----
Object.assign(DIVINE_FX, {
  b3_poison_hit: { file: 'fx/b3_poison_hit.webp', frames: 10, cols: 5, fw: 128, fh: 128, fps: 22, loop: false },
  b3_lava_hit: { file: 'fx/b3_lava_hit.webp', frames: 10, cols: 5, fw: 128, fh: 128, fps: 22, loop: false },
  b3_rock_hit: { file: 'fx/b3_rock_hit.webp', frames: 10, cols: 5, fw: 128, fh: 128, fps: 22, loop: false },
  b3_bolt_hit: { file: 'fx/b3_bolt_hit.webp', frames: 10, cols: 5, fw: 128, fh: 128, fps: 26, loop: false },
  b3_ghost_boom: { file: 'fx/b3_ghost_boom.webp', frames: 12, cols: 6, fw: 192, fh: 192, fps: 22, loop: false },
  b3_thunder_boom: { file: 'fx/b3_thunder_boom.webp', frames: 12, cols: 6, fw: 256, fh: 256, fps: 24, loop: false },
  b3_slash: { file: 'fx/b3_slash.webp', frames: 8, cols: 4, fw: 192, fh: 192, fps: 24, loop: false },
  b3_flame: { file: 'fx/b3_flame.webp', frames: 8, cols: 4, fw: 128, fh: 128, fps: 14, loop: true },
});
const B3_GHOST_W = { id: 'MC11_Ghost_Boom', art: 'M0_Blank', name: 'Soul Blast', desc: 'Drifts to you and explodes', ammo: Infinity, type: 'melee', range: 0, dmg: 40, knock: 0, fx: 'b3_ghost_boom', snd: 'boom', carve: 0, minion: true, fly: true };
SIG_WMETA['MC11_Ghost_Boom'] = { muzzle: [170, 128], bbox: [0, 0, 1, 1] };

const BOSS3 = {
  SPECS: { cwave: 1, grab: 1, burn: 1, thunder: 1, ghosts: 1 },
  ghostRob() { return { id: 'minion_reaperghost', name: 'Soul Wisp', sheet: 'adventure/boss_ghost_hold.webp', death: 'adventure/boss_ghost_death.webp', act: 'adventure/boss_ghost_act.webp', anchors: B3_ANCH.ghost }; },
  assets(st) { if (Assets.fx) for (const k in DIVINE_FX) if (k.slice(0, 3) === 'b3_') Assets.fx[k] = DIVINE_FX[k];   // FIX: Assets.fx is read at start-up BEFORE this file adds the b3_ effects, so register them here (same as offline)
    const l = ['adventure/boss_ghost_hold.webp', 'adventure/boss_ghost_death.webp', 'adventure/boss_ghost_act.webp', 'fx/b3_flame.webp', 'fx/b3_thunder_boom.webp', 'fx/b3_lava_hit.webp', 'fx/b3_rock_hit.webp', 'fx/b3_bolt_hit.webp', 'fx/b3_poison_hit.webp', 'fx/b3_ghost_boom.webp', 'proj/C11_Warchief_Rock_proj.png', 'proj/C12_Scorpion_Venom_proj.png', 'proj/C13_Lava_Hound_Lava_proj.png'];
    return l.map(p => loadImage(p).catch(() => { })); },
  // ---------------- helpers ----------------
  foes(w) { return aliveWorms().filter(t => t.team !== w.team && !bossAlly(w, t)); },
  endTurn(w, ai) { w.actF = null; w.hop = 0; w.b3 = null; G.firedThisTurn = true; G.phase = 'retreat'; G.timer = 50; if (ai) ai.st = 'fired'; },
  dmg(w, mul = 1) { return Math.round(bossBaseDmg(w) * mul); },
  landHit(w, mul = 1.2, R0 = 240) {   // a heavy boss lands: every player near the landing spot takes damage by distance (no knockback), like the Golem. Minions never do this.
    if (!w || w.minion) return 0;
    const s = Math.max(1, (w.sc || 3) / 3), R = R0 * s, d0 = this.dmg(w, mul), ix = w.x, iy = w.y; let n = 0;
    for (const p of this.foes(w)) {
      const [pcx, pcy] = bodyCenter(p), d = Math.hypot(pcx - ix, pcy - (iy - 30)); if (d > R) continue;
      n++; hurt(p, Math.max(1, Math.round(d0 * (1 - .65 * d / R)))); addFx('spark_hit', pcx, pcy, 1.3);
    }
    if (n) { shake(24); ringFx(ix, iy - 4, '#ffb36b'); }
    return n;
  },
  later(frames, fn) { (G.b3q = G.b3q || []).push({ t: frames, fn }); },
  bolt(x1, y1, x2, y2, o = {}) { (G.b3fx = G.b3fx || []).push(Object.assign({ k: 'bolt', x1, y1, x2, y2, age: 0, life: 14, seed: Math.random() * 999, col: '#9fe4ff', w: 7 }, o)); },
  // ---------------- AI hooks ----------------
  think(w, ai) {   // called by the AI at the start of every think step of a b3 boss; true = a script took over
    const k = w.rob.b3, bt = w.bt | 0;
    if (k === 'reaper' || k === 'hound') {
      if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; return this.start(w, ai, 'hop'); }
      if (k === 'reaper' && !ai.bspecial && !ai.b3done) { ai.b3done = true; return this.start(w, ai, 'slash'); }
      return false;
    }
    if (k === 'centaur') { if (ai.bmoved && bt % 2 === 0 && !ai.b3done) { ai.b3done = true; return this.start(w, ai, 'charge'); } return false; }
    if (k === 'zeus') { if (ai.bmoved && !ai.bspecial && !ai.b3done) { ai.b3done = true; return this.start(w, ai, 'zbolt'); } return false; }
    return false;
  },
  start(w, ai, kind) { w.b3 = { k: kind, t: 0 }; ai.st = 'b3'; return true; },
  step(w, ai) {
    const S = w.b3; if (!S) { ai.st = 'think'; ai.t = 10; return; }
    S.t++; const fin = this['s_' + S.k](w, S);
    if (!fin) return;
    w.b3 = null; w.actF = null;
    if (S.k === 'hop') { ai.st = 'think'; ai.t = 12; }
    else if (S.k === 'charge' && ai.bspecial) { ai.st = 'think'; ai.t = 20; }
    else this.endTurn(w, ai);
  },
  // ---------------- turn scripts ----------------
  s_hop(w, S) {   // flying bosses: glide to a new random spot (different from the last one) and hover there at a random height
    const c = B3_BY_KIND[w.rob.b3];
    if (S.t === 1) { let x; for (let i = 0; i < 20; i++) { x = rnd(520, 2300); if (Math.abs(x - w.x) > 380) break; } S.tx = x; w.flyGoal = (c.fly || 120) + rnd(-20, 70); w.bobBase = w.flyGoal; }
    const dir = S.tx >= w.x ? 1 : -1; w.face = dir; const sp = 8;
    if (Math.abs(S.tx - w.x) > sp) { if (!placeOnGround(w, w.x + dir * sp)) w.x += dir * sp; }
    if (Math.abs(S.tx - w.x) <= sp + 1 || S.t > 150) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; return S.t > 12; }
    return false;
  },
  s_slash(w, S) {   // reaper: dash to a random player, slash, fly back to the spot it started from
    const T = G.b3slashTarget;
    if (S.t === 1) { const fs = this.foes(w); if (!fs.length) return true; S.tg = fs[rint(0, fs.length - 1)]; S.hx = w.x; S.hf = w.flyOff || 0; w.flyGoal = null; w.face = S.tg.x >= w.x ? 1 : -1; showBanner('⚠ ' + w.name + ' hunts ' + S.tg.name + '!', '#6dffa0'); Snd.play('slash', .6); }
    const tg = S.tg; if (!tg || tg.state === 'dead' || tg.state === 'drown') { w.flyGoal = S.hf; return S.t > 20; }
    if (S.t < 24) { w.actF = 7; w.flyOff = S.hf + Math.sin(S.t / 24 * Math.PI) * 14; w.face = tg.x >= w.x ? 1 : -1; return false; }   // wind-up
    const tx = tg.x - w.face * 62, tf = Math.max(8, w.y - (tg.y - 38));
    if (S.t < 42) { const a = (S.t - 24) / 18, e = a * a * (3 - 2 * a); if (S.t === 24) { S.sx = w.x; S.sf = w.flyOff || 0; } w.x = S.sx + (tx - S.sx) * e; w.flyOff = S.sf + (tf - S.sf) * e; w.actF = 8; return false; }   // dash
    if (S.t < 62) {   // swing
      w.actF = S.t < 48 ? 9 : S.t < 55 ? 10 : 11; w.face = tg.x >= w.x ? 1 : -1;
      if (S.t === 50) { hurt(tg, this.dmg(w, 1)); if (tg.state !== 'dead') knockWorm(tg, w.face * 4.5, -3.5); addFx('b3_slash', tg.x - w.face * 10, tg.y - 50, 1.3, { flip: w.face < 0 }); addFx('spark_hit', tg.x, tg.y - 40, 1.2); shake(10); Snd.play('slash', 1); }
      return false;
    }
    if (S.t < 92) { const a = (S.t - 62) / 30, e = a * a * (3 - 2 * a); if (S.t === 62) { S.sx = w.x; S.sf = w.flyOff || 0; } w.x = S.sx + (S.hx - S.sx) * e; w.flyOff = S.sf + (S.hf - S.sf) * e; w.actF = 11; return false; }   // back to its spot
    w.flyOff = S.hf; w.flyGoal = S.hf; w.bobBase = S.hf; const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; return S.t > 98;
  },
  s_charge(w, S) {   // centaur: gallops very fast to the other side of the map; every player it runs through is hit (jump over it!)
    if (S.t === 1) { S.dir = w.x > WORLD_W / 2 ? -1 : 1; S.tx = S.dir > 0 ? 2380 : 420; w.face = S.dir; S.hit = []; showBanner('⚠ ' + w.name + ' CHARGES! (jump over him)', '#ffb347'); Snd.play('boom', .6); }
    if (S.t < 26) { w.actF = 0; if (S.t % 8 === 0) { shake(3); debris(w.x, w.y - 4, 4, 'dirt'); } return false; }   // paws the ground
    w.actF = 7 + (Math.floor(S.t / 2) % 5);
    if (!S.done) {
      if (!placeOnGround(w, w.x + S.dir * B3_CHARGE_SPEED)) S.done = true;
      if ((S.tx - w.x) * S.dir <= 0) S.done = true;
      if (S.t % 3 === 0) { addFx('smoke', w.x - S.dir * 50, w.y - 8, 1.1); debris(w.x - S.dir * 30, w.y - 4, 3, 'dirt'); } if (S.t % 10 === 0) shake(5);
      for (const t of this.foes(w)) {
        if (S.hit.includes(t) || t.state !== 'ground') continue;
        if (Math.abs(t.x - w.x) < 84 && Math.abs(t.y - w.y) < 150) { S.hit.push(t); hurt(t, this.dmg(w, 1)); if (t.state !== 'dead') knockWorm(t, S.dir * 5.5, -6); addFx('b3_rock_hit', t.x, t.y - 30, 1.2); Snd.play('boom', .8); shake(14); }
      }
      return false;
    }
    S.e = (S.e | 0) + 1; w.actF = 0; if (S.e === 1) { debris(w.x, w.y - 4, 12, 'dirt'); addFx('smoke', w.x, w.y - 10, 1.6); } const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1;
    return S.e > 22;
  },
  s_zbolt(w, S) {   // zeus: a lightning bolt straight into one player; it jumps on to every other player that stands close
    if (S.t === 1) { const fs = this.foes(w); if (!fs.length) return true; S.tg = fs[rint(0, fs.length - 1)]; w.face = S.tg.x >= w.x ? 1 : -1; showBanner('⚡ ' + w.name + ' strikes ' + S.tg.name + '! (spread out)', '#9fe4ff'); if (!Snd.has('zeus_attack')) Snd.play('freeze', .6); }
    const t = S.t; w.actF = t < 10 ? 7 : t < 20 ? 8 : t < 40 ? 9 : t < 52 ? 10 : 11;
    if (t === 20) {
      Snd.play('mp3_zeus_attack');
      const ox = w.x + w.face * 72, oy = w.y - 150; let cur = S.tg, from = [ox, oy], d = this.dmg(w, 1); const hit = [];
      let gen = 0;
      while (cur && gen < 4) {
        const [cx, cy] = bodyCenter(cur), g = gen, p0 = from, v = cur, dd = d; hit.push(cur);
        this.later(g * 9, () => { this.bolt(p0[0], p0[1], cx, cy, { life: 16 + 4 }); if (v.state !== 'dead' && v.state !== 'drown') { hurt(v, dd); if (v.state !== 'dead') knockWorm(v, (v.x >= w.x ? 1 : -1) * 1.6, -2.2); } addFx('b3_bolt_hit', cx, cy, 1.15); if (!Snd.has('zeus_attack')) Snd.play('freeze', .9); shake(g ? 5 : 11); });
        from = [cx, cy]; d = Math.round(d * .75); gen++;
        cur = this.foes(w).filter(t => !hit.includes(t) && Math.hypot(t.x - cur.x, t.y - cur.y) < B3_BOUNCE_R).sort((a, b) => Math.hypot(a.x - cur.x, a.y - cur.y) - Math.hypot(b.x - cur.x, b.y - cur.y))[0] || null;
      }
      if (hit.length > 1) this.later(20, () => showBanner('⚡ The lightning jumps between players!', '#9fe4ff'));
    }
    return t > 62;
  },
  // ---------------- special moves (called from bossSpecialStep, once per frame) ----------------
  special(w) {
    w.spT = (w.spT || 0) + 1; const t = w.spT, sp = w.rob.spec; const done = this['p_' + sp](w, t);
    if (done) { w.actF = null; w.hop = 0; w.spT = 0; w.b3 = null; G.firedThisTurn = true; G.phase = 'retreat'; G.timer = 50; return true; }
    return false;
  },
  p_cwave(w, t) {   // centaur: rears up, stamps both front hooves -> two shockwaves race across the floor in both directions
    if (t === 1) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; showBanner('⚠ ' + w.name + ' rears up!  SHOCKWAVE! (jump over it)', '#ffb347'); }
    w.actF = t < 30 ? Math.min(4, Math.floor(t / 7)) : t < 40 ? 5 : 6;
    if (t === 30) {
      shake(34); Snd.play('boom', 1.4); Snd.play('boom', 1); const fx = w.x + w.face * 60; addFx('b3_rock_hit', fx, w.y - 10, 2.2); addFx('explosion_big', fx, w.y - 6, 1.2); debris(w.x, w.y - 4, 30, 'dirt'); ringFx(fx, w.y - 4, '#ffcf8a'); ringFx(fx, w.y - 4, '#fff2cf', 8);
      const d = this.dmg(w, SPECIAL_MUL); spawnWave(w, w.x, 1, d); spawnWave(w, w.x, -1, d);
    }
    return t >= 76;
  },
  p_burn(w, t) {   // lava hound: howls and sets the whole floor on fire; every player still on the ground is burned
    if (t === 1) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; showBanner('⚠ ' + w.name + ' howls…  THE FLOOR BURNS! (only players in the air are safe)', '#ff7a2a'); Snd.play('boom', .6); }
    w.actF = t < 20 ? 6 : t < 45 ? 7 : t < 70 ? 8 : 9; w.breathT = 0;
    if (t === 40) {
      shake(30); Snd.play('boom', 1.4); ringFx(w.x, w.y - 10, '#ff9a3a'); ringFx(w.x, w.y - 10, '#fff0a0', 10);
      const fl = (G.b3fx = G.b3fx || []); for (let x = 90; x < WORLD_W - 60; x += 64) { const y = G.terrain.surfaceBelow(x, 0); if (y < 0 || y > WATER_Y - 30) continue; fl.push({ k: 'flame', x, y: y + 6, age: -Math.abs(x - w.x) / 26, life: 130, ph: Math.random() * 8 }); }
      const n = specialHit(w, this.dmg(w, SPECIAL_MUL * 1.15), false, Infinity, w.x, true); for (const p of this.foes(w)) if (p.state === 'ground') { addFx('b3_lava_hit', p.x, p.y - 30, 1.3); }
    }
    return t >= 100;
  },
  p_thunder(w, t) {   // zeus: raises both lightning-wrapped hands, smashes the ground; thunder falls on EVERY player and explodes
    if (t === 1) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; showBanner('⚠ ' + w.name + ' calls the thunder!', '#9fe4ff'); Snd.play('freeze', .8); }
    w.actF = t < 28 ? Math.min(3, Math.floor(t / 7)) : t < 44 ? 3 : t < 52 ? 4 : t < 66 ? 5 : 6;
    if (t > 8 && t < 44 && t % 5 === 0) { const ox = w.x + w.face * 60, oy = w.y - 330; this.bolt(ox + rnd(-80, 80), oy - rnd(0, 140), ox + rnd(-60, 60), oy + rnd(40, 160), { life: 8, w: 4 }); }
    if (t === 48) {
      shake(30); Snd.play('boom', 1.5); ringFx(w.x + w.face * 50, w.y - 4, '#9fe4ff'); ringFx(w.x + w.face * 50, w.y - 4, '#ffffff', 8);
      const fs = this.foes(w), d = this.dmg(w, SPECIAL_MUL);
      fs.forEach((p, i) => this.later(i * 12, () => {
        if (p.state === 'dead' || p.state === 'drown') return; const [cx, cy] = bodyCenter(p);
        (G.b3fx = G.b3fx || []).push({ k: 'thunder', x: cx, y: p.y, age: 0, life: 22, seed: Math.random() * 99 }); Snd.play('mp3_zeus_thunder');
        this.later(7, () => { explode(cx, p.y - 24, 78, d, { owner: w, fx: 'b3_thunder_boom', hs: 1.25, carve: 0, knock: 6 }); shake(14); G.b3flash = 8; });
      }));
      showBanner('THUNDER! (it strikes everyone)', '#9fe4ff');
    }
    return t >= 52 + 12 * Math.max(1, this.foes(w).length) + 40;
  },
  p_ghosts(w, t) {   // reaper: raises the scythe and calls 2 small ghosts that float toward the players and blow up on touch
    if (t === 1) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; showBanner('⚠ ' + w.name + ' calls the ghosts!', '#6dffa0'); Snd.play('freeze', .6); }
    w.actF = 6; if (t === 30) { this.spawnGhosts(w, 2); shake(8); ringFx(w.x, w.y - (w.flyOff || 0) - 60, '#6dffa0'); }
    if (t > 8 && t < 40 && t % 6 === 0) addFx('b3_ghost_boom', w.x + w.face * 40, w.y - (w.flyOff || 0) - 110, .45);
    return t >= 70;
  },
  p_grab(w, t) {   // scorpion king: runs to every player still on the ground, grabs him with a pincer, lifts and smashes him down, then walks back
    const S = w.b3 = w.b3 || { q: null };
    if (t === 1) { S.hx = w.x; S.list = this.foes(w).filter(p => p.state === 'ground').sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)).slice(0, 3); S.i = 0; S.ph = 'go'; S.pt = 0; showBanner('⚠ ' + w.name + ' hunts the players on the ground!', '#ff6a4a'); Snd.play('boom', .5); }
    S.pt++; const p = S.list[S.i];
    if (S.ph !== 'back' && (!p || p.state === 'dead' || p.state === 'drown')) { if (p && S.ph !== 'go') { p.flyOff = 0; } S.i++; S.ph = S.i < S.list.length ? 'go' : 'back'; S.pt = 0; if (S.ph === 'back') w.actF = 9; return false; }
    if (S.ph === 'go') {
      const dir = p.x >= w.x ? 1 : -1; w.face = dir; w.actF = 9 + (Math.floor(S.pt / 3) % 3);
      if (Math.abs(p.x - w.x) > 112) { if (!placeOnGround(w, w.x + dir * 20)) { S.ph = 'grab'; S.pt = 0; } } else { S.ph = 'grab'; S.pt = 0; }
      if (S.pt > 140) { S.ph = 'grab'; S.pt = 0; }
    } else if (S.ph === 'grab') {
      w.face = p.x >= w.x ? 1 : -1; w.actF = S.pt < 8 ? 1 : 2; p.vx = 0; if (S.pt === 10) { Snd.play('slash', 1); addFx('spark_hit', p.x, p.y - 40, 1.2); }
      if (S.pt >= 18) { S.ph = 'lift'; S.pt = 0; }
    } else if (S.ph === 'lift') {
      w.actF = S.pt < 10 ? 3 : 4; const a = Math.min(1, S.pt / 22); p.x = w.x + w.face * 104; p.vx = 0; p.vy = 0; p.flyOff = 112 * a * a * (3 - 2 * a);
      if (S.pt >= 34) { S.ph = 'smash'; S.pt = 0; }
    } else if (S.ph === 'smash') {
      w.actF = S.pt < 6 ? 4 : S.pt < 22 ? 5 : 6; p.vx = 0; p.vy = 0;
      if (S.pt < 6) p.flyOff = 112 * (1 - S.pt / 6);
      if (S.pt === 6) {
        p.flyOff = 0; shake(36); Snd.play('boom', 1.5); Snd.play('boom', 1); hurt(p, this.dmg(w, SPECIAL_MUL * 1.6)); if (p.state !== 'dead') knockWorm(p, w.face * 1.5, -3);
        addFx('explosion_big', p.x, p.y - 8, 1.5); addFx('b3_poison_hit', p.x, p.y - 30, 1.4); debris(p.x, p.y - 4, 24, 'dirt'); ringFx(p.x, p.y - 4, '#ffcf8a'); G.terrain.carve(p.x, p.y + 6, 40); G.firedThisTurn = true;
        showBanner('SMASH!', '#ff6a4a');
      }
      if (S.pt >= 32) { S.i++; S.ph = S.i < S.list.length ? 'go' : 'back'; S.pt = 0; }
    } else if (S.ph === 'back') {   // walk back to the starting spot
      const dir = S.hx >= w.x ? 1 : -1; w.face = dir; w.actF = 9 + (Math.floor(S.pt / 3) % 3);
      if (Math.abs(S.hx - w.x) > 20 && S.pt < 160) { if (!placeOnGround(w, w.x + dir * 20)) S.pt = 999; } else { w.actF = null; const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; return true; }
    }
    return false;
  },
  // ---------------- reaper ghosts ----------------
  spawnGhosts(boss, n) {
    const T = G.terrain, hp = Math.max(1, Math.round(MINION_HP * 1.4 * (typeof ENEMY_MULT !== 'undefined' ? ENEMY_MULT : 1) * (typeof advDM === 'function' ? advDM() : 1) * (typeof BOSS_HP_MULT !== 'undefined' ? BOSS_HP_MULT : 1))); G.minionSeq = G.minionSeq | 0; let made = 0;
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1; let sx = clamp(boss.x + side * (120 + k * 30), edgeLo(100), edgeHi(100)), sy = T.surfaceBelow(sx, Math.max(0, boss.y - 90)); if (sy < 0 || sy > WATER_Y - 40) { sx = clamp(boss.x - side * 140, edgeLo(100), edgeHi(100)); sy = T.surfaceBelow(sx, Math.max(0, boss.y - 90)); } if (sy < 0 || sy > WATER_Y - 40) continue;
      G.minionSeq++;
      const m = { team: boss.team, idx: 60 + G.minionSeq, sc: .95, name: 'Soul Wisp', minion: true, ghost: true, hover: true, mw: B3_GHOST_W, rob: this.ghostRob(), x: sx, y: sy - 2, vx: 0, vy: 0, hp, maxHp: hp, face: sx < boss.x ? 1 : -1, aim: 0, state: 'air', knocked: false, bounces: 0, wf: 0, fi: 8, walkAcc: 0, walking: 0, flash: 0, frozen: 0, dt: 0, fallPeak: 0, flyGoal: 80, flyOff: (boss.flyOff || 0) };
      G.worms.push(m); G.queue.push(m); made++; addFx('teleport', sx, sy - 60, 1.1);
    }
    if (made) { showBanner('⚠ ' + boss.name + ' releases ' + made + ' ghosts! (keep away from them)', '#6dffa0'); Snd.play('boom', .5); }
  },
  ghostStep(m) {   // one frame of the shared minion turn for a ghost: float toward the nearest player (limited range), explode on touch
    if (m.state !== 'ground') return;
    if (m.frozen > 0) { m.done = true; return; }
    const foes = aliveWorms().filter(e => e.team !== m.team); if (!foes.length) { m.done = true; return; }
    const [mx, my] = bodyCenter(m); foes.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my)); const tg = foes[0], [cx, cy] = bodyCenter(tg);
    const dx = cx - mx, dy = cy - my, d = Math.hypot(dx, dy) || 1; m.face = dx >= 0 ? 1 : -1;
    if (d < B3_GHOST_TOUCH) { this.ghostBoom(m); return; }
    const sp = 4.2; m.x = clamp(m.x + dx / d * sp, edgeLo(60), edgeHi(60)); m.gmove = (m.gmove || 0) + sp;
    const sy = G.terrain.surfaceBelow(m.x, Math.max(0, m.y - 120)); if (sy >= 0 && sy < WATER_Y - 30) m.y = sy;
    m.flyGoal = clamp(m.y - (cy + 18), 18, 240);
    if (m.gmove >= B3_GHOST_RANGE) { m.done = true; m.gmove = 0; }
  },
  ghostBoom(m) {
    const [cx, cy] = bodyCenter(m); m.done = true; m.gmove = 0;
    explode(cx, cy, 86, this.dmg(G.bossW || m, .85), { owner: m, fx: 'b3_ghost_boom', hs: 1.1, carve: 0, knock: 5 });
    hurt(m, m.hp + 99, { fall: true }); showBanner('The ghost explodes!', '#9fd4ff');
  },
  // ---------------- per-frame update / draw ----------------
  update() {
    if (!G.adv) return;
    G.b3q = G.b3q || []; for (const q of G.b3q) { if (--q.t <= 0) { q.dead = true; q.fn(); } } G.b3q = G.b3q.filter(q => !q.dead);
    if (G.b3flash > 0) G.b3flash--;
    for (const w of G.worms) {
      if (!w.rob || !w.rob.b3) continue; const k = w.rob.b3, c = B3_BY_KIND[k]; if (w.state === 'dead' || w.state === 'drown') continue;
      if (!w.b3init) { w.b3init = true; if (c.fly) { w.hover = true; w.flyGoal = c.fly; w.bobBase = c.fly; } }
      const busy = !!w.b3 || (w.spT > 0);
      if (c.fly && !busy && w.flyGoal != null) w.flyGoal = Math.max(40, (w.bobBase || c.fly) + Math.sin(G.frame / 28) * 9);
      if (G.phase === 'shooting' && G.activeWorm === w) {   // shooting animations: scorpion tail lash / hound spits lava
        w.b3st = (w.b3st | 0) + 1;
        if (k === 'scorpion') w.actF = w.b3st < 14 ? 7 : w.b3st < 70 ? 8 : null;
        if (k === 'hound') w.breathT = 40;
      } else { if (w.b3st) { w.b3st = 0; if (k === 'scorpion' && !w.b3 && !(w.spT > 0)) w.actF = null; } }
    }
    if (G.b3fx) { for (const f of G.b3fx) f.age++; G.b3fx = G.b3fx.filter(f => f.age < f.life); }
  },
  draw(ctx) {   // lightning bolts, thunder columns, floor flames (world space)
    const L = G.b3fx; if (!L || !L.length) return;
    const bolt = (x1, y1, x2, y2, seed, w, col, a) => {
      const n = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 34)); let r = seed; const rn = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 - .5; }; const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, j = (i === 0 || i === n) ? 0 : 1; pts.push([x1 + (x2 - x1) * t + rn() * 46 * j, y1 + (y2 - y1) * t + rn() * 30 * j]); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const [lw, c, al] of [[w * 3.2, col, .28 * a], [w * 1.6, col, .6 * a], [w * .7, '#ffffff', a]]) { ctx.globalAlpha = al; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
      ctx.restore();
    };
    for (const f of L) {
      if (f.age < 0) continue; const a = 1 - f.age / f.life;
      if (f.k === 'bolt') bolt(f.x1, f.y1, f.x2, f.y2, f.seed + Math.floor(f.age / 2) * 7, f.w, f.col, Math.min(1, a * 1.6));
      else if (f.k === 'thunder') { const a2 = Math.min(1, a * 1.8); bolt(f.x + rnd(-6, 6), f.y - 900, f.x, f.y, f.seed + f.age * 3, 12, '#9fe4ff', a2); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a2 * .5; const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, 90); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 90, 0, 6.283); ctx.fill(); ctx.restore(); }
      else if (f.k === 'flame') {
        const im = getImg('fx/b3_flame.webp'); if (!im) continue; const fi = (Math.floor(G.frame / 4) + (f.ph | 0)) % 8, al = Math.min(1, f.age / 12, a * 3), s = 1.25 + .2 * Math.sin(f.ph + G.frame / 9);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, al); ctx.drawImage(im, (fi % 4) * 128, Math.floor(fi / 4) * 128, 128, 128, f.x - 64 * s, f.y - 120 * s, 128 * s, 128 * s); ctx.restore();
      }
    }
    if (G.b3flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = G.b3flash / 8 * .25; ctx.fillStyle = '#bfe6ff'; ctx.fillRect(VIEW.cx - VIEW.W / VIEW.z, VIEW.cy - VIEW.H / VIEW.z, VIEW.W * 2 / VIEW.z, VIEW.H * 2 / VIEW.z); ctx.restore(); }
  },
};
;


/* ======================================================================== */
/* ===== slimeboss_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of slimeboss.js - upload this file to GitHub (online game only).
   The offline app keeps using slimeboss.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  JELLY COLOSSUS  -  the slime FINAL BOSS of the first Adventure map (Scrapheap Canyon), HARD + HEROIC only
//  Stage order on HARD / HEROIC:  4 normal stages -> Rustjaw Colossus -> Gutrot (orc) -> NEW: JELLY COLOSSUS (the last stage)
//
//  Every boss turn:
//    0) a player is already NEAR at the start of its turn -> it SPLASHES right away (no move, no smash)
//    1) MOVE   - it changes position first: it runs along the floor, or jumps to a different HEIGHT (floating platforms of the arena).
//    2) ATTACK - a player is NEAR it  -> SPLASH (a big water burst around the slime, hurts everybody close, also players in the air)
//                nobody is near       -> JUMP SMASH (it leaps high, falls and smashes the ground: EVERY player standing on the
//                                        ground / on a platform is hurt, however far away. Players in the air are safe.)
//  Art:  assets/adventure/boss_slimeking_hold|act|death.webp  (+ portrait/slimeking.webp)  made from your two slime sprite sheets.
//        act sheet = 46 frames in a 4-column grid of 192px cells:
//          0-14 jump-smash sequence (prepare, jump start, up1, up2, peak, fall1, fall2, impact, smash1, smash2, recover1, recover2, rise1, rise2, idle)
//          15-21 splash attack   22-30 jump   31-38 move / run   39-45 idle loop
//        hold sheet: 0-7 move, 8 idle.   death sheet: the death / split animation.
//  Built on the boss3.js framework: this file wraps BOSS3.think / BOSS3.step / BOSS3.update, so ai.js / world.js / render.js are not touched.
//
//  PLAGUEWOOD (bog) + PRISM CAVES (prism)  -  the old Bog / Crystal Slime Kings AND their small baby slimes are GONE. Both maps now use YOUR Slime King (this file, table SLIME_KINGS):
//    - same moves as the Jelly Colossus (move to a new spot -> splash if a player is near, else jump smash), only the colour changes: bog = green, prism = violet
//    - the stats are the old ones of that map (HP x1.3 of the map's robot boss, armor +4, attack +6 %, base damage of the old cannon: Bog 58 / Crystal 90), see weapons.js C08 / C09
//    - the small slimes (summoned every 2nd round, HP x2.4, old damage 17 / 18) are small copies of the Slime King but only WALK TOWARD the nearest player and SPLASH him (no jump smash).
//      They jump only to reach a floating platform when the target stands on top of one (all of them together, in the shared minion turn)
// ============================================================================================================

// ---- TUNING (change these to rebalance the fight) ----
const SLIME_HP = 1.8;          // health x the map's robot boss (Rustjaw)
const SLIME_DEF = 8, SLIME_POW = 10;   // extra armor / attack bonus (percent) on top of the robot boss
const SLIME_SC = 3.2;          // size of the slime on screen
const SLIME_DMG = 34;          // base damage (weapon C16 below). Smash = x SLIME_SMASH_MUL, splash = x SLIME_SPLASH_MUL
const SLIME_SMASH_MUL = .6, SLIME_SPLASH_MUL = 1.0;
const SLIME_NEAR = 300;        // a player closer than this (px) after the slime moved = SPLASH attack instead of the jump smash
const SLIME_SPLASH_R = 310;    // reach of the splash burst
const SLIME_RUN_SPEED = 6.5;   // px per frame while it runs along the floor
const SLIME_MIN_DIFF = 1;      // 1 = HARD and HEROIC (0 would add it to NORMAL too)

// ---- the weapon only exists to carry the base damage / name shown on the map screen (the slime never fires a rocket) ----
SIG_WMETA['C16_Slime_Smash'] = { muzzle: [170, 128], bbox: [0, 0, 1, 1] };
WEAPONS.push(CBOSS_W('C16_Slime_Smash', 'boss_slimeking', 'Jelly Smash', 'Leaps high and smashes the ground (hurts every player on the ground), splashes anyone who comes close.',
  { dmg: SLIME_DMG, blast: 60, knock: 6, ss: 1, hit: 'splash', hs: 1.2, snd: 'boom' }));
// NO slime king (blue / green / violet) holds a weapon: the held picture is blank, so only the slime is drawn
['C16_Slime_Smash', 'C08_Bog_Cannon', 'C09_Crystal_Cannon'].forEach(id => { const wd = WEAPONS.find(x => x.id === id); if (wd) wd.art = 'M0_Blank'; });

// ---- boss sprite frame map (act sheet) ----
const SL = { SM: 0, SP: 15, JP: 22, MV: 31, ID: 39 };
const SLIME_ANCH = Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] }));

// ---- the Slime Kings of the Plaguewood (bog) and Prism Caves (prism) maps: your Slime King in a new colour, with the old stats of the map ----
// boss = name on the map screen / stage, mini = name of the small slimes, glow = colour of the map-screen glow and of the banners, ring = light colour of the shock rings
// mw = attack of the small slimes (only the damage is used: splash = x1, smash = x.6 like the boss; the old numbers 17 / 18), hpMul = their health x the normal minion health (old 2.4)
const SLIME_KINGS = {
  bog:   { key: 'slimeking_bog',     boss: 'Bog Slime King',     stage: 'Slime Throne',   mini: 'Baby Slime King',         glow: '#7dff3a', ring: '#c8ff9f', hpMul: 2.4,
           mw: { id: 'MC8_Goo_Splash', art: 'M0_Blank', name: 'Goo Smash', desc: 'Slides toward you and splashes you; jumps only to reach a platform', ammo: Infinity, type: 'melee', range: 58, dmg: 17, knock: 4, fx: 'plasma_hit', snd: 'slash', carve: 0, minion: true, lunge: true } },
  prism: { key: 'slimeking_crystal', boss: 'Crystal Slime King', stage: 'Crystal Hollow', mini: 'Baby Crystal Slime King', glow: '#c08cff', ring: '#e6d0ff', hpMul: 2.4,
           mw: { id: 'MC9_Crystal_Splash', art: 'M0_Blank', name: 'Crystal Smash', desc: 'Slides toward you and splashes you; jumps only to reach a platform', ammo: Infinity, type: 'melee', range: 58, dmg: 18, knock: 4, fx: 'energy_hit', snd: 'slash', carve: 0, minion: true, lunge: true } },
};
const SLIME_MINI_SC = 1.0;   // size of the small slimes (the king is SLIME_SC = 3.2)
const isSlM = w => !!(w && w.minion && w.rob && String(w.rob.id || '').indexOf('minion_slimeking') === 0);   // a small slime king
const isSl = w => !!(w && w.rob && (w.rob.b3 === 'slime' || isSlM(w)));                                      // any slime king (boss or small)
const slK = w => (w && w.minion) ? Math.max(.2, (w.sc || 1) / SLIME_SC) : 1;                                // size factor: 1 for the king, ~0.3 for the small ones
const slKind = w => { for (const k in SLIME_KINGS) if (w && w.rob && String(w.rob.id || '').indexOf(SLIME_KINGS[k].key) >= 0) return SLIME_KINGS[k]; return null; };
const slCol = w => { const k = slKind(w); return k ? k.glow : '#5cc8ff'; };       // banner / ring colour
const slRing = w => { const k = slKind(w); return k ? k.ring : '#9fe4ff'; };

(function () {
  const M = ADV_MAPS[0];   // first map = Scrapheap Canyon
  const f = M.stages.find(s => s.boss);
  M.slimeBoss = {
    name: 'Slime Pit', map: M.maps.arena ? 'arena' : f.map, boss: true, boss2: true, b3: 'slime', noMinions: true, n: 1,
    hp: Math.round(f.hp * SLIME_HP), sc: SLIME_SC, diff: 2, def: (f.def || 0) + SLIME_DEF, pow: (f.pow || 0) + SLIME_POW, px: f.px, ex: [1975],
    bossName: 'Jelly Colossus', bossId: 'boss_slimeking', sheet: 'adventure/boss_slimeking_hold.webp', death: 'adventure/boss_slimeking_death.webp',
    act: 'adventure/boss_slimeking_act.webp', anchors: SLIME_ANCH,
  };
  BOSS_GLOW.slimeking = '#3fb4ff';
  B3_BY_KIND.slime = { kind: 'slime', key: 'slimeking', name: 'Jelly Colossus', wide: 1 };

  // PLAGUEWOOD + PRISM CAVES: the creature boss of HARD / HEROIC is now the Slime King (green / violet) with the OLD stats of that map, and it calls small slime kings
  ADV_MAPS.forEach(Mx => {
    const k = SLIME_KINGS[Mx.id], fb = Mx.stages.find(s => s.boss); if (!k || !fb) return;
    const base = 'adventure/boss_' + k.key;
    Mx.boss2 = {
      name: k.stage, map: Mx.maps.arena ? 'arena' : fb.map, boss: true, boss2: true, b3: 'slime', noMinions: false, minion: k.key, n: 1,
      hp: Math.round(fb.hp * 1.3), sc: SLIME_SC, diff: 2, def: (fb.def || 0) + 4, pow: (fb.pow || 0) + 6, px: fb.px, ex: fb.ex,   // old Bog / Crystal Slime King numbers of this map
      bossName: k.boss, bossId: 'boss_' + k.key, sheet: base + '_hold.webp', death: base + '_death.webp', act: base + '_act.webp', anchors: SLIME_ANCH,
    };
    Mx.boss2.minionKind = { name: k.mini, hpMul: k.hpMul, sc: SLIME_MINI_SC, fly: false, sheet: base + '_hold.webp', death: base + '_death.webp', act: base + '_act.webp', anchors: SLIME_ANCH, mw: k.mw };
    BOSS_GLOW[k.key] = k.glow;
  });

  // HARD: the slime is the very last stage of the first map.  HEROIC: the slime is one before the last, Gutrot (orc) is the last boss
  const _so = Adventure.stagesOf;
  Adventure.stagesOf = function (Mp, d) {
    const L = _so.call(this, Mp, d); d = d == null ? this.diff : d;
    if (!(d >= SLIME_MIN_DIFF && Mp.slimeBoss && Mp.boss2)) return L;
    if (d >= 2) { const i = L.indexOf(Mp.boss2); if (i >= 0) return L.slice(0, i).concat([Mp.slimeBoss], L.slice(i));   }   // HEROIC: Jelly Colossus comes BEFORE Gutrot, Gutrot is the last boss
    return L.concat([Mp.slimeBoss]);   // HARD: Gutrot, then Jelly Colossus last
  };

  // hit shape / body centre of the slime (it is a wide, low blob)
  const _bs = bodyShapes; bodyShapes = w => {
    if (isSl(w)) { const sc = w.sc || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0); return [[w.x, fy - 24 * sc, 27 * sc, 23 * sc]]; }
    return _bs(w);
  };
  const _bc = bodyCenter; bodyCenter = w => isSl(w) ? [w.x, w.y - (w.hop || 0) - (w.flyOff || 0) - 22 * (w.sc || 1)] : _bc(w);

  // the slime never walks away on its own after its turn (AI.retreat would make a boss step away from platform edges)
  const _ret = AI.retreat; AI.retreat = function (w) {
    if (isSl(w)) { this.reset(); return; }
    return _ret.call(this, w);
  };

  // the small slime kings: in the shared minion turn they do the SAME moves as the king (see SLM below)
  const _sw = AI.swarmStep; AI.swarmStep = function (m) { if (isSlM(m)) return SLM.step(m); return _sw.call(this, m); };

  // ---- hook the boss3 framework ----
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (w.rob.b3 !== 'slime') return _think.call(this, w, ai);
    if (!ai.b3hop) {
      ai.b3hop = true; ai.bmoved = true;
      if (SLIME.near(w)) { ai.b3done = true; return this.start(w, ai, 'sl_splash'); }                                // a player came close: splash right away
      return this.start(w, ai, 'sl_move');                                                                          // 1) change position
    }
    if (!ai.b3done) { ai.b3done = true; return this.start(w, ai, SLIME.near(w) ? 'sl_splash' : 'sl_smash'); }        // 2) splash (player near) or jump smash
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('sl_') !== 0) return _step.call(this, w, ai);
    S.t++; const fin = SLIME['s_' + S.k](w, S); if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0;
    if (S.k === 'sl_move') { ai.st = 'think'; ai.t = 14; } else this.endTurn(w, ai);
  };
  const _upd = BOSS3.update;
  BOSS3.update = function () {
    _upd.call(this);
    if (!G.adv) return;
    for (const w of G.worms) {
      if (!isSl(w) || w.state === 'dead' || w.state === 'drown') continue;
      if (!w.slInit) { w.slInit = true; w.hover = true; }   // hover = no physics: the slime is moved by its scripts (platform jumps)
      if (w.b3 || w.slS || w.spT > 0) continue;
      w.hop = 0; w.actF = SL.ID + (Math.floor((G.frame + (w.idx | 0) * 7) / 6) % 7);   // idle loop
      for (let n = 0; n < 6 && !onGround(w.x, w.y, w.sc || 1) && w.y < WATER_Y - 20; n++) w.y += 1;   // its platform was blown away: it drops down
    }
  };
})();

// ---- small helpers: the small slimes use the same scripts with smaller effects / lower jumps / their own damage ----
const SH = (w, n) => shake(w.minion ? Math.max(1, Math.round(n * .3)) : n);
const SV = (w, v) => w.minion ? v * .45 : v;
const SB = (w, txt, col) => { if (!w.minion) showBanner(txt, col); };   // one banner for the king, none for every small slime
const SFX = (w, name, x, y, s) => addFx(name, x, y, s * (w.minion ? Math.max(.4, slK(w) * 1.5) : 1));
const SDB = (w, x, y, n, kind) => debris(x, y, w.minion ? Math.max(3, Math.ceil(n * .3)) : n, kind);

// ---- the small slime kings in the shared minion turn (NEW): they only walk TOWARD the nearest player and SPLASH him when close (damage). They never jump-smash.
//      They jump ONLY to reach a floating platform when the target stands on top of one, or to jump DOWN from a platform when the target is on the ground below (jump down -> walk -> hit). ----
const SLM = {
  step(m) {
    if (m.state === 'dead' || m.state === 'drown' || m.frozen > 0) { m.done = true; return; }
    if (m.slTurn !== G.turnCount) { m.slTurn = G.turnCount; m.slS = null; m.hop = 0; m.actF = null; m.slTarget = null; }   // a new minion turn starts from scratch
    if (!m.slInit) { m.slInit = true; m.hover = true; }
    if (!m.slS) { const pl = SLIME.minionPlan(m); if (pl.sp) m.slGoal = pl.sp; m.slS = { k: pl.k, t: 0 }; }   // 1) splash if close / hop to the target's platform / walk toward him
    const S = m.slS; S.t++;
    if (!SLIME['s_' + S.k](m, S)) return;
    if (S.k === 'sl_hop') { m.slTarget = null; m.slS = { k: SLIME.near(m) ? 'sl_splash' : 'sl_walk', t: 0 }; return; }   // landed on the platform: splash if close, else walk to him
    if (S.k === 'sl_walk' && SLIME.near(m)) { m.slS = { k: 'sl_splash', t: 0 }; return; }                              // reached him: attack
    m.slS = null; m.actF = null; m.hop = 0; m.done = true;
  },
};

const SLIME = {
  dmg(w, mul) { return w.minion ? Math.max(1, Math.round(((w.mw && w.mw.dmg) || 17) * mul)) : BOSS3.dmg(w, mul); },
  near(w) { const k = slK(w), fs = BOSS3.foes(w); return fs.some(p => Math.abs(p.x - w.x) < SLIME_NEAR * k && Math.abs(p.y - w.y) < Math.max(130, 260 * k)); },
  // every flat spot the slime can stand on: the floor and the floating platforms
  spots() {
    const T = G.terrain, out = [];
    const surfNear = (x, y0) => { for (let y = y0 - 40; y < y0 + 40; y++) if (T.solid(x, y) && !T.solid(x, y - 1)) return y; return 9999; };
    for (let x = 200; x <= WORLD_W - 200; x += 20) {
      let prev = T.solid(x, 60);
      for (let y = 61; y < WATER_Y - 30; y += 2) {
        const s = T.solid(x, y);
        if (s && !prev) {
          let clear = true; for (let k = 8; k <= 170; k += 16) if (T.solid(x, y - k)) { clear = false; break; }
          let thick = 0; while (thick < 90 && T.solid(x, y + thick)) thick++;
          const flat = Math.abs(surfNear(x - 36, y) - y) < 12 && Math.abs(surfNear(x + 36, y) - y) < 12;
          const plat = thick < 70;
          if (clear && flat && (plat || (x > 330 && x < 2250))) out.push({ x, y: y - 1, plat });
        }
        prev = s;
      }
    }
    return out;
  },
  pick(w) {
    const all = this.spots(); if (!all.length) return null;
    const foes = BOSS3.foes(w), D = w.minion ? 150 : 330;
    let c = all.filter(s => Math.abs(s.x - w.x) > D || Math.abs(s.y - w.y) > 60);   // always a DIFFERENT position
    if (!c.length) c = all;
    const far = c.filter(s => foes.every(p => Math.abs(p.x - s.x) > 70)); if (far.length) c = far;   // do not land right on top of a player
    const mates = G.worms.filter(o => o !== w && isSl(o) && o.state !== 'dead' && o.state !== 'drown');   // do not share a spot with the king / another small slime
    const free = c.filter(s => mates.every(o => { const q = o.slTarget || o; return Math.abs(q.x - s.x) > 90 || Math.abs(q.y - s.y) > 50; })); if (free.length) c = free;
    const pl = c.filter(s => s.plat), fl = c.filter(s => !s.plat);
    const pool = (pl.length && (!fl.length || Math.random() < .55)) ? pl : (fl.length ? fl : c);
    return pool[rint(0, pool.length - 1)];
  },
  runnable(w, sp) {   // continuous floor between here and the target at the same height?
    const T = G.terrain, dir = sp.x >= w.x ? 1 : -1;
    for (let x = w.x; (sp.x - x) * dir > 0; x += dir * 24) { const y = T.surfaceBelow(x, Math.max(0, sp.y - 50)); if (y < 0 || Math.abs(y - sp.y) > 22) return false; }
    return true;
  },
  faceFoe(w) { const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; },
  // ---------------- 1) change position ----------------
  s_sl_move(w, S) {
    const t = S.t, k = slK(w), hk = w.minion ? .6 : 1;
    if (t === 1) {
      const sp = (S.k === 'sl_hop' && w.slGoal) || this.pick(w); w.slGoal = null; if (!sp) return true;
      S.sp = sp; S.x0 = w.x; S.y0 = w.y; w.face = sp.x >= w.x ? 1 : -1; w.slTarget = sp;
      S.mode = (S.k !== 'sl_hop' && Math.abs(sp.y - w.y) < 26 && this.runnable(w, sp)) ? 'run' : 'jump';
      SB(w, '⚠ ' + w.name + (S.mode === 'run' ? ' slides to a new spot…' : ' leaps to a new spot…'), slCol(w));
    }
    const sp = S.sp, spd = SLIME_RUN_SPEED * (w.minion ? .8 : 1);
    if (S.mode === 'run') {
      w.actF = SL.MV + (Math.floor(t / 3) % 8);
      const dir = sp.x >= w.x ? 1 : -1;
      if (Math.abs(sp.x - w.x) > spd) { w.face = dir; if (!placeOnGround(w, w.x + dir * spd)) S.stop = true; }
      else S.stop = true;
      if (S.stop || t > 240) { S.e = (S.e | 0) + 1; w.actF = SL.ID; return S.e > 8; }
      if (t % 14 === 0) { SFX(w, 'splash', w.x - dir * 60 * k, w.y - 4, .5); SH(w, 2); }
      return false;
    }
    // jump (different height / gap): crouch 16, fly 54, land 18
    const FT = 54;
    if (t === 17) Snd.file('slime_jump');
    if (t <= 16) { w.actF = SL.JP + (t < 8 ? 0 : 1); return false; }
    if (t <= 16 + FT) {
      const a = (t - 16) / FT, up = Math.max(0, S.y0 - sp.y), H = (150 + up * .35) * hk;
      w.x = S.x0 + (sp.x - S.x0) * a; w.y = S.y0 + (sp.y - S.y0) * a; w.hop = Math.sin(Math.PI * a) * H;
      w.actF = SL.JP + (a < .2 ? 2 : a < .45 ? 3 : a < .7 ? 4 : 5); w.face = sp.x >= S.x0 ? 1 : -1;
      return false;
    }
    if (t === 17 + FT) {   // landing
      w.x = sp.x; w.y = sp.y; w.hop = 0; BOSS3.landHit(w, 1.2); SH(w, 14); Snd.mp3('kslime_land', w.minion ? .55 : 1); SFX(w, 'splash', w.x, w.y - 6, 1.6); SDB(w, w.x, w.y - 4, 12, 'dirt'); ringFx(w.x, w.y - 4, slRing(w));
    }
    const l = t - (16 + FT); w.actF = SL.JP + (l < 7 ? 6 : l < 13 ? 7 : 8);
    return l > 18;
  },
  // ---------------- small slimes: what to do this turn ----------------
  // the target stands on a FLOATING platform above the slime -> the platform spot to jump to (null = no jump needed / possible)
  platFor(m, f) {
    let c = this.spots().filter(s => s.plat && Math.abs(s.x - f.x) < 110 && Math.abs(s.y - f.y) < 40); if (!c.length) return null;
    const off = c.filter(s => Math.abs(s.x - f.x) >= 30); if (off.length) c = off;   // do not land right on the player
    c.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x)); const sp = c[0];
    if (Math.abs(sp.y - m.y) < 26 && this.runnable(m, sp)) return null;               // same level and connected: just walk
    return sp;
  },
  // is the slime standing on a thin FLOATING platform (not the thick ground)?
  onPlat(m) {
    const T = G.terrain, x = Math.round(m.x); let y = Math.round(m.y) + 1;
    for (let k = 0; k < 4 && !T.solid(x, y); k++) y++;
    let th = 0; while (th < 90 && T.solid(x, y + th)) th++;
    return th > 0 && th < 70;
  },
  // the slime is on a platform and the target is on the ground below: the ground spot to jump down to (the one closest to the slime, so it drops first and walks after)
  dropFor(m, f) {
    const c = this.spots().filter(s => !s.plat && Math.abs(s.y - f.y) < 45 && Math.abs(s.x - f.x) > 40); if (!c.length) return null;
    c.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); return c[0];
  },
  minionPlan(m) {
    const f = nearestFoe(m);
    if (f && f.state === 'ground' && Math.abs(f.y - m.y) > 40) {
      const sp = this.platFor(m, f); if (sp) return { k: 'sl_hop', sp };                                        // target stands on another floating platform (above or below): jump to it
      if (f.y > m.y + 40 && this.onPlat(m)) { const gd = this.dropFor(m, f); if (gd) return { k: 'sl_hop', sp: gd }; }   // slime on a platform, target on the ground below: jump DOWN first, then walk, then hit
    }
    if (this.near(m)) return { k: 'sl_splash' };                                                                 // already close: attack
    return { k: 'sl_walk' };                                                                                      // otherwise walk forward to him
  },
  // walk forward only: toward the nearest player along the ground, stop when close (the attack follows) or at a ledge
  s_sl_walk(w, S) {
    const t = S.t, spd = SLIME_RUN_SPEED * .8, f = nearestFoe(w); if (!f) return true;
    const dir = f.x >= w.x ? 1 : -1; w.face = dir; w.actF = SL.MV + (Math.floor(t / 3) % 8);
    if (!S.stop) { if (Math.abs(f.x - w.x) > 55 && t < 150) { if (!placeOnGround(w, w.x + dir * spd)) S.stop = true; } else S.stop = true; }
    if (t % 14 === 0 && !S.stop) { SFX(w, 'splash', w.x - dir * 20, w.y - 4, .5); SH(w, 1); }
    if (S.stop) { S.e = (S.e | 0) + 1; w.actF = SL.ID; return S.e > 6; }
    return false;
  },
  // jump up to the platform the target stands on (same arc as the king's position change)
  s_sl_hop(w, S) { return this.s_sl_move(w, S); },
  // ---------------- 2a) jump smash: every player on the ground is hurt, however far ----------------
  s_sl_smash(w, S) {
    const t = S.t, ease = a => a * a * (3 - 2 * a), hk = w.minion ? .55 : 1;
    if (t === 1) { this.faceFoe(w); SB(w, '⚠ ' + w.name + ' smashes the ground! (jump to dodge)', slCol(w)); Snd.play('boom', SV(w, .5)); }
    const F = SL.SM; if (t === 15) Snd.file('slime_jump');
    if (t < 15) { w.actF = F; w.hop = 0; return false; }                                                           // prepare
    if (t < 23) { w.actF = F + 1; w.hop = ease((t - 15) / 8) * 14 * hk; return false; }                            // jump start
    if (t < 31) { w.actF = F + 2; w.hop = (14 + ease((t - 23) / 8) * 150) * hk; return false; }                    // up 1
    if (t < 39) { w.actF = F + 3; w.hop = (164 + ease((t - 31) / 8) * 100) * hk; return false; }                   // up 2
    if (t < 51) { w.actF = F + 4; w.hop = (264 + Math.sin((t - 39) / 12 * Math.PI) * 10) * hk; return false; }     // peak
    if (t < 61) {                                                                                                   // fall (fast)
      const a = (t - 51) / 10; w.actF = F + (a < .5 ? 5 : 6); w.hop = 264 * hk * (1 - a * a); return false;
    }
    if (t === 61) {                                                                                                 // IMPACT
      w.hop = 0; w.actF = F + 7; SH(w, 40); if (!Snd.file('slime_smash')) { Snd.play('boom', SV(w, 1.5)); if (!w.minion) Snd.play('boom', 1); }
      SFX(w, 'splash', w.x, w.y - 8, 2.6); SDB(w, w.x, w.y - 4, 30, 'dirt'); if (!w.minion) debris(w.x, w.y - 4, 10, 'metal');
      ringFx(w.x, w.y - 4, slRing(w)); if (!w.minion) { ringFx(w.x, w.y - 4, '#ffffff', 8); ringFx(w.x, w.y - 4, slCol(w), 16); }
      const d = this.dmg(w, SLIME_SMASH_MUL), hit = BOSS3.foes(w).filter(p => p.state === 'ground');   // on the ground / on a platform = hurt, any distance
      for (const p of hit) {
        const delay = Math.min(26, Math.round(Math.abs(p.x - w.x) / 55));   // the shockwave takes a moment to reach far players
        BOSS3.later(delay, () => {
          if (p.state === 'dead' || p.state === 'drown') return;
          hurt(p, d); if (p.state !== 'dead' && !w.minion) knockWorm(p, (p.x >= w.x ? 1 : -1) * 2.2, -4.5);   // the small slimes push nobody
          addFx('splash', p.x, p.y - 8, 1.3); ringFx(p.x, p.y - 4, slRing(w)); SH(w, 8); Snd.play('hit', SV(w, .8));
        });
      }
      SB(w, 'SMASH!' + (hit.length ? '' : '  (everybody dodged in the air)'), slCol(w)); G.firedThisTurn = true;
    }
    const l = t - 61;
    w.actF = F + (l < 6 ? 7 : l < 14 ? 8 : l < 28 ? 9 : l < 38 ? 10 : l < 48 ? 11 : l < 58 ? 12 : l < 68 ? 13 : 14);
    if (l === 8 || l === 20) SH(w, 10);
    return l > 76;
  },
  // ---------------- 2b) splash: a player came close ----------------
  s_sl_splash(w, S) {
    const t = S.t, F = SL.SP, k = slK(w);
    if (t === 1) { this.faceFoe(w); SB(w, '⚠ ' + w.name + ' splashes! (stay away)', slCol(w)); Snd.play('slash', SV(w, .7)); }
    if (t < 9) { w.actF = F; return false; }
    if (t < 17) { w.actF = F + 1; return false; }
    if (t === 17) {
      w.actF = F + 2; SH(w, 30); if (!Snd.file('slime_near')) Snd.play('boom', SV(w, 1.2)); SFX(w, 'splash', w.x, w.y - 8, 2.6); SDB(w, w.x, w.y - 4, 22, 'dirt');
      ringFx(w.x, w.y - 30 * k, slRing(w)); if (!w.minion) ringFx(w.x, w.y - 30, '#ffffff', 8);
      const d = this.dmg(w, SLIME_SPLASH_MUL), cy = w.y - 50 * (w.sc || 1) * .5, R = SLIME_SPLASH_R * k;
      const hit = BOSS3.foes(w).filter(p => Math.abs(p.x - w.x) < R && Math.abs((p.y - 30) - cy) < Math.max(150, 300 * k));
      for (const p of hit) { hurt(p, d); if (p.state !== 'dead' && !w.minion) knockWorm(p, (p.x >= w.x ? 1 : -1) * 4.5, -6); addFx('splash', p.x, p.y - 20, 1.4); }
      SB(w, 'SPLASH!' + (hit.length ? '' : '  (missed)'), slCol(w)); G.firedThisTurn = true;
    }
    w.actF = F + (t < 17 ? 1 : t < 24 ? 2 : t < 32 ? 3 : t < 40 ? 4 : t < 48 ? 5 : 6);
    return t > 58;
  },
};
;


/* ======================================================================== */
/* ===== minocentaur_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of minocentaur.js - upload this file to GitHub (online game only).
   The offline app keeps using minocentaur.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  MINOTAUR BOSSES (Temple Minotaur, Zenith Minotaur)  +  CENTAUR WARCHIEF (HEROIC third boss of Plaguewood)
//  New sprites (axe is part of the picture), no more axe / boulder throwing. Melee only.
//
//  MINOTAURS - every turn:
//    1) MOVE FIRST   - walks a few steps to a random side, or (random turns, MINO_JUMP_CHANCE) JUMPS to a completely different spot
//    2) ATTACK       - walks up to the nearest player and SLASHES him (damage to everybody in front of the axe)
//    3) every 3rd turn: instead of the slash it SMASHES THE GROUND with its axe -> a shockwave runs along the floor toward
//       the player; everybody standing on the ground in its path takes STRONG damage (jump over it)
//  CENTAUR WARCHIEF - every turn:
//    1) MOVE FIRST   - gallops a random distance to one side
//    2) ATTACK       - gallops to a random player and SLASHES him
//    3) every 3rd turn: hunts EVERY player standing on the ground one after the other, gallops to him and SMASHES him
//       with strong damage (players in the air are safe)
//  Sprite sheets (replaced): assets/adventure/boss_templemino_*.webp, boss_zenithmino_*.webp, boss_warchief_*.webp  (hold / act / death)
//    minotaur act sheet frames: 0-4 walk, 5-11 slash, 12-17 smash, 18-23 jump, 24 idle
//    centaur  act sheet frames: 0-6 run, 7-12 slash, 13-18 smash, 19 idle
//  Built on the boss3.js framework (same pattern as slimeboss.js): it wraps BOSS3.think / BOSS3.step, so ai.js / world.js / render.js are not touched.
// ============================================================================================================

// ---- TUNING ----
const MINO_JUMP_CHANCE = .4;                                   // chance per turn that the minotaur jumps to a new spot instead of walking
const MINO_SLASH_MUL = { templemino: 1, zenithmino: 1.8 };      // slash damage = boss weapon damage x this (Zenith's weapon number is lower because it used to throw two axes)
const MINO_WAVE_MUL = { templemino: 1.5, zenithmino: 2.6 };     // ground-smash shockwave damage (strong)
const MINO_SC = 3.3;                                           // on-screen size of the minotaurs
const MINO_WALK = 5.5, MINO_STEP_MIN = 110, MINO_STEP_MAX = 250, MINO_REACH_STOP = 150, MINO_HIT_FRONT = 250, MINO_HIT_BACK = 40;
const CEN_RUN = 15, CEN_STEP_MIN = 200, CEN_STEP_MAX = 420, CEN_REACH_STOP = 175, CEN_HIT_FRONT = 290, CEN_HIT_BACK = 60;
const CEN_SLASH_MUL = 1, CEN_SMASH_MUL = 2.2;                  // centaur: slash = weapon damage x 1, ground-player smash = x 2.2 (strong)

const MN = { WALK: 0, SLASH: 4, SMASH: 11, JUMP: 17, IDLE: 23 };   // minotaur act-sheet frame map (0-3 walk, 4-10 slash, 11-16 smash, 17-22 jump, 23-26 idle)
const CN = { RUN: 0, SLASH: 7, SMASH: 13, IDLE: 19 };               // centaur act-sheet frame map (0-6 run, 7-12 slash, 13-18 smash, 19-22 idle)
const MN_WALK_N = 4, MN_IDLE_N = 4, CN_IDLE_N = 4;
// ---- leap / follow tuning (player on a floating platform -> the minotaur JUMPS to him; minotaur on a platform and player below -> it walks (boss: RUNS) to the edge and jumps down) ----
const LEAP_DY = 55;                      // height difference (px) that makes the minotaur leap instead of walking
const BOSS_RUN_MUL = 2.2;                // boss run speed = MINO_WALK x this when it runs to the edge of its platform (no run sprite: walk frames played faster)
const MINI_SC = 1.15;                    // on-screen size of the small minotaurs (was .95)
const MC_ANCH = Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] }));

(function () {
  // the swung axe is in the picture: the boss weapons carry a blank "held" picture so no second axe / boulder is drawn
  ['C05_Temple_Axe', 'C07_Zenith_Axe', 'C11_Warchief_Rock'].forEach(id => { const wd = WEAPONS.find(x => x.id === id); if (wd) wd.art = 'M0_Blank'; });

  ADV_MAPS.forEach(M => {
    const b = M.boss2;
    if (b && (b.bossId === 'boss_templemino' || b.bossId === 'boss_zenithmino')) { b.b3 = 'mino'; b.sc = MINO_SC; b.anchors = MC_ANCH; }
    if (M.boss3 && M.boss3.bossId === 'boss_warchief') M.boss3.anchors = MC_ANCH;
  });
  B3_BY_KIND.mino = { kind: 'mino', key: 'minotaur', name: 'Minotaur', wide: 1 };

  // hit shapes / body centre that match the new pictures
  const _bs = bodyShapes; bodyShapes = w => {
    const k = w.rob && w.rob.b3;
    if (k === 'mino' || k === 'centaur') {
      const sc = w.sc || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0), f = w.face || 1;
      if (k === 'mino') return [[w.x, fy - 28 * sc, 24 * sc, 29 * sc], [w.x + f * 8 * sc, fy - 48 * sc, 16 * sc, 14 * sc]];
      return [[w.x - f * 4 * sc, fy - 24 * sc, 34 * sc, 24 * sc], [w.x + f * 12 * sc, fy - 52 * sc, 16 * sc, 20 * sc]];
    }
    return _bs(w);
  };
  const _bc = bodyCenter; bodyCenter = w => {
    const k = w.rob && w.rob.b3, sc = w.sc || 1;
    if (k === 'mino') return [w.x, w.y - (w.hop || 0) - 28 * sc];
    if (k === 'centaur') return [w.x, w.y - (w.hop || 0) - 30 * sc];
    return _bc(w);
  };

  // ---- hook the boss3 framework ----
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    const k = w.rob.b3; if (k !== 'mino' && k !== 'centaur') return _think.call(this, w, ai);
    if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; return this.start(w, ai, 'mc_move'); }                                         // 1) move first
    if (!ai.b3done) { ai.b3done = true; return this.start(w, ai, ai.bspecial ? 'mc_special' : 'mc_slash'); }                          // 2) slash, or every 3rd turn the big smash
    return false;
  };
  // ---- small minotaurs (boss minions): new look + idle / walk / jump / slash animation + leap to players on other levels ----
  ['templemino', 'zenithmino'].forEach(k => { const c = CMINIONS[k]; if (c) { c.act = 'adventure/minion_' + k + '_act.webp'; c.sc = MINI_SC; } });
  const _fm = fireMelee; fireMelee = function (w, wd) { if (MC.isMinoAny(w)) w.slashT0 = G.frame; return _fm.apply(this, arguments); };
  const _ss = AI.swarmStep;
  AI.swarmStep = function (m) {
    if (!MC.isMinoAny(m) || m.ghost) return _ss.call(this, m);
    if (m.lp) { if (MC.leapStep(m, m.lp, false)) { m.lp = null; m.scanT = 0; m.mt = 0; m.jx = null; } return; }   // in the middle of a leap
    if (m.state !== 'ground' || m.frozen > 0) return _ss.call(this, m);
    const foes = aliveWorms().filter(e => e.team !== m.team); if (!foes.length) return _ss.call(this, m);
    foes.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); const tg = foes[0], dir = tg.x >= m.x ? 1 : -1;
    const need = m.leapRound === G.round ? null : MC.leapNeeded(m, tg);
    if (need === 'up') { m.leapRound = G.round; if (MC.leapStart(m, m, tg, false) && m.lp) return; }
    else if (need === 'down') {   // walk to the edge of the platform, then jump down next to the player
      m.face = dir; m.et = (m.et | 0) + 1;
      if (Math.abs(tg.x - m.x) < 40 || !MC.groundAhead(m, dir) || m.et > 260 || (m.mstuck | 0) > 8) { m.leapRound = G.round; m.et = 0; if (MC.leapStart(m, m, tg, false) && m.lp) return; return _ss.call(this, m); }
      const x0 = m.x; walkWorm(m, dir); if (Math.abs(m.x - x0) < .01) m.mstuck = (m.mstuck | 0) + 1; else m.mstuck = 0; return;
    }
    return _ss.call(this, m);
  };
  // ---- drawing: idle loop for bosses + minotaurs, walk / jump / slash frames for the small minotaurs (act sheet frames are set only for the draw, then restored) ----
  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    const R = w.rob; if (!R || !R.act || w.state === 'dead' || w.state === 'drown' || !(R.b3 === 'mino' || R.b3 === 'centaur' || MC.isMinoAny(w))) return _dw(ctx, w, isActive, t);
    const keep = w.actF; let f = keep;
    if (f == null) {
      if (w.minion) {   // small minotaur
        const J = MN.JUMP, tt = G.frame - (w.slashT0 == null ? -999 : w.slashT0);
        if (w.state === 'air') { f = w.vy < -2 ? J + 2 : w.vy < 2 ? J + 3 : J + 4; w._air = G.frame; }
        else if (tt >= 0 && tt < 30) f = MN.SLASH + (tt < 4 ? 3 : tt < 10 ? 4 : tt < 20 ? 5 : 6);
        else if (!w.done && w.mt > 0 && w.mt <= 12 && G.swarm) f = MN.SLASH + (w.mt < 5 ? 0 : w.mt < 9 ? 1 : 2);
        else if (w._air != null && G.frame - w._air < 9) f = MN.JUMP + 5;
        else if (w.walking > 0 && !(w.frozen > 0)) f = MN.WALK + (Math.floor(G.frame / 5) % MN_WALK_N);
        else f = MC.idleF(w);
      } else if (w.state === 'ground' && !(w.frozen > 0)) f = MC.idleF(w);   // boss standing still: idle loop
    }
    w.actF = f; try { return _dw(ctx, w, isActive, t); } finally { w.actF = keep; }
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('mc_') !== 0) return _step.call(this, w, ai);
    S.t++; const fin = MC['s_' + S.k](w, S); if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0; w.hover = false;
    if (S.k === 'mc_move') { ai.st = 'think'; ai.t = 10; } else this.endTurn(w, ai);
  };
})();

const MC = {
  // ---------- NEW: idle loop, leap up to a platform / run to the edge and jump down ----------
  isMinoAny(w) { return !!(w && w.rob && (w.rob.b3 === 'mino' || (w.minion && /^minion_(temple|zenith)mino$/.test(w.rob.id || '')))); },
  idleF(w) { const t = Math.floor(((G.frame | 0) + (w.idx | 0) * 7) / 8); return w.rob.b3 === 'centaur' ? CN.IDLE + t % CN_IDLE_N : MN.IDLE + t % MN_IDLE_N; },
  leapNeeded(w, tg) { if (!tg || tg.state !== 'ground') return null; const dy = tg.y - w.y; return dy < -LEAP_DY ? 'up' : dy > LEAP_DY ? 'down' : null; },
  groundAhead(w, dir) { const T = G.terrain, sc = w.sc || 1, x = w.x + dir * (11 * sc + 8); for (let k = 2; k <= 46; k += 4) if (T.solid(x, w.y + k)) return true; return false; },
  landSpot(w, tg, stop) {   // a free standing spot next to the target, on HIS level (his side first, then the other side, then closer and closer)
    const T = G.terrain, sc = w.sc || 1, side0 = w.x <= tg.x ? -1 : 1;
    for (const f of [1, .65, .35, 0]) for (const side of [side0, -side0]) {
      const x = clamp(tg.x + side * stop * f, edgeLo(100), edgeHi(100)), y = T.surfaceBelow(x, Math.max(0, tg.y - 90)); if (y < 0 || Math.abs(y - tg.y) > 42 || y > WATER_Y - 60) continue;
      if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue; return { x, y: y - 1 };   // must stand fully on the floor (not hanging over an edge)
    }
    return null;
  },
  leapStart(w, S, tg, big) {   // true = leap started (S.lp holds it)
    const sp = this.landSpot(w, tg, big ? MINO_REACH_STOP : 46); if (!sp) return false;
    const dist = Math.abs(sp.x - w.x);
    S.lp = { sp, t: 0, x0: w.x, y0: w.y, hov0: !!w.hover, c: big ? 14 : 7, k: big ? 6 : 3, ft: Math.round(big ? clamp(38 + dist / 18, 38, 74) : clamp(26 + dist / 22, 26, 50)), ld: big ? 22 : 12, apex: big ? 170 : 62 };
    w.face = sp.x >= w.x ? 1 : -1; w.hover = true; if (big) { showBanner('⚠ ' + w.name + ' leaps to ' + tg.name + '!', '#c9a8ff'); Snd.play('boom', .5); } return true;
  },
  leapStep(w, L, big) {   // crouch -> take off -> flight (arc) -> landing. true = finished
    L.t++; const t = L.t, sp = L.sp, J = MN.JUMP, T0 = L.c + L.k, FT = L.ft;
    if (t <= L.c) { w.actF = J; return false; }
    if (t <= T0) { w.actF = J + 1; return false; }
    if (t <= T0 + FT) {
      const a = (t - T0) / FT, e = a * a * (3 - 2 * a), up = Math.max(0, L.y0 - sp.y);
      w.x = L.x0 + (sp.x - L.x0) * e; w.y = L.y0 + (sp.y - L.y0) * e; w.hop = Math.sin(Math.PI * a) * (L.apex + up * (big ? .4 : .3));
      w.actF = J + (a < .25 ? 2 : a < .6 ? 3 : 4); w.face = sp.x >= L.x0 ? 1 : -1; return false;
    }
    if (t === T0 + FT + 1) { w.x = sp.x; w.y = sp.y; w.hop = 0; w.hover = L.hov0; w.vx = w.vy = 0; w.state = 'ground'; if (big) BOSS3.landHit(w, 1.2); shake(big ? 20 : 6); Snd.mp3('mk_land', big ? 1 : .6); debris(w.x, w.y - 4, big ? 16 : 7, 'dirt'); if (big) { ringFx(w.x, w.y - 4, '#ffcf8a'); addFx('explosion_small', w.x, w.y - 8, 1.4); } }
    const l = t - (T0 + FT); w.actF = l < L.ld * .55 ? J + 5 : J; w.hop = 0; if (l > L.ld) { w.actF = null; return true; } return false;
  },
  key(w) { return String(w.rob.id || '').replace('boss_', ''); },
  isMino(w) { return w.rob.b3 === 'mino'; },
  face(w, t) { if (t) w.face = t.x >= w.x ? 1 : -1; },
  foes(w) { return BOSS3.foes(w); },
  // one walking / galloping step toward tx: 'go' | 'done' | 'blocked'
  walk(w, S, tx, sp) {
    const d = tx - w.x; if (Math.abs(d) <= sp + .5) return 'done';
    const dir = d > 0 ? 1 : -1; w.face = dir; const x0 = w.x;
    if (w.rob.b3 === 'centaur' && G.frame - (w.cnRunT == null ? -999 : w.cnRunT) >= 56) { w.cnRunT = G.frame; Snd.mp3('cen_run'); }   // SOUND: hooves while the Centaur Warchief gallops
    if (!placeOnGround(w, w.x + dir * sp) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) return 'blocked'; } else S.stuck = 0;
    return 'go';
  },
  // ---------------- 1) move first ----------------
  s_mc_move(w, S) {
    const t = S.t, mino = this.isMino(w), sc = w.sc || 1;
    if (t === 1) {
      S.stuck = 0; S.mode = 'walk'; S.pause = 0;
      if (mino && Math.random() < MINO_JUMP_CHANCE) { const sp = this.pickJump(w); if (sp) { S.mode = 'jump'; S.sp = sp; S.x0 = w.x; S.y0 = w.y; w.face = sp.x >= w.x ? 1 : -1; w.hover = true; showBanner('⚠ ' + w.name + ' leaps to a new spot!', '#c9a8ff'); Snd.play('boom', .5); } }
      if (S.mode === 'walk') {
        let dir = Math.random() < .5 ? -1 : 1; if (AI.edgeNear(w, dir)) dir = -dir; if (AI.edgeNear(w, dir)) return true;   // never walk toward a drop
        const d = mino ? rnd(MINO_STEP_MIN, MINO_STEP_MAX) : rnd(CEN_STEP_MIN, CEN_STEP_MAX); S.tx = clamp(w.x + dir * d, 150, WORLD_W - 150); w.face = dir;
      }
    }
    if (S.mode === 'jump') return this.jump(w, S);
    if (S.pause) { w.actF = this.idleF(w); return ++S.pause > 8; }
    const r = this.walk(w, S, S.tx, mino ? MINO_WALK : CEN_RUN * .8);
    if (mino) { w.actF = MN.WALK + (Math.floor(t / 5) % MN_WALK_N); if (t % 18 === 0) shake(2); }
    else { w.actF = CN.RUN + (Math.floor(t / 3) % 7); if (t % 4 === 0) { addFx('smoke', w.x - w.face * 60, w.y - 6, .9); } if (t % 12 === 0) shake(3); }
    if (r !== 'go' || t > 170) S.pause = 1;
    return false;
  },
  pickJump(w) {   // a landing spot far from here, on solid flat-ish floor, not on top of a player
    const T = G.terrain, sc = w.sc || 1, foes = this.foes(w);
    for (let i = 0; i < 40; i++) {
      const x = rnd(260, WORLD_W - 260); if (Math.abs(x - w.x) < 320) continue;
      const y = T.surfaceBelow(x, Math.max(0, w.y - 260)); if (y < 0 || y > WATER_Y - 70 || Math.abs(y - w.y) > 190) continue;
      if (blocked(x, y - 2, sc) || !onGround(x, y, sc)) continue;
      if (foes.some(p => Math.abs(p.x - x) < 130)) continue;
      return { x, y: y - 1 };
    }
    return null;
  },
  jump(w, S) {   // crouch 14, take off 6, flight 50, landing 22
    const t = S.t, sp = S.sp, FT = 50, J = MN.JUMP;
    if (t <= 14) { w.actF = J; return false; }
    if (t <= 20) { w.actF = J + 1; return false; }
    if (t <= 20 + FT) {
      const a = (t - 20) / FT, e = a * a * (3 - 2 * a), up = Math.max(0, S.y0 - sp.y);
      w.x = S.x0 + (sp.x - S.x0) * e; w.y = S.y0 + (sp.y - S.y0) * e; w.hop = Math.sin(Math.PI * a) * (170 + up * .4);
      w.actF = J + (a < .25 ? 2 : a < .6 ? 3 : 4); w.face = sp.x >= S.x0 ? 1 : -1; return false;
    }
    if (t === 21 + FT) { w.x = sp.x; w.y = sp.y; w.hop = 0; w.hover = false; BOSS3.landHit(w, 1.2); shake(20); Snd.mp3('mk_land'); debris(w.x, w.y - 4, 16, 'dirt'); ringFx(w.x, w.y - 4, '#ffcf8a'); addFx('explosion_small', w.x, w.y - 8, 1.4); }
    const l = t - (20 + FT); w.actF = l < 12 ? J + 5 : J; w.hop = 0; return l > 22;
  },
  // ---------------- 2) walk up to a player and slash ----------------
  s_mc_slash(w, S) {
    const mino = this.isMino(w), t = S.t;
    if (t === 1) {
      const fs = this.foes(w); if (!fs.length) return true;
      S.tg = mino ? fs.slice().sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0] : fs[rint(0, fs.length - 1)];
      S.stuck = 0; S.ph = 'go'; S.u = 0; this.face(w, S.tg);
      showBanner('⚠ ' + w.name + ' goes for ' + S.tg.name + '!', mino ? '#c9a8ff' : '#ffb347'); Snd.play(mino ? 'slash' : 'boom', .5);
    }
    const tg = S.tg;
    if (mino && S.ph === 'go' && !S.leaped && tg && tg.state === 'ground') {   // player on another level -> leap up to him / run to the edge and jump down
      const need = this.leapNeeded(w, tg);
      if (need === 'up') { S.leaped = true; if (this.leapStart(w, S, tg, true)) S.ph = 'leap'; }
      else if (need === 'down') { S.leaped = true; S.ph = 'edge'; S.stuck = 0; S.et = 0; showBanner('⚠ ' + w.name + ' charges to the edge…', '#c9a8ff'); }
    }
    if (S.ph === 'edge') {   // minotaur on a platform, player below: RUN to the edge, then jump down next to him
      if (!tg || tg.state === 'dead' || tg.state === 'drown') return true;
      const dir = tg.x >= w.x ? 1 : -1; w.face = dir; S.et++;
      const r = this.walk(w, S, tg.x, MINO_WALK * BOSS_RUN_MUL), cnt = Math.abs(tg.x - w.x) < 60 || !this.groundAhead(w, dir);
      w.actF = MN.WALK + (Math.floor(S.et / 2) % MN_WALK_N); if (S.et % 9 === 0) shake(3);
      if (cnt || r !== 'go' || S.et > 240) { if (this.leapStart(w, S, tg, true)) S.ph = 'leap'; else { S.ph = 'go'; S.t0 = t; } }
      return false;
    }
    if (S.ph === 'leap') { if (this.leapStep(w, S.lp, true)) { S.lp = null; S.ph = 'go'; S.t0 = t; this.face(w, tg); } return false; }
    if (S.ph === 'go') {
      if (!tg || tg.state === 'dead' || tg.state === 'drown') return true;
      const stop = mino ? MINO_REACH_STOP : CEN_REACH_STOP, sp = mino ? MINO_WALK * 1.3 : CEN_RUN;
      const goal = tg.x - Math.sign(tg.x - w.x || 1) * stop, close = Math.abs(tg.x - w.x) <= stop + 6;
      const r = close ? 'done' : this.walk(w, S, goal, sp);
      if (mino) { w.actF = MN.WALK + (Math.floor(t / 4) % MN_WALK_N); if (t % 14 === 0) shake(2); }
      else { w.actF = CN.RUN + (Math.floor(t / 2) % 7); if (t % 3 === 0) addFx('smoke', w.x - w.face * 60, w.y - 6, .9); if (t % 10 === 0) shake(4); }
      this.face(w, tg);
      if (r !== 'go' || t - (S.t0 || 0) > 300) { S.ph = 'slash'; S.u = 0; }
      return false;
    }
    S.u++; const u = S.u; this.face(w, S.tg && S.tg.state !== 'dead' ? S.tg : null);
    const F = mino ? MN.SLASH : CN.SLASH, imp = mino ? 25 : 16;
    if (mino) w.actF = F + (u < 10 ? 0 : u < 20 ? 1 : u < 25 ? 2 : u < 30 ? 3 : u < 36 ? 4 : u < 44 ? 5 : 6);
    else w.actF = F + (u < 8 ? 0 : u < 16 ? 1 : u < 20 ? 2 : u < 25 ? 3 : u < 31 ? 4 : 5);
    if (u === imp) {
      const dmg = BOSS3.dmg(w, mino ? (MINO_SLASH_MUL[this.key(w)] || 1) : CEN_SLASH_MUL), fr = mino ? MINO_HIT_FRONT : CEN_HIT_FRONT, bk = mino ? MINO_HIT_BACK : CEN_HIT_BACK;
      let n = 0; Snd.play(mino ? 'mp3_mino_attack' : 'mp3_cen_attack'); shake(10);
      for (const p of this.foes(w)) {
        const dx = (p.x - w.x) * w.face; if (dx < -bk || dx > fr || Math.abs(p.y - w.y) > 170) continue;
        n++; hurt(p, dmg); if (p.state !== 'dead') knockWorm(p, w.face * 4.5, -3.5);
        addFx(mino ? 'slash_cyan' : 'b3_slash', p.x - w.face * 10, p.y - 50, 1.2, { flip: w.face < 0 }); addFx('spark_hit', p.x, p.y - 40, 1.2);
      }
      if (!n) addPop(w.x + w.face * 120, w.y - 120, 'miss', '#cdd', 16);
    }
    return u > (mino ? 56 : 46);
  },
  // ---------------- 3) every 3rd turn ----------------
  s_mc_special(w, S) { return this.isMino(w) ? this.mino_smash(w, S) : this.cent_smash(w, S); },
  mino_smash(w, S) {   // smashes the ground: a shockwave runs toward the nearest player (strong damage to everyone on the ground in its path)
    const t = S.t, sc = w.sc || 1;
    if (t === 1) { this.face(w, nearestFoe(w)); showBanner('⚠ ' + w.name + ' raises his axe…  SHOCKWAVE! (jump over it)', '#ffb347'); Snd.play('boom', .6); }
    const F = MN.SMASH; w.actF = F + (t < 14 ? 0 : t < 26 ? 1 : t < 32 ? 2 : t < 38 ? 3 : t < 46 ? 4 : 5);
    if (t === 26) {
      shake(34); Snd.play('mp3_mino_smash'); const fx = w.x + w.face * 70 * sc / 2;
      addFx('explosion_big', fx, w.y - 6, 1.7 * sc / 2); debris(w.x, w.y - 4, 28, 'dirt'); debris(fx, w.y - 4, 18, 'dirt'); ringFx(fx, w.y - 4, '#ffcf8a'); ringFx(fx, w.y - 4, '#fff2cf', 8);
      G.terrain.carve(fx + w.face * 30, w.y + 6, 36);
      spawnWave(w, w.x, w.face, BOSS3.dmg(w, MINO_WAVE_MUL[this.key(w)] || 1.5));
      showBanner('SHOCKWAVE! (jump over it)', '#ffb347');
    }
    return t > 58;
  },
  cent_smash(w, S) {   // gallops to every player standing on the ground (one after the other) and smashes him
    const t = S.t, sc = w.sc || 1;
    if (t === 1) {
      S.list = this.foes(w).filter(p => p.state === 'ground').sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)).slice(0, 4); S.i = 0; S.ph = 'go'; S.pt = 0; S.stuck = 0;
      showBanner('⚠ ' + w.name + ' hunts the players on the ground!  (stay in the air)', '#ffb347'); Snd.play('boom', .6);
      if (!S.list.length) { showBanner(w.name + ' finds nobody on the ground', '#ffb347'); return true; }
    }
    const p = S.list[S.i]; if (!p) return true; S.pt++;
    if (!p || p.state === 'dead' || p.state === 'drown') { S.i++; S.ph = 'go'; S.pt = 0; S.stuck = 0; return S.i >= S.list.length; }
    this.face(w, p);
    if (S.ph === 'go') {
      const close = Math.abs(p.x - w.x) <= CEN_REACH_STOP + 6; const r = close ? 'done' : this.walk(w, S, p.x - Math.sign(p.x - w.x || 1) * CEN_REACH_STOP, CEN_RUN * 1.1);
      w.actF = CN.RUN + (Math.floor(S.pt / 2) % 7); if (S.pt % 3 === 0) addFx('smoke', w.x - w.face * 60, w.y - 6, .9); if (S.pt % 10 === 0) shake(4);
      if (r !== 'go' || S.pt > 150) { S.ph = 'smash'; S.pt = 0; }
      return false;
    }
    const u = S.pt, F = CN.SMASH; w.actF = F + (u < 10 ? 0 : u < 20 ? 1 : u < 27 ? 2 : u < 33 ? 3 : u < 40 ? 4 : 5);
    if (u === 20) {
      shake(36); Snd.play('mp3_cen_smash'); const fx = w.x + w.face * 80 * sc / 2;
      addFx('explosion_big', fx, w.y - 6, 1.6 * sc / 2); addFx('b3_rock_hit', fx, w.y - 20, 2); debris(fx, w.y - 4, 26, 'dirt'); ringFx(fx, w.y - 4, '#ffcf8a'); ringFx(fx, w.y - 4, '#fff2cf', 8);
      const d = BOSS3.dmg(w, CEN_SMASH_MUL);
      for (const q of this.foes(w)) {   // the target, and anybody standing next to him
        if (q !== p && (Math.abs(q.x - p.x) > 140 || q.state !== 'ground')) continue; if (Math.abs(q.x - w.x) > CEN_HIT_FRONT + 40) continue;
        hurt(q, d); if (q.state !== 'dead') knockWorm(q, w.face * 2.5, -5.5); addFx('spark_hit', q.x, q.y - 40, 1.3); G.terrain.carve(q.x, q.y + 6, 34);
      }
      showBanner('SMASH!', '#ff8a4a');
    }
    if (u > 46) { S.i++; S.ph = 'go'; S.pt = 0; S.stuck = 0; return S.i >= S.list.length; }
    return false;
  },
};
;


/* ======================================================================== */
/* ===== orcboss_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of orcboss.js - upload this file to GitHub (online game only).
   The offline app keeps using orcboss.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  ORC BOSS (Gutrot the Wild Orc, Orc Pit)  +  ORC WHELPS (his small orcs)  -  new sprites from orc_action.png
//  Boss: breathing idle loop, run frames while he walks, "throwing spear" frames when he aims / throws (the flying spear is the
//        picture assets/proj/C01_Gutrot_Spear_proj.png), roar frames for his every-3rd-turn ROAR, new death.
//  Whelps: same sprite (red-brown skin), idle / run / swing frames.
//  Act sheet frames:  0-4 run | 5-8 throw (5 = spear cocked while aiming, 6 = wind-up, 7 = release, 8 = follow-through) | 9-12 roar | 13-16 idle (loop)
//  Same pattern as minocentaur.js: the act frame is chosen only while drawing, nothing else in the game is touched.
// ============================================================================================================
const OR = { RUN: 0, THROW: 5, ROAR: 9, IDLE: 13 };
const OR_GRIP = [400, 187];     // where the spear leaves his hand (512px sprite space; x is mirrored with his facing)
const OR_WHELP_SC = 1.0;        // on-screen size of the small orcs

(function () {
  // the spear is part of the picture now: no second held spear is drawn, the shot starts at his throwing hand
  const wd = WEAPONS.find(x => x.id === 'C01_Gutrot_Spear'); if (wd) wd.art = 'M0_Blank';
  if (typeof SIG_WMETA !== 'undefined' && SIG_WMETA['C01_Gutrot_Spear']) SIG_WMETA['C01_Gutrot_Spear'] = Object.assign({}, SIG_WMETA['C01_Gutrot_Spear'], { muzzle: [170, 128] });
  const GR = () => Array.from({ length: 12 }, () => ({ n: OR_GRIP.slice(), f: OR_GRIP.slice() }));
  ADV_MAPS.forEach(M => { const b = M.boss2; if (b && b.bossId === 'boss_gutrot') b.anchors = GR(); });
  if (typeof CMINIONS !== 'undefined' && CMINIONS.gutrot) { const c = CMINIONS.gutrot; c.act = 'adventure/minion_gutrot_act.webp'; c.sc = OR_WHELP_SC; c.anchors = GR(); }

  const isBossO = w => !!(w && w.rob && w.rob.id === 'boss_gutrot'), isWhelp = w => !!(w && w.minion && w.rob && w.rob.id === 'minion_gutrot');
  const IDLE_SEQ = [0, 1, 2, 3, 2, 1];   // ping-pong so the breathing loops smoothly
const idleF = w => OR.IDLE;   // ONE fixed idle picture: the 4 idle sprite frames sit 1-2px apart, which is x2.7 on screen = visible shaking when they switch. The life comes from the smooth sway below.

  // hit shapes / body centre that match the new picture
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isBossO(w)) return _bs(w);
    const sc = w.sc || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0), f = w.face || 1;
    return [[w.x, fy - 30 * sc, 17 * sc, 27 * sc], [w.x + f * 4 * sc, fy - 54 * sc, 13 * sc, 12 * sc]];
  };
  const _bc = bodyCenter; bodyCenter = w => isBossO(w) ? [w.x, w.y - (w.hop || 0) - (w.flyOff || 0) - 30 * (w.sc || 1)] : _bc(w);

  // remember when the spear was thrown / the whelp swung (drives the throw / swing frames)
  const _ls = launchShot; launchShot = function (w) { if (isBossO(w)) w.throwT0 = G.frame; return _ls.apply(this, arguments); };
  const _fm = fireMelee; fireMelee = function (w, wd) { if (isWhelp(w)) { w.oSwing = G.frame; if (wd && Snd.has('orc_axe')) wd = Object.assign({}, wd, { snd: 'mp3_orc_axe' }); } return _fm.call(this, w, wd); };

  // Gutrot's idle: NO growing / shrinking (breathing removed on request). The 4 idle sprite frames only differ by ~2px, so he looked frozen -
  // instead he gets a slow weight-shift (a small lean left / right around his feet, size never changes) and the frames loop a bit faster.
  const _bi = bossIdleXf; bossIdleXf = function (w) {
    if (isBossO(w) && w._orcIdle && w.state === 'ground' && !(w.frozen > 0)) { const t = (G.frame || 0) + (w.idx || 0) * 37; return { sx: 1, sy: 1, rot: .024 * Math.sin(t / 26) }; }   // one slow sine = smooth, no shaking
    if (isWhelp(w) && w._orcIdle && w.state === 'ground' && !(w.frozen > 0)) { const t = (G.frame || 0) + (w.idx || 0) * 53; return { sx: 1, sy: 1, rot: .02 * Math.sin(t / 24) }; }
    return _bi(w);
  };
  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    const R = w.rob, boss = isBossO(w), whelp = isWhelp(w);
    if (!(boss || whelp) || !R.act || w.state === 'dead' || w.state === 'drown') return _dw(ctx, w, isActive, t);
    const keep = w.actF; let f = keep; w._orcIdle = false;
    if (boss) {
      const tt = G.frame - (w.throwT0 == null ? -9999 : w.throwT0);
      if (keep != null) { const s = w.spT | 0; f = OR.ROAR + (s < 12 ? 0 : s < 24 ? 1 : s < 40 ? 2 : 3); }          // special move = ROAR (mouth opens when the shock hits)
      else if (w.state === 'air') f = OR.RUN + 2;
      else if (tt >= 0 && tt < 26) f = OR.THROW + (tt < 10 ? 2 : 3);                                                  // the throw: release, follow-through
      else if (w.walking > 0 && !(w.frozen > 0)) f = OR.RUN + (Math.floor(G.frame / 4) % 5);                          // walking = running frames
      else if (isActive && G.activeWorm === w && (G.phase === 'aim' || G.phase === 'shooting') && !(w.frozen > 0)) f = OR.THROW;   // spear cocked while aiming / charging
      else { f = idleF(w); w._orcIdle = true; }                                                                        // breathing idle
    } else {
      const tt = G.frame - (w.oSwing == null ? -9999 : w.oSwing);
      if (w.state === 'air') f = OR.RUN + 2;
      else if (tt >= 0 && tt < 24) f = OR.THROW + (tt < 8 ? 2 : 3);
      else if (w.oAim && !(w.frozen > 0)) f = OR.THROW;                                                              // spear cocked while it aims
      else if (w.walking > 0 && !(w.frozen > 0)) f = OR.RUN + (Math.floor(G.frame / 4) % 5);
      else { f = idleF(w); w._orcIdle = true; }
    }
    w.actF = f; try { return _dw(ctx, w, isActive, t); } finally { w.actF = keep; }
  };
  // ======================================================================================================
  //  ORC WHELP SPEAR THROW  (the small orcs now throw Gutrot's spear instead of only smashing)
  //  Every whelp turn:  1) the nearest player is on the ground (not high above) -> OLD behaviour: walk to him and smash with the fists.
  //  2) he stands on a high / floating platform (cannot be smashed): it looks for a place to throw from: its own spot first, else the whelp WALKS along the ground to the nearest
  //  spot where the spear arc really reaches him (checked with the exact projectile physics, terrain included), cocks the spear, throws, done.
  //  3) nowhere to throw from = the old walk + jump logic (ai.js swarmStep) toward the player, re-checking for a throw every few frames.
  //  Tune:  OR_WS_SS = spear size on screen, OR_WS_DMG / OR_WS_BLAST = damage / blast, OR_WS_REACH = how far (px) a whelp will walk to find a throwing spot.
  // ======================================================================================================
  const OR_WS_SS = 0.5, OR_WS_DMG = 20, OR_WS_BLAST = 32, OR_WS_REACH = 130, OR_WS_AIM = 22, OR_WS_AFTER = 36;
  const OR_SPEAR = { spr: 'cimg:proj/C01_Gutrot_Spear_proj.png', ss: OR_WS_SS, speed: 12, g: .09, wind: 0, glow: null, add: false, dmg: OR_WS_DMG, blast: OR_WS_BLAST, hit: 'explosion_small', hs: .7, snd: 'mp3_orc_spear', hitSnd: 'orc_spear_hit', knock: 5, trail: false, life: 900 };
  if (typeof CMINIONS !== 'undefined' && CMINIONS.gutrot) { const c = CMINIONS.gutrot; c.mw = Object.assign({}, c.mw, { name: 'Spear Throw', desc: 'Throws a spear (fists up close)', spear: true }); }
  const OR_SPEEDS = [8, 10.5, 13, 15.5, 17];

  // the foes' hit ellipses, read once per planning (they do not move while the whelps act)
  const orFoes = m => aliveWorms().filter(e => e.team !== m.team && !bossAlly(m, e)).map(t => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const sh = bodyShapes(t).map(([cx, cy, rx, ry]) => { rx += 3; ry += 3; x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx); y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry); return [cx, cy, rx, ry]; });
    return { t, sh, x0, x1, y0, y1, c: bodyCenter(t) };
  });
  // fly the spear exactly like updateProj does (gravity .09, no wind) from (x,y); true = it touches a foe (or lands within a blast of him) before it touches terrain
  function orFly(x, y, vx, vy, F, tgt) {
    const T = G.terrain, g = OR_SPEAR.g, xmin = -150 - sideExt(), xmax = WORLD_W + 150 + sideExt();
    for (let i = 0; i < 520; i++) {
      vy += g; const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) / 3)), sx = vx / n, sy = vy / n;
      for (let k = 0; k < n; k++) {
        x += sx; y += sy;
        if (T.solid(x, y)) return i > 6 && Math.hypot(x - tgt.c[0], y - tgt.c[1]) < OR_WS_BLAST * .55;
        for (const e of F) { if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1) continue; for (const c of e.sh) { const dx = (x - c[0]) / c[2], dy = (y - c[1]) / c[3]; if (dx * dx + dy * dy <= 1) return true; } }
        if (y > WATER_Y || x < xmin || x > xmax) return false;
      }
    }
    return false;
  }
  // best throw from a grip point (gx,gy) toward foe `tgt` while facing f: exact ballistic angles for a few speeds, each one verified by flying it. Returns {vx,vy,sp,ang} or null
  function orSolve(gx, gy, f, tgt, F) {
    const [tx, ty] = tgt.c, dx = (tx - gx) * f, dy = gy - ty;   // dx: distance in front of him, dy: how far the target is ABOVE the hand
    if (dx < 28) return null;
    const g = OR_SPEAR.g, out = [];
    for (const sp of OR_SPEEDS) {
      const a = g * dx * dx / (2 * sp * sp), disc = dx * dx - 4 * a * (a + dy); if (disc < 0) continue;
      for (const u of [(dx - Math.sqrt(disc)) / (2 * a), (dx + Math.sqrt(disc)) / (2 * a)]) {   // low arc, then high lob
        const th = Math.atan(u);
        for (const off of [0, .018, -.018, .035, -.035]) { const t2 = th + off, vx = f * Math.cos(t2) * sp, vy = -Math.sin(t2) * sp; if (orFly(gx + f * 6, gy, vx, vy, F, tgt)) { out.push({ vx, vy, sp, ang: t2, lob: u === (dx + Math.sqrt(disc)) / (2 * a) }); break; } }
      }
    }
    if (!out.length) return null;
    out.sort((p, q) => (p.lob - q.lob) || (p.sp - q.sp));   // prefer a flat throw (low arc), then the gentlest one
    return out[0];
  }
  // plan: where to stand + whom to throw at. Returns {x, y, steps, dir, tgt} (steps = 0: throw from here) or null
  function orPlan(m, goal) {   // goal = the player this whelp is after (the nearest one); only HE is a throw target, the others just count as hits on the way
    const F = orFoes(m); if (!F.length) return null;
    F.sort((a, b) => Math.abs(a.t.x - m.x) - Math.abs(b.t.x - m.x));
    const [gx0, gy0] = gripWorld(m), offX = (gx0 - m.x) * m.face, offY = gy0 - m.y, sc = m.sc || 1;
    const tryAt = (sx, sy, steps, dir) => {
      for (const e of F) { if (goal && e.t !== goal) continue; const f = e.t.x >= sx ? 1 : -1, s = orSolve(sx + f * offX, sy + offY, f, e, F); if (s) return { x: sx, y: sy, steps, dir, tgt: e.t, sol: s, f }; }
      return null;
    };
    const here = tryAt(m.x, m.y, 0, 0); if (here) return here;
    const maxK = Math.floor(OR_WS_REACH / 1.45); let best = null;
    for (const dir of [-1, 1]) {   // walk both ways along the ground; the nearest working spot wins (every 3rd step is tested)
      let p = { x: m.x, y: m.y };
      for (let k = 1; k <= maxK; k++) { const q = simWalk(p, dir, sc); if (!q) break; p = q; if (k % 3 === 0 && (!best || k < best.steps)) { const r = tryAt(p.x, p.y, k, dir); if (r) { best = r; break; } } }
    }
    return best;
  }
  function orThrow(m, tgt) {   // the spear leaves the hand: aimed again from the real spot
    const F = orFoes(m), [gx, gy] = gripWorld(m), e = F.find(q => q.t === tgt) || F[0]; if (!e) return false;
    const f = e.t.x >= m.x ? 1 : -1; m.face = f; const [hx, hy] = gripWorld(m), s = orSolve(hx, hy, f, e, F); if (!s) return false;
    const pr = OR_SPEAR, jit = rnd(-.012, .012), ca = Math.cos(s.ang + jit), sa = Math.sin(s.ang + jit);
    m.oSwing = G.frame; m.oAim = false; m.breathT = 40; m.aim = Math.max(-80, Math.min(80, s.ang / D2R));
    if (typeof Snd !== 'undefined') { if (Snd.has && Snd.has('orc_spear')) Snd.mp3('orc_spear', .55); else Snd.play('rocket', .5); }
    spawnProj({ x: hx + f * 6, y: hy, vx: f * ca * s.sp, vy: -sa * s.sp, w: m.mw, p: pr, owner: m, kind: 'shot', fuse: 0, life: pr.life });
    return true;
  }
  const _ss = AI.swarmStep;
  AI.swarmStep = function (m) {
    if (!isWhelp(m) || m.hover) return _ss.call(this, m);
    if (m.state !== 'ground') return;
    if (m.frozen > 0) { m.done = true; m.oAim = false; return; }
    const foes = aliveWorms().filter(e => e.team !== m.team); if (!foes.length) { m.done = true; return; }
    if (m.owTurn !== G.turnCount) { m.owTurn = G.turnCount; m.owt = 0; m.wp = 0; m.wTries = 0; m.oAim = false; }   // fresh state every swarm turn
    if (++m.owt > 640) { m.done = true; m.oAim = false; return; }   // the shared swarm turn ends by itself soon after this
    const wd = m.mw;
    if (m.wp === 0) {   // plan
      foes.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); const goal = foes[0];   // same target the old logic picks: the nearest player
      if (!(goal.y < m.y - 60)) { m.wp = 9; return; }                 // he is on the ground (not high above me): OLD behaviour = walk to him (jumping holes / walls) and smash with the fists
      const pl = orPlan(m, goal);                                     // he is on high / floating ground and cannot be smashed: find a place to throw the spear from
      if (!pl) { m.wp = 8; m.wScan = 0; return; }                     // nowhere to throw from (yet): walk + jump toward the player, re-check every few frames
      m.plan = pl; m.wGoal = pl.x; m.wTgt = pl.tgt; m.wStuck = 0;
      if (pl.steps === 0) { m.wp = 2; m.wt = 0; m.face = pl.f; m.oAim = true; } else m.wp = 1;
    } else if (m.wp === 1) {   // walk to the throwing spot
      const dir = m.wGoal > m.x ? 1 : -1; if (Math.abs(m.wGoal - m.x) < 1.2) { m.wp = 2; m.wt = 0; m.face = m.wTgt.x >= m.x ? 1 : -1; m.oAim = true; return; }
      const x0 = m.x; walkWorm(m, dir); if (Math.abs(m.x - x0) < .01) { if (++m.wStuck > 10) { m.wTries++; m.wp = m.wTries > 2 ? 8 : 0; m.wScan = 0; } } else m.wStuck = 0;
    } else if (m.wp === 2) {   // cock the spear, then throw
      m.face = m.wTgt.x >= m.x ? 1 : -1; m.oAim = true;
      if (++m.wt >= OR_WS_AIM) { if (orThrow(m, m.wTgt)) { m.wp = 3; m.wt = 0; } else { m.oAim = false; m.wTries++; m.wp = m.wTries > 2 ? 8 : 0; m.wScan = 0; } }
    } else if (m.wp === 3) {   // follow-through, then this whelp is finished
      if (++m.wt >= OR_WS_AFTER) { m.done = true; m.oAim = false; }
    } else if (m.wp === 8) {   // fallback: old walk-and-jump logic; every ~20 frames look again for a throw
      if (--m.wScan <= 0) { m.wScan = 20; const gl = foes.slice().sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0], pl = orPlan(m, gl); if (pl) { m.wp = 0; m.wTries = 0; return; } }
      _ss.call(this, m);
    } else if (m.wp === 9) {   // fist smash (the original logic handles the swing)
      _ss.call(this, m);
    }
  };

  console.log('orcboss.js loaded - Gutrot animations active');
})();
;


/* ======================================================================== */
/* ===== scorpion_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of scorpion.js - upload this file to GitHub (online game only).
   The offline app keeps using scorpion.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  SCORPION KING  (HEROIC third boss of the Dunes map)  -  new look from your sprite sheet (no more old 3D design)
//
//  Every turn:
//    1) MOVE FIRST   - walks a few steps to a random side
//    2) PINCER       - walks up to the nearest player, opens the pincer, GRABS him, lifts him and SMASHES him into the ground (damage)
//    every 3rd turn (instead of the pincer):
//       TAIL VENOM   - lashes the tail 3 times; every lash spits one venom glob at EVERY player  =>  3 venoms to each player, each one hurts
//  Animations (your sheet, 19 frames, 480x384 each, 4 per row):  idle 0-3 | tail 4-7 | pincer 8-11 | walk 12-14 | death 15-18
//  Frames are cross-faded into each other every game tick, so the movement is smooth (no 10 fps "flip book" look).
//  Built on the boss3.js framework (same pattern as minocentaur.js / slimeboss.js): it wraps BOSS3.think / BOSS3.step / BOSS3.update / BOSS3.draw
//  and drawWorm, so ai.js / world.js / render.js are not touched.
//  Art:  assets/adventure/boss_scorpionking_act.webp (your sheet)  +  _hold / _death / portrait/scorpionking.webp (made from it)  +  assets/proj/scorpion_venom_spit.png (your venom)
// ============================================================================================================

// ---- TUNING ----
const SK_PINCER_MUL = 1.8;            // pincer smash damage  = boss weapon damage x this
const SK_VENOM_MUL = .7;              // damage of ONE venom   = boss weapon damage x this  (3 venoms per player every 3rd turn)
const SK_WALK = 6, SK_RUN = 9;        // walking speed (move first) / speed when it goes for a player
const SK_STEP_MIN = 130, SK_STEP_MAX = 300;
const SK_PX = 1.04;                   // world pixels per sprite pixel (at the boss size 3.0)
const SK_REACH = 150;                 // the scorpion stops this far (x) from the player it wants to grab
const SK_VENOM_SC = .85;              // size of the venom picture

// ---- sheet layout / key points (sprite pixels; the feet point is the anchor) ----
const SK = { CW: 480, CH: 384, AX: 200, FY: 340, IDLE: 0, TAIL: 4, PINCER: 8, WALK: 12, DEATH: 15 };
const SK_TIP = [68, -154];            // tail stinger while it lashes (frame 6): x forward / y up from the feet
const SK_CLAW = [175, -48];           // where the pincer holds a grabbed player
const SK_ACT = 'adventure/boss_scorpionking_act.webp', SK_VENOM_IMG = 'proj/scorpion_venom_spit.png';

(function () {
  const isSK = w => !!(w && w.rob && w.rob.b3 === 'scorpion');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const sc3 = w => (w.sc || 3) / 3;
  const px = w => SK_PX * sc3(w);                        // world px per sprite px

  // the boss weapon is part of the picture: nothing extra is drawn
  const wd = WEAPONS.find(x => x.id === 'C12_Scorpion_Venom'); if (wd) wd.art = 'M0_Blank';

  // ---------- hit shapes / body centre that match the new picture ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isSK(w)) return _bs(w);
    const s = px(w), f = w.face || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0);
    return [[w.x + f * 24 * s, fy - 58 * s, 125 * s, 52 * s], [w.x - f * 55 * s, fy - 118 * s, 48 * s, 78 * s]];   // body + the tail curled over the back
  };
  const _bc = bodyCenter; bodyCenter = w => isSK(w) ? [w.x + (w.face || 1) * 20 * px(w), w.y - (w.hop || 0) - 62 * px(w)] : _bc(w);

  // ---------- poses: a pose is a frame number, or [frameA, frameB, u] = A cross-faded into B ----------
  const cyc = (base, n, v) => { v = ((v % n) + n) % n; return v; };
  const pp = (base, n, v) => { const m = (n - 1) * 2; v = ((v % m) + m) % m; if (v > n - 1) v = m - v; const i = Math.min(n - 2, Math.floor(v)); return [base + i, base + i + 1, ease(v - i)]; };   // ping-pong loop over n frames (eased cross-fade: less ghosting)
  const SKP = {
    idle(w) { return pp(SK.IDLE, 4, (G.frame | 0) / 9 + (w.idx | 0) * 2); },
    walk(w) { return pp(SK.WALK, 3, w.skPh || 0); },
    to(a, b, u) { return [a, b, ease(u)]; },
  };

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = SK.CW; cv.height = SK.CH; const cx = cv.getContext('2d');
  const putFrame = (ctx, img, i, al) => { ctx.globalAlpha = al; ctx.drawImage(img, (i % 4) * SK.CW, Math.floor(i / 4) * SK.CH, SK.CW, SK.CH, 0, 0, SK.CW, SK.CH); };
  function skPose(ctx, img, pose, alpha) {
    ctx.clearRect(0, 0, SK.CW, SK.CH); ctx.globalCompositeOperation = 'source-over';
    if (Array.isArray(pose)) { putFrame(ctx, img, pose[0], 1); if (pose[2] > .001) putFrame(ctx, img, pose[1], pose[2]); } else putFrame(ctx, img, pose | 0, 1);
    ctx.globalAlpha = 1;
  }
  function skTint(ctx, col, a) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, SK.CW, SK.CH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isSK(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(SK_ACT); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w), sc = w.sc || 1;
    let pose, alpha = 1;
    if (w.state === 'dead') {   // death: the 4 death frames cross-faded over the death animation
      const p = Math.min(1, (w.dt || 0) / 40) * 3, i = Math.min(2, Math.floor(p));
      pose = [SK.DEATH + i, SK.DEATH + i + 1, p - i]; if (w.dt > 60) return; if (w.dt > 42) alpha = 1 - (w.dt - 42) / 18;
    } else {
      if (w.walking > 0 && w.state === 'ground' && w.actF == null) w.skPh = (w.skPh || 0) + .2;
      pose = w.actF != null ? w.actF : (w.walking > 0 && w.state === 'ground' ? SKP.walk(w) : SKP.idle(w));
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
    }
    skPose(cx, img, pose);
    if (w.state !== 'dead') { if (w.frozen > 0) skTint(cx, '#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) skTint(cx, '#ff4a2a', .6); else if (w.healT > 0) skTint(cx, '#e8ffee', .55 * w.healT / 36); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 150 * s, 9 * s, 0, 0, 6.283); ctx.fill(); }   // ground shadow
    ctx.translate(w.x, w.y - (w.hop || 0) - (w.flyOff || 0)); ctx.scale((w.face || 1) * s, s);
    ctx.drawImage(cv, -SK.AX, -SK.FY);
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    // labels (same as every other worm)
    const T = G.teams[w.team], y = w.y - 92 * sc, bw = 46 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- the scripted turns ----------
  const face = (w, t) => { if (t) w.face = t.x >= w.x ? 1 : -1; };
  const foes = w => BOSS3.foes(w);
  const nearest = w => foes(w).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
  const walk = (w, S, tx, sp) => {   // one step toward tx: 'go' | 'done' | 'blocked'; also advances the walk cycle
    const d = tx - w.x; if (Math.abs(d) <= sp + .5) return 'done';
    const dir = d > 0 ? 1 : -1; w.face = dir; const x0 = w.x;
    if (!placeOnGround(w, w.x + dir * sp) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) return 'blocked'; } else S.stuck = 0;
    w.skPh = (w.skPh || 0) + sp / 30; return 'go';
  };
  const tip = w => { const s = px(w); return [w.x + (w.face || 1) * SK_TIP[0] * s, w.y - (w.hop || 0) - (-SK_TIP[1]) * s]; };

  const SKX = {
    // ---- 1) move first ----
    s_sk_move(w, S) {
      const t = S.t;
      if (t === 1) { S.stuck = 0; S.pause = 0; let dir = Math.random() < .5 ? -1 : 1; if (AI.edgeNear(w, dir)) dir = -dir; if (AI.edgeNear(w, dir)) return true; S.tx = clamp(w.x + dir * rnd(SK_STEP_MIN, SK_STEP_MAX), 150, WORLD_W - 150); w.face = dir; }
      if (S.pause) { S.pause++; const a = Math.min(1, S.pause / 8); w.actF = null; return S.pause > 10; }
      const r = walk(w, S, S.tx, SK_WALK); w.actF = SKP.walk(w); if (t % 16 === 0) shake(2);
      if (r !== 'go' || t > 200) S.pause = 1;
      return false;
    },
    // ---- 2) walk to the nearest player, grab him with the pincer and smash him into the ground ----
    s_sk_pincer(w, S) {
      const t = S.t;
      if (t === 1) { const tg = nearest(w); if (!tg) return true; S.tg = tg; S.ph = 'go'; S.stuck = 0; S.u = 0; S.t0 = 1; face(w, tg); showBanner('⚠ ' + w.name + ' goes for ' + tg.name + '!', '#ff6a4a'); Snd.play('slash', .5); }
      const tg = S.tg, s = px(w);
      const finish = () => { if (tg && tg.flyOff) tg.flyOff = 0; return true; };
      if (!tg || tg.state === 'dead' || tg.state === 'drown') return finish();
      if (S.ph === 'go') {
        const stop = SK_REACH * sc3(w), goal = tg.x - Math.sign(tg.x - w.x || 1) * stop, close = Math.abs(tg.x - w.x) <= stop + 6;
        const r = close ? 'done' : walk(w, S, goal, SK_RUN); face(w, tg); w.actF = SKP.walk(w); if (t % 12 === 0) shake(3);
        if (r !== 'go' || t - S.t0 > 320) { S.ph = 'ready'; S.u = 0; S.fromWalk = w.actF; }
        return false;
      }
      S.u++; const u = S.u; face(w, tg); const AX = w.x + w.face * SK_CLAW[0] * s;
      if (S.ph === 'ready') {   // the pincer comes up and opens
        w.actF = [Array.isArray(S.fromWalk) ? S.fromWalk[0] : S.fromWalk, SK.PINCER, ease(u / 8)]; if (u < 8) return false;
        w.actF = SKP.to(SK.PINCER, SK.PINCER + 1, (u - 8) / 12); if (u >= 20) { S.ph = 'snap'; S.u = 0; if (tg.state === 'ground' && Math.abs(tg.x - w.x) < (SK_CLAW[0] + 70) * s) S.grab = true; else S.grab = false; Snd.play('slash', 1); }
        return false;
      }
      if (S.ph === 'snap') {   // the pincer snaps shut
        w.actF = SKP.to(SK.PINCER + 1, SK.PINCER + 2, u / 6);
        if (S.grab) { tg.vx = 0; tg.vy = 0; tg.x += (AX - tg.x) * .35; }
        if (u === 6) { addFx('spark_hit', tg.x, tg.y - 40, 1.2); shake(8); if (!S.grab) { S.ph = 'miss'; S.u = 0; } }
        if (u >= 8 && S.grab) { S.ph = 'lift'; S.u = 0; }
        return false;
      }
      if (S.ph === 'miss') {   // nobody in reach (flying player): the pincer swings anyway, everybody in front of it is hit
        w.actF = SKP.to(SK.PINCER + 2, SK.PINCER + 3, u / 14);
        if (u === 4) { const dmg = BOSS3.dmg(w, SK_PINCER_MUL * .6); Snd.play('slash', 1); shake(10); let n = 0; for (const p of foes(w)) { const dx = (p.x - w.x) * w.face; if (dx < -40 || dx > 330 * sc3(w) || Math.abs(p.y - w.y) > 190) continue; n++; hurt(p, dmg); if (p.state !== 'dead') knockWorm(p, w.face * 4.5, -3.5); addFx('b3_slash', p.x - w.face * 10, p.y - 50, 1.2, { flip: w.face < 0 }); } if (!n) addPop(w.x + w.face * 150, w.y - 120, 'miss', '#cdd', 16); }
        if (u > 14) w.actF = [SK.PINCER + 3, SK.IDLE, ease((u - 14) / 12)];
        return u > 26 ? finish() : false;
      }
      if (S.ph === 'lift') {   // lifts the player up in the pincer
        const a = ease(u / 26); w.actF = SKP.to(SK.PINCER + 2, SK.PINCER, a);
        tg.vx = 0; tg.vy = 0; tg.x = AX; tg.flyOff = 120 * a;
        if (u >= 34) { S.ph = 'smash'; S.u = 0; }
        return false;
      }
      if (S.ph === 'smash') {   // ... and slams him into the ground
        const a = ease(u / 8); w.actF = SKP.to(SK.PINCER, SK.PINCER + 2, a); tg.vx = 0; tg.vy = 0; tg.x = AX; tg.flyOff = 120 * (1 - ease(u / 8));
        if (u === 8) {
          tg.flyOff = 0; shake(36); Snd.play('mp3_sk_slam'); hurt(tg, BOSS3.dmg(w, SK_PINCER_MUL)); if (tg.state !== 'dead') knockWorm(tg, w.face * 1.5, -3);
          addFx('explosion_big', tg.x, tg.y - 8, 1.5); addFx('b3_poison_hit', tg.x, tg.y - 30, 1.4); debris(tg.x, tg.y - 4, 24, 'dirt'); ringFx(tg.x, tg.y - 4, '#ffcf8a'); G.terrain.carve(tg.x, tg.y + 6, 40); showBanner('SMASH!', '#ff6a4a');
        }
        if (u > 8) w.actF = u < 22 ? SKP.to(SK.PINCER + 2, SK.PINCER + 3, (u - 8) / 14) : [SK.PINCER + 3, SK.IDLE, ease((u - 22) / 10)];
        return u > 32 ? finish() : false;
      }
      return true;
    },
    // ---- 3) every 3rd turn: tail lashes 3 times, each lash spits a venom at every player ----
    s_sk_venom(w, S) {
      const t = S.t;
      if (t === 1) { const n = nearest(w); if (!n) return true; face(w, n); S.round = 0; showBanner('☠ ' + w.name + ' spits venom at everyone!', '#7dff4a'); Snd.play('freeze', .6); }
      const R = 24, RISE = 16;   // one lash = 24 ticks, the tail rises first (16 ticks)
      if (t <= RISE) { w.actF = t < 8 ? SKP.to(SK.IDLE, SK.TAIL, t / 8) : SKP.to(SK.TAIL, SK.TAIL + 1, (t - 8) / 8); return false; }
      const u = (t - RISE - 1) % R, round = Math.floor((t - RISE - 1) / R);
      if (round >= 3) {   // tail comes back down
        const e = t - RISE - 3 * R; w.actF = SKP.to(SK.TAIL + 3, SK.IDLE, e / 14); return e > 16;
      }
      if (u < 7) w.actF = SKP.to(SK.TAIL + 1, SK.TAIL + 2, u / 7);                    // wind-up -> whip
      else if (u < 13) w.actF = SKP.to(SK.TAIL + 2, SK.TAIL + 3, (u - 7) / 6);          // whip -> follow-through
      else w.actF = SKP.to(SK.TAIL + 3, SK.TAIL + 1, (u - 13) / 11);                    // back up for the next lash
      if (u === 7) {   // the venom leaves the stinger: one glob to EVERY player
        const [ox, oy] = tip(w), list = foes(w); if (!Snd.file('sk_poison')) Snd.play('freeze', .8); shake(5);
        list.forEach((p, i) => SKX.venom(w, ox, oy, p, i * 5, round));
        addFx('b3_poison_hit', ox, oy, .5);
      }
      return false;
    },
    // ---- venom globs (my own little projectile list: lobbed arc from the stinger, homing on the player, hurts on arrival) ----
    venom(w, x, y, tg, delay, round) {
      const [cxx, cyy] = bodyCenter(tg), dist = Math.hypot(cxx - x, cyy - y);
      (G.skv = G.skv || []).push({ x0: x, y0: y, x, y, tg, t: -delay, dur: clamp(dist / 13, 24, 54), arc: 50 + dist * .14, dmg: BOSS3.dmg(w, SK_VENOM_MUL), owner: w, vx: 1, vy: 0, round });
    },
  };
  window.SKX = SKX;

  // ---------- hook the boss3 framework ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (w.rob.b3 !== 'scorpion') return _think.call(this, w, ai);
    if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; return this.start(w, ai, 'sk_move'); }                                       // 1) move first
    if (!ai.b3done) { ai.b3done = true; return this.start(w, ai, ai.bspecial ? 'sk_venom' : 'sk_pincer'); }                           // 2) pincer grab + smash, every 3rd turn the venom
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('sk_') !== 0) return _step.call(this, w, ai);
    S.t++; const fin = SKX['s_' + S.k](w, S); if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0;
    if (S.k === 'sk_move') { ai.st = 'think'; ai.t = 10; } else { if (S.tg && S.tg.flyOff) S.tg.flyOff = 0; this.endTurn(w, ai); }
  };
  const _as = BOSS3.assets; BOSS3.assets = function (st) { return _as.call(this, st).concat([loadImage(SK_VENOM_IMG).catch(() => { }), loadImage(SK_ACT).catch(() => { })]); };

  // venom update + draw
  const _up = BOSS3.update;
  BOSS3.update = function () {
    _up.call(this);
    if ((G.frame | 0) < 2) G.skv = [];   // new game: no venoms left over from the last one
    const L = G.skv; if (!L || !L.length) return;
    for (const v of L) {
      v.t++; if (v.t < 0) continue;
      const tgt = v.tg, alive = tgt && tgt.state !== 'dead' && tgt.state !== 'drown', [tx, ty] = alive ? bodyCenter(tgt) : [v.tx != null ? v.tx : v.x, v.ty != null ? v.ty : v.y];
      if (alive) { v.tx = tx; v.ty = ty; }
      const a = Math.min(1, v.t / v.dur), px0 = v.x, py0 = v.y;
      v.x = v.x0 + (tx - v.x0) * a; v.y = v.y0 + (ty - v.y0) * a - Math.sin(Math.PI * a) * v.arc;
      v.vx = v.x - px0 || v.vx; v.vy = v.y - py0;
      if (v.t % 3 === 0) addFx('b3_poison_hit', v.x, v.y, .18);
      if (a >= 1) {
        v.dead = true; addFx('b3_poison_hit', tx, ty, 1.1); Snd.play('smallboom', .6);
        if (alive) { hurt(tgt, v.dmg); if (tgt.state !== 'dead') knockWorm(tgt, (tgt.x >= v.owner.x ? 1 : -1) * 1.2, -1.6); }
      }
    }
    G.skv = L.filter(v => !v.dead);
  };
  const _dr = BOSS3.draw;
  BOSS3.draw = function (ctx) {
    _dr.call(this, ctx);
    const L = G.skv; if (!L || !L.length) return; const im = getImg(SK_VENOM_IMG);
    for (const v of L) {
      if (v.t < 0) continue;
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(Math.atan2(v.vy, v.vx || 1) + (v.vx < 0 ? Math.PI : 0)); if (v.vx < 0) ctx.scale(1, -1); ctx.scale(SK_VENOM_SC, SK_VENOM_SC);
      if (im) ctx.drawImage(im, -92, -72, 121, 143);
      else { ctx.fillStyle = '#9dff3a'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
  };
  console.log('scorpion.js loaded - Scorpion King: new sprites, pincer grab + smash, venom volley every 3rd turn');
})();
;


/* ======================================================================== */
/* ===== zeus_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of zeus.js - upload this file to GitHub (online game only).
   The offline app keeps using zeus.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  MIGHTY ZEUS  (HEROIC third boss of the Marble map)  -  new look from your sprite sheet (the old sprite is gone)
//
//  The attack / special logic is the same as before (boss3.js), only the pictures and the poses changed:
//    NORMAL LIGHTNING  - his attack every turn: he reaches out and a lightning bolt strikes a player (and jumps on to players standing close)
//    THUNDER STRIKE    - his special every 3rd turn: both hands up, then he calls thunder down on every player
//    IDLE              - 4 frames, slow loop while he stands       WALK - 3 frames while he moves       DEATH - 6 frames
//  Sheet (adventure/boss_zeus_act.webp, 21 frames of 320x300, 4 per row):  idle 0-3 | lightning 4-7 | thunder 8-11 | death 12-17 | walk 18-20
//  Frames are cross-faded into each other every game tick, so the movement is smooth.
//  Built on the boss3.js framework (same pattern as scorpion.js): it wraps BOSS3.s_zbolt / BOSS3.p_thunder (poses only) and drawWorm.
// ============================================================================================================

const ZS_PX = .9;                 // world pixels per sprite pixel (at the boss size 3.0)
const ZS = { CW: 320, CH: 300, AX: 150, FY: 285, IDLE: 0, LIGHT: 4, THUNDER: 8, DEATH: 12, WALK: 18 };
// ---- FLOATING STORM (every 4th turn): he rises slowly into the air and lightning bolts strike the ground AROUND HIM, spread out like the Death Reaper's aura volcano (see ZF_SPREAD) ----
//  Sheet adventure/boss_zeus_fly.webp: 16 frames of 384x256, 4 per row (0 = calm ... 8-11 = full storm ... 15 = dying down). Same size as his other frames (232px crown to sole),
//  every frame has the same crown / belt / sole position, so he never shakes. AX / FY = the point under his body / his soles.
const ZF = { CW: 384, CH: 256, AX: 193, FY: 242, N: 16 };
const ZF_ACT = 'adventure/boss_zeus_fly.webp';
const ZF_EVERY = 4;               // every Nth boss turn he floats (his thunder special stays on every 3rd turn)
const ZF_STRIKES = 40;            // lightning strikes during the float
const ZF_SPREAD = 1.0;            // how far from HIM the strikes land: 1.0 = exactly as wide as the Death Reaper's aura volcano balls land (they leave the Reaper's chest and fall around him).
                                  //   0 = every strike on his own spot, 0.5 = half as wide, 2.0 = twice as wide. The strikes never land far across the map any more, they always land around him.
const ZF_LAUNCH_H = 490;          // the Reaper's balls leave from about this height above the ground (330 hover + chest): used to turn their launch speeds into a landing distance
const ZF_GAP = [0.2, 0.6];        // random wait between two strikes, in seconds
const ZF_HOVER = 150;             // how high above the ground he floats
const ZF_DMG = .75;               // damage of ONE strike (x boss base damage; the thunder special is x1.2 on every player)
const ZF_RISE = 90, ZF_FALL = 80; // game frames (60 per second) to rise / to come down
const ZS_HAND = [74, -143];       // his hand while the bolt leaves it (sprite px from the feet: forward / up)
const ZS_ACT = 'adventure/boss_zeus_act.webp';
const ZS_TW = {"13-14":21,"14-15":22,"15-16":23,"16-17":24,"0-1":25,"1-2":26,"2-3":27,"0-4":28,"0-7":29,"0-8":30,"0-11":31,"4-5":32,"5-6":33,"6-7":34,"8-9":35,"9-10":36,"10-11":37,"11-12":38,"12-13":39,"18-19":40,"19-20":41,"0-20":42,"0-18":43};   // in-between frames (sheet rows 6+), key = 'lowFrame-highFrame'

(function () {
  const isZ = w => !!(w && w.rob && w.rob.b3 === 'zeus');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => ZS_PX * (w.sc || 3) / 3;
  const wd = WEAPONS.find(x => x.id === 'C14_Zeus_Bolt'); if (wd) wd.art = 'M0_Blank';   // the bolt is drawn by boss3.js, no weapon picture

  // ---------- hit shapes / body centre ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isZ(w)) return _bs(w);
    const s = px(w), f = w.face || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0);
    return [[w.x, fy - 110 * s, 58 * s, 112 * s], [w.x + f * 8 * s, fy - 212 * s, 34 * s, 32 * s]];   // body + head
  };
  const _bc = bodyCenter; bodyCenter = w => isZ(w) ? [w.x, w.y - (w.hop || 0) - (w.flyOff || 0) - 115 * px(w)] : _bc(w);

  // ---------- poses: a frame number, or [frameA, frameB, u] = A cross-faded into B ----------
  const pp = (base, n, v) => { const m = (n - 1) * 2; v = ((v % m) + m) % m; if (v > n - 1) v = m - v; const i = Math.min(n - 2, Math.floor(v)); return [base + i, base + i + 1, ease(v - i)]; };   // ping-pong loop
  const to = (a, b, u) => [a, b, ease(u)];
  const idle = w => pp(ZS.IDLE, 4, (G.frame | 0) / 11 + (w.idx | 0) * 2);
  const walk = w => ZS.WALK + [0, 1, 2, 1][Math.floor(w.zPh || 0) % 4];   // new walk: clean frames, no cross-fade (a fade ghosts the legs)

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = ZS.CW; cv.height = ZS.CH; const cx = cv.getContext('2d');
  const put = (img, i, al) => { cx.globalAlpha = al; cx.drawImage(img, (i % 4) * ZS.CW, Math.floor(i / 4) * ZS.CH, ZS.CW, ZS.CH, 0, 0, ZS.CW, ZS.CH); };
  function pose(img, p) {
    cx.clearRect(0, 0, ZS.CW, ZS.CH); cx.globalCompositeOperation = 'source-over';
    if (Array.isArray(p)) {
      const m = ZS_TW[Math.min(p[0], p[1]) + '-' + Math.max(p[0], p[1])], u = p[2];
      if (m != null && u > .001 && u < .999) { if (u < .5) { put(img, p[0], 1); put(img, m, u * 2); } else { put(img, m, 1); put(img, p[1], u * 2 - 1); } }   // A -> in-between -> B (smoother than a straight cross-fade)
      else { put(img, p[0], 1); if (u > .001) put(img, p[1], u); }
    } else put(img, p | 0, 1);
    cx.globalAlpha = 1;
  }
  function tint(col, a, c = cx, W = ZS.CW, H = ZS.CH) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  // flying frames: f = a (fractional) frame number. The two neighbours are mixed with 'lighter' (exact premultiplied blend: the body stays solid, the lightning melts from one frame into the next, no ghost, no pop)
  const cvF = document.createElement('canvas'); cvF.width = ZF.CW; cvF.height = ZF.CH; const cxF = cvF.getContext('2d');
  function poseF(img, f) {
    f = Math.max(0, Math.min(ZF.N - 1, f)); const a = Math.floor(f), b = Math.min(ZF.N - 1, a + 1), u = ease(f - a);
    cxF.clearRect(0, 0, ZF.CW, ZF.CH); cxF.globalCompositeOperation = 'lighter';
    const put2 = (i, al) => { if (al <= .001) return; cxF.globalAlpha = al; cxF.drawImage(img, (i % 4) * ZF.CW, Math.floor(i / 4) * ZF.CH, ZF.CW, ZF.CH, 0, 0, ZF.CW, ZF.CH); };
    put2(a, 1 - u); put2(b, u); cxF.globalAlpha = 1; cxF.globalCompositeOperation = 'source-over';
  }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isZ(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(ZS_ACT); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w), sc = w.sc || 1; let p, alpha = 1;
    if (w.state === 'dead') {
      const q = Math.min(1, (w.dt || 0) / 40) * 5, i = Math.min(4, Math.floor(q)); p = [ZS.DEATH + i, ZS.DEATH + i + 1, ease(q - i)];
      if (w.dt > 62) return; if (w.dt > 44) alpha = 1 - (w.dt - 44) / 18;
    } else {
      const moving = w.walking > 0 && w.state === 'ground';
      if (moving && w.actF == null) w.zPh = (w.zPh || 0) + .16;
      p = w.actF != null ? w.actF : (moving ? walk(w) : idle(w));
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
    }
    const imgF = w.zfF != null && w.state !== 'dead' ? getImg(ZF_ACT) : null, bl = imgF ? Math.max(0, Math.min(1, w.zfB == null ? 1 : w.zfB)) : 0;   // bl = how much of the floating sprite is shown (0 = standing sprite only)
    const flash = w.flash > 0 && (w.flash % 4) < 2;
    if (bl < 1) { pose(img, p); if (w.state !== 'dead') { if (w.frozen > 0) tint('#9fe4ff', .55); if (flash) tint('#ff4a2a', .6); else if (w.healT > 0) tint('#e8ffee', .55 * w.healT / 36); } }
    if (bl > 0) { poseF(imgF, w.zfF); if (w.frozen > 0) tint('#9fe4ff', .55, cxF, ZF.CW, ZF.CH); if (flash) tint('#ff4a2a', .6, cxF, ZF.CW, ZF.CH); else if (w.healT > 0) tint('#e8ffee', .55 * w.healT / 36, cxF, ZF.CW, ZF.CH); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 60 * s, 8 * s, 0, 0, 6.283); ctx.fill(); }
    ctx.translate(w.x, w.y - (w.hop || 0) - (w.flyOff || 0)); ctx.scale((w.face || 1) * s, s);
    if (bl < 1) { ctx.globalAlpha = alpha * (1 - bl); ctx.drawImage(cv, -ZS.AX, -ZS.FY); }
    if (bl > 0) { ctx.globalAlpha = alpha * bl; ctx.drawImage(cvF, -ZF.AX, -ZF.FY); }
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    const T = G.teams[w.team], y = w.y - (w.flyOff || 0) - 92 * sc, bw = 46 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- NORMAL LIGHTNING (his attack): same logic as boss3.js, new poses; the bolt now leaves his real hand ----------
  const _zb = BOSS3.s_zbolt;
  BOSS3.s_zbolt = function (w, S) {
    const t = S.t;
    const r = _zb.call(this, w, S);
    w.actF = t < 6 ? to(ZS.IDLE, ZS.LIGHT, t / 6) : t < 12 ? to(ZS.LIGHT, ZS.LIGHT + 1, (t - 6) / 6) : t < 18 ? to(ZS.LIGHT + 1, ZS.LIGHT + 2, (t - 12) / 6) : t < 22 ? to(ZS.LIGHT + 2, ZS.LIGHT + 3, (t - 18) / 4) : t < 46 ? ZS.LIGHT + 3 : to(ZS.LIGHT + 3, ZS.IDLE, (t - 46) / 16);
    return r;
  };

  // ---------- THUNDER STRIKE (special, every 3rd turn) ----------
  const _pt = BOSS3.p_thunder;
  BOSS3.p_thunder = function (w, t) {
    const r = _pt.call(this, w, t), n = Math.max(1, this.foes(w).length), end = 52 + 12 * n + 40;
    w.actF = t < 10 ? to(ZS.IDLE, ZS.THUNDER, t / 10) : t < 22 ? to(ZS.THUNDER, ZS.THUNDER + 1, (t - 10) / 12) : t < 44 ? ZS.THUNDER + 1 : t < 49 ? to(ZS.THUNDER + 1, ZS.THUNDER + 2, (t - 44) / 5) : t < 58 ? to(ZS.THUNDER + 2, ZS.THUNDER + 3, (t - 49) / 9) : t < end - 14 ? ZS.THUNDER + 3 : to(ZS.THUNDER + 3, ZS.IDLE, (t - (end - 14)) / 14);
    return r;
  };

  // ---------- FLOATING STORM (every 4th turn) ----------
  //  He rises slowly (the standing sprite melts into the floating one), hovers with a gentle bob while the lightning bolts strike the ground around him (spread like the Reaper's volcano balls)
  //  (each one: a ring warns on the ground around him, then the bolt falls and explodes), then comes down again and melts back to the standing sprite.
  //  On turn 12, 24 ... (3rd AND 4th turn) the float wins and the thunder special is skipped that turn.
  const _th = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (isZ(w) && ai.bmoved && !ai.b3done && (w.bt | 0) % ZF_EVERY === 0) { ai.b3done = true; return this.start(w, ai, 'zfloat'); }
    return _th.call(this, w, ai);
  };
  // landing distance of one Death Reaper aura ball (reaper.js spawnOrb: angle +-.62 (and sometimes +-.25 more), speed 12.5-19.5, sideways x .62, gravity .36, small random start offset) from height ZF_LAUNCH_H
  const ZF_OFF = () => {
    const ang = rnd(-.62, .62) + (Math.random() < .5 ? 0 : rnd(-.25, .25)), sp = rnd(12.5, 19.5), g = .36;
    const vx = Math.sin(ang) * sp * .62 + rnd(-1.2, 1.2), vy = -Math.cos(ang) * sp, T = (-vy + Math.sqrt(vy * vy + 2 * g * ZF_LAUNCH_H)) / g;
    return (vx * T + rnd(-26, 26) * 1.1) * ZF_SPREAD;
  };
  const ZF_PING = f => { const m = 18, v = ((f % m) + m) % m; return 6 + (v > 9 ? m - v : v); };   // storm loop: frames 6 -> 15 -> 6 ...
  BOSS3.s_zfloat = function (w, S) {
    const t = S.t, FLY_END = ZF_RISE + 24;
    if (t === 1) {
      const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1;
      S.n = 0; S.next = FLY_END; S.last = 0; w.flyGoal = null; w.flyOff = w.flyOff || 0; w.zfF = 0; w.zfB = 0;
      showBanner('⚡ ' + w.name + ' rises into the storm! (' + ZF_STRIKES + ' lightning strikes)', '#9fe4ff'); Snd.play('mp3_zeus_levitate'); ringFx(w.x, w.y - 60, '#9fe4ff'); ringFx(w.x, w.y - 60, '#ffffff', 8);
    }
    // --- rise ---
    if (t <= ZF_RISE) {
      const u = ease(t / ZF_RISE); w.flyOff = ZF_HOVER * u; w.zfB = Math.min(1, t / 20); w.zfF = 8 * u; return false;
    }
    // --- storm: strikes ---
    if (S.n < ZF_STRIKES || t < S.last + 50) {
      const tt = t - ZF_RISE, bob = Math.sin(tt / 24) * 6 * Math.min(1, tt / 30);
      w.flyOff = ZF_HOVER + bob; w.zfB = 1; w.zfF = ZF_PING(2 + tt / 5);   // starts at frame 8 = exactly where the rise ended
      if (S.n === 0 && tt === 1) shake(10);
      if (t % 14 === 0) { const ox = w.x + w.face * 50, oy = w.y - w.flyOff - 150; BOSS3.bolt(ox + rnd(-90, 90), oy - rnd(0, 60), ox + rnd(-120, 120), oy + rnd(40, 120), { life: 8, w: 4 }); }
      if (S.n < ZF_STRIKES && t >= S.next) {
        S.n++; S.next = t + Math.round(rnd(ZF_GAP[0], ZF_GAP[1]) * 60); S.last = t;
        // WHERE: around his own spot. The distance to the left / right is drawn exactly like the Death Reaper's aura volcano ball (same random launch angle and speed, same gravity) and where that ball would land, times ZF_SPREAD.
        let x = 0, y = -1; for (let i = 0; i < 30; i++) { x = w.x + ZF_OFF(); if (x < 120 || x > WORLD_W - 120) continue; y = G.terrain.surfaceBelow(x, 0); if (y >= 0 && y < WATER_Y - 30) break; y = -1; }
        if (y < 0) { x = clamp(w.x, 120, WORLD_W - 120); y = G.terrain.surfaceBelow(x, 0); if (!(y >= 0 && y < WATER_Y - 30)) y = -1; }   // (no good ground in the spread: his own spot)
        if (y >= 0) {
          const d = BOSS3.dmg(w, ZF_DMG), gx = x, gy = y;
          ringFx(gx, gy - 4, '#9fe4ff'); Snd.play('freeze', .5);
          BOSS3.later(14, () => {
            (G.b3fx = G.b3fx || []).push({ k: 'thunder', x: gx, y: gy, age: 0, life: 22, seed: Math.random() * 99 }); Snd.play('mp3_zeus_thunder');
            BOSS3.later(7, () => { explode(gx, gy - 24, 78, d, { owner: w, fx: 'b3_thunder_boom', hs: 1.25, carve: 0, knock: 6 }); shake(9); G.b3flash = 5; });
          });
        }
        if (S.n === ZF_STRIKES) S.last = t + 30;   // the last bolt needs ~21 frames to land; wait a little longer
      }
      return false;
    }
    // --- come down ---
    if (S.lt == null) { S.lt = t; S.lf = w.zfF; }
    const u = Math.min(1, (t - S.lt) / ZF_FALL), e = ease(u);
    w.flyOff = ZF_HOVER * (1 - e); w.zfF = S.lf * (1 - e); w.zfB = u > .8 ? Math.max(0, 1 - (u - .8) / .2) : 1;
    if (u >= 1) { w.flyOff = 0; w.zfF = null; w.zfB = null; const f = nearestFoe(w); if (f) w.face = f.x >= w.x ? 1 : -1; return t > S.lt + ZF_FALL + 14; }
    return false;
  };

  // ---- 4TH-TURN SKILL TARGET (Zeus storm / Reaper volcano / Lava Hound rocks): where the boss goes. The skill only reaches about BOSS_FOCUS_SPAN px around him, so:
  //  players close together = he goes to the middle of them (as before); players spread far apart (one in each far corner) = he picks the NEAREST player (and a 2nd one only if that one is also inside the reach) and goes there ----
  const BOSS_FOCUS_SPAN = 800;   // TUNE: widest gap (px) between the leftmost and rightmost player he will still try to cover together
  const bossFocusX = (w, xs) => {
    const s = xs.slice().sort((a, b) => Math.abs(a - w.x) - Math.abs(b - w.x)); let lo = s[0], hi = s[0];
    for (let i = 1; i < s.length; i++) { const l = Math.min(lo, s[i]), h = Math.max(hi, s[i]); if (h - l <= BOSS_FOCUS_SPAN) { lo = l; hi = h; } }
    return (lo + hi) / 2;
  };

  const _zfl = BOSS3.s_zfloat;
  BOSS3.s_zfloat = function (w, S) {   // 0) FIRST he walks to the middle of the players, 1) then the float + storm
    if (S.mv !== 2) {
      if (S.mv == null) {
        const xs = this.foes(w).map(p => p.x); S.mv = xs.length ? 1 : 2; if (!xs.length) S.t0 = S.t - 1; S.tx = xs.length ? bossFocusX(w, xs) : w.x; S.stuck = 0; S.wt = 0;
        if (S.mv === 1) showBanner('⚡ ' + w.name + ' strides to the middle of you!', '#9fe4ff');
      }
      if (S.mv === 1) {
        const dx = S.tx - w.x, dir = dx >= 0 ? 1 : -1; w.face = dir; w.walking = 3; w.actF = null; w.state = 'ground';
        const x0 = w.x; S.wt++;
        if (Math.abs(dx) > 6 && S.wt < 700 && S.stuck < 10) { placeOnGround(w, w.x + dir * Math.min(4, Math.abs(dx))); w.zPh = (w.zPh || 0) + .16; if (Math.abs(w.x - x0) < .05) S.stuck++; else S.stuck = 0; return false; }
        w.walking = 0; w.actF = null; S.mv = 2; S.t0 = S.t - 1;
      }
    }
    const I = S.in || (S.in = {}); I.t = S.t - S.t0; return _zfl.call(this, w, I);
  };

  const _as = BOSS3.assets; BOSS3.assets = function (st) { return _as.call(this, st).concat([loadImage(ZS_ACT).catch(() => { }), loadImage(ZF_ACT).catch(() => { })]); };
  console.log('zeus.js loaded - Mighty Zeus: new sprites, lightning attack, thunder strike special, floating storm (every 4th turn), idle / walk / death');
})();
;


/* ======================================================================== */
/* ===== werewolf_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of werewolf.js - upload this file to GitHub (online game only).
   The offline app keeps using werewolf.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  SHADOW WEREWOLF  (HEROIC third boss of the Prism Caverns - replaces the Lava Hound, which is now the HARD last boss)
//
//  Every turn:
//    1) MOVE FIRST   - runs a few steps to a random side
//    2) DOUBLE CLAW  - runs to a RANDOM player and attacks with a double claw slash = two hits in a row (double damage).
//                      If that player stands on FLOATING GROUND the werewolf runs to the foot of it and LEAPS up next to him first
//                      (and when the werewolf is up on a platform and the player is below it runs to the edge and jumps down).
//    every 3rd turn (instead of the double claw):
//       STRIKE FORWARD - runs to the farthest left OR right side of the map, then dashes across the WHOLE map with the strike-forward
//                      slash; every player standing on the ground in his path takes strong damage (jump over him to be safe).
//  Two small RED werewolves (Blood Wolves) are on the field from the very first turn. They use the very same turn logic.
//  They have a lot of health, and once dead they NEVER come back (they only spawn when the game starts).
//
//  Animations: your sheet (idle 4 | run 6 | double attack 6 | jump 4 | strike forward 6 | death 7 = 33 frames, 320x240 cells, 5 per row)
//  PLUS 40 generated in-between frames (rows 7-15 of the sheet) so every move glides.  Frames were re-centred / re-sized so nothing teleports.
//  The RUN cycle is driven by the DISTANCE he really runs (one cycle = WW_STRIDE px), so the paws match the ground: no foot sliding.
//  He speeds up when he starts and slows down (finishing the stride) when he stops.
//  Built on the boss3.js framework like scorpion.js: wraps BOSS3.think / step / update / draw / assets, AI.swarmStep and drawWorm.
// ============================================================================================================

// ---- TUNING ----
const WW_CLAW_MUL = 1;                 // damage of ONE claw hit = boss weapon damage x this (two hits per double claw)
const WW_STRIKE_MUL = 2.6;             // strike-forward damage (strong) = boss weapon damage x this (minions: their claw damage x WW_MIN_STRIKE_MUL)
const WW_MIN_CLAW_MUL = 1, WW_MIN_STRIKE_MUL = 2.2;
const WW_RUN = 14;                     // run speed in world px per tick, per 1.0 of size (boss ~16, small wolves ~10)
const WW_STRIDE = 450;                 // world px covered by ONE full run cycle (6 frames) per 1.0 of size. Bigger = slower legs for the same speed
const WW_BERSERK_SND_GAP = 330;        // ms between repeats of the berserk claw sound while he dashes (lower = more continuous / faster slashing)
const WW_DASH = 21;                   // strike-forward dash speed (px per tick, per 1.0 of size)
const WW_STEP_MIN = 170, WW_STEP_MAX = 360;   // the "move first" run
const WW_REACH = 130, WW_HIT_FRONT = 190, WW_HIT_BACK = 45, WW_STRIKE_R = 105;   // stop distance from the player / claw reach / reach behind / strike hit radius (per 1.0 of size)
const WW_EDGE_L = 420, WW_EDGE_R = 2380;       // the two sides of the map the strike starts from / ends at
const WW_LEAP_DY = 55;                 // height difference (px) that makes him leap instead of run
const WW_PX = 1.15;                    // world px per sprite px at size 3.0 (boss). The small wolves are smaller (CMINIONS.werewolf.sc)
const WW_BOSS_SC = 3.0;

// ---- sheet layout ----
const WWF = { CW: 320, CH: 240, AX: 150, FY: 226, COLS: 5, IDLE: 0, RUN: 4, DBL: 10, JUMP: 16, STRIKE: 20, DEATH: 26 };
const WW_ACT = 'adventure/boss_werewolf_act.webp', WW_ACT_MIN = 'adventure/minion_werewolf_act.webp';
const WW_TW = {"0-1":33,"1-2":34,"2-3":35,"4-5":36,"5-6":37,"6-7":38,"7-8":39,"8-9":40,"4-9":41,"0-4":42,"0-9":43,"10-11":44,"11-12":45,"12-13":46,"13-14":47,"14-15":48,"0-10":49,"0-15":50,"16-17":51,"17-18":52,"18-19":53,"16-19":54,"0-16":55,"20-21":56,"21-22":57,"22-23":58,"23-24":59,"24-25":60,"22-24":61,"23-25":62,"22-25":63,"0-20":64,"0-25":65,"26-27":66,"27-28":67,"28-29":68,"29-30":69,"30-31":70,"31-32":71,"0-26":72};   // in-between frames: 'lowFrame-highFrame' -> frame number on the sheet

// ---- floating rocks of the Moonlit Geode (picture: assets/adventure/arena_werewolf.png) ----

// ---- the weapon / minion kind (kept here so the file is self contained) ----
Object.assign(SIG_WMETA, { 'MC12_Blood_Claws': { muzzle: [170, 128], bbox: [0, 0, 1, 1] } });
CMINIONS.werewolf = { name: "Blood Wolf", hpMul: 6, sc: 1.9, fly: false, sheet: 'adventure/minion_werewolf_hold.webp', death: 'adventure/minion_werewolf_death.webp', act: WW_ACT_MIN,
  anchors: Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] })),
  mw: { id: 'MC12_Blood_Claws', art: 'M0_Blank', name: 'Blood Claws', desc: 'Double claw slash', ammo: Infinity, type: 'melee', range: 90, dmg: 24, knock: 5, fx: 'spark_hit', snd: 'slash', carve: 0, minion: true } };

(function () {
  // ---------- Prism Caverns: the Lava Hound moves to HARD, the Shadow Werewolf takes its place on HEROIC ----------
  const P = ADV_MAPS.find(m => m.id === 'prism');
  if (P && P.boss3) {
    const hound = P.boss3;
    P.boss3h = hound;   // HARD last boss (adventure.js stagesOf)
    // Moonlit Geode has its OWN picture (arena_werewolf.png = the Lava Hound arena + 5 floating crystal rocks), the Lava Hound arena is untouched.
    // Solid shape = the flat floor of the Lava Hound arena + the rocks (WW_ROCK_RUNS: column x -> [top,bottom, top,bottom ...] of every rock in that column)
    P.maps.arena3w = { id: 'adv_prism_b3w', name: 'Moonlit Geode', bg: P.maps.arena3.bg, img: 'adventure/arena_werewolf.png' };
    P.boss3 = Object.assign({}, hound, { name: 'Moonlit Geode', map: 'arena3w', b3: 'werewolf', spec: 'burn', act: WW_ACT, noMinions: false, minion: 'werewolf', minionKind: CMINIONS.werewolf, sc: WW_BOSS_SC,
      bossName: 'Shadow Werewolf', bossId: 'boss_werewolf', sheet: 'adventure/boss_werewolf_hold.webp', death: 'adventure/boss_werewolf_death.webp', anchors: Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] })) });
    BOSS_GLOW.werewolf = '#b46bff';
  }
  B3_BY_KIND.werewolf = { kind: 'werewolf', key: 'werewolf', name: 'Shadow Werewolf', wide: 1 };

  const isBossW = w => !!(w && w.rob && w.rob.b3 === 'werewolf');
  const isMin = w => !!(w && w.minion && w.rob && w.rob.id === 'minion_werewolf');
  const isW = w => isBossW(w) || isMin(w);
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => WW_PX * (w.sc || WW_BOSS_SC) / 3;                         // world px per sprite px
  const sz = w => px(w) / WW_PX;                                            // 1.0 = boss
  const face = (w, t) => { if (t) w.face = t.x >= w.x ? 1 : -1; };
  const foes = w => BOSS3.foes(w);
  const dmgOf = (w, mulBoss, mulMin) => isBossW(w) ? BOSS3.dmg(w, mulBoss) : Math.max(1, Math.round(((w.mw && w.mw.dmg) || 24) * mulMin));

  // the boss weapon is part of the picture: nothing extra is drawn
  const wd = WEAPONS.find(x => x.id === 'C16_Werewolf_Claw'); if (wd) wd.art = 'M0_Blank';

  // ---------- hit shapes / body centre ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isW(w)) return _bs(w);
    const s = px(w), f = w.face || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0);
    return [[w.x - f * 6 * s, fy - 96 * s, 44 * s, 94 * s], [w.x + f * 14 * s, fy - 172 * s, 26 * s, 30 * s]];
  };
  const _bc = bodyCenter; bodyCenter = w => isW(w) ? [w.x, w.y - (w.hop || 0) - (w.flyOff || 0) - 100 * px(w)] : _bc(w);

  // ---------- poses: a pose is a frame number or [frameA, frameB, u] (A blended into B through the generated in-between frame) ----------
  const pp = (base, n, v) => { const m = (n - 1) * 2; v = ((v % m) + m) % m; if (v > n - 1) v = m - v; const i = Math.min(n - 2, Math.floor(v)); return [base + i, base + i + 1, ease(v - i)]; };
  const runPose = w => { const v = (((w.wwPh || 0) % 1) + 1) % 1 * 6, i = Math.floor(v) % 6; return [WWF.RUN + i, WWF.RUN + (i + 1) % 6, v - Math.floor(v)]; };
  const idlePose = w => pp(WWF.IDLE, 4, (G.frame | 0) / 14 + (w.idx | 0) * 2 + (w.x || 0) * .001);
  // keyframes: [[tick, frame], ...] -> pose at tick t (linear between neighbouring keys)
  const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const a = K[i], b = K[i + 1]; return a[1] === b[1] ? a[1] : [a[1], b[1], (t - a[0]) / (b[0] - a[0])]; } return K[K.length - 1][1]; };

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = WWF.CW; cv.height = WWF.CH; const cx = cv.getContext('2d');
  const putFrame = (ctx, img, i, al) => { ctx.globalAlpha = al; ctx.drawImage(img, (i % WWF.COLS) * WWF.CW, Math.floor(i / WWF.COLS) * WWF.CH, WWF.CW, WWF.CH, 0, 0, WWF.CW, WWF.CH); };
  const xf = (ctx, img, a, b, t) => { putFrame(ctx, img, a, t < .55 ? 1 : (1 - t) / .45); if (t > .001) putFrame(ctx, img, b, t); };   // cross-fade without a see-through dip
  function wwPose(ctx, img, pose) {
    ctx.clearRect(0, 0, WWF.CW, WWF.CH); ctx.globalCompositeOperation = 'source-over';
    if (Array.isArray(pose)) {
      const a = pose[0], b = pose[1], u = Math.max(0, Math.min(1, pose[2])), m = WW_TW[Math.min(a, b) + '-' + Math.max(a, b)];
      if (m != null && u > .001 && u < .999) { if (u < .5) xf(ctx, img, a, m, u * 2); else xf(ctx, img, m, b, u * 2 - 1); }
      else { putFrame(ctx, img, a, 1); if (u > .001) putFrame(ctx, img, b, u); }
    } else putFrame(ctx, img, pose | 0, 1);
    ctx.globalAlpha = 1;
  }
  function wwTint(ctx, col, a) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, WWF.CW, WWF.CH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isW(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(w.rob.act); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w), sc = w.sc || 1;
    let pose, alpha = 1;
    if (w.state === 'dead') {   // death: 7 frames (kneel -> collapse -> lying -> dust -> smoke) then the smoke fades
      const p = Math.min(1, (w.dt || 0) / 46) * 6, i = Math.min(5, Math.floor(p));
      pose = [WWF.DEATH + i, WWF.DEATH + i + 1, p - i]; if (w.dt > 74) return; if (w.dt > 52) alpha = 1 - (w.dt - 52) / 22;
    } else {
      pose = w.actF != null ? w.actF : idlePose(w);
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
      else if (w.state === 'air' && w.actF == null) pose = w.vy < 0 ? [WWF.JUMP + 1, WWF.JUMP + 2, .5] : [WWF.JUMP + 2, WWF.JUMP + 3, .5];   // knocked into the air
    }
    wwPose(cx, img, pose);
    if (w.state !== 'dead') { if (w.frozen > 0) wwTint(cx, '#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) wwTint(cx, '#ff4a2a', .6); else if (w.healT > 0) wwTint(cx, '#e8ffee', .55 * w.healT / 36); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { const hh = Math.max(0, (w.hop || 0) / 160); ctx.fillStyle = 'rgba(0,0,0,' + (.28 * (1 - Math.min(.7, hh))) + ')'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 80 * s, 8 * s, 0, 0, 6.283); ctx.fill(); }   // ground shadow
    ctx.translate(w.x, w.y - (w.hop || 0) - (w.flyOff || 0)); ctx.scale((w.face || 1) * s, s);
    ctx.drawImage(cv, -WWF.AX, -WWF.FY);
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    // labels (same as every other worm)
    const T = G.teams[w.team], y = w.y - (w.hop || 0) - 96 * sc * (isMin(w) ? 1.04 : 1), bw = 46 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- movement helpers ----------
  const stride = w => WW_STRIDE * sz(w);
  const bob = w => { const ph = (((w.wwPh || 0) % 1) + 1) % 1; return Math.max(0, Math.sin(Math.PI * ((ph + .5) % 1))) * 7 * px(w); };   // a small gallop bounce (one hump per cycle)
  const WWX = {
    // one run tick toward tx: 'go' | 'done' | 'blocked'. Speeds up at the start and slows down towards tx (S.v = current speed).
    run(w, S, tx, spMax, goalPad) {
      const d = tx - w.x, ad = Math.abs(d); if (S.v == null) { S.v = spMax * .3; S.rt = 0; if (S.stuck == null) S.stuck = 0; }
      const cap = Math.max(spMax * .38, Math.min(spMax, ad * .06 + 2));
      S.v += (cap - S.v) * .16;
      if (ad <= (goalPad || 4) + .5) return 'done';
      const dir = d > 0 ? 1 : -1; w.face = dir; const x0 = w.x, step = Math.min(S.v, ad);
      if (!placeOnGround(w, w.x + dir * step) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) return 'blocked'; } else S.stuck = 0;
      w.wwPh = (w.wwPh || 0) + Math.abs(w.x - x0) / stride(w);   // the legs follow the ground
      S.rt++; w.actF = S.rt < 9 && !S.noBlend ? [WWF.IDLE, WWF.RUN, ease(S.rt / 9)] : runPose(w); w.hop = bob(w);
      if (S.rt % 7 === 0 && S.v > spMax * .5) addFx('smoke', w.x - w.face * 40 * sz(w), w.y - 4, .5 * sz(w) + .2);
      if (S.rt % 14 === 0) shake(1.5 * sz(w));
      return 'go';
    },
    // slow down, finish the stride (paws land on frame 9 / 4) and settle into the idle pose. true when finished
    stop(w, S) {
      if (!S.st && !S.rt) return true;   // never ran: nothing to slow down
      const st = S.st || (S.st = { t: 0, v: Math.max(S.v || 5, 3), t2: 0 });
      if (!st.settle) {
        if (st.tg == null) { const v = (((w.wwPh || 0) % 1) + 1) % 1 * 6; st.tg = Math.floor((w.wwPh || 0)) * 6 + (v <= 5 ? 5 : 6); }
        if ((w.wwPh || 0) * 6 < st.tg - .02 && ++st.t < 40) {
          st.v *= .82; const x0 = w.x; placeOnGround(w, w.x + w.face * st.v); w.wwPh = (w.wwPh || 0) + Math.max(Math.abs(w.x - x0) / stride(w), .04);
          w.actF = runPose(w); w.hop = bob(w) * .6; return false;
        }
        st.settle = true; st.from = ((w.wwPh || 0) * 6 >= st.tg - .5 && st.tg % 6 === 5) ? WWF.RUN + 5 : WWF.RUN; w.hop = 0;
      }
      st.t2++; w.actF = [st.from, WWF.IDLE, ease(st.t2 / 9)]; w.hop = 0;
      if (st.t2 >= 9) { S.st = null; S.v = null; S.rt = 0; w.wwPh = 0; w.actF = null; return true; }
      return false;
    },
    leapNeeded(w, tg) { if (!tg || tg.state !== 'ground') return null; const dy = tg.y - w.y; return dy < -WW_LEAP_DY ? 'up' : dy > WW_LEAP_DY ? 'down' : null; },
    groundAhead(w, dir) { const T = G.terrain, sc = w.sc || 1, x = w.x + dir * (11 * sc + 8); for (let k = 2; k <= 46; k += 4) if (T.solid(x, w.y + k)) return true; return false; },
    landSpot(w, tg, stop) {   // a free standing spot next to the target, on HIS level
      const T = G.terrain, sc = w.sc || 1, side0 = w.x <= tg.x ? -1 : 1;
      for (const f of [1, .65, .35, 0]) for (const side of [side0, -side0]) {
        const x = clamp(tg.x + side * stop * f, edgeLo(100), edgeHi(100)), y = T.surfaceBelow(x, Math.max(0, tg.y - 90)); if (y < 0 || Math.abs(y - tg.y) > 42 || y > WATER_Y - 60) continue;
        if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue; return { x, y: y - 1 };
      }
      return null;
    },
    leapStart(w, S, tg) {
      const big = isBossW(w), s = sz(w), sp = this.landSpot(w, tg, WW_REACH * s * 1.1); if (!sp) return false; const dist = Math.abs(sp.x - w.x);
      S.lp = { sp, t: 0, x0: w.x, y0: w.y, hov0: !!w.hover, c: big ? 14 : 9, k: 5, ft: Math.round(clamp(32 + dist / 16, 32, 66) * (big ? 1 : .85)), ld: big ? 22 : 15, apex: 150 * s };
      w.face = sp.x >= w.x ? 1 : -1; w.hover = true; w.hop = 0; w.actF = null; if (big) { showBanner('⚠ ' + w.name + ' leaps to ' + tg.name + '!', '#c58bff'); Snd.play('slash', .6); } return true;
    },
    leapStep(w, L) {   // crouch -> take off -> flight (arc) -> landing. true = finished
      L.t++; const t = L.t, sp = L.sp, J = WWF.JUMP, T0 = L.c + L.k, FT = L.ft, s = sz(w);
      if (t <= L.c) { w.actF = [WWF.IDLE, J, ease(t / L.c)]; return false; }
      if (t <= T0) { w.actF = [J, J + 1, (t - L.c) / L.k]; return false; }
      if (t <= T0 + FT) {
        const a = (t - T0) / FT, e = a * a * (3 - 2 * a), up = Math.max(0, L.y0 - sp.y);
        w.x = L.x0 + (sp.x - L.x0) * e; w.y = L.y0 + (sp.y - L.y0) * e; w.hop = Math.sin(Math.PI * a) * (L.apex + up * .35);
        w.actF = a < .3 ? [J + 1, J + 2, a / .3] : [J + 2, J + 3, (a - .3) / .7]; w.face = sp.x >= L.x0 ? 1 : -1; if (t % 4 === 0) addFx('smoke', w.x - w.face * 30 * s, w.y - w.hop, .35 + .2 * s); return false;
      }
      if (t === T0 + FT + 1) { w.x = sp.x; w.y = sp.y; w.hop = 0; w.hover = L.hov0; w.vx = w.vy = 0; w.state = 'ground'; shake(isBossW(w) ? 20 : 7); Snd.mp3('mk_land', isBossW(w) ? 1 : .6) /* SOUND: boss + small wolves land after their leap */; debris(w.x, w.y - 4, isBossW(w) ? 16 : 7, 'dirt'); if (isBossW(w)) { ringFx(w.x, w.y - 4, '#d9a8ff'); addFx('explosion_small', w.x, w.y - 8, 1.3); } }
      const l = t - (T0 + FT); w.hop = 0; w.actF = l < L.ld * .6 ? [J + 3, J, ease(l / (L.ld * .6))] : [J, WWF.IDLE, ease((l - L.ld * .6) / (L.ld * .4))];
      if (l > L.ld) { w.actF = null; return true; } return false;
    },
    face,
    // ---------------- 1) move first ----------------
    s_ww_move(w, S) {
      const t = S.t, s = sz(w);
      if (t === 1) { S.stuck = 0; let dir = Math.random() < .5 ? -1 : 1; if (AI.edgeNear(w, dir)) dir = -dir; if (AI.edgeNear(w, dir)) return true; S.tx = clamp(w.x + dir * rnd(WW_STEP_MIN, WW_STEP_MAX) * (isBossW(w) ? 1 : .8), 300, WORLD_W - 300); w.face = dir; S.ph = 'run'; }
      if (S.ph === 'run') { const r = this.run(w, S, S.tx, WW_RUN * s, 20 * s); if (r !== 'go' || t > 200) S.ph = 'stop'; return false; }
      return this.stop(w, S);
    },
    // ---------------- 2) run to a random player, (leap to him if he stands on floating ground), double claw slash ----------------
    s_ww_attack(w, S) {
      const t = S.t, s = sz(w), big = isBossW(w);
      if (t === 1) {
        const fs = foes(w); if (!fs.length) return true; S.tg = fs[rint(0, fs.length - 1)]; S.ph = 'go'; S.stuck = 0; S.u = 0; S.t0 = 1; face(w, S.tg);
        if (big) { showBanner('⚠ ' + w.name + ' hunts ' + S.tg.name + '!', '#c58bff'); Snd.play('slash', .6); }
      }
      const tg = S.tg;
      if (!tg || tg.state === 'dead' || tg.state === 'drown') { if (S.ph === 'leap') w.hover = false; return true; }
      const stopD = WW_REACH * s;
      if (S.ph === 'go' && !S.leaped && tg.state === 'ground') {   // player on another level -> leap up to him / run to the edge and jump down
        const need = this.leapNeeded(w, tg);
        if (need === 'up') { S.leaped = true; S.ph = 'runup'; S.v = null; S.rt = 0; if (big) showBanner('⚠ ' + w.name + ' runs for the high ground!', '#c58bff'); }
        else if (need === 'down') { S.leaped = true; S.ph = 'edge'; S.v = null; S.rt = 0; S.stuck = 0; S.et = 0; }
      }
      if (S.ph === 'runup') {   // run to the foot of the platform, then leap
        const dir = tg.x >= w.x ? 1 : -1, near = Math.abs(tg.x - w.x) < 300 * s, r = near ? 'done' : this.run(w, S, tg.x, WW_RUN * s, 300 * s);
        if (r !== 'go' || t - S.t0 > 260) { S.ph = 'runstop'; S.v = S.v || 6; } return false;
      }
      if (S.ph === 'runstop') { if (!this.stop(w, S)) return false; if (this.leapStart(w, S, tg)) S.ph = 'leap'; else { S.ph = 'go'; S.t0 = t; } return false; }
      if (S.ph === 'edge') {   // werewolf on a platform, player below: run to the edge, then jump down next to him
        const dir = tg.x >= w.x ? 1 : -1; w.face = dir; S.et++;
        const r = this.run(w, S, tg.x, WW_RUN * s, 40 * s), edge = !this.groundAhead(w, dir);
        if (edge || r !== 'go' || S.et > 240) { S.ph = 'edgestop'; } return false;
      }
      if (S.ph === 'edgestop') { if (!this.stop(w, S)) return false; if (this.leapStart(w, S, tg)) S.ph = 'leap'; else { S.ph = 'go'; S.t0 = t; } return false; }
      if (S.ph === 'leap') { if (this.leapStep(w, S.lp)) { S.lp = null; S.ph = 'go'; S.t0 = t; S.v = null; S.rt = 0; face(w, tg); S.noBlend = false; } return false; }
      if (S.ph === 'go') {
        const goal = tg.x - Math.sign(tg.x - w.x || 1) * (stopD + 34 * s), close = Math.abs(tg.x - w.x) <= stopD + 30 * s;
        const r = close ? 'done' : this.run(w, S, goal, WW_RUN * s, 8 * s); face(w, tg);
        if (r !== 'go' || t - S.t0 > 320) S.ph = 'stop'; return false;
      }
      if (S.ph === 'stop') { face(w, tg); if (this.stop(w, S)) { S.ph = 'slash'; S.u = 0; } return false; }
      // ---- the double claw: wind-up, claw 1, claw 2, follow-through, back to idle ----
      S.u++; const u = S.u; face(w, tg);
      const D = WWF.DBL; w.actF = keys([[1, WWF.IDLE], [9, D], [15, D + 1], [21, D + 2], [27, D + 3], [33, D + 4], [41, D + 5], [51, D + 5], [64, WWF.IDLE]], u);
      if (u === 18 || u === 31) {
        const k = u === 18 ? 1 : 2, dmg = dmgOf(w, WW_CLAW_MUL, WW_MIN_CLAW_MUL); let n = 0; Snd.mp3('ww_claw', big ? 1 : .8);   // SOUND: BOTH claws (the 2nd one used to be silent), boss and small wolves shake(big ? (k === 1 ? 8 : 13) : 5);
        for (const p of foes(w)) {
          const dx = (p.x - w.x) * w.face; if (dx < -WW_HIT_BACK * s || dx > WW_HIT_FRONT * s || Math.abs(p.y - w.y) > 170 * s) continue;
          n++; hurt(p, dmg); if (p.state !== 'dead') knockWorm(p, w.face * (k === 1 ? 2.2 : 5), k === 1 ? -1.4 : -3.6);
          addFx('b3_slash', p.x - w.face * 10, p.y - 50, 1.15 + .1 * k, { flip: w.face < 0 }); addFx('spark_hit', p.x, p.y - 40, 1.1);
        }
        if (!n && k === 2) addPop(w.x + w.face * 120 * s, w.y - 120 * s, 'miss', '#cdd', 16);
      }
      if (u > 64) { w.actF = null; return true; } return false;
    },
    // ---------------- 3) every 3rd turn: run to the far side, then strike forward across the whole map ----------------
    s_ww_strike(w, S) {
      const t = S.t, s = sz(w), big = isBossW(w);
      if (t === 1) {
        S.side = Math.random() < .5 ? -1 : 1; S.dir = -S.side; S.sx = S.side < 0 ? WW_EDGE_L : WW_EDGE_R; S.ex = S.side < 0 ? WW_EDGE_R : WW_EDGE_L; S.ph = 'go'; S.stuck = 0; S.hit = [];
        if (big) { showBanner('⚠ ' + w.name + ' runs to the ' + (S.side < 0 ? 'LEFT' : 'RIGHT') + ' side… then STRIKES across the map! (jump over him)', '#c58bff'); Snd.play('boom', .6); }
      }
      if (S.ph === 'go') { const r = this.run(w, S, S.sx, WW_RUN * s * 1.25, 30 * s); if (r !== 'go' || t > 330) S.ph = 'stop'; return false; }
      if (S.ph === 'stop') { if (this.stop(w, S)) { S.ph = 'wind'; S.u = 0; w.face = S.dir; } return false; }
      S.u++; const u = S.u, ST = WWF.STRIKE;
      if (S.ph === 'wind') {   // crouches, the claws gather purple power
        w.face = S.dir; w.actF = keys([[1, WWF.IDLE], [10, ST], [30, ST], [38, ST + 1]], u); w.hop = 0;
        if (u % 6 === 0) { addFx('b3_slash', w.x + w.face * 40 * s, w.y - 60 * s, .6 * s + .3, { flip: w.face < 0 }); shake(big ? 4 : 2); }
        if (u === 20 && big) { ringFx(w.x, w.y - 8, '#c58bff'); Snd.play('boom', .8); }
        if (u >= 38) { S.ph = 'dash'; S.u = 0; S.v = 0; S.dp = 0; { Snd.play('mp3_ww_berserk'); S.snT = performance.now(); } }
        return false;
      }
      if (S.ph === 'dash') {   // the dash: spinning slash frames loop while he flies across the map
        { const nw = performance.now(); if (nw - (S.snT || 0) >= WW_BERSERK_SND_GAP) { S.snT = nw; Snd.play('mp3_ww_berserk'); } }   // keep the berserk claw sound repeating for the WHOLE dash, boss and small wolves (the file is only ~0.57 s long)
        const sp =WW_DASH * s * Math.min(1, .35 + u / 12), x0 = w.x; w.face = S.dir; S.dp += sp / (130 * s);
        const ok = placeOnGround(w, w.x + S.dir * sp) && Math.abs(w.x - x0) > .05;
        const v = (S.dp % 4), i = Math.floor(v); w.actF = u < 8 ? [ST + 1, ST + 2, u / 8] : [ST + 2 + i, ST + 2 + (i + 1) % 4, v - i]; w.hop = Math.abs(Math.sin(u / 3)) * 3 * s;
        if (u % 2 === 0) (G.wwfx = G.wwfx || []).push({ x: w.x, y: w.y - w.hop, face: w.face, s: px(w), pose: w.actF, img: w.rob.act, age: 0 });
        if (u % 3 === 0) { addFx('smoke', w.x - S.dir * 50 * s, w.y - 6, .9 * s + .2); debris(w.x - S.dir * 30 * s, w.y - 4, 3, 'dirt'); }
        if (u % 8 === 0) shake(big ? 6 : 3);
        for (const p of foes(w)) {
          if (S.hit.includes(p) || p.state !== 'ground') continue;
          if (Math.abs(p.x - w.x) < WW_STRIKE_R * s && Math.abs(p.y - w.y) < 190 * s) {
            S.hit.push(p); hurt(p, dmgOf(w, WW_STRIKE_MUL, WW_MIN_STRIKE_MUL)); if (p.state !== 'dead') knockWorm(p, S.dir * 6, -7);
            addFx('b3_slash', p.x, p.y - 50, 1.6, { flip: S.dir < 0 }); addFx('b3_slash', p.x, p.y - 60, 1.3, { flip: S.dir > 0 }); addFx('spark_hit', p.x, p.y - 40, 1.4); Snd.mp3('ww_claw', big ? 1 : .8); shake(big ? 16 : 8);   // SOUND: the strike hit
          }
        }
        if (!ok || (S.ex - w.x) * S.dir <= 0 || u > 300) { S.ph = 'end'; S.u = 0; S.fin = w.actF; w.hop = 0; if (big) { debris(w.x, w.y - 4, 14, 'dirt'); ringFx(w.x, w.y - 6, '#c58bff'); } shake(big ? 14 : 6); }
        return false;
      }
      // end: skids to a halt, back to idle
      w.hop = 0; const k = ease(u / 22); w.actF = keys([[1, ST + 5], [14, ST + 5], [30, WWF.IDLE]], u);
      if (u < 14) { placeOnGround(w, w.x + S.dir * Math.max(0, 7 * s * (1 - u / 14))); if (u % 3 === 0) addFx('smoke', w.x - S.dir * 30 * s, w.y - 4, .6); }
      if (u > 30) { w.actF = null; return true; } return false;
    },
  };
  window.WWX = WWX;

  // ---------- hook the boss3 framework (the boss) ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (!isBossW(w)) return _think.call(this, w, ai);
    if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; w.wwPh = 0; return this.start(w, ai, 'ww_move'); }                                    // 1) move first
    if (!ai.b3done) { ai.b3done = true; return this.start(w, ai, ai.bspecial ? 'ww_strike' : 'ww_attack'); }                                // 2) double claw, every 3rd turn the strike forward
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('ww_') !== 0) return _step.call(this, w, ai);
    S.t++; let fin; try { fin = WWX['s_' + S.k](w, S); } catch (e) { console.error('werewolf script error', e); fin = true; }
    if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0; w.hover = false; w.wwPh = 0;
    if (S.k === 'ww_move') { ai.st = 'think'; ai.t = 10; } else this.endTurn(w, ai);
  };
  const _as = BOSS3.assets; BOSS3.assets = function (st) { return _as.call(this, st).concat([loadImage(WW_ACT).catch(() => { }), loadImage(WW_ACT_MIN).catch(() => { })]); };

  // ---------- the two small red werewolves: spawned ONCE when the game starts, never again ----------
  const _sm = summonMinions;
  summonMinions = function (boss) {
    if (!isBossW(boss)) return _sm.apply(this, arguments);
    if (boss.wwSpawned) return; boss.wwSpawned = true;
    const T = G.terrain, K = G.minionKind; if (!K) return;
    const hp = Math.max(1, Math.round(MINION_HP * (typeof ENEMY_MULT !== 'undefined' ? ENEMY_MULT : 1) * (typeof advDM === 'function' ? advDM() : 1) * (typeof BOSS_HP_MULT !== 'undefined' ? BOSS_HP_MULT : 1) * (K.hpMul || 1)));
    G.minionSeq = G.minionSeq | 0; let made = 0;
    for (let k = 0; k < 2; k++) {
      const side = k % 2 ? 1 : -1, ox = side * (230 + k * 40);
      let sx = clamp(boss.x + ox, edgeLo(120), edgeHi(120)), sy = T.surfaceBelow(sx, Math.max(0, boss.y - 90)); if (sy < 0 || sy > WATER_Y - 40) { sx = clamp(boss.x - ox, edgeLo(120), edgeHi(120)); sy = T.surfaceBelow(sx, Math.max(0, boss.y - 90)); } if (sy < 0 || sy > WATER_Y - 40) continue;
      carveSpawn(sx, sy, K.sc); G.minionSeq++;
      const m = { team: boss.team, idx: 50 + G.minionSeq, sc: K.sc, name: K.name, minion: true, hover: false, mw: K.mw, rob: K.rob, x: sx, y: sy - 2, vx: 0, vy: 0, hp, maxHp: hp, face: sx < boss.x ? 1 : -1, aim: 0, state: 'air', knocked: false, bounces: 0, wf: 0, fi: 8, walkAcc: 0, walking: 0, flash: 0, frozen: 0, dt: 0, fallPeak: 0 };
      G.worms.push(m); G.queue.push(m); made++; addFx('teleport', sx, sy - 30, 1.1);
    }
    if (made) { showBanner('⚠ ' + boss.name + ' is not alone: ' + made + ' ' + K.name + 's hunt with him!', '#ff4a4a'); Snd.play('boom', .6); shake(8); }
  };

  // ---------- the small werewolves use the same turn logic (move first -> double claw, every 3rd turn strike forward) in the shared minion turn ----------
  const _ss = AI.swarmStep;
  AI.swarmStep = function (m) {
    if (!isMin(m) || m.ghost) return _ss.call(this, m);
    if (m.state === 'dead' || m.state === 'drown') { m.done = true; return; }
    if (m.state !== 'ground' && !m.hover) return;   // still falling after a knock / spawn: wait to land
    if (m.wwSw !== G.swarm) {   // a new minion turn: start over
      m.wwSw = G.swarm; m.wwTurn = (m.wwTurn | 0) + 1; m.wwQ = ['move', m.wwTurn % 3 === 0 ? 'strike' : 'attack']; m.wwS = null; m.hover = false; m.hop = 0; m.flyOff = 0; m.actF = null; m.wwPh = 0; m.lp = null;
    }
    if (!m.wwQ || !m.wwQ.length) { m.done = true; return; }
    if (!m.wwS) m.wwS = { k: 'ww_' + m.wwQ[0], t: 0 };
    const S = m.wwS; S.t++; let fin; try { fin = WWX['s_' + S.k](m, S); } catch (e) { console.error('werewolf minion script error', e); fin = true; }
    if (fin) { m.wwQ.shift(); m.wwS = null; m.wwPh = 0; if (!m.wwQ.length) { m.wwQ = null; m.actF = null; m.hop = 0; m.hover = false; m.done = true; } }
  };

  // ---------- strike-forward after-images ----------
  const _up = BOSS3.update;
  BOSS3.update = function () {
    _up.call(this);
    if ((G.frame | 0) < 2) G.wwfx = [];
    const L = G.wwfx; if (!L || !L.length) return;
    for (const g of L) g.age++;
    G.wwfx = L.filter(g => g.age < 14);
  };
  const _dr = BOSS3.draw;
  BOSS3.draw = function (ctx) {
    _dr.call(this, ctx);
    const L = G.wwfx; if (!L || !L.length) return;
    for (const g of L) {
      const img = getImg(g.img); if (!img) continue;
      wwPose(cx, img, g.pose); ctx.save(); ctx.globalAlpha = .34 * (1 - g.age / 14); ctx.translate(g.x, g.y); ctx.scale(g.face * g.s, g.s); ctx.drawImage(cv, -WWF.AX, -WWF.FY); ctx.restore();
    }
  };
  console.log('werewolf.js loaded - Shadow Werewolf (Prism Caverns HEROIC) + 2 Blood Wolves; Lava Hound is now the HARD last boss');
})();
;


/* ======================================================================== */
/* ===== reaper_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of reaper.js - upload this file to GitHub (online game only).
   The offline app keeps using reaper.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  DEATH REAPER  (HEROIC third boss of the Soul Rift map)  -  new look from your sprite sheets + a SECOND LIFE
//
//  EVERY TURN       he flies to a random player (MOVE-FLY sprite), hits him with the scythe (ATTACK sprite), then flies back to his own spot
//  EVERY 3RD TURN   he flies to a random player again and SCREAMS: a round shockwave blasts around him (strong damage to everyone in reach)
//  EVERY 4TH TURN   AURA VOLCANO: he rises to the CENTER of the map, high in the air, and bursts his aura like a volcano - 50 aura balls (one every 0.4 s)
//                   shoot up in random directions and fall back to the ground, exploding where they land (or when they touch a player)
//  AFTER HIS SCYTHE HIT he no longer flies back home: he floats to a RANDOM spot in the air
//  IDLE             floats and sways (4 frames)
//  WHEN HE DIES     the first death plays (5 frames) ... then he RISES AGAIN right where he died (your 8 rise frames),
//                   the big game text "TIME TO DIE" plays like a short cutscene, and the battle starts again - the Reaper now has
//                   much more HP and hits harder (RP_HP_MUL / RP_RAGE below).  Only his second death ends the stage.
//
//  Sheet (adventure/boss_deathreaper_act.webp, 33 frames of 400x280, 5 per row (sheet is 2000x1960, kept under 2048 for old phones)):
//     idle 0-3 | attack 4-9 | move fly 10-13 | death 14-18 | scream 19-24 | rise 25-32
//  All frames were aligned on the hood (same anchor in every cell), and every game tick two neighbouring frames are
//  cross-faded, so the animation never jumps.  Shockwave sprite: fx/rp_scream_wave.webp (10 frames of 256x256).
//  Built on the boss3.js framework (same pattern as zeus.js / scorpion.js): it wraps BOSS3.think / step / update / draw / dmg / assets,
//  drawWorm, bodyShapes and startTurn - no other file needs changes except the <script> line in index.html.
// ============================================================================================================

const RP = { CW: 400, CH: 280, HX: 266, BY: 258, IDLE: 0, ATK: 4, FLY: 10, DEATH: 14, SCREAM: 19, RISE: 25 };
const RP_PX = 1.1;            // world pixels per sprite pixel (at the boss size 3.0)
const RP_ACT = 'adventure/boss_deathreaper_act.webp';
const RP_WAVE = 'fx/rp_scream_wave.webp';
const RP_STAND = 118;         // how far from the player he stops
const RP_WAVE_R = 390;        // reach of the scream shockwave
const RP_HP_MUL = 1.8;        // second life: health x
const RP_RAGE = 1.45;         // second life: damage x
const RP_SCREAM_MUL = 1.45;   // scream = this x the normal special damage
const RP_LET = 'adventure/rp_letters.png';      // the letters T I M E O D as pictures (300x380 each, one row) - used for the "TIME TO DIE" cutscene
const RP_SUB = 'adventure/rp_sub.png';          // "THE DEATH REAPER RISES AGAIN" as a picture
const RP_VIG = 'adventure/rp_vignette.png';     // the dark violet screen edge of the cutscene as a picture
const RP_LW = { T: 168, I: 89, M: 238, E: 148, O: 178, D: 179 };   // visible width of each letter picture
const RP_BURST = 'adventure/boss_deathreaper_burst.webp';   // aura-burst pose: 35 frames of 300x300, 6 per row (all frames same body size, hood on the same spot)
const RP_ORB = 'adventure/rp_orb.webp';                     // aura ball: 35 frames of 256x256, 6 per row (core always in the cell centre)
const RPB = { CW: 300, CH: 300, COLS: 6, HX: 150, BY: 202, K: 1.775 };   // K = how much bigger than the old sheet a burst pixel is drawn, so his body is the same size as in every other pose
const RP_VOL_EVERY = 4;       // every 4th turn = aura volcano
const RP_VOL_COUNT = 50;      // aura balls per volcano
const RP_VOL_GAP = 24;        // ticks between two balls (24 ticks = 0.4 s)
const RP_VOL_MUL = .5;        // damage of one ball = this x the normal special damage
const RP_VOL_R = 95;          // blast radius of one ball
const RP_VOL_H = 330;         // how high above the ground (at the map centre) he hovers
const RP_ORB_SZ = 140;        // drawn size of a ball (world pixels)
const RP_CUT_END = 224;       // frames the "TIME TO DIE" cutscene lasts (~3.7 s)

(function () {
  const isR = w => !!(w && w.rob && w.rob.b3 === 'reaper');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => RP_PX * (w.sc || 3) / 3;
  const baseY = w => w.y - (w.hop || 0) - (w.flyOff || 0);                // bottom of his cloak
  const wd = WEAPONS.find(x => x.id === 'C15_Reaper_Scythe' || x.id === 'C15_Death_Scythe'); if (wd) wd.art = 'M0_Blank';
  ADDITIVE.rp_scream_wave = 1;
  const WAVE_FX = { file: RP_WAVE, frames: 10, cols: 5, fw: 256, fh: 256, fps: 17, loop: false };
  Object.assign(DIVINE_FX, { rp_scream_wave: WAVE_FX }); if (Assets.fx) Assets.fx.rp_scream_wave = WAVE_FX;   // (also registered directly: this file loads after the effect list was read)

  // ---------- hit shapes / body centre ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isR(w)) return _bs(w);
    const s = px(w), fy = baseY(w);
    return [[w.x, fy - 100 * s, 66 * s, 98 * s], [w.x + (w.face || 1) * 12 * s, fy - 176 * s, 34 * s, 30 * s]];   // cloak + head
  };
  const _bc = bodyCenter; bodyCenter = w => isR(w) ? [w.x, baseY(w) - 105 * px(w)] : _bc(w);

  // ---------- poses: a frame number, or [frameA, frameB, u] = A cross-faded into B ----------
  const pp = (base, n, v) => { const m = (n - 1) * 2; v = ((v % m) + m) % m; if (v > n - 1) v = m - v; const i = Math.min(n - 2, Math.floor(v)); return [base + i, base + i + 1, ease(v - i)]; };   // ping-pong loop
  const to = (a, b, u) => [a, b, ease(u)];
  const dom = p => Array.isArray(p) ? (p[2] < .5 ? p[0] : p[1]) : p;                // the frame a pose looks most like
  const blend = (a, b, u) => to(dom(a), dom(b), u);                                  // cross-fade between two poses
  const idle = w => pp(RP.IDLE, 4, (G.frame | 0) / 10 + (w.idx | 0) * 2);
  const flyP = ph => pp(RP.FLY, 4, ph);

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = RP.CW; cv.height = RP.CH; const cx = cv.getContext('2d', { willReadFrequently: true });
  const put = (img, i, al) => { cx.globalAlpha = al; cx.drawImage(img, (i % 5) * RP.CW, Math.floor(i / 5) * RP.CH, RP.CW, RP.CH, 0, 0, RP.CW, RP.CH); };
  function pose(img, p) { cx.clearRect(0, 0, RP.CW, RP.CH); cx.globalCompositeOperation = 'source-over'; if (Array.isArray(p)) { put(img, p[0], 1); if (p[2] > .001) put(img, p[1], p[2]); } else put(img, p | 0, 1); cx.globalAlpha = 1; }
  function tint(col, a, c = cx, W = RP.CW, H = RP.CH) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  const cvB = document.createElement('canvas'); cvB.width = RPB.CW; cvB.height = RPB.CH; const cxB = cvB.getContext('2d', { willReadFrequently: true });   // same idea for the burst sheet (tinted frames)
  const putB = (img, i, al) => { cxB.globalAlpha = al; cxB.drawImage(img, (i % RPB.COLS) * RPB.CW, Math.floor(i / RPB.COLS) * RPB.CH, RPB.CW, RPB.CH, 0, 0, RPB.CW, RPB.CH); };
  function poseB(img, p) { cxB.clearRect(0, 0, RPB.CW, RPB.CH); cxB.globalCompositeOperation = 'source-over'; putB(img, p[0], 1); if (p[2] > .001) putB(img, p[1], p[2]); cxB.globalAlpha = 1; }
  const risePose = t => { const q = Math.max(0, Math.min(7, (t - 18) / 12)), i = Math.min(6, Math.floor(q)); return [RP.RISE + i, RP.RISE + i + 1, ease(q - i)]; };   // the 8 rise frames, 12 ticks each

  const mkGlow = c0 => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 3.4, 64, 64, 64); g.addColorStop(0, c0); g.addColorStop(1, 'rgba(120,30,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; };
  const GLOW1 = mkGlow('rgba(150,80,255,.16)'), GLOW2 = mkGlow('rgba(190,90,255,.30)');

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isR(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(RP_ACT); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w), sc = w.sc || 1; let p, alpha = 1;
    if (w.state === 'dead') {
      const R = G.rpc && G.rpc.b === w ? G.rpc : null;
      if (R && R.t >= 14) { p = risePose(R.t); alpha = Math.min(1, (R.t - 14) / 22); }              // he rises again, right where he fell
      else {
        const q = Math.min(1, (w.dt || 0) / 40) * 4, i = Math.min(3, Math.floor(q)); p = [RP.DEATH + i, RP.DEATH + i + 1, ease(q - i)];
        if (w.dt > 62 && !R) return; if (w.dt > 44) alpha = Math.max(0, 1 - (w.dt - 44) / 18);
        if (R && w.dt > 62) return;
      }
    } else {
      const moving = w.walking > 0 && w.state === 'ground';
      p = w.actF != null ? w.actF : idle(w);
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
    }
    const tf = w.state !== 'dead' && (w.frozen > 0 || (w.flash > 0 && (w.flash % 4) < 2) || w.healT > 0);   // tinted (frozen / hit flash / heal)? then the frame is mixed on a small canvas first
    const BR = w.state !== 'dead' && w.state !== 'drown' && w.rpBurst ? w.rpBurst : null, BU = BR ? getImg(RP_BURST) : null, mixB = BU ? BR.mix : 0;   // aura-burst pose (mixB 1 = only the burst sprite, <1 = cross-faded with the normal pose)
    if (tf) {
      if (mixB < 1) { pose(img, p); if (w.frozen > 0) tint('#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) tint('#ff4a2a', .6); else if (w.healT > 0) tint('#e8ffee', .55 * w.healT / 36); }
      if (BU) { poseB(BU, BR.p); if (w.frozen > 0) tint('#9fe4ff', .55, cxB, RPB.CW, RPB.CH); if (w.flash > 0 && (w.flash % 4) < 2) tint('#ff4a2a', .6, cxB, RPB.CW, RPB.CH); else if (w.healT > 0) tint('#e8ffee', .55 * w.healT / 36, cxB, RPB.CW, RPB.CH); }
    }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { ctx.fillStyle = 'rgba(0,0,0,.28)'; const fo = Math.min(1, (w.flyOff || 0) / 200); ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 62 * s * (1 - fo * .4), 8 * s * (1 - fo * .4), 0, 0, 6.283); ctx.fill(); }
    const by = baseY(w);
    if (w.state !== 'dead' && w.state !== 'drown') {   // a soft violet glow behind him (he is dark on a dark sky); stronger and pulsing in his second life
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .75 + .25 * Math.sin(G.frame / 9);
      ctx.drawImage(w.rpReborn ? GLOW2 : GLOW1, w.x - 190 * s, by - 105 * s - 190 * s, 380 * s, 380 * s); ctx.restore();   // (pre-drawn glow picture - no gradient is built per frame)
    }
    ctx.translate(w.x, by); ctx.scale((w.face || 1) * s, s);
    const ga0 = ctx.globalAlpha;
    if (mixB < 1) {
      ctx.globalAlpha = ga0 * (1 - mixB);
      if (tf) ctx.drawImage(cv, -RP.HX, -RP.BY);
      else {   // normal case: both neighbouring frames straight from the sheet (cross-fade)
        const A = Array.isArray(p) ? p[0] : p | 0, B = Array.isArray(p) ? p[1] : A, u = Array.isArray(p) ? p[2] : 0, ga = ctx.globalAlpha;
        const dr = i => ctx.drawImage(img, (i % 5) * RP.CW, Math.floor(i / 5) * RP.CH, RP.CW, RP.CH, -RP.HX, -RP.BY, RP.CW, RP.CH);
        dr(A); if (u > .001) { ctx.globalAlpha = ga * u; dr(B); }
      }
      ctx.globalAlpha = ga0;
    }
    if (BU) {   // the aura-burst sprite: every frame has the same body size and the hood on the same spot, so he never grows or shrinks
      ctx.save(); ctx.scale(RPB.K, RPB.K);
      if (tf) { ctx.globalAlpha = ga0 * mixB; ctx.drawImage(cvB, -RPB.HX, -RPB.BY); }
      else {
        const bd = i => ctx.drawImage(BU, (i % RPB.COLS) * RPB.CW, Math.floor(i / RPB.COLS) * RPB.CH, RPB.CW, RPB.CH, -RPB.HX, -RPB.BY, RPB.CW, RPB.CH), u = BR.p[2];
        ctx.globalAlpha = ga0 * mixB; bd(BR.p[0]); if (u > .001) { ctx.globalAlpha = ga0 * mixB * u; bd(BR.p[1]); }
      }
      ctx.restore(); ctx.globalAlpha = ga0;
    }
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    const T = G.teams[w.team], y = by - 205 * s, bw = 52 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = w.rpReborn ? '#e2b8ff' : '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- sounds ----------
  const _play = Snd.play;
  Snd.play = function (n, a) {
    if (n === 'rp_scream') {   // the scream: a falling howl + a low boom + a wide hiss
      if (!this.ctx || this.muted) return;
      this.tone('sawtooth', 1500, 240, 1.0, .26); this.tone('square', 980, 160, .9, .12, .03); this.tone('sawtooth', 2300, 600, .7, .1, .06);
      this.noise(.9, .42, 'bandpass', 3200, 500); this.tone('sine', 140, 36, .9, .6, .12); this.noise(.7, .5, 'lowpass', 1500, 80, .12); return;
    }
    if (n === 'rp_rise') {     // he rises: a deep swelling drone with wind
      if (!this.ctx || this.muted) return;
      this.tone('sine', 55, 110, 1.6, .4); this.tone('sawtooth', 80, 160, 1.4, .12, .1); this.noise(1.5, .3, 'bandpass', 400, 1800); this.tone('triangle', 220, 440, 1.2, .1, .3); return;
    }
    return _play.call(this, n, a);
  };

  // ---------- the "TIME TO DIE" cutscene (letter PICTURES drawn on the game canvas - no HTML, no CSS glow / blur, no per-frame gradients) ----------
  const CUT0 = 24, CUT_LEN = 192;   // starts at tick 24 of the rise, lasts 192 ticks (3.2 s)
  const TXT = 'TIME TO DIE', LETS = 'TIMEOD', GAP = 26, SPACE = 74;
  const clamp01 = a => Math.max(0, Math.min(1, a));
  const backOut = a => { const c = 1.9; a = clamp01(a) - 1; return 1 + (c + 1) * a * a * a + c * a * a; };   // overshoots a little, then settles = a "slam"
  function cutShow() { }
  function cutHide() { }
  function cutDraw(ctx, W, H) {
    const R = G.rpc; if (!R || R.t < CUT0) return;
    const u = R.t - CUT0, sheet = getImg(RP_LET); if (!sheet) return;
    const fadeIn = clamp01(u / 22), fadeOut = clamp01((CUT_LEN - u) / 22), pa = Math.min(fadeIn, fadeOut), e = ease(pa);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const vig = getImg(RP_VIG); if (vig) { ctx.globalAlpha = pa; ctx.drawImage(vig, 0, 0, W, H); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#000'; const bh = H * .12 * e; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);   // letterbox bars
    let tot = 0; for (const ch of TXT) tot += ch === ' ' ? SPACE : RP_LW[ch] + GAP; tot -= GAP;
    const s = Math.min(W * .76 / tot, H * .29 / 380), ty = H * .26, out = clamp01((u - (CUT_LEN - 30)) / 24);
    let x = W / 2 - tot * s / 2, k = 0;
    for (const ch of TXT) {
      if (ch === ' ') { x += SPACE * s; continue; }
      const w = RP_LW[ch], cx = x + w * s / 2, i = LETS.indexOf(ch), a = clamp01((u - (12 + k * 3)) / 13);
      if (a > 0) {
        const al = ease(Math.min(1, a * 1.6)) * (1 - out), sc = (1 + (1 - backOut(a)) * 1.7) * (1 + .2 * out) * (1 + .012 * Math.sin(u / 9 + k)), cy = ty + 3 * s * Math.sin(u / 11 + k * .8);
        const dw = 300 * s * sc, dh = 380 * s * sc;
        ctx.globalAlpha = al; ctx.drawImage(sheet, i * 300, 0, 300, 380, cx - dw / 2, cy - dh / 2, dw, dh);
        if (a < 1) { ctx.globalAlpha = al * .28 * (1 - a); ctx.drawImage(sheet, i * 300, 0, 300, 380, cx - dw * .58, cy - dh * .58, dw * 1.16, dh * 1.16); }   // soft ghost while it slams in
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (.1 + .1 * Math.sin(u / 7 + k * .9)); ctx.drawImage(sheet, i * 300, 0, 300, 380, cx - dw / 2, cy - dh / 2, dw, dh); ctx.globalCompositeOperation = 'source-over';   // pulsing glow
      }
      x += (w + GAP) * s; k++;
    }
    const sub = getImg(RP_SUB), sa = clamp01((u - 72) / 22);
    if (sub && sa > 0) { const sw = Math.min(W * .74, 1509 * s * .8), sh = sw * 150 / 1509; ctx.globalAlpha = ease(sa) * (1 - out); ctx.drawImage(sub, W / 2 - sw / 2, ty + 100 * s + H * .035 + (1 - ease(sa)) * 14 - sh / 2, sw, sh); }
    ctx.restore();
  }
  const _rg = renderGame; renderGame = function (ctx, W, H) { _rg.call(this, ctx, W, H); if (G.rpc) cutDraw(ctx, W, H); };   // drawn on top of the whole picture, in screen pixels

  // ---------- the second life ----------
  const _st = startTurn;
  startTurn = function () {
    const b = G.bossW;
    if (G.adv && b && isR(b) && b.state === 'dead' && !b.rpReborn && !G.rpc && BOSS3.foes(b).length) { beginRebirth(b); return; }
    return _st.apply(this, arguments);
  };
  function beginRebirth(b) {
    G.rpc = { b, t: 0, x: b.x, y: b.y, f: b.flyOff || 0, max0: b.maxHp };
    b.rpCut = true; G.phase = 'rpcut'; G.activeWorm = b; G.cam.free = false; G.swarm = null; G.queue = (G.queue || []).filter(q => q !== b);
    G.projs = G.projs.filter(p => p.kind === 'mine'); G.rpv = []; b.rpBurst = null;
  }
  function cutTick(R) {
    const b = R.b, t = ++R.t; G.phase = 'rpcut'; G.activeWorm = b; b.x = R.x; b.y = R.y; b.flyOff = R.f;
    const [cx0, cy0] = [R.x, R.y - R.f - 105 * px(b)], S = px(b);
    G.cam.free = true; G.cam.x += (cx0 - G.cam.x) * .08; G.cam.y += (cy0 - 40 - G.cam.y) * .08;   // the camera looks at his body for the whole cutscene
    if (t === 1) { Snd.play('boom', 1.2); shake(10); }
    if (t === 18) { Snd.play('rp_rise'); }
    if (t === 24) cutShow();
    if (t >= 20 && t < 100 && t % 10 === 0) { BOSS3.bolt(cx0 + rnd(-200, 200), cy0 - 520, cx0 + rnd(-30, 30), cy0 + rnd(-60, 60), { col: '#b06bff', w: 5, life: 10 }); if (t % 20 === 0) { shake(6); Snd.play('thunder', .6); } }
    if (t >= 20 && t < 100 && t % 14 === 0) addFx('b3_ghost_boom', cx0 + rnd(-90, 90) * S, cy0 + rnd(-100, 60) * S, .5);
    if (t === 40 || t === 70) { ringFx(cx0, cy0, '#b06bff', 0); shake(8); }
    if (t === 100) {   // the moment he is whole again
      shake(34); if (!Snd.file('rp_blast')) Snd.play('rp_scream', .8); ringFx(cx0, cy0, '#d9a8ff'); ringFx(cx0, cy0, '#ffffff', 8); G.rpFlash = 12;
      addFx('rp_scream_wave', cx0, cy0, 2.1, { alpha: .75 });
    }
    if (t >= RP_CUT_END) reviveNow(R);
  }
  function reviveNow(R) {
    const b = R.b; cutHide();
    b.state = 'ground'; b.dt = 0; b.exploded = false; b.maxHp = Math.round(R.max0 * RP_HP_MUL); b.hp = b.maxHp; b.rpReborn = true; b.rpCut = false; b.rpRage = RP_RAGE;
    b.x = R.x; b.y = R.y; b.flyOff = R.f; b.flyGoal = R.f; b.bobBase = R.f; b.vx = b.vy = 0; b.knocked = false; b.frozen = 0; b.flash = 0; b.b3 = null; b.actF = null; b.spT = 0; b.bt = 0; b.rpPost = 18;
    b.name = 'Death Reaper (Risen)';
    G.rpc = null; G.phase = 'none'; G.cam.free = false;
    addPop(b.x, b.y - R.f - 230, 'STRONGER!', '#d9a8ff', 28); showBanner('☠ The Death Reaper is back - much stronger!', '#d9a8ff');
    _st.call(null);   // the normal turn order goes on
  }

  // ---------- turn scripts ----------
  const foes = w => BOSS3.foes(w);
  const groundTop = x => { const T = G.terrain; if (!T || !T.solid) return null; for (let y = 150; y < WORLD_H; y += 4) if (T.solid(x, y)) return y; return null; };   // y of the highest solid ground at x
  const faceTo = (w, x) => { w.face = x >= w.x ? 1 : -1; };
  const RPX = {
    // flight to / from a spot: S.sx,S.sf -> tx,tf over S.dur ticks.  Returns true when he is there.
    fly(w, S, tx, tf, from) {
      const u = Math.min(1, S.u / S.dur), e = ease(u);
      if (S.u === 0) { S.sx = w.x; S.sf = w.flyOff || 0; S.ph0 = 0; }
      S.u++; w.x = S.sx + (tx - S.sx) * e; w.flyOff = S.sf + (tf - S.sf) * e; w.face = tx >= S.sx ? 1 : -1;
      S.fph = (S.fph || 0) + .21; const fp = flyP(S.fph);
      w.actF = S.u < 9 ? blend(from, fp, S.u / 8) : fp;
      if (S.u % 4 === 0) addFx('smoke', w.x - w.face * 50, baseY(w) - 80, .5);
      return S.u > S.dur;
    },
    pick(w, S) {
      const fs = foes(w); if (!fs.length) return false;
      S.tg = fs[rint(0, fs.length - 1)]; S.hx = w.x; S.hf = w.flyOff || 0; S.u = 0; S.side = (S.tg.x >= w.x) ? 1 : -1; w.flyGoal = null;
      S.dur = clamp(Math.hypot(S.tg.x - w.x, 60) / 15, 28, 62); S.ph = 'go'; return true;
    },
    target(w, S) { const tg = S.tg; return [tg.x - S.side * RP_STAND, Math.max(6, w.y - tg.y + 6)]; },
    back(w, S, fromPose) {   // fly home, settle into idle
      if (!S.bk) { S.bk = true; S.u = 0; S.dur = clamp(Math.abs(w.x - S.hx) / 15, 26, 60); S.bfrom = fromPose; }
      const done = this.fly(w, S, S.hx, S.hf, S.bfrom);
      if (S.u > S.dur - 9) w.actF = blend(flyP(S.fph), idle(w), (S.u - (S.dur - 9)) / 9);
      if (done) { w.x = S.hx; w.flyOff = S.hf; w.flyGoal = S.hf; w.bobBase = S.hf; const f = nearestFoe(w); if (f) faceTo(w, f.x); return true; }
      return false;
    },
    // ---- every turn: fly to a random player, scythe attack, fly back ----
    s_rp_attack(w, S) {
      const t = S.t;
      if (t === 1) { if (!this.pick(w, S)) return true; faceTo(w, S.tg.x); showBanner('⚠ ' + w.name + ' hunts ' + S.tg.name + '!', '#c58bff'); Snd.play('slash', .6); S.from = idle(w); }
      const tg = S.tg;
      if (S.ph === 'go') { const [tx, tf] = this.target(w, S); if (this.fly(w, S, tx, tf, S.from)) { S.ph = 'atk'; S.a = 0; S.fp = flyP(S.fph); } return false; }
      if (S.ph === 'atk') {
        const a = ++S.a; faceTo(w, tg.x); const A = RP.ATK;
        w.actF = a <= 8 ? blend(S.fp, A, a / 8) : a <= 16 ? to(A, A + 1, (a - 8) / 8) : a <= 24 ? to(A + 1, A + 2, (a - 16) / 8) : a <= 31 ? to(A + 2, A + 3, (a - 24) / 7) : a <= 36 ? to(A + 3, A + 4, (a - 31) / 5) : a <= 42 ? to(A + 4, A + 5, (a - 36) / 6) : a <= 50 ? A + 5 : to(A + 5, RP.FLY, (a - 50) / 8);
        if (a === 30) { Snd.play('mp3_rp_slash'); }
        if (a === 33 && tg.state !== 'dead' && tg.state !== 'drown') {
          hurt(tg, BOSS3.dmg(w, 1.1)); if (tg.state !== 'dead') knockWorm(tg, w.face * 5, -3.6);
          addFx('b3_slash', tg.x - w.face * 10, tg.y - 50, 1.4, { flip: w.face < 0 }); addFx('spark_hit', tg.x, tg.y - 40, 1.2); shake(12); Snd.play('hit');
        }
        if (a > 58) { S.ph = 'back'; S.fp = RP.FLY; }
        return false;
      }
      return this.roam(w, S, RP.FLY);   // after the hit he floats to a RANDOM spot in the air (he no longer flies back to his old place)
    },
    // ---- float to a random spot in the air (after the scythe hit, after the volcano) ----
    roam(w, S, fromPose) {
      if (!S.rm) {
        S.rm = true; S.u = 0; let tx = w.x;
        for (let i = 0; i < 24; i++) { tx = rnd(520, WORLD_W - 520); if (Math.abs(tx - w.x) > 320) break; }
        const gt = groundTop(tx), baseT = Math.max(300, (gt == null ? w.y : gt) - rnd(150, 280));   // 150-280 px over the ground at that spot, never higher than the top of the map
        S.rx = tx; S.rf = clamp(w.y - baseT, 60, 600); S.dur = clamp(Math.abs(w.x - tx) / 15, 26, 60); S.bfrom = fromPose;
        S.hx = S.rx; S.hf = S.rf;   // this is his new home from now on (the turn ends with him standing here)
      }
      const done = this.fly(w, S, S.rx, S.rf, S.bfrom);
      if (S.u > S.dur - 9) w.actF = blend(flyP(S.fph), idle(w), (S.u - (S.dur - 9)) / 9);
      if (done) { w.x = S.rx; w.flyOff = S.rf; w.flyGoal = S.rf; w.bobBase = S.rf; const f = nearestFoe(w); if (f) faceTo(w, f.x); return true; }
      return false;
    },
    // ---- every 4th turn: AURA VOLCANO ----
    s_rp_volcano(w, S) {
      const t = S.t, INTRO = 48, OUTRO = 56;
      if (t === 1) {
        S.from = idle(w); S.ph = 'up'; S.u = 0; const fxs = BOSS3.foes(w).map(p => p.x), tx = clamp(fxs.length ? bossFocusX(w, fxs) : WORLD_W / 2, 200, WORLD_W - 200), gt = groundTop(tx);
        S.tx = tx; S.tf = clamp(w.y - (gt == null ? w.y : gt) + RP_VOL_H, 200, 560); S.dur = clamp(Math.hypot(tx - w.x, S.tf - (w.flyOff || 0)) / 14, 36, 80);
        showBanner('⚠ ' + w.name + ' rises to the sky - AURA VOLCANO!', '#c58bff'); Snd.play('freeze', .6); G.rpv = G.rpv || [];
      }
      if (S.ph === 'up') {
        if (this.fly(w, S, S.tx, S.tf, S.from)) { S.ph = 'burst'; S.b = 0; S.fp = flyP(S.fph); w.flyGoal = S.tf; w.bobBase = S.tf; w.face = 1; Snd.play('rp_rise', .7); }
        return false;
      }
      if (S.ph === 'burst') {
        const b = ++S.b, last = INTRO + (RP_VOL_COUNT - 1) * RP_VOL_GAP;
        w.actF = S.fp; w.flyGoal = S.tf; w.bobBase = S.tf;
        let p;   // pose = [frameA, frameB, u] on the burst sheet: frames 0-14 the aura gathers, 14-26 it keeps bursting (loops), 26-34 it fades
        if (b < INTRO) { const q = Math.min(13.999, b / INTRO * 14), i = Math.floor(q); p = [i, i + 1, ease(q - i)]; }
        else if (S.out == null) p = pp(14, 13, (b - INTRO) * .11);
        else { const q = Math.min(7.999, S.out / OUTRO * 8), i = Math.floor(q); p = [26 + i, 27 + i, ease(q - i)]; }
        w.rpBurst = { p, mix: Math.min(1, b / 10) * (S.out != null && S.out > OUTRO - 10 ? Math.max(0, (OUTRO - S.out) / 10) : 1) };
        if (b > 14 && S.out == null) G.cam.shake = Math.max(G.cam.shake, 2.2);
        if (b >= INTRO && (b - INTRO) % RP_VOL_GAP === 0 && (b - INTRO) / RP_VOL_GAP < RP_VOL_COUNT) this.spawnOrb(w);
        if (b > last + 8 && S.out == null && (!G.rpv || !G.rpv.length || b > last + 260)) { S.out = 0; showBanner('The volcano dies down…', '#c58bff'); }
        if (S.out != null) { S.out++; if (S.out > OUTRO) { w.rpBurst = null; S.ph = 'away'; S.fp = RP.FLY; S.u = 0; } }
        return false;
      }
      return this.roam(w, S, RP.FLY);   // then he floats to a random spot in the air
    },
    spawnOrb(w) {   // one aura ball shoots out of his chest like lava from a volcano: up, in a random direction, then it falls
      const s = px(w), [bx, by] = bodyCenter(w), ang = rnd(-.62, .62) + (Math.random() < .5 ? 0 : rnd(-.25, .25));
      const sp = rnd(12.5, 19.5);
      (G.rpv = G.rpv || []).push({ x: bx + rnd(-26, 26) * s, y: by - 40 * s, vx: Math.sin(ang) * sp * 0.62 + rnd(-1.2, 1.2), vy: -Math.cos(ang) * sp, age: 0, ph: rnd(0, 35) | 0, w, tr: [] });
      Snd.mp3('rpa_shoot', .8); addFx('b3_ghost_boom', bx, by - 60 * s, .4);
    },
    orbBoom(o) {
      const w = o.w, x = o.x, y = o.y; o.dead = true;
      Snd.mp3('rpa_hit', .7); shake(4); addFx('explosion_small', x, y - 6, 1.15); addFx('b3_ghost_boom', x, y - 10, .8); ringFx(x, y, '#b06bff'); if (typeof debris === 'function') debris(x, y, 5, 'dirt');
      const d0 = BOSS3.dmg(w, SPECIAL_MUL * RP_VOL_MUL);
      for (const p of foes(w)) {
        const [qx, qy] = bodyCenter(p), d = Math.hypot(qx - x, qy - y); if (d > RP_VOL_R) continue; const k = d / RP_VOL_R;
        hurt(p, Math.max(1, Math.round(d0 * (1 - .4 * k)))); if (p.state !== 'dead') knockWorm(p, (qx >= x ? 1 : -1) * (2.2 - k), -3.2);
        addFx('spark_hit', qx, qy, 1);
      }
    },
    // ---- every 3rd turn: fly to a random player, SCREAM = round shockwave around him ----
    s_rp_scream(w, S) {
      const t = S.t;
      if (t === 1) { if (!this.pick(w, S)) return true; faceTo(w, S.tg.x); showBanner('⚠ ' + w.name + ' flies to ' + S.tg.name + ' and SCREAMS!', '#c58bff'); Snd.play('freeze', .6); S.from = idle(w); }
      const tg = S.tg;
      if (S.ph === 'go') { const [tx, tf] = this.target(w, S); if (this.fly(w, S, tx, tf, S.from)) { S.ph = 'sc'; S.a = 0; S.fp = flyP(S.fph); } return false; }
      if (S.ph === 'sc') {
        const a = ++S.a, C = RP.SCREAM; faceTo(w, tg.x);
        w.actF = a <= 8 ? blend(S.fp, C, a / 8) : a <= 18 ? to(C, C + 1, (a - 8) / 10) : a <= 28 ? to(C + 1, C + 2, (a - 18) / 10) : a <= 38 ? to(C + 2, C + 3, (a - 28) / 10) : a <= 46 ? to(C + 3, C + 4, (a - 38) / 8) : a <= 54 ? to(C + 4, C + 5, (a - 46) / 8) : a <= 74 ? C + 5 : to(C + 5, RP.FLY, (a - 74) / 10);
        if (a === 22) Snd.play('rp_rise', .6);
        if (a > 14 && a < 46 && a % 6 === 0) { const [ax, ay] = bodyCenter(w); addFx('b3_ghost_boom', ax + rnd(-60, 60), ay + rnd(-70, 40), .45); }
        if (a > 14 && a < 46) G.cam.shake = Math.max(G.cam.shake, 3 + (a - 14) * .12);
        if (a === 46) this.scream(w);
        if (a > 84) { S.ph = 'back'; S.fp = RP.FLY; }
        return false;
      }
      return this.back(w, S, RP.FLY);
    },
    scream(w) {   // the shockwave: a round blast around his body, strongest close to him, pushes everybody away
      const [x, y] = bodyCenter(w), d0 = BOSS3.dmg(w, SPECIAL_MUL * RP_SCREAM_MUL);
      shake(38); G.rpFlash = 12; Snd.play('mp3_rp_blast');
      addFx('rp_scream_wave', x, y, 2 * RP_WAVE_R / 256 * 1.02, { alpha: .85 }); ringFx(x, y, '#c58bff'); ringFx(x, y, '#ffffff', 7); ringFx(x, y, '#8a3cff', 14);
      for (const p of foes(w)) {
        const [px_, py_] = bodyCenter(p), d = Math.hypot(px_ - x, py_ - y); if (d > RP_WAVE_R) continue;
        const k = d / RP_WAVE_R; BOSS3.later(Math.round(k * 16), () => {
          if (p.state === 'dead' || p.state === 'drown') return;
          hurt(p, Math.max(1, Math.round(d0 * (1 - .35 * k)))); if (p.state !== 'dead') knockWorm(p, (p.x >= x ? 1 : -1) * (3.4 - 1.5 * k), -(5.2 - 2 * k));
          addFx('spark_hit', px_, py_, 1.3); addFx('b3_ghost_boom', px_, py_, .9);
        });
      }
      BOSS3.later(24, () => showBanner('SCREAM!  (everyone in the circle is hurt)', '#c58bff'));
    },
  };
  window.RPX = RPX; const RPX_foes = w => (w && w.state !== 'dead' ? BOSS3.foes(w) : aliveWorms());

  // ---------- hook the boss3 framework ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (!isR(w)) return _think.call(this, w, ai);
    if (!ai.b3done) { ai.b3done = true; ai.bmoved = true; return this.start(w, ai, (w.bt | 0) % RP_VOL_EVERY === 0 ? 'rp_volcano' : ai.bspecial ? 'rp_scream' : 'rp_attack'); }   // every turn: fly -> attack -> random spot,  every 3rd turn: fly -> scream -> back,  every 4th turn: aura volcano
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('rp_') !== 0) return _step.call(this, w, ai);
    S.t++; const fin = RPX['s_' + S.k](w, S); if (!fin) return;
    if (S.hx != null) { w.x = S.hx; w.flyOff = S.hf; w.flyGoal = S.hf; w.bobBase = S.hf; }
    w.b3 = null; w.actF = null; w.hop = 0; w.rpBurst = null; this.endTurn(w, ai);
  };
  const _dmg = BOSS3.dmg; BOSS3.dmg = function (w, mul) { const r = _dmg.call(this, w, mul); return w && w.rpRage ? Math.round(r * w.rpRage) : r; };

  const _up = BOSS3.update;
  BOSS3.update = function () {
    _up.call(this);
    if (!G.adv) return;
    if ((G.frame | 0) < 2) { G.rpc = null; G.rpFlash = 0; G.rpv = []; cutHide(); }
    if (G.rpc) cutTick(G.rpc);
    if (G.rpFlash > 0) G.rpFlash--;
    if (G.rpv && G.rpv.length) {   // the aura volcano balls: up, then down; they blow up on the ground or when they touch a player
      for (const o of G.rpv) {
        if (o.dead) continue;
        o.age++; o.vy += .36; o.x += o.vx; o.y += o.vy; if (o.age % 2 === 0) { o.tr.push([o.x, o.y]); if (o.tr.length > 5) o.tr.shift(); }
        if (o.x < -160 || o.x > WORLD_W + 160 || o.y > WORLD_H + 120) { o.dead = true; continue; }
        if (o.age > 8 && o.vy > 0) {
          let hit = G.terrain && G.terrain.solid && (G.terrain.solid(o.x, o.y + 16) || G.terrain.solid(o.x, o.y + 4));
          if (!hit) for (const p of RPX_foes(o.w)) { const [qx, qy] = bodyCenter(p); if (Math.hypot(qx - o.x, qy - o.y) < 44) { hit = true; break; } }
          if (hit) RPX.orbBoom(o);
        }
      }
      G.rpv = G.rpv.filter(o => !o.dead);
    }
    for (const w of G.worms) {
      if (!isR(w) || w.state === 'dead') continue;
      if (w.rpPost > 0) { w.rpPost--; if (!w.b3 && !(w.spT > 0)) w.actF = w.rpPost > 0 ? to(RP.RISE + 7, RP.IDLE, 1 - w.rpPost / 18) : null; }
    }
  };
  const _dr = BOSS3.draw;
  BOSS3.draw = function (ctx) {
    _dr.call(this, ctx);
    if (G.rpv && G.rpv.length) {   // aura balls (35-frame loop, the core is in the middle of every frame so they never wobble)
      const im = getImg(RP_ORB);
      if (im) for (const o of G.rpv) {
        const i = (((o.age / 2.2) | 0) + o.ph) % 35, sx = (i % 6) * 256, sy = Math.floor(i / 6) * 256;
        ctx.save();
        for (let k = 0; k < o.tr.length - 1; k++) { ctx.globalAlpha = .06 + k * .04; const q = o.tr[k], z = RP_ORB_SZ * (.55 + k * .08); ctx.drawImage(im, sx, sy, 256, 256, q[0] - z / 2, q[1] - z / 2, z, z); }
        ctx.globalAlpha = 1; ctx.drawImage(im, sx, sy, 256, 256, o.x - RP_ORB_SZ / 2, o.y - RP_ORB_SZ / 2, RP_ORB_SZ, RP_ORB_SZ);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .3; ctx.drawImage(im, sx, sy, 256, 256, o.x - RP_ORB_SZ / 2, o.y - RP_ORB_SZ / 2, RP_ORB_SZ, RP_ORB_SZ);
        ctx.restore();
      }
    }
    if (G.rpFlash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = G.rpFlash / 16 * .24; ctx.fillStyle = '#c9a0ff'; ctx.fillRect(VIEW.cx - VIEW.W / VIEW.z, VIEW.cy - VIEW.H / VIEW.z, VIEW.W * 2 / VIEW.z, VIEW.H * 2 / VIEW.z); ctx.restore(); }
  };
  const _as = BOSS3.assets; BOSS3.assets = function (st) {
    if (Assets.fx) Assets.fx.rp_scream_wave = WAVE_FX; const pre = p => loadImage(p).then(im => (im && im.decode ? im.decode().catch(() => { }) : 0)).catch(() => { });   // load AND decode now, so nothing hitches the first time it is drawn
    return _as.call(this, st).concat([pre(RP_ACT), pre(RP_BURST), pre(RP_ORB), pre(RP_WAVE), pre(RP_LET), pre(RP_SUB), pre(RP_VIG), pre('fx/b3_ghost_boom.webp'), pre('fx/b3_slash.webp'), pre('fx/spark_hit.webp')]); };
  // ---- 4TH-TURN SKILL TARGET (Zeus storm / Reaper volcano / Lava Hound rocks): where the boss goes. The skill only reaches about BOSS_FOCUS_SPAN px around him, so:
  //  players close together = he goes to the middle of them (as before); players spread far apart (one in each far corner) = he picks the NEAREST player (and a 2nd one only if that one is also inside the reach) and goes there ----
  const BOSS_FOCUS_SPAN = 800;   // TUNE: widest gap (px) between the leftmost and rightmost player he will still try to cover together
  const bossFocusX = (w, xs) => {
    const s = xs.slice().sort((a, b) => Math.abs(a - w.x) - Math.abs(b - w.x)); let lo = s[0], hi = s[0];
    for (let i = 1; i < s.length; i++) { const l = Math.min(lo, s[i]), h = Math.max(hi, s[i]); if (h - l <= BOSS_FOCUS_SPAN) { lo = l; hi = h; } }
    return (lo + hi) / 2;
  };
  console.log('reaper.js loaded - Death Reaper: new sprites, fly + scythe attack (then a random spot in the air), scream shockwave, aura volcano, rises again (TIME TO DIE)');
})();
;


/* ======================================================================== */
/* ===== demondragon_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of demondragon.js - upload this file to GitHub (online game only).
   The offline app keeps using demondragon.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  DEMONIC DRAGON BOSSES  (Frostmaw Wyrm, Cinder Drake, Void Dragon)  -  v2: NEW sprites + ROAR special
//  All three dragon bosses use ONE picture: assets/adventure/demon_dragon.png  (every frame is cut out, sized to the same head size and
//  anchored on the body, so nothing slides or jumps when the pose changes).
//  Animations in the atlas:  idle (10, loops) | walk (10, loops) | attack = ground fire (6) | fly (6) | flybr = fire breath in the air (5)
//                            roar (6) | death (14)          (the left-facing frames of your big sheet were removed - the game just mirrors him)
//
//  TURN LOGIC
//    normal turn        : WALKS a few steps -> takes aim (attack wind-up) -> spits fireballs from the mouth (ATTACK frames)
//    EVERY 2nd TURN     : takes off (fly frames) -> flies to a RANDOM player -> hovers beside him and ROARS (roar frames):
//                         every player inside DD_ROAR_R of his body is hurt + pushed back (the red circle on the ground shows the range)
//                         -> then he spits his fireballs from the air (FIRE BREATH frames, +20% damage) -> lands when the next turn starts.
//  Tune:  DD_UNIT size on screen | DD_ROAR_R roar range | DD_ROAR_MUL roar damage | DD_HOVER fly height | DD_STAND distance he stops from the player
//         DD_IDLE_T / DD_WALK_T / DD_FLAP_T = game ticks per picture | DD_XFADE = blend time between two animations
// ============================================================================================================
const DD_ATLAS = 'adventure/demon_dragon.png';
const DD_META = {"Q": 1.25, "anims": {"idle": {"f": [[0, 0, 255, 198, -153.6, -197], [257, 0, 255, 196, -153.2, -195], [514, 0, 250, 194, -150.0, -193], [766, 0, 251, 194, -150.5, -193], [1019, 0, 252, 194, -150.9, -193], [1273, 0, 252, 195, -150.6, -194], [1527, 0, 256, 196, -153.7, -195], [1785, 0, 256, 198, -153.3, -197], [2043, 0, 256, 199, -153.6, -198], [0, 201, 258, 199, -154.7, -198]]}, "walk": {"f": [[260, 201, 252, 195, -153.7, -194], [514, 201, 250, 194, -152.4, -193], [766, 201, 269, 199, -163.0, -198], [1037, 201, 290, 198, -175.3, -197], [1329, 201, 306, 199, -187.9, -198], [1637, 201, 305, 201, -193.0, -200], [1944, 201, 290, 200, -191.2, -199], [0, 404, 284, 202, -184.3, -201], [286, 404, 260, 205, -161.8, -204], [548, 404, 251, 201, -152.7, -200]]}, "attack": {"f": [[801, 404, 208, 201, -125.9, -200], [1011, 404, 217, 198, -138.1, -197], [1230, 404, 211, 201, -109.5, -200], [1443, 404, 245, 202, -131.0, -201], [1690, 404, 259, 204, -132.7, -203], [1951, 404, 245, 208, -134.5, -207]], "muzzle": [[50.5, -107.2], [54.3, -104.8], [67.6, -113.6], [67.2, -104.0], [67.4, -104.8], [67.6, -105.6]]}, "fly": {"f": [[0, 614, 251, 223, -155.5, -238.8], [253, 614, 246, 201, -151.6, -229.9], [501, 614, 237, 208, -142.8, -231.4], [740, 614, 265, 237, -169.7, -262.2], [1007, 614, 266, 213, -169.6, -244.8], [1275, 614, 250, 216, -155.6, -254.1]]}, "flybr": {"f": [[1527, 614, 301, 207, -200.3, -238.1], [1830, 614, 287, 216, -183.6, -230.1], [0, 853, 289, 190, -183.8, -212.7], [291, 853, 262, 180, -156.5, -198.4], [555, 853, 191, 168, -89.9, -188.2]], "muzzle": [[70.2, -100.9], [73.9, -100.9], [74.6, -101.4], [74.8, -101.1], [70.5, -101.0]]}, "roar": {"f": [[748, 853, 244, 182, -146.4, -211.1], [994, 853, 253, 226, -153.0, -244.0], [1249, 853, 247, 229, -147.0, -269.8], [1498, 853, 251, 230, -149.0, -261.6], [1751, 853, 257, 232, -149.8, -275.5], [2010, 853, 232, 225, -135.7, -273.5]]}, "death": {"f": [[0, 1087, 255, 192, -154.4, -191], [257, 1087, 262, 186, -162.6, -185], [521, 1087, 268, 178, -165.5, -177], [791, 1087, 298, 164, -187.7, -163], [1091, 1087, 344, 166, -208.6, -165], [1437, 1087, 414, 172, -242.5, -171], [1853, 1087, 446, 108, -248.7, -107], [0, 1281, 441, 90, -232.8, -89], [443, 1281, 449, 91, -227.8, -90], [894, 1281, 458, 90, -229.0, -89], [1354, 1281, 456, 91, -228.0, -90], [1812, 1281, 446, 85, -223.0, -84], [0, 1374, 448, 86, -224.0, -85], [450, 1374, 448, 85, -224.0, -84]]}}};
const DD_UNIT = 1.1;                       // world pixels per "idle picture pixel" (idle dragon = about 175 px tall)
const DD_SCALE = DD_UNIT / DD_META.Q;      // world pixels per atlas pixel
const DD_IDLE_T = 6, DD_WALK_T = 4, DD_FLAP_T = 5, DD_DEATH_T = 4.5, DD_XFADE = 6;
const DD_ROAR_EVERY = 2;                   // roar turn = every 2nd boss turn
const DD_ROAR_R = 330;                     // ROAR RANGE (world px, measured from the dragon's body to the middle of each player)
const DD_ROAR_MUL = 1.6;                   // roar damage = his fireball damage x this (x1.0 at the dragon ... x0.6 at the edge of the range)
const DD_HOVER = 150;                      // height he flies at
const DD_STAND = 120;                      // he stops this far (sideways) from the player he flies to
const DD_KEYS = ['frostwyrm', 'cinderdrake', 'voiddrake'];

(function () {
  const isDD = w => !!(w && w.rob && /^boss_(frostwyrm|cinderdrake|voiddrake)$/.test(w.rob.id));
  const A = DD_META.anims, WRAP = { idle: 1, walk: 1 };
  const FIRE_ATK = 4, FIRE_AIR = 2;   // picture whose mouth position the fireballs leave from (attack / fire breath)
  const snd = (n, v) => { try { Snd.play(n, v); } catch (e) { } };

  // ---- the old per-dragon sheets are not used any more: every old picture path points at the one new atlas ----
  loadImage(DD_ATLAS).catch(() => { });
  DD_KEYS.forEach(k => ['hold', 'death', 'act'].forEach(n => { Assets.img['adventure/boss_' + k + '_' + n + '.webp'] = Assets.img[DD_ATLAS]; }));

  // ---- fireball: your fireball.png for all three dragons ----
  ['C02_Frost_Breath', 'C04_Inferno_Breath', 'C10_Void_Breath'].forEach(id => {
    const wd = WEAPONS.find(x => x.id === id); if (!wd) return; const p = wd.proj;
    p.spr = 'cimg:proj/C17_Demon_Fireball_proj.png'; p.ss = .52; p.spin = .1; p.glow = '#ff7a1a'; p.add = true; p.trail = true; p.hit = 'explosion_small'; p.hs = 1; delete p.freeze;
    wd.desc = wd.desc.replace(/icy|void|flames?|Frost|Void/g, 'demon fire');
  });

  // ---- hit shapes / body centre (idle-picture px relative to his feet, mirrored with his facing) ----
  const U = DD_UNIT;
  const SH = [[5, -62, 60, 52], [68, -98, 34, 30], [-62, -40, 45, 30], [-10, -108, 50, 28]];   // body, head, tail base, wings
  const bob = w => (w.flyOff || 0) > 2 ? Math.sin((G.frame | 0) / 11 + (w.idx | 0)) * 4 : 0;
  const base = w => ({ x: w.x, y: w.y - (w.hop || 0) - (w.flyOff || 0) - bob(w) });
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isDD(w)) return _bs(w);
    const b = base(w), f = w.face || 1; return SH.map(s => [b.x + f * s[0] * U, b.y + s[1] * U, s[2] * U, s[3] * U]);
  };
  const _bc = bodyCenter; bodyCenter = w => { if (!isDD(w)) return _bc(w); const b = base(w); return [b.x + (w.face || 1) * 5 * U, b.y - 62 * U]; };

  // ---- fireballs leave from his mouth ----
  const _mw = muzzleWorld; muzzleWorld = function (w, wd) {
    if (!isDD(w)) return _mw(w, wd);
    const air = (w.flyOff || 0) > 2, m = A[air ? 'flybr' : 'attack'].muzzle[air ? FIRE_AIR : FIRE_ATK], b = base(w);
    return [b.x + (w.face || 1) * m[0] * U, b.y + m[1] * U];
  };

  // ---- per-tick clocks (walking, last shot) + landing ----
  const _uw = updateWorm; updateWorm = function (w) {
    const r = _uw.apply(this, arguments);
    if (isDD(w) && w.state !== 'dead') {
      if (w.walking > 0 && w.state === 'ground') w.dW = (w.dW | 0) + 1;
      const bt = w.breathT || 0, pb = w._pbt || 0;
      if (bt > pb && pb <= 2) w.dS = 0; else if (w.dS != null) w.dS++;   // a new burst of fireballs starts
      if (bt <= 0) w.dS = null;
      w._pbt = bt;
      if (w.ddHover && !w.ddsp && !(w.flyGoal > 0) && (w.flyOff || 0) < .6) { w.ddHover = false; w.hover = false; w.flyOff = 0; w.vx = w.vy = 0; }   // landed: normal physics again
    }
    return r;
  };

  // =================================================================================================
  //  EVERY 2nd TURN:  fly to a random player -> ROAR (range damage) -> fire from the air -> lands next turn
  // =================================================================================================
  const foesOf = w => aliveWorms().filter(e => e.team !== w.team && !bossAlly(w, e));
  const alive = p => p && p.state !== 'dead' && p.state !== 'drown';
  const ease = k => k * k * (3 - 2 * k);

  function ddCleanup(w) { w.ddsp = null; w.ddRoarF = null; w.ddFx = null; }
  function ddRoarHit(w) {   // the roar: round blast around his body, strongest close to him, pushes everybody away
    const [cx, cy] = bodyCenter(w), d0 = BOSS3.dmg(w, DD_ROAR_MUL);
    shake(30); if (!Snd.has('dd_roar')) { snd('boom', 1.2); snd('rp_scream', .9); }
    for (const p of foesOf(w)) {
      const [px, py] = bodyCenter(p), d = Math.hypot(px - cx, py - cy); if (d > DD_ROAR_R) continue;
      const k = d / DD_ROAR_R;
      hurt(p, Math.max(1, Math.round(d0 * (1 - .4 * k))));
      if (p.state !== 'dead' && p.state !== 'drown') knockWorm(p, (px >= cx ? 1 : -1) * (3.2 - 1.4 * k), -(5 - 2 * k));
      addFx('spark_hit', px, py, 1.3); addFx('explosion_small', px, py, .9);
    }
    showBanner('ROAR!  (everyone inside the red circle is hurt)', '#ff7a3a');
  }
  function ddStart(w) {
    const fs = foesOf(w); if (!fs.length || w.frozen > 0) return false;
    w.ddsp = { t: 0, ph: 'up', tg: fs[rint(0, fs.length - 1)], r: 0 };
    w.hover = true; w.ddHover = true; w.flyGoal = DD_HOVER; w.spMul = SPECIAL_MUL;   // hover = no gravity while he is scripted
    showBanner('⚠ ' + w.name + ' takes to the air!', '#ff7a3a'); snd('boom', .5);
    return true;
  }
  function ddStep(w) {   // called every tick while the special plays; true = finished
    const S = w.ddsp; if (!S) return true;
    if (w.state === 'dead' || w.state === 'drown') { ddCleanup(w); return true; }
    S.t++;
    if (!alive(S.tg)) { const fs = foesOf(w); if (!fs.length) { ddCleanup(w); return true; } S.tg = fs[rint(0, fs.length - 1)]; }
    const tg = S.tg; w.face = tg.x >= w.x ? 1 : -1;
    if (S.ph === 'up') {   // rises
      if ((w.flyOff || 0) >= DD_HOVER - 8 || S.t > 90) { S.ph = 'go'; S.t0 = S.t; S.side = tg.x >= w.x ? 1 : -1; S.fails = 0; showBanner('⚠ ' + w.name + ' flies to ' + (tg.name || 'a player') + '!', '#ff7a3a'); }
    } else if (S.ph === 'go') {   // glides to a spot beside the player, riding the ground height under him
      const tx = clamp(tg.x - S.side * DD_STAND, edgeLo(100), edgeHi(100)), dx = tx - w.x, dist = Math.abs(dx);
      if (dist <= 6 || S.fails > 8 || S.t - S.t0 > 260) { S.ph = 'roar'; S.r = 0; w.face = tg.x >= w.x ? 1 : -1; if (!Snd.file('dd_roar')) snd('freeze', .5); }
      else { const sp = Math.min(9, Math.max(2.5, dist * .12)); if (placeOnGround(w, w.x + Math.sign(dx) * Math.min(sp, dist))) S.fails = 0; else S.fails++; }
    } else if (S.ph === 'roar') {
      const r = ++S.r;
      // roar picture 0 -> 4 (mouth opens), the blast lands on picture 4, then it closes again
      w.ddRoarF = r <= 46 ? 4 * ease(r / 46) : r <= 70 ? 4 + .6 * ((r - 46) / 24) : 4.6 + .4 * Math.min(1, (r - 70) / 12);
      if (r > 8 && r < 48) { G.cam.shake = Math.max(G.cam.shake, 2 + (r - 8) * .08); w.ddFx = { k: (r - 8) / 40, mode: 'tele' }; }   // the circle grows = the range
      if (r === 48) { ddRoarHit(w); }
      if (r >= 48) w.ddFx = { k: Math.min(1, (r - 48) / 24), mode: 'wave' };
      if (r > 96) { ddCleanup(w); return true; }
    }
    return false;
  }

  // ---- hook the AI: the special turn is every 2nd boss turn and starts right away (no walking first: the flight is his movement) ----
  const _ab = AI.begin; AI.begin = function (w) {
    const r = _ab.apply(this, arguments);
    if (isDD(w)) { ddCleanup(w); this.ddPending = (w.bt | 0) % DD_ROAR_EVERY === 0; this.bspecial = this.ddPending; this.bdone = true; }   // bdone = the old "take off" special never runs
    return r;
  };
  const _au = AI.update; AI.update = function (w) {
    if (!isDD(w) || w.minion || G.phase !== 'aim') return _au.apply(this, arguments);
    if (this.st === 'ddsp') { this.reset(); if (ddStep(w)) { this.st = 'think'; this.t = 25; } return; }   // script running
    if (this.ddPending && this.st === 'think' && this.t <= 0 && w.state === 'ground') {
      this.ddPending = false; this.bmoved = true; this.reset();
      if (ddStart(w)) { this.st = 'ddsp'; return; }
    }
    return _au.apply(this, arguments);
  };

  // =================================================================================================
  //  PICTURES
  // =================================================================================================
  const tri = (t, n, T) => { const p = 2 * (n - 1), x = (t / T) % p; return x <= n - 1 ? x : p - x; };   // 0..n-1..0 (flapping)
  function pose(w) {
    const fo = w.flyOff || 0, air = fo > 2, bt = w.breathT || 0, g = G.frame | 0, off = (w.idx | 0) * 13;
    if (w.ddRoarF != null) return { row: 'roar', f: w.ddRoarF };
    if (bt > 0 && w.dS != null) {   // spitting: mouth opens, holds while the burst flies, then closes smoothly
      const s = w.dS;
      if (air) return { row: 'flybr', f: bt > 18 ? 2 + Math.min(2, s / 8) : 4 * bt / 18 };
      return { row: 'attack', f: bt > 18 ? 3 + Math.min(2, s / 8) : 5 * bt / 18 };
    }
    if (G.activeWorm === w && typeof AI !== 'undefined' && !(w.frozen > 0) && ((AI.st === 'aim' && AI.t > 0) || AI.st === 'charge')) {   // wind-up while he takes aim
      const k = AI.st === 'charge' ? 1 : Math.min(1, AI.t / 18);
      return air ? { row: 'flybr', f: 2 * k } : { row: 'attack', f: 3 * k };
    }
    if (air) return { row: 'fly', f: tri(g + off, A.fly.f.length, DD_FLAP_T) };
    if (w.walking > 0 && w.state === 'ground') return { row: 'walk', f: ((w.dW | 0) / DD_WALK_T) % A.walk.f.length };
    return { row: 'idle', f: ((g + off) / DD_IDLE_T) % A.idle.f.length };
  }
  const tc = document.createElement('canvas'); tc.width = 520; tc.height = 300; const tx = tc.getContext('2d');
  function one(ctx, img, row, i, alpha, tint) {
    const fr = A[row].f[i], sx = fr[0], sy = fr[1], sw = fr[2], sh = fr[3], ox = fr[4], oy = fr[5];
    if (tint) {
      tx.clearRect(0, 0, tc.width, tc.height); tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1; tx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = tint[1]; tx.fillStyle = tint[0]; tx.fillRect(0, 0, sw, sh);
      ctx.globalAlpha = alpha; ctx.drawImage(tc, 0, 0, sw, sh, ox, oy, sw, sh);
    } else { ctx.globalAlpha = alpha; ctx.drawImage(img, sx, sy, sw, sh, ox, oy, sw, sh); }
  }
  function blit(ctx, img, row, f, alpha, tint) {   // fractional picture number = the two neighbouring pictures are blended -> smooth motion
    const n = A[row].f.length; let i = Math.floor(f); if (i < 0) i = 0; let fr = f - i, j = i + 1;
    if (WRAP[row]) { i %= n; j %= n; } else { if (i >= n - 1) { i = n - 1; fr = 0; } j = Math.min(n - 1, j); }
    one(ctx, img, row, i, alpha, tint);
    if (fr > .03 && j !== i) one(ctx, img, row, j, alpha * fr, tint);
    ctx.globalAlpha = 1;
  }
  function drawRange(ctx, w, b) {   // the red circle = roar range (grows while he winds up, then a quick shockwave)
    const F = w.ddFx; if (!F) return; const cx = b.x + (w.face || 1) * 5 * U, cy = b.y - 62 * U;
    ctx.save(); ctx.translate(cx, cy);
    if (F.mode === 'tele') {
      const r = DD_ROAR_R * ease(Math.min(1, F.k)), t = G.frame | 0;
      ctx.fillStyle = 'rgba(255,60,20,' + (.06 + .08 * F.k) + ')'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,40,' + (.55 + .3 * Math.sin(t / 3)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * .8; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
    } else {
      const r = DD_ROAR_R * (.25 + .75 * ease(F.k)), a = 1 - F.k;
      ctx.strokeStyle = 'rgba(255,200,120,' + (.85 * a) + ')'; ctx.lineWidth = 10 * a + 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,80,30,' + (.6 * a) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * .92, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(255,90,40,' + (.12 * a) + ')'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isDD(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(DD_ATLAS); if (!img || !img.complete || !img.naturalWidth) { loadImage(DD_ATLAS).catch(() => { }); return; }
    const now = G.frame | 0, sc = w.sc || 1, fo = w.flyOff || 0, f = w.face || 1;
    if (w.state === 'dead') {   // death: he falls, lies there for a moment and fades away
      const n = A.death.f.length, df = Math.min(n - 1, w.dt / DD_DEATH_T), a = w.dt > 120 ? Math.max(0, 1 - (w.dt - 120) / 30) : 1; if (a <= 0) return;
      const fo2 = Math.max(0, fo - w.dt * 7);   // a flying dragon drops to the ground
      ctx.save(); ctx.translate(w.x, w.y - fo2); ctx.scale(f * DD_SCALE, DD_SCALE); blit(ctx, img, 'death', df, a); ctx.restore(); return;
    }
    // ---- cross-fade when he switches to ANOTHER animation (idle <-> walk <-> attack <-> fly ...) so nothing snaps ----
    const p = pose(w); let st = w._dq;
    if (!st || now < st.lg || now - st.lg > 8) st = w._dq = { row: p.row, prev: null, t0: -99, lg: now, last: p };
    if (p.row !== st.row) { st.prev = st.last; st.row = p.row; st.t0 = now; }
    st.lg = now; st.last = p;
    const xf = Math.min(1, (now - st.t0 + 1) / DD_XFADE), b = base(w);
    ctx.save();
    if (w.state === 'drown') ctx.globalAlpha = Math.max(0, 1 - w.dt / 40);
    if (w.state === 'ground' || fo + (w.hop || 0) > 0) {   // ground shadow: stays on the floor and shrinks while he is in the air
      const k = Math.max(.45, 1 - fo / 260); ctx.fillStyle = 'rgba(0,0,0,' + (.28 * k) + ')'; ctx.beginPath(); ctx.ellipse(w.x + f * 6, w.y + 1, 82 * k, 9 * k, 0, 0, 6.283); ctx.fill();
    }
    drawRange(ctx, w, b);
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(f * DD_SCALE, DD_SCALE);
    const tint = w.frozen > 0 ? ['#9fe4ff', .55] : (w.flash > 0 && (w.flash % 4) < 2) ? ['#ff4a2a', .6] : w.healT > 0 ? ['#e8ffee', .55 * w.healT / 36] : null;
    if (xf < 1 && st.prev) { blit(ctx, img, st.prev.row, st.prev.f, 1, tint); blit(ctx, img, p.row, p.f, xf, tint); } else blit(ctx, img, p.row, p.f, 1, tint);
    ctx.restore(); ctx.restore();
    if (w.state === 'drown') return;
    // ---- name / health bar / turn arrow (same as every other boss, a bit above his head) ----
    const T = G.teams[w.team], y = b.y - (fo > 2 || w.hover ? 250 : 190) * U, bw = 46 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const bb = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + bb); ctx.lineTo(w.x - 9, y - 40 + bb); ctx.lineTo(w.x + 9, y - 40 + bb); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };
  console.log('demondragon.js v2 loaded - demonic dragon bosses active (roar every ' + DD_ROAR_EVERY + 'nd turn)');
})();
;


/* ======================================================================== */
/* ===== lavahound_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of lavahound.js - upload this file to GitHub (online game only).
   The offline app keeps using lavahound.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  LAVA HOUND  (HEROIC third boss, Magma Geode)  -  NEW sprites + muzzle flame / smoke
//  The old Lava Hound sheets are gone. He is drawn from ONE picture now: assets/adventure/lava_hound.webp (your lava_hound.png).
//  Rows in the atlas (every cell is the same size, every picture is anchored on his BELLY and scaled to the same body size, so
//  nothing slides, grows, shrinks or shakes when the picture changes):
//    row 0  FLY            6 pictures  wings go up and down (ping-pong: 0-1-2-3-4-5-4-3-2-1-0, no jump at the loop point)
//    row 1  ATTACK         4 pictures  mouth opens, he spits the lava balls  (every normal turn)
//    row 2  FIRE TO FLOOR  5 pictures  rears back, roars, burns the whole floor (his special turn)
//    row 3  DEATH          6 pictures  drops out of the air and flattens on the ground
//  Smooth: pictures are blended with their neighbour all the time (a fractional picture number = two pictures mixed), and every change
//  of animation (fly <-> attack <-> floor fire) cross-fades.
//  Turn logic is NOT changed (boss3.js): new spot every turn -> lava balls from the mouth / every special turn the floor burns.
//  NEW: when a lava ball leaves his mouth a MUZZLE FLAME (assets/fx/lh_muzzle_flame.webp, aimed along the shot), MUZZLE SMOKE
//       (assets/fx/lh_muzzle_smoke.webp) and a few embers come out of the mouth. The floor-fire roar breathes a big flame jet to the floor.
//  Tune (below):  LH_UNIT size on screen | LH_FLAP_T / LH_FLAP_FAST ticks per wing picture (idle / while gliding) | LH_XFADE blend time
//                 between two animations | LH_DEATH_T ticks per death picture | LH_FLAME_S / LH_SMOKE_S size of the muzzle effects
// ============================================================================================================
const LH_ATLAS = 'adventure/lava_hound.webp', LH_FLAME = 'fx/lh_muzzle_flame.webp', LH_SMOKE = 'fx/lh_muzzle_smoke.webp';
const LH_CW = 352, LH_CH = 258, LH_AX = 146, LH_AY = 175;          // atlas cell size + belly anchor inside a cell
const LH_N = [6, 4, 5, 6];                                           // pictures per row
const LH_MOUTH = [   // mouth [x, y] of every picture, in cell pixels from the belly anchor (the lava balls / flame leave from here)
  [[125,-56],[131,-46],[134,-43],[128,-44],[132,-42],[133,-42]],
  [[126,-42],[121,-47],[126,-43],[121,-38]],
  [[144,-46],[157,-59],[164,-52],[151,-61],[152,-60]],
  [[145,-39],[157,-24],[136,-21],[125,1],[113,15],[117,23]]];
const LH_BOT = [49,47,38,38,38,38];                             // death pictures: bottom edge below the belly anchor
const LH_UNIT = .82, LH_FLAP_T = 5, LH_FLAP_FAST = 3, LH_XFADE = 7, LH_DEATH_T = 7;
const LH_FLAME_S = .62, LH_SMOKE_S = .62;
// ---- FLAME ROCK STORM (every 4th turn): he flies high above the middle of the players, powers up in flames, then flaming rocks fall slanted to the right ----
const LR_FLAME = 'adventure/lava_hound_flame.webp', LR_ROCK = 'fx/lh_flame_rock.webp', LR_HIT = 'fx/lh_rock_hit.webp';
const LR_CW = 416, LR_CH = 300, LR_AX = 178, LR_AY = 195;   // flame-hound cell (16 pictures, 4 per row) + belly anchor: same body size / same anchor as the normal atlas
const LR_RW = 288, LR_RH = 336, LR_RX = 144, LR_RY = 222, LR_RN = 10;   // flame-rock cell (rock centre fixed at RX,RY) + number of pictures used (ping-pong loop)
const LR_HW = 384, LR_HH = 256, LR_HGX = 192, LR_HGY = 230;  // rock-hit cell (16 pictures, 4 per row) + ground contact point inside the cell
const LR_EVERY = 4;               // every Nth boss turn he does the rock storm
const LR_ROCKS = 40;              // flaming rocks in the storm
const LR_SPREAD = 1.0;            // 1.0 = exactly like Zeus's float storm / the Death Reaper's aura (0 = all on his spot, 2.0 = twice as wide)
const LR_LAUNCH_H = 490;          // same launch height the Zeus storm uses to turn the Reaper's launch speeds into a landing distance
const LR_GAP = [0.2, 0.6];        // random wait between two rocks, in seconds
const LR_HOVER = 330;             // how high above the ground he floats while he powers up
const LR_DMG = .75;               // damage of ONE rock (x boss base damage), same as one Zeus strike
const LR_FALL = 46;               // frames a rock needs to fall
const LR_SLANT = .22;             // how far a rock moves to the RIGHT for every pixel it falls (0 = straight down)
const LR_DROP = 820;              // rocks start this far above where they land
const LR_RS = .62, LR_HS = .75;   // size on screen of a rock / of the ground burst (1 = picture size)
const LR_UP = 80, LR_DOWN = 60;   // frames to power up / to power down

(function () {
  const isLH = w => !!(w && w.rob && w.rob.id === 'boss_lavahound');
  const U = LH_UNIT;
  const ease = k => k * k * (3 - 2 * k), cl01 = k => k < 0 ? 0 : k > 1 ? 1 : k;
  const snd = (n, v) => { try { Snd.play(n, v); } catch (e) { } };

  // ---- load the new pictures; every OLD lava hound sheet path points at the new atlas, so the old art can never be drawn ----
  loadImage(LH_ATLAS).catch(() => { }); loadImage(LH_FLAME).catch(() => { }); loadImage(LH_SMOKE).catch(() => { });
  loadImage(LR_FLAME).catch(() => { }); loadImage(LR_ROCK).catch(() => { }); loadImage(LR_HIT).catch(() => { });
  ['hold', 'death', 'act'].forEach(n => { Assets.img['adventure/boss_lavahound_' + n + '.webp'] = Assets.img[LH_ATLAS]; });

  // ---- where his belly is (the picture is anchored here; same point the game uses for his hit-body, 40*scale above his feet line) ----
  const anchor = w => ({ x: w.x, y: w.y - (w.hop || 0) - (w.flyOff || 0) - 40 * (w.sc || 1) });
  const mouthAt = (row, f) => {   // mouth position (relative to the belly anchor) of a fractional picture number
    const n = LH_N[row], i = Math.max(0, Math.min(n - 1, Math.floor(f))), j = Math.min(n - 1, i + 1), k = cl01(f - i), a = LH_MOUTH[row][i], b = LH_MOUTH[row][j];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };

  // ---- lava balls leave from his mouth (same spot the picture shows, no matter if he is aiming or already spitting) ----
  const _mw = muzzleWorld; muzzleWorld = function (w, wd) {
    if (!isLH(w)) return _mw(w, wd);
    const m = mouthAt(1, 2), a = anchor(w);
    return [a.x + (w.face || 1) * m[0] * U, a.y + m[1] * U];
  };

  // ---- per-tick clocks: start of a spit burst ----
  const _uw = updateWorm; updateWorm = function (w) {
    const r = _uw.apply(this, arguments);
    if (isLH(w) && w.state !== 'dead') {
      const bt = w.breathT || 0, pb = w._lhpb || 0;
      if (bt > pb && pb <= 2) w.lhS = 0; else if (w.lhS != null) w.lhS++;
      if (bt <= 0) w.lhS = null;
      w._lhpb = bt;
    }
    return r;
  };

  // =================================================================================================
  //  MUZZLE EFFECTS  (flame sprite + smoke sprite + embers)
  // =================================================================================================
  const FX = () => (G.lhfx = G.lhfx || []);
  function lhMuzzle(w, big, dirDown) {
    if (!w || w.state === 'dead') return;
    const [mx, my] = muzzleWorld(w, null), f = w.face || 1;
    let ang;
    if (dirDown) ang = Math.atan2(.9, f);                       // floor-fire: the jet goes forward and down to the floor
    else { const d = aimDir(w); ang = Math.atan2(d[1], d[0]); }
    const L = FX(), k = big ? 1.7 : 1;
    L.push({ k: 'flame', x: mx, y: my, ang, age: 0, life: big ? 22 : 16, s: LH_FLAME_S * k, f });
    L.push({ k: 'glow', x: mx, y: my, age: 0, life: big ? 14 : 9, s: (big ? 120 : 70) * U });
    for (let i = 0; i < (big ? 4 : 2); i++) {   // smoke puffs drift on, rise and grow
      const sp = rnd(.6, 1.7) * (big ? 1.4 : 1), a2 = ang + rnd(-.45, .45);
      L.push({ k: 'smoke', x: mx + Math.cos(ang) * rnd(0, 24), y: my + Math.sin(ang) * rnd(0, 24), vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp - rnd(.3, .9), age: -i * 3, life: rnd(38, 56), s: LH_SMOKE_S * rnd(.7, 1.15) * k, rot: rnd(0, 6.28), vr: rnd(-.03, .03) });
    }
    for (let i = 0; i < (big ? 14 : 7); i++) {   // embers
      const a2 = ang + rnd(-.5, .5), sp = rnd(2.5, 7.5) * (big ? 1.2 : 1);
      L.push({ k: 'ember', x: mx, y: my, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, age: 0, life: rnd(16, 34), r: rnd(1.4, 3.2) });
    }
  }
  // every lava ball that leaves the mouth (volley / single shot / burst) = one muzzle flash
  const _ls = launchShot; launchShot = function (w) {
    const r = _ls.apply(this, arguments);
    if (isLH(w)) lhMuzzle(w, false, false);
    return r;
  };

  function lhFxUpdate() {
    if ((G.frame | 0) < 2) G.lhfx = [];
    const L = G.lhfx; if (!L || !L.length) return;
    for (const e of L) {
      e.age++;
      if (e.k === 'smoke' && e.age > 0) { e.x += e.vx; e.y += e.vy; e.vx *= .965; e.vy = e.vy * .97 - .012; e.rot += e.vr; }
      else if (e.k === 'ember') { e.x += e.vx; e.y += e.vy; e.vx *= .96; e.vy = e.vy * .96 + .22; }
    }
    G.lhfx = L.filter(e => e.age < e.life);
  }
  function lhFxDraw(ctx) {
    const L = G.lhfx; if (!L || !L.length) return;
    const fl = getImg(LH_FLAME), sm = getImg(LH_SMOKE);
    // smoke first (normal blending, behind the fire)
    if (sm && sm.complete && sm.naturalWidth) for (const e of L) {
      if (e.k !== 'smoke' || e.age < 0) continue;
      const p = e.age / e.life, fi = Math.min(7, Math.floor(p * 8)), a = Math.min(1, e.age / 5) * (1 - p * .35), s = e.s * (1 + p * .9);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.drawImage(sm, (fi % 4) * 192, Math.floor(fi / 4) * 192, 192, 192, -96 * s, -96 * s, 192 * s, 192 * s); ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const e of L) {
      if (e.k === 'flame' && fl && fl.complete && fl.naturalWidth) {
        const fi = Math.min(7, Math.floor(e.age / e.life * 8)), s = e.s;
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); if (Math.cos(e.ang) < 0) ctx.scale(1, -1); ctx.globalAlpha = 1;
        ctx.drawImage(fl, (fi % 4) * 256, Math.floor(fi / 4) * 192, 256, 192, -28 * s, -96 * s, 256 * s, 192 * s); ctx.restore();
      } else if (e.k === 'glow') {
        const p = e.age / e.life, r = e.s * (.6 + .6 * p), g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, r);
        g.addColorStop(0, 'rgba(255,240,170,' + (.85 * (1 - p)) + ')'); g.addColorStop(.45, 'rgba(255,140,40,' + (.45 * (1 - p)) + ')'); g.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 6.283); ctx.fill();
      } else if (e.k === 'ember') {
        const p = e.age / e.life; ctx.globalAlpha = 1 - p; ctx.fillStyle = p < .4 ? '#fff0a0' : '#ff8a2a'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (1 - p * .5), 0, 6.283); ctx.fill();
      }
    }
    ctx.restore();
  }
  const _up = BOSS3.update; BOSS3.update = function () { _up.call(this); if (G.adv) lhFxUpdate(); };
  const _dr = BOSS3.draw; BOSS3.draw = function (ctx) { _dr.call(this, ctx); lhFxDraw(ctx); };

  // floor-fire special: big flame jet from the mouth to the floor at the climax of the roar (boss3.js burns the floor at the same tick)
  const BURN_PEAK = 40;
  const _ub = BOSS3.update; BOSS3.update = function () {
    _ub.call(this);
    if (!G.adv) return;
    for (const w of G.worms) {
      if (!isLH(w) || w.state === 'dead' || w.state === 'drown') continue;
      if (w.spT > 0 && w.rob.spec === 'burn') {
        if (w.spT === BURN_PEAK - 2) { lhMuzzle(w, true, true); if (!Snd.file('lh_flame')) snd('flame', .9); }
        else if (w.spT > BURN_PEAK && w.spT < BURN_PEAK + 32 && w.spT % 5 === 0) lhMuzzle(w, false, true);
      }
    }
  };

  // =================================================================================================
  //  PICTURES
  // =================================================================================================
  const tri = (t, n, T) => { const p = 2 * (n - 1), x = (t / T) % p; return x <= n - 1 ? x : p - x; };   // 0..n-1..0 (wings up / down / back)
  function pose(w) {
    const g = G.frame | 0, off = (w.idx | 0) * 13, bt = w.breathT || 0;
    if (w.spT > 0 && w.rob.spec === 'burn') {   // special: rears back, roars (fire to the floor at the peak), closes his mouth again
      const t = w.spT;
      return { row: 2, f: t < BURN_PEAK ? 4 * ease(cl01(t / BURN_PEAK)) : t < BURN_PEAK + 30 ? 4 : 4 * (1 - ease(cl01((t - BURN_PEAK - 30) / 28))) };
    }
    if (bt > 0 && w.lhS != null) {   // spitting: the mouth opens, stays open while the burst flies, then closes smoothly
      const s = w.lhS;
      return { row: 1, f: bt > 18 ? 1.4 + Math.min(1.6, s / 9) : 3 * bt / 18 };
    }
    if (G.activeWorm === w && typeof AI !== 'undefined' && !(w.frozen > 0) && ((AI.st === 'aim' && AI.t > 0) || AI.st === 'charge')) {   // wind-up while he takes aim
      return { row: 1, f: 1.4 * (AI.st === 'charge' ? 1 : Math.min(1, AI.t / 18)) };
    }
    const gl = !!(w.b3 && w.b3.k === 'hop');   // gliding to a new spot = faster wing beat
    return { row: 0, f: tri(g + off, LH_N[0], gl ? LH_FLAP_FAST : LH_FLAP_T) };
  }
  const tc = document.createElement('canvas'); tc.width = LH_CW; tc.height = LH_CH; const tx = tc.getContext('2d');
  function one(ctx, img, row, i, alpha, tint) {
    const sx = i * LH_CW, sy = row * LH_CH;
    if (tint) {
      tx.clearRect(0, 0, LH_CW, LH_CH); tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1; tx.drawImage(img, sx, sy, LH_CW, LH_CH, 0, 0, LH_CW, LH_CH);
      tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = tint[1]; tx.fillStyle = tint[0]; tx.fillRect(0, 0, LH_CW, LH_CH);
      ctx.globalAlpha = alpha; ctx.drawImage(tc, 0, 0, LH_CW, LH_CH, -LH_AX, -LH_AY, LH_CW, LH_CH);
    } else { ctx.globalAlpha = alpha; ctx.drawImage(img, sx, sy, LH_CW, LH_CH, -LH_AX, -LH_AY, LH_CW, LH_CH); }
  }
  function blit(ctx, img, row, f, alpha, tint) {   // fractional picture number = the two neighbouring pictures are blended -> smooth motion
    const n = LH_N[row]; let i = Math.floor(f); if (i < 0) i = 0; let fr = f - i, j = i + 1;
    if (i >= n - 1) { i = n - 1; fr = 0; } j = Math.min(n - 1, j);
    one(ctx, img, row, i, alpha, tint);
    if (fr > .03 && j !== i) one(ctx, img, row, j, alpha * fr, tint);
    ctx.globalAlpha = 1;
  }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isLH(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(LH_ATLAS); if (!img || !img.complete || !img.naturalWidth) { loadImage(LH_ATLAS).catch(() => { }); return; }
    const now = G.frame | 0, sc = w.sc || 1, fo = w.flyOff || 0, f = w.face || 1, a0 = anchor(w);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (w.state === 'dead') {   // death: drops out of the air, flattens on the ground, lies there for a moment and fades away
      const df = Math.min(LH_N[3] - 1, w.dt / LH_DEATH_T), al = w.dt > 130 ? Math.max(0, 1 - (w.dt - 130) / 30) : 1; if (al <= 0) return;
      const fo2 = Math.max(0, fo - w.dt * 7), hb = 40 * sc - LH_BOT[0] * U, gk = ease(cl01((df - 1) / 2));
      const i = Math.min(LH_N[3] - 1, Math.floor(df)), j = Math.min(LH_N[3] - 1, i + 1), L = LH_BOT[i] + (LH_BOT[j] - LH_BOT[i]) * cl01(df - i);
      const ay = w.y - fo2 - hb * (1 - gk) - L * U;   // alive-height at the first picture, standing on the floor at the flat ones
      ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(0,0,0,' + (.28 * al) + ')'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 86, 9, 0, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(w.x, ay); ctx.scale(f * U, U); blit(ctx, img, 3, df, al); ctx.restore(); return;
    }
    // ---- cross-fade when he switches to ANOTHER animation (fly <-> attack <-> floor fire) so nothing snaps ----
    const p = pose(w); let st = w._lq;
    if (!st || now < st.lg || now - st.lg > 8) st = w._lq = { row: p.row, prev: null, t0: -99, lg: now, last: p };
    if (p.row !== st.row) { st.prev = st.last; st.row = p.row; st.t0 = now; }
    st.lg = now; st.last = p;
    const xf = Math.min(1, (now - st.t0 + 1) / LH_XFADE);
    ctx.save();
    if (w.state === 'drown') ctx.globalAlpha = Math.max(0, 1 - w.dt / 40);
    { const k = Math.max(.45, 1 - fo / 260); ctx.fillStyle = 'rgba(0,0,0,' + (.28 * k) + ')'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 86 * k, 9 * k, 0, 0, 6.283); ctx.fill(); }   // ground shadow shrinks while he is high
    ctx.save(); ctx.translate(a0.x, a0.y); ctx.scale(f * U, U);
    const tint = w.frozen > 0 ? ['#9fe4ff', .55] : (w.flash > 0 && (w.flash % 4) < 2) ? ['#ff4a2a', .6] : w.healT > 0 ? ['#e8ffee', .55 * w.healT / 36] : null;
    if (!(w.lhB >= 1)) { if (xf < 1 && st.prev) { blit(ctx, img, st.prev.row, st.prev.f, 1, tint); blit(ctx, img, p.row, p.f, xf, tint); } else blit(ctx, img, p.row, p.f, 1, tint); }
    if (w.lhB > 0 && w.lhP != null) { const fi = getImg(LR_FLAME); if (fi && fi.complete && fi.naturalWidth) blitF(ctx, fi, w.lhP, Math.min(1, w.lhB), tint); else loadImage(LR_FLAME).catch(() => { }); }   // powered up: flaming Lava Hound
    ctx.restore(); ctx.restore();
    if (w.state === 'drown') return;
    // ---- name / health bar / turn arrow (same as every other boss, above his wing) ----
    const T = G.teams[w.team], y = a0.y - 178 * U, bw = 46 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const bb = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + bb); ctx.lineTo(w.x - 9, y - 40 + bb); ctx.lineTo(w.x + 9, y - 40 + bb); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // =================================================================================================
  //  FLAME ROCK STORM  (every 4th turn)
  //  1) he glides to the MIDDLE of the players and rises high above them   2) he powers up (flaming Lava Hound pictures, 16 steps)
  //  3) 40 flaming rocks fall from the sky, slanted to the right, spread like Zeus's storm, each one damages the players where it lands   4) he calms down and comes back down
  // =================================================================================================
  const LR_OFF = () => {   // distance of a rock from his spot: same random launch angle / speed / gravity as the Death Reaper's aura ball (and Zeus's float storm) x LR_SPREAD
    const ang = rnd(-.62, .62) + (Math.random() < .5 ? 0 : rnd(-.25, .25)), sp = rnd(12.5, 19.5), g = .36;
    const vx = Math.sin(ang) * sp * .62 + rnd(-1.2, 1.2), vy = -Math.cos(ang) * sp, T = (-vy + Math.sqrt(vy * vy + 2 * g * LR_LAUNCH_H)) / g;
    return (vx * T + rnd(-26, 26) * 1.1) * LR_SPREAD;
  };
  // ---- NORMAL TURN MOVE (boss3.js s_hop picks a spot only between x 520 and 2300): the Lava Hound may fly ANYWHERE now, to the very left / right of the map ----
  const _hopLH = BOSS3.s_hop;
  BOSS3.s_hop = function (w, S) {
    if (isLH(w) && S.t > 150 && S.t <= 460 && S.tx != null && Math.abs(S.tx - w.x) > 9) {   // the original stops flying after 150 ticks (~1200 px): he keeps going until he is really there (corner to corner = 3400 px)
      const dir = S.tx >= w.x ? 1 : -1; w.face = dir; if (!placeOnGround(w, w.x + dir * 8)) w.x += dir * 8; return false;
    }
    const r = _hopLH.call(this, w, S);
    if (isLH(w) && S.t === 1) {   // pick a SHOOTING SPOT: beside a player (330 - 560 px sideways, never on top of anyone), so the lava balls can really reach him from the air
      const lo = edgeLo(60), hi = edgeHi(60), fs = this.foes(w), free = x => !fs.some(f => Math.abs(f.x - x) < 280); let x = null;
      for (let i = 0; i < 30 && x == null; i++) {
        let c;
        if (fs.length && i < 22) { const tg = fs[rint(0, fs.length - 1)], side = Math.random() < .5 ? -1 : 1; c = tg.x + side * rnd(330, 560); if (c < lo || c > hi) c = tg.x - side * rnd(330, 560); }
        else c = rnd(lo, hi);
        if (c >= lo && c <= hi && free(c) && Math.abs(c - w.x) > 150) x = c;
      }
      if (x == null) { x = rnd(lo, hi); for (let i = 0; i < 20 && !free(x); i++) x = rnd(lo, hi); }
      S.tx = x; S.noShot = 0;
    }
    return r;
  };
  // ---- no good shot from here (the player is under him / out of reach)? he flies to ANOTHER spot and tries again (up to 3 times) instead of shooting far and missing ----
  const _abLH = AI.begin; AI.begin = function (w) { const r = _abLH.apply(this, arguments); this.lhRe = 0; return r; };
  const _apLH = AI.afterPlan; AI.afterPlan = function (w) {
    if (isLH(w) && !this.plan && (this.lhRe | 0) < 3 && G.timer >= 420) { this.lhRe = (this.lhRe | 0) + 1; this.b3hop = false; this.st = 'think'; this.t = 8; return; }
    return _apLH.apply(this, arguments);
  };
  const _thLR = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (isLH(w) && ai.bmoved && !ai.b3done && !ai.bspecial && (w.bt | 0) % LR_EVERY === 0) {   // (turns 12, 24 ...: the floor-fire special always wins, it is never skipped)
      ai.b3done = true; return this.start(w, ai, 'lhrain'); }
    return _thLR.call(this, w, ai);
  };
  BOSS3.s_lhrain = function (w, S) {
    const t = S.t, c = B3_BY_KIND[w.rob.b3] || {}, home = c.fly || 120;
    if (t === 1) {
      const xs = this.foes(w).map(p => p.x);
      S.tx = clamp(xs.length ? bossFocusX(w, xs) : w.x, edgeLo(60), edgeHi(60)); S.ph = 0;   // FIX: he can fly to the very corners now (it was 200 .. WORLD_W - 200, so a player in the corner never got the rocks)
       S.n = 0; S.next = 0; S.last = 0;
      w.lhP = 0; w.lhB = 0; w.flyGoal = LR_HOVER; w.bobBase = LR_HOVER;
      showBanner('🔥 ' + w.name + ' flies above you and powers up!', '#ff9a3a');
    }
    const ft = nearestFoe(w);
    if (S.ph === 0) {   // glide to the middle of the players and rise
      const dx = S.tx - w.x, dir = dx >= 0 ? 1 : -1, sp = 8; w.face = dir;
      if (Math.abs(dx) > sp) { if (!placeOnGround(w, w.x + dir * sp)) w.x += dir * sp; }
      w.flyGoal = LR_HOVER;
      if ((Math.abs(dx) <= sp + 1 && (w.flyOff || 0) >= LR_HOVER - 6) || t > 480) { S.ph = 1; S.t1 = t; if (ft) w.face = ft.x >= w.x ? 1 : -1;
        G.lhUpOn = true; if (!Snd.file('lh_up', .85)) snd('flame', .8); }   // power-up flame sound (long file: it is faded out when he powers down, see lrUpdate)
      return false;
    }
    const bob = Math.sin(t / 22) * 6; w.flyGoal = LR_HOVER + bob;
    if (ft) w.face = ft.x >= w.x ? 1 : -1;
    if (S.ph === 1) {   // power up: the flames grow picture by picture
      const u = Math.min(1, (t - S.t1) / LR_UP); w.lhP = 15 * u; w.lhB = Math.min(1, (t - S.t1) / 14);
      if ((t - S.t1) === 24) { shake(8); ringFx(w.x, w.y - (w.flyOff || 0) - 40, '#ff9a3a'); }
      if (u >= 1) { S.ph = 2; S.t2 = t; shake(14); snd('boom', .8); ringFx(w.x, w.y - (w.flyOff || 0) - 40, '#fff0a0', 6); }
      return false;
    }
    if (S.ph === 2) {   // rain: the flames burn at full power while the rocks fall
      w.lhB = 1; const m = 8, v = (((t - S.t2) / 5) % m + m) % m; w.lhP = 11 + (v > 4 ? m - v : v);   // pictures 11 -> 15 -> 11 ...
      if (S.n < LR_ROCKS && t >= S.next) {
        S.n++; S.next = t + Math.round(rnd(LR_GAP[0], LR_GAP[1]) * 60); S.last = t;
        let x = 0, y = -1; for (let i = 0; i < 30; i++) { x = w.x + LR_OFF(); if (x < edgeLo(60) || x > edgeHi(60)) continue;   // FIX: rocks land on the whole walkable ground, corners included (was 120 .. WORLD_W - 120)
 y = G.terrain.surfaceBelow(x, 0); if (y >= 0 && y < WATER_Y - 30) break; y = -1; }
        if (y < 0) { x = clamp(w.x, edgeLo(60), edgeHi(60)); y = G.terrain.surfaceBelow(x, 0); if (!(y >= 0 && y < WATER_Y - 30)) y = -1; }
        if (y >= 0) { (G.lhrock = G.lhrock || []).push({ gx: x, gy: y, age: 0, life: LR_FALL, d: this.dmg(w, LR_DMG), w, fr: rint(0, LR_RN - 1) }); ringFx(x, y - 4, '#ff8a3a'); Snd.file('lh_rock_fall', .6); }
      }
      if (S.n >= LR_ROCKS && t > S.last + LR_FALL + 24) { S.ph = 3; S.t3 = t; }
      return false;
    }
    // power down: the flames die out, he comes back down to his normal height
    if (G.lhUpOn && t === S.t3 + 1) { G.lhUpOn = false; Snd.stopFile('lh_up', .9); }
    const u = Math.min(1, (t - S.t3) / LR_DOWN); w.lhP = 15 * (1 - u); w.lhB = u < .7 ? 1 : 1 - (u - .7) / .3; w.flyGoal = u < .5 ? LR_HOVER + bob : home; w.bobBase = home;
    if (u >= 1 && (Math.abs((w.flyOff || 0) - home) < 6 || t > S.t3 + 220)) { w.lhP = null; w.lhB = 0; w.flyGoal = home; w.bobBase = home; if (ft) w.face = ft.x >= w.x ? 1 : -1; return true; }
    return false;
  };

  const lrHas = p => { const im = getImg(p); return !!(im && im.naturalWidth > 1); };   // is this picture really in assets/?
  function lrUpdate() {
    if (G.lhUpOn && ((G.frame | 0) < 2 || !G.worms.some(w => isLH(w) && w.state !== 'dead' && w.state !== 'drown' && w.lhP != null) || !G.adv)) { G.lhUpOn = false; Snd.stopFile('lh_up', .7); }   // power-up sound ends when the flames die out
    if ((G.frame | 0) < 2) G.lhrock = [];
    const L = G.lhrock; if (!L || !L.length) return;
    for (const r of L) {
      r.age++;
      if (r.age === r.life) {   // lands: damage to every player near the spot (same falloff as any explosion), ground burst, shake
        explode(r.gx, r.gy - 14, 72, r.d, { owner: r.w, fx: null, carve: 0, knock: 6 }); shake(9); if (!Snd.file('lh_rock_hit', .8)) snd('boom', .55);
        if (lrHas(LR_HIT)) (G.lhfx = G.lhfx || []).push({ k: 'rhit', x: r.gx, y: r.gy, age: 0, life: 26 });
        else addFx('b3_lava_hit', r.gx, r.gy - 44, 1.5);   // FIX: fx/lh_rock_hit.webp is not there -> the hit still animates with fx/b3_lava_hit.webp
      }
    }
    G.lhrock = L.filter(r => r.age <= r.life);
  }
  function lrDraw(ctx) {
    const L = G.lhrock, H = G.lhfx; const rk = getImg(LR_ROCK), ht = getImg(LR_HIT);
    if (L && L.length && rk && rk.complete && rk.naturalWidth) {
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (const r of L) {
        if (r.age >= r.life) continue;
        const p = r.age / r.life, e = Math.pow(p, 1.5), y0 = r.gy - LR_DROP, x0 = r.gx - LR_SLANT * LR_DROP;
        const x = x0 + (r.gx - x0) * e, y = y0 + (r.gy - 14 - y0) * e, fr = Math.floor(r.age / 2 + r.fr), m = 2 * (LR_RN - 1), v = ((fr % m) + m) % m, i = v > LR_RN - 1 ? m - v : v;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.atan(LR_SLANT)); ctx.scale(LR_RS, LR_RS); ctx.globalAlpha = Math.min(1, r.age / 5);   // flames trail up-left, the rock falls down-right
        ctx.drawImage(rk, (i % 4) * LR_RW, Math.floor(i / 4) * LR_RH, LR_RW, LR_RH, -LR_RX, -LR_RY, LR_RW, LR_RH); ctx.restore();
      }
      ctx.restore();
    }
    if (L && L.length && !lrHas(LR_ROCK)) {   // FIX: fx/lh_flame_rock.webp is not there -> the falling rocks are drawn with fx/b3_flame.webp so they are not invisible
      const bf = getImg('fx/b3_flame.webp');
      if (bf && bf.naturalWidth > 1) for (const r of L) {
        if (r.age >= r.life) continue;
        const e = Math.pow(r.age / r.life, 1.5), x0 = r.gx - LR_SLANT * LR_DROP, y0 = r.gy - LR_DROP, i = (Math.floor(r.age / 3) + r.fr) % 8;
        ctx.save(); ctx.translate(x0 + (r.gx - x0) * e, y0 + (r.gy - 14 - y0) * e); ctx.rotate(-Math.atan(LR_SLANT)); ctx.globalAlpha = Math.min(1, r.age / 5);
        ctx.drawImage(bf, (i % 4) * 128, Math.floor(i / 4) * 128, 128, 128, -44, -62, 88, 88); ctx.restore();
      }
    }
    if (H && H.length && ht && ht.complete && ht.naturalWidth) {
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (const e of H) {
        if (e.k !== 'rhit') continue;
        const fi = Math.min(15, Math.floor(e.age / e.life * 16)); ctx.save(); ctx.translate(e.x, e.y + 4); ctx.scale(LR_HS, LR_HS);
        ctx.drawImage(ht, (fi % 4) * LR_HW, Math.floor(fi / 4) * LR_HH, LR_HW, LR_HH, -LR_HGX, -LR_HGY, LR_HW, LR_HH); ctx.restore();
      }
      ctx.restore();
    }
  }
  const _upLR = BOSS3.update; BOSS3.update = function () { _upLR.call(this); if (G.adv) lrUpdate(); };
  const _drLR = BOSS3.draw; BOSS3.draw = function (ctx) { _drLR.call(this, ctx); lrDraw(ctx); };

  // flame-hound pictures (power-up): same blending as the normal ones
  const tfc = document.createElement('canvas'); tfc.width = LR_CW; tfc.height = LR_CH; const tfx = tfc.getContext('2d');
  function oneF(ctx, img, i, alpha, tint) {
    const sx = (i % 4) * LR_CW, sy = Math.floor(i / 4) * LR_CH;
    if (tint) {
      tfx.clearRect(0, 0, LR_CW, LR_CH); tfx.globalCompositeOperation = 'source-over'; tfx.globalAlpha = 1; tfx.drawImage(img, sx, sy, LR_CW, LR_CH, 0, 0, LR_CW, LR_CH);
      tfx.globalCompositeOperation = 'source-atop'; tfx.globalAlpha = tint[1]; tfx.fillStyle = tint[0]; tfx.fillRect(0, 0, LR_CW, LR_CH);
      ctx.globalAlpha = alpha; ctx.drawImage(tfc, 0, 0, LR_CW, LR_CH, -LR_AX, -LR_AY, LR_CW, LR_CH);
    } else { ctx.globalAlpha = alpha; ctx.drawImage(img, sx, sy, LR_CW, LR_CH, -LR_AX, -LR_AY, LR_CW, LR_CH); }
  }
  function blitF(ctx, img, f, alpha, tint) {
    f = Math.max(0, Math.min(15, f)); const i = Math.floor(f), fr = f - i, j = Math.min(15, i + 1);
    oneF(ctx, img, i, alpha, tint); if (fr > .03 && j !== i) oneF(ctx, img, j, alpha * fr, tint); ctx.globalAlpha = 1;
  }
  // ---- 4TH-TURN SKILL TARGET (Zeus storm / Reaper volcano / Lava Hound rocks): where the boss goes. The skill only reaches about BOSS_FOCUS_SPAN px around him, so:
  //  players close together = he goes to the middle of them (as before); players spread far apart (one in each far corner) = he picks the NEAREST player (and a 2nd one only if that one is also inside the reach) and goes there ----
  const BOSS_FOCUS_SPAN = 800;   // TUNE: widest gap (px) between the leftmost and rightmost player he will still try to cover together
  const bossFocusX = (w, xs) => {
    const s = xs.slice().sort((a, b) => Math.abs(a - w.x) - Math.abs(b - w.x)); let lo = s[0], hi = s[0];
    for (let i = 1; i < s.length; i++) { const l = Math.min(lo, s[i]), h = Math.max(hi, s[i]); if (h - l <= BOSS_FOCUS_SPAN) { lo = l; hi = h; } }
    return (lo + hi) / 2;
  };
  console.log('lavahound.js loaded - new Lava Hound sprites + muzzle flame/smoke active');
})();
;


/* ======================================================================== */
/* ===== skeletonking_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of skeletonking.js - upload this file to GitHub (online game only).
   The offline app keeps using skeletonking.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  SKELETON KING  (replaces the old Stormbone Giant, the creature boss of Voltspire Citadel / "Bone Throne", HARD + HEROIC)
//  New look from your skeleton_king_action.png.  Same logic as the old boss, new animations:
//
//  EVERY TURN       he MOVES FIRST (RUN frames) to get a new angle, aims (cocked arm), then THROWS A BONE (ATTACK frames).
//                   The flying picture is your bone (assets/proj/C03_Storm_Skull_proj.png).  The bone leaves his hand on the release frame.
//  EVERY 3RD TURN   he RUNS to a random player, JUMPS next to him (JUMP frames) and SMASHES the ground (SMASH frames).
//                   A SMOKE sprite (assets/fx/sk_smash_smoke.webp) bursts at the ground, everybody standing on the ground near the
//                   fist takes a little more damage than the bone (KG_SMASH_MUL below).  Players in the air are safe.
//  IDLE             one single still frame (idle frame 1 of your sheet).     DEATH  six death frames, then he fades away.
//
//  Sheet (assets/adventure/boss_stormbone_act.webp, 33 frames of 320x210, 6 per row, 1920x1260):
//     idle 0-5 | attack 6-11 | smash 12-17 | jump 18-23 | death 24-29 | run 30-32
//  Every frame was scaled to the same size (the run frames of the picture were ~8% bigger) and pinned on the same anchor
//  (x = body centre, y = the floor under the boots, KG.AX / KG.AY), so nothing jumps when two frames follow each other.
//  Every game tick two neighbouring frames are cross-faded, so the 3 run frames and all other loops run smoothly.
//  SANDSTORM DUNES: the Tomb Colossus (stage 6 on HARD / HEROIC) is this same Skeleton King in sand colours, throwing 2 bones; the Tomb Imps are sand Bone Imps.
//  Built on the boss3.js framework (same pattern as reaper.js / minocentaur.js): it wraps BOSS3.think / step / update, drawWorm,
//  bodyShapes, bodyCenter, muzzleWorld, launchShot and drawProj.  Only index.html (one <script> line) needs to know about this file.
// ============================================================================================================

// ---- TUNING ----
const KG = { CW: 320, CH: 210, AX: 160, AY: 196, COLS: 6, IDLE: 0, ATK: 6, SMASH: 12, JUMP: 18, DEATH: 24, RUN: 30 };
const KG_PX = 1.4;            // world pixels per sprite pixel (at the boss size 3.0)
const KG_SHEET = 'adventure/boss_stormbone_act.webp';
const KG_SMOKE_FILE = 'fx/sk_smash_smoke.webp';
const KG_BONE_IMG = 'proj/C03_Storm_Skull_proj.png';
const KG_HAND = [80, 91];     // where the bone leaves his hand on the release frame (sprite px: forward, up from the floor)
const KG_THROW_DELAY = 8;     // ticks between "fire" and the bone leaving the hand (the arm swings forward first)
const KG_RUN = 12;            // run speed to the player (world px per tick) in the 3rd-turn charge
const KG_JUMP_FROM = 310;     // he starts the jump when he is this close to the player
const KG_LAND_GAP = 105;      // he lands this far from the player
const KG_SMASH_MUL = 1.3;     // smash damage = basic attack (bone) x this
const KG_HIT_R = 215;         // reach of the smash around the fist (players on the ground)
// ---- SANDSTORM DUNES: the Tomb Colossus (stage 6, HARD / HEROIC) is now this Skeleton King in sand colours, and the Tomb Imps are Bone Imps in sand colours ----
const KG_SAND = '#e8b868';    // sand colour multiplied over the bone (change this one colour to re-tint boss + small ones + map picture is the CSS line below)
const KG_SAND_SHEET = 'adventure/boss_tombking_act.webp';   // = boss_stormbone_act.webp, tinted (made in the game, no new file needed)
const KG_WIDS = { C03_Storm_Skull: 1, C06_Tomb_Skull: 1 };  // the boss weapons he throws with: Voltspire (Storm Skull) and Sandstorm Dunes (Tomb Skulls)

(function () {
  const isK = w => !!(w && w.rob && w.rob.b3 === 'skeleton');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => KG_PX * (w.sc || 3) / 3;
  const baseY = w => w.y - (w.hop || 0) - (w.flyOff || 0);

  // ---------- the old Stormbone Giant becomes the Skeleton King ----------
  const ANCH = Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] }));
  ADV_MAPS.forEach(M => { const b = M.boss2; if (b && b.bossId === 'boss_stormbone') { b.b3 = 'skeleton'; b.bossName = 'Skeleton King'; b.anchors = ANCH; } });
  if (typeof CBOSS !== 'undefined' && CBOSS.citadel) CBOSS.citadel.name = 'Skeleton King';

  // ---------- Sandstorm Dunes: Tomb Colossus -> Sand Skeleton King, Tomb Imp -> Sand Bone Imp ----------
  const SAND_NAME = 'Sand Skeleton King';
  ADV_MAPS.forEach(M => {
    const b = M.boss2; if (!b || b.bossId !== 'boss_tombking') return;
    b.b3 = 'skeleton'; b.bossName = SAND_NAME; b.anchors = ANCH; b.act = KG_SAND_SHEET;   // the tinted action sheet (loaded by the stage start like every boss sheet)
    b.sheet = 'adventure/boss_stormbone_hold.webp'; b.death = 'adventure/boss_stormbone_death.webp';   // also gives the Adventure map your Skeleton King picture (portrait/stormbone.webp)
  });
  if (typeof CBOSS !== 'undefined' && CBOSS.dunes) CBOSS.dunes.name = SAND_NAME;
  if (typeof CMINIONS !== 'undefined' && CMINIONS.tombking) {   // the small ones: Bone Imp (same size / anchors as the old Tomb Imp), sand colour
    const m = CMINIONS.tombking; m.name = 'Sand Bone Imp'; m.mw.name = 'Bone Smash'; m.mw.id = 'MC6_Tomb_Smash';
  }
  // Tomb Skulls become YOUR bone: two spinning bones (they lock on when you are close), thrown by the Skeleton King
  const tw = WEAPONS.find(x => x.id === 'C06_Tomb_Skull');
  if (tw) {
    tw.name = 'Sand Bone Throw'; tw.desc = 'Throws two spinning bones that lock on when you are close.';
    tw.proj.spr = 'cimg:' + KG_BONE_IMG; tw.proj.glow = null; tw.proj.ss = 1;
    if (tw.volley) tw.volley.recoil = 0;   // the delayed bone leaves his hand a moment after the volley fires: no push-back
  }
  // sand-coloured copies of your sheets, made in the game on first use: tombking file name -> [your file, colour]
  const ALIAS = {
    'adventure/boss_tombking_act.webp': ['adventure/boss_stormbone_act.webp', KG_SAND],
    'adventure/minion_tombking_hold.webp': ['adventure/minion_stormbone_hold.webp', KG_SAND],
    'adventure/minion_tombking_death.webp': ['adventure/minion_stormbone_death.webp', KG_SAND],
  };
  function tintCanvas(im, col) {   // multiply the colour over the picture, then put the transparent background back
    const w = im.naturalWidth || im.width || 1, h = im.naturalHeight || im.height || 1, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); return c;
  }
  const _li = loadImage;
  loadImage = function (path) {
    const a = ALIAS[path];
    if (a && !Assets.img[path]) {
      const ph = document.createElement('canvas'); ph.width = ph.height = 1; const entry = { im: ph, promise: null };
      entry.promise = _li.call(this, a[0]).then(im => { entry.im = tintCanvas(im, a[1]); return entry.im; });
      Assets.img[path] = entry;
    }
    return _li.apply(this, arguments);
  };
  const css = document.createElement('style');   // Adventure map: the boss picture of the dunes in sand colours (not when the map is locked: that stays grey)
  css.textContent = '.adv-ban:not(.lk) img.ban-boss[alt="' + SAND_NAME + '"]{filter:sepia(.8) saturate(1.8) hue-rotate(-14deg) brightness(1.05) drop-shadow(0 8px 16px rgba(0,0,0,.65))}';
  document.head.appendChild(css);
  B3_BY_KIND.skeleton = { kind: 'skeleton', key: 'skeletonking', name: 'Skeleton King', wide: 1 };

  // ---------- the bone: your picture is the flying shot (spins), the 3 small bombs it breaks into are small bones ----------
  const wd = WEAPONS.find(x => x.id === 'C03_Storm_Skull');
  if (wd) {
    wd.art = 'M0_Blank'; wd.name = 'Bone Throw'; wd.desc = 'Throws a spinning bone that bursts into 3 small bone bombs.';
    const p = wd.proj; p.glow = null; p.ss = 1; p.hit = 'explosion_small'; p.hs = .85; p.spin = .2; p.hitSnd = 'bone_hit'; p.bombSnd = true;
  }
  const SMOKE = { file: KG_SMOKE_FILE, frames: 10, cols: 5, fw: 256, fh: 128, fps: 11, loop: false };
  Object.assign(DIVINE_FX, { sk_smash_smoke: SMOKE }); if (Assets.fx) Assets.fx.sk_smash_smoke = SMOKE;
  loadImage(KG_SMOKE_FILE).catch(() => { });
  const smoke = (x, y, k) => addFx('sk_smash_smoke', x, y - 44 * k, k);   // the cloud's ground line sits 44px (x scale) under the middle of the picture

  const _dp = drawProj;
  drawProj = function (ctx, p, t) {
    if (p.bomblet && p.w && p.w.id === 'C03_Storm_Skull') {
      const im = getImg(KG_BONE_IMG);
      if (im) { ctx.save(); ctx.translate(p.x, p.y); if (p.rotSpin) p.rot = (p.rot || 0) + p.rotSpin; ctx.rotate(p.rot || 0); const s = .5; ctx.drawImage(im, -im.width / 2 * s, -im.height / 2 * s, im.width * s, im.height * s); ctx.restore(); return; }
    }
    return _dp.apply(this, arguments);
  };

  // ---------- hit shapes / body centre / where the bone leaves his hand ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isK(w)) return _bs(w);
    const s = px(w), fy = baseY(w), f = w.face || 1;
    return [[w.x, fy - 82 * s, 46 * s, 80 * s], [w.x + f * 14 * s, fy - 152 * s, 30 * s, 28 * s]];   // body + head
  };
  const _bc = bodyCenter; bodyCenter = w => isK(w) ? [w.x, baseY(w) - 88 * px(w)] : _bc(w);
  const _mz = muzzleWorld; muzzleWorld = function (w, wdef) {
    if (!isK(w) || !wdef || !KG_WIDS[wdef.id]) return _mz.apply(this, arguments);
    const s = px(w), f = w.face || 1, a = (w.aim || 0) * D2R;
    return [w.x + f * (KG_HAND[0] + Math.cos(a) * 8) * s, baseY(w) - (KG_HAND[1] + Math.sin(a) * 8) * s];
  };
  // the bone leaves the hand when the arm has swung forward: remember the throw time (drives the frames) and delay the real shot a little
  const _ls = launchShot; launchShot = function (w, wdef, power, jitter, extra) {
    if (!isK(w) || !wdef || !KG_WIDS[wdef.id]) return _ls.apply(this, arguments);
    w.kgThrow0 = G.frame; w.kgKey = null; Snd.mp3('bone_throw');   // kgKey = null: the arm re-cocks with a soft cross-fade (2nd bone of the dunes volley)
    (G.kgq = G.kgq || []).push({ t: KG_THROW_DELAY, fn: () => { if (w.state !== 'dead' && w.state !== 'drown') _ls.call(null, w, wdef, power, jitter, extra); } });
    return { x: w.x, y: w.y, vx: 0, vy: 0, p: wdef.proj, dead: true };
  };

  // ---------- poses: a frame number, or [frameA, frameB, u] = A cross-faded into B ----------
  const win = (u, lo, hi) => ease((u - lo) / (hi - lo));   // the cross-fade only happens in the middle part of a step: the frames stay sharp (no double head)
  const pp = (base, n, v, lo = 0, hi = 1) => { const m = (n - 1) * 2; v = ((v % m) + m) % m; if (v > n - 1) v = m - v; const i = Math.min(n - 2, Math.floor(v)); return [base + i, base + i + 1, win(v - i, lo, hi)]; };   // ping-pong loop
  const to = (a, b, u) => [a, b, win(u, .22, .78)];
  const dom = p => Array.isArray(p) ? (p[2] < .5 ? p[0] : p[1]) : p;
  const blend = (a, b, u) => to(dom(a), dom(b), u);
  const seq = (fr, du, t) => { let acc = 0; for (let i = 0; i < du.length; i++) { if (t < acc + du[i]) return to(fr[i], fr[i + 1], (t - acc) / du[i]); acc += du[i]; } return fr[fr.length - 1]; };   // fr[i] -> fr[i+1] takes du[i] ticks
  const idle = w => KG.IDLE;   // idle = ONE still frame (no shaking)
  const runP = (ph) => pp(KG.RUN, 3, ph, .12, .88);
  const throwPose = tt => tt < 6 ? to(KG.ATK + 1, KG.ATK + 2, tt / 6) : tt < 12 ? to(KG.ATK + 2, KG.ATK + 3, (tt - 6) / 6) : tt < 18 ? to(KG.ATK + 3, KG.ATK + 4, (tt - 12) / 6) : tt < 26 ? to(KG.ATK + 4, KG.ATK + 5, (tt - 18) / 8) : tt < 40 ? KG.ATK + 5 : null;

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = KG.CW; cv.height = KG.CH; const cx = cv.getContext('2d', { willReadFrequently: true });
  const put = (img, i, al) => { cx.globalAlpha = al; cx.drawImage(img, (i % KG.COLS) * KG.CW, Math.floor(i / KG.COLS) * KG.CH, KG.CW, KG.CH, 0, 0, KG.CW, KG.CH); };
  function mix(img, p) { cx.clearRect(0, 0, KG.CW, KG.CH); cx.globalCompositeOperation = 'source-over'; if (Array.isArray(p)) { put(img, p[0], 1); if (p[2] > .001) put(img, p[1], p[2]); } else put(img, p | 0, 1); cx.globalAlpha = 1; }
  function tint(col, a) { cx.globalCompositeOperation = 'source-atop'; cx.globalAlpha = a; cx.fillStyle = col; cx.fillRect(0, 0, KG.CW, KG.CH); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }

  // which pose does he show right now? (script poses win, then stomp / air / throw / aim / run / idle)
  function poseOf(w, isActive) {
    if (w.actF != null) return ['script', w.actF];
    if (w.frozen > 0) return ['frozen', KG.IDLE];
    if (typeof AI !== 'undefined' && AI.st === 'stomp' && G.activeWorm === w) {   // a player stands too close: the old stomp (hop + quake) now plays the jump + smash frames
      const t = w.stompT | 0, W = typeof STOMP_WIND === 'number' ? STOMP_WIND : 40;
      return ['stomp', t < W ? seq([KG.JUMP, KG.JUMP + 1, KG.JUMP + 3, KG.JUMP + 4], [8, 10, W - 18], t) : seq([KG.JUMP + 5, KG.SMASH + 5], [8], t - W)];
    }
    if (w.state === 'air') return ['air', w.vy < -2 ? KG.JUMP + 2 : w.vy < 2 ? KG.JUMP + 3 : KG.JUMP + 4];
    const tt = G.frame - (w.kgThrow0 == null ? -9999 : w.kgThrow0);
    if (tt >= 0 && tt < 40) { const tp = throwPose(tt); if (tp) return ['throw', tp]; }
    if (tt >= 40 && tt < 52) return ['throw', blend(KG.ATK + 5, idle(w), (tt - 40) / 12)];
    if (w.walking > 0 && w.state === 'ground') return ['run', runP((G.frame | 0) * .24 + (w.idx | 0))];   // walking to a new spot = run frames
    if (isActive && G.activeWorm === w && G.phase === 'aim' && typeof AI !== 'undefined' && (AI.st === 'aim' || AI.st === 'charge')) return ['aim', KG.ATK + 1];   // arm cocked while he aims
    return ['idle', idle(w)];
  }

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isK(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(w.rob.id === 'boss_tombking' ? KG_SAND_SHEET : KG_SHEET); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w), sc = w.sc || 1; let p, alpha = 1;
    if (w.state === 'dead') {
      const q = Math.min(1, (w.dt || 0) / 36) * 5, i = Math.min(4, Math.floor(q)); p = [KG.DEATH + i, KG.DEATH + i + 1, ease(q - i)];   // 6 death frames, last one stays
      if (w.dt > 100) alpha = Math.max(0, 1 - (w.dt - 100) / 30); if (w.dt > 130) return;
    } else {
      let [key, pose] = poseOf(w, isActive);
      if (key !== w.kgKey) { w.kgFrom = w.kgPose; w.kgTr = 0; w.kgKey = key; }   // a different kind of pose: cross-fade from the last picture so there is no pop
      if (w.kgFrom != null && w.kgTr < 7 && key !== 'script') { w.kgTr++; pose = blend(w.kgFrom, pose, w.kgTr / 7); }
      w.kgPose = pose; p = pose;
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
    }
    const tf = w.state !== 'dead' && (w.frozen > 0 || (w.flash > 0 && (w.flash % 4) < 2) || w.healT > 0);
    if (tf) { mix(img, p); if (w.frozen > 0) tint('#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) tint('#ff4a2a', .6); else if (w.healT > 0) tint('#e8ffee', .55 * w.healT / 36); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { ctx.fillStyle = 'rgba(0,0,0,.28)'; const hf = Math.min(1, (w.hop || 0) / 160); ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 62 * s * (1 - hf * .45), 8 * s * (1 - hf * .45), 0, 0, 6.283); ctx.fill(); }
    const by = baseY(w);
    ctx.translate(w.x, by); ctx.scale((w.face || 1) * s, s);
    if (tf) ctx.drawImage(cv, -KG.AX, -KG.AY);
    else {   // normal case: both neighbouring frames straight from the sheet (cross-fade)
      const A = Array.isArray(p) ? p[0] : p | 0, B = Array.isArray(p) ? p[1] : A, u = Array.isArray(p) ? p[2] : 0, ga = ctx.globalAlpha;
      const dr = i => ctx.drawImage(img, (i % KG.COLS) * KG.CW, Math.floor(i / KG.COLS) * KG.CH, KG.CW, KG.CH, -KG.AX, -KG.AY, KG.CW, KG.CH);
      dr(A); if (u > .001) { ctx.globalAlpha = ga * u; dr(B); }
    }
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    const T = G.teams[w.team], y = by - 188 * s, bw = 52 * Math.max(1, sc * .85);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- the 3rd-turn charge: run -> jump -> smash ----------
  const foes = w => BOSS3.foes(w);
  const faceTo = (w, x) => { w.face = x >= w.x ? 1 : -1; };
  const KGX = {
    landSpot(w, tg, stop) {   // a free standing spot next to the player, on his level (his near side first, then the other side, then closer)
      const T = G.terrain, sc = w.sc || 1, side0 = w.x <= tg.x ? -1 : 1;
      for (const f of [1, .7, .4, 0]) for (const side of [side0, -side0]) {
        const x = clamp(tg.x + side * stop * f, edgeLo(100), edgeHi(100)), y = T.surfaceBelow(x, Math.max(0, tg.y - 90)); if (y < 0 || Math.abs(y - tg.y) > 46 || y > WATER_Y - 60) continue;
        if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue; return { x, y: y - 1 };
      }
      return null;
    },
    s_kg_special(w, S) {
      const t = S.t, s = px(w);
      if (t === 1) {
        const fs = foes(w); if (!fs.length) return true;
        S.tg = fs[rint(0, fs.length - 1)]; S.ph = 'run'; S.u = 0; S.rph = 0; S.stuck = 0; S.from = idle(w); faceTo(w, S.tg.x);
        showBanner('⚠ ' + w.name + ' charges at ' + S.tg.name + '!', '#ffb347'); Snd.play('boom', .5);
      }
      const tg = S.tg;
      if (S.ph === 'run') {
        if (!tg || tg.state === 'dead' || tg.state === 'drown') return true;
        S.u++; S.rph += .28; const dx = tg.x - w.x, dir = dx > 0 ? 1 : -1; w.face = dir;
        const r = runP(S.rph); w.actF = S.u < 8 ? blend(S.from, r, S.u / 8) : r;
        let go = Math.abs(dx) > KG_JUMP_FROM;
        if (go) { const x0 = w.x; if (!placeOnGround(w, w.x + dir * Math.min(KG_RUN, Math.abs(dx) - KG_JUMP_FROM + 1)) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) go = false; } else S.stuck = 0; }
        if (S.u % 3 === 0) addFx('smoke', w.x - w.face * 46 * s, w.y - 6, .5);
        if (S.u % 12 === 0) shake(2);
        if (!go || S.u > 260) { S.ph = 'crouch'; S.u = 0; S.fromP = r; faceTo(w, tg.x); }
        return false;
      }
      if (S.ph === 'crouch') {   // sinks down, then pushes off
        const u = ++S.u; faceTo(w, tg.x);
        w.actF = u <= 7 ? blend(S.fromP, KG.JUMP, u / 7) : to(KG.JUMP, KG.JUMP + 1, (u - 7) / 6);
        if (u >= 13) {
          const sp = this.landSpot(w, tg, KG_LAND_GAP);
          S.sp = sp; S.x0 = w.x; S.y0 = w.y; S.ph = sp ? 'air' : 'smash'; S.u = 0;
          if (sp) { const dist = Math.abs(sp.x - w.x); S.ft = Math.round(clamp(34 + dist / 16, 34, 60)); S.apex = 150 + Math.max(0, S.y0 - sp.y) * .4; w.face = sp.x >= w.x ? 1 : -1; w.hover = true; showBanner('⚠ ' + w.name + ' leaps!', '#ffb347'); Snd.play('jump'); Snd.play('boom', .4); smoke(w.x, w.y, .8); }
        }
        return false;
      }
      if (S.ph === 'air') {
        const u = ++S.u, a = Math.min(1, u / S.ft), e = a * a * (3 - 2 * a), sp = S.sp;
        w.x = S.x0 + (sp.x - S.x0) * e; w.y = S.y0 + (sp.y - S.y0) * e; w.hop = Math.sin(Math.PI * a) * S.apex; w.vx = w.vy = 0;
        w.actF = a < .2 ? to(KG.JUMP + 1, KG.JUMP + 2, a / .2) : a < .55 ? to(KG.JUMP + 2, KG.JUMP + 3, (a - .2) / .35) : to(KG.JUMP + 3, KG.JUMP + 4, (a - .55) / .45);
        if (a >= 1) { w.x = sp.x; w.y = sp.y; w.hop = 0; w.hover = false; w.state = 'ground'; w.vx = w.vy = 0; S.ph = 'land'; S.u = 0; BOSS3.landHit(w, 1.2); shake(14); Snd.mp3('mk_land'); debris(w.x, w.y - 4, 10, 'dirt'); smoke(w.x, w.y, 1.1); S.fromP = w.actF; }
        return false;
      }
      if (S.ph === 'land') {   // landing squash, then straight into the smash
        const u = ++S.u; faceTo(w, tg.x); w.actF = u <= 8 ? blend(S.fromP, KG.JUMP + 5, u / 8) : KG.JUMP + 5;
        if (u >= 12) { S.ph = 'smash'; S.u = 0; }
        return false;
      }
      // ---- smash ----
      const u = ++S.u; if (u === 1) { w.hover = false; w.hop = 0; if (tg && tg.state !== 'dead' && tg.state !== 'drown') faceTo(w, tg.x); S.fromP = KG.JUMP + 5; }
      const F = KG.SMASH, sp = seq([F, F + 1, F + 2, F + 3, F + 4, F + 5], [8, 7, 7, 8, 4], u);
      w.actF = u < 7 ? blend(S.fromP, sp, u / 7) : u > 58 ? blend(F + 5, idle(w), (u - 58) / 10) : sp;
      if (u === 24) Snd.play('slash', .5);
      if (u === 30) {   // the fist hits the floor
        const ix = w.x + w.face * 70 * s, dmg = BOSS3.dmg(w, KG_SMASH_MUL);
        shake(34); Snd.play('mp3_sk_smash'); debris(ix, w.y - 4, 26, 'dirt'); debris(ix, w.y - 4, 10, 'metal');
        smoke(ix, w.y, 2.0); smoke(w.x - w.face * 50 * s, w.y, 1.3); addFx('explosion_small', ix, w.y - 10, 1.3);
        ringFx(ix, w.y - 4, '#d8c8a8'); ringFx(ix, w.y - 4, '#fff2cf', 8);
        const n = specialHit(w, dmg, false, KG_HIT_R, ix); G.terrain.carve(ix, w.y + 6, 42);
        showBanner('SMASH!' + (n ? '' : '  (everybody jumped or stayed away)'), '#ffb347');
      }
      return u > 68;
    },
  };
  window.KGX = KGX;

  // ---------- hook the boss3 framework ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (!isK(w)) return _think.call(this, w, ai);
    if (ai.bspecial && !ai.b3done) { ai.b3done = true; ai.bmoved = true; return this.start(w, ai, 'kg_special'); }   // every 3rd turn: run -> jump -> smash
    return false;   // every other turn: the normal boss turn (walk to a new spot first, aim, throw the bone)
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('kg_') !== 0) return _step.call(this, w, ai);
    S.t++; const fin = KGX['s_' + S.k](w, S); if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0; w.hover = false; this.endTurn(w, ai);
  };
  const _up = BOSS3.update;
  BOSS3.update = function () {
    _up.call(this);
    if (!G.adv) return;
    if ((G.frame | 0) < 2) G.kgq = [];
    if (G.kgq && G.kgq.length) { for (const q of G.kgq) { if (--q.t <= 0) { q.dead = true; q.fn(); } } G.kgq = G.kgq.filter(q => !q.dead); }
    for (const w of G.worms) {   // the old floor-stomp (a player stands right next to him): smoke when the foot hits the ground
      if (!isK(w) || w.state === 'dead' || w.state === 'drown') continue;
      if (typeof AI !== 'undefined' && AI.st === 'stomp' && G.activeWorm === w && (w.stompT | 0) === (typeof STOMP_WIND === 'number' ? STOMP_WIND : 40)) { smoke(w.x + w.face * 40 * px(w), w.y, 1.8); smoke(w.x - w.face * 40 * px(w), w.y, 1.2); }
    }
  };
  console.log('skeletonking.js loaded - Skeleton King: idle / run / bone throw / run-jump-smash / death');
})();
;


/* ======================================================================== */
/* ===== kong_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of kong.js - upload this file to GitHub (online game only).
   The offline app keeps using kong.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  KING KONG  (Ember Forge, HEROIC last boss - replaces the Cinder Drake on HEROIC; the Drake stays on HARD)
//
//  EVERY TURN, first:  MOVE - he goes to a random spot, either RUNNING (run sprite) or JUMPING (jump sprite).
//  Then, depending on the turn (the 3 turns repeat):
//    turn 1  RUNS to a random player, JUMPS onto him and SMASHES the ground (everybody close to the fist takes damage, NO knockback)
//    turn 2  same, but he SMASHES THE GROUND TWICE (two hits)
//    turn 3  RUNS to a random player, JUMPS onto him and ROARS: a shockwave ring (sprite fx/kk_roar_wave.webp) hurts everybody in
//            range and pushes them a LITTLE
//  If the player is NOT on the ground level (he stands on floating ground, or hovers in the air) Kong jumps up there / to him.
//  If Kong is on a floating platform and the player is below, he runs to the edge and jumps down.
//
//  Sheet  adventure/boss_kingkong_act.webp  (40 frames, 256x256, 8 per row, 2048x1280). Every frame has the SAME scale, the same cell size,
//  is turned to face RIGHT and is anchored on his body (x) and feet (y = KK.FY), so nothing jumps or changes size when the frame changes.
//     idle 0-5 | run 6-9 | jump 10-17 | smash 18-25 | roar 26-31 | death 32-39
//  Neighbouring frames are always cross-faded (no hard cuts), the run cycle follows the distance he really runs (no foot sliding).
//  Arena: "Skull Island Ruins" (assets/adventure/arena_kong.png + assets/bg/b3_kong_*.webp), with 3 floating stone platforms.
//  Built on the boss3.js framework (same pattern as werewolf.js): wraps BOSS3.think / step / assets, drawWorm, bodyShapes, Snd.play.
//  Tuning numbers are all at the top of this file.
// ============================================================================================================

// ---- TUNING ----
const KK_SC = 2.2;                 // collision size (he must fit under the floating platforms); the picture size is KK_PX
const KK_PX = 1.4;                 // world px per sprite px (boss size)
const KK_HP = 2.0;                 // health x the map's robot boss
const KK_DEF = 12, KK_POW = 16;    // armor + / attack bonus + (percent) vs the robot boss
const KK_RUN = 15;                 // run speed (px per tick)
const KK_STRIDE = 300;             // world px for ONE full run cycle (4 frames). Bigger = slower legs for the same speed
const KK_STEP_MIN = 260, KK_STEP_MAX = 520;   // the "move first" run distance
const KK_JUMP_CHANCE = .5;         // chance per turn that the first move is a JUMP to a new spot instead of a run
const KK_JUMP_FROM = 470;          // he starts the attack jump when this close (px) to the player on flat ground
const KK_LEAP_DY = 55;             // height difference (px) that makes him jump up / run to the edge and jump down
const KK_FRONT = 95;               // where the fist hits, px in front of his body
const KK_SMASH_R = 300;            // reach of a ground smash (px from the fist, every player inside is hit)
const KK_SMASH_MUL = 1.0;          // single smash damage = boss weapon damage x this
const KK_DBL_MUL = .9;             // damage of each of the two smashes
const KK_ROAR_R = 430;             // reach of the roar shockwave
const KK_ROAR_MUL = 1.5;           // roar damage = boss weapon damage x this
const KK_LAND = 95;                // how far from the player he lands (px)
// ---- 30% HP: chest pound + CLAN KONG ----
const KK_POUND_HP = .40;           // at or below this share of his max health (40%) he pounds his chest and calls his clan (once per fight)
const KK_CLAN_HP = .5;             // clan Kong health = this x the boss's max health (50% less)
const KK_CLAN_DMG = .5;            // clan Kong damage = this x the boss's damage (50% less)
const KK_CLAN_DIST = 300;          // the clan Kong lands this far (px) beside him
const KK_CLAN_DROP = 1000;         // he falls from this height (px) above the ground

const KK = { CW: 256, CH: 256, AX: 128, FY: 248, COLS: 8, IDLE: 0, RUN: 6, JUMP: 10, SMASH: 18, ROAR: 26, DEATH: 32, POUND: 100 };   // frame numbers >= POUND are chest-pound frames (sheet boss_kingkong_pound.png, 12 frames, 4 per row, same 256x256 cell / anchor)
const KK_ACT = 'adventure/boss_kingkong_act.webp', KK_WAVE = 'fx/kk_roar_wave.webp';
const KK_ACT_BR = 'adventure/boss_kingkong_brown_act.png', KK_POUND = 'adventure/boss_kingkong_pound.png';   // brown clan Kong sheet (same 40 frames) + chest-pound sheet
// timelines (tick -> frame; frames are cross-faded between the keys)
const KK_T_SMASH = [[0, KK.JUMP + 5], [3, KK.SMASH + 4], [10, KK.SMASH + 4], [16, KK.SMASH + 5], [26, KK.SMASH + 5], [34, KK.SMASH + 6], [44, KK.SMASH + 6], [52, KK.SMASH + 7], [62, KK.IDLE]];
const KK_T_DOUBLE = [[0, KK.JUMP + 5], [3, KK.SMASH + 4], [10, KK.SMASH + 4], [16, KK.SMASH + 5], [24, KK.SMASH + 6], [30, KK.SMASH + 7], [40, KK.SMASH + 2], [50, KK.SMASH + 3], [62, KK.SMASH + 3], [65, KK.SMASH + 4], [74, KK.SMASH + 4], [82, KK.SMASH + 5], [92, KK.SMASH + 6], [102, KK.SMASH + 7], [112, KK.IDLE]];
// chest pound: idle -> ready stance -> 12 pound frames (fist to chest, head back, roar) x ~10 ticks each, cross-faded -> back to idle. 150 ticks
const KK_T_POUND = (() => { const P = KK.POUND, K = [[0, KK.IDLE], [14, P]]; for (let i = 1; i < 12; i++) K.push([14 + i * 10, P + i]); K.push([134, P + 11], [148, KK.IDLE]); return K; })();
const KK_T_ROAR = [[0, KK.JUMP + 5], [4, KK.JUMP + 6], [10, KK.JUMP + 6], [18, KK.JUMP + 7], [26, KK.ROAR], [34, KK.ROAR + 1], [42, KK.ROAR + 2], [48, KK.ROAR + 3], [68, KK.ROAR + 3], [76, KK.ROAR + 4], [86, KK.ROAR + 5], [98, KK.IDLE]];

(function () {
  const isK = w => !!(w && w.rob && w.rob.b3 === 'kong');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => KK_PX * (w.sc || KK_SC) / KK_SC;                        // world px per sprite px
  const sz = w => px(w) / KK_PX;                                         // 1.0 = boss
  const face = (w, t) => { if (t) w.face = t.x >= w.x ? 1 : -1; };
  const foes = w => BOSS3.foes(w);
  const dmgK = (w, mul) => w.kkClan ? Math.max(1, Math.round(BOSS3.dmg(w.kkBoss || G.bossW, mul) * KK_CLAN_DMG)) : BOSS3.dmg(w, mul);   // clan Kong: the boss's damage x KK_CLAN_DMG
  const dom = p => Array.isArray(p) ? (p[2] < .5 ? p[0] : p[1]) : p;     // the frame a pose looks most like
  const sh = u => ease((u - .3) / .4);                                    // short cross-fade: the frame is held, then blended quickly (no long double-image of very different poses)
  const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const a = K[i], b = K[i + 1]; return a[1] === b[1] ? a[1] : [a[1], b[1], sh((t - a[0]) / (b[0] - a[0]))]; } return K[K.length - 1][1]; };

  // the boss weapon is part of the damage numbers only (nothing is drawn / shot)
  SIG_WMETA['C18_Kong_Smash'] = { muzzle: [170, 128], bbox: [0, 0, 1, 1] };
  if (!WEAPONS.find(x => x.id === 'C18_Kong_Smash')) WEAPONS.push(CBOSS_W('C18_Kong_Smash', 'boss_kingkong', 'Kong Smash', 'Runs, leaps on a player and smashes the ground (twice on every 2nd turn). Every 3rd turn: a roar shockwave.', { dmg: 85, blast: 40, knock: 4, ss: 1, hit: 'explosion_small', hs: 1.0, snd: 'boom' }));
  const wd = WEAPONS.find(x => x.id === 'C18_Kong_Smash'); if (wd) wd.art = 'M0_Blank';

  // ---------- Ember Forge: HEROIC last boss = King Kong (replaces the Cinder Drake on HEROIC only) ----------
  const PLAT = [[780, 1160, 470, 56], [1240, 1620, 330, 60], [1700, 2080, 470, 56]];   // floating stone platforms: x0, x1, top y, thickness (same numbers the arena picture was painted with)
  const gtop = x => x < 260 ? 800 + Math.pow((260 - x) / 260, 1.7) * 150 : x > 2540 ? 800 + Math.pow((x - 2540) / 260, 1.7) * 150 : 800;
  const pbot = (x, p) => { const u = (x - p[0]) / (p[1] - p[0]); return p[2] + 14 + (p[3] - 14) * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1))); };
  const E = ADV_MAPS.find(m => m.id === 'ember'), F = E && E.stages.find(s => s.boss);
  if (E && F) {
    const mp = { id: 'adv_ember_kong', name: 'Skull Island Ruins', bg: 'day', img: 'adventure/arena_kong.png' };
    E.maps.arena3k = mp;
    E.boss3 = { name: 'Skull Island Ruins', map: 'arena3k', boss: true, boss2: true, boss3: true, replaces2: true, b3: 'kong', noMinions: true, spec: 'burn', act: KK_ACT, n: 1,
      hp: Math.round(F.hp * KK_HP), sc: KK_SC, diff: 2, def: (F.def || 0) + KK_DEF, pow: (F.pow || 0) + KK_POW, px: F.px, ex: [2350],
      bossName: 'King Kong', bossId: 'boss_kingkong', sheet: 'adventure/boss_kingkong_hold.webp', death: 'adventure/boss_kingkong_death.webp', anchors: Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] })) };
    BOSS_GLOW.kingkong = '#ffb347';
  }
  B3_BY_KIND.kong = { kind: 'kong', key: 'kingkong', name: 'King Kong', wide: 1 };
  // background theme of the new arena
  const bgs = typeof GAME_DATA !== 'undefined' ? GAME_DATA['bg.json'] : null;
  BG_FILL.b3_kong = [[58, 40, 78], [26, 52, 58], [12, 26, 28]];
  const _dwt = drawWater; drawWater = (ctx, t, th) => _dwt(ctx, t, th === 'b3_kong' ? 'sunset' : th);

  // ---------- roar shockwave sprite ----------
  ADDITIVE.kk_roar_wave = 1;
  const WAVE_FX = { file: KK_WAVE, frames: 10, cols: 5, fw: 256, fh: 256, fps: 17, loop: false };
  Object.assign(DIVINE_FX, { kk_roar_wave: WAVE_FX }); if (Assets.fx) Assets.fx.kk_roar_wave = WAVE_FX;

  // ---------- hit shapes / body centre ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isK(w)) return _bs(w);
    const s = px(w), f = w.face || 1, fy = w.y - (w.hop || 0) - (w.flyOff || 0);
    return [[w.x, fy - 88 * s, 62 * s, 84 * s], [w.x + f * 48 * s, fy - 128 * s, 34 * s, 30 * s]];
  };
  const _bc = bodyCenter; bodyCenter = w => isK(w) ? [w.x, w.y - (w.hop || 0) - (w.flyOff || 0) - 90 * px(w)] : _bc(w);

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = KK.CW; cv.height = KK.CH; const cx = cv.getContext('2d');
  const putFrame = (ctx, img, i, al) => {
    ctx.globalAlpha = al;
    if (i >= KK.POUND) { const pi = getImg(KK_POUND), j = i - KK.POUND; if (pi) ctx.drawImage(pi, (j % 4) * KK.CW, Math.floor(j / 4) * KK.CH, KK.CW, KK.CH, 0, 0, KK.CW, KK.CH); else ctx.drawImage(img, 0, 0, KK.CW, KK.CH, 0, 0, KK.CW, KK.CH); return; }
    ctx.drawImage(img, (i % KK.COLS) * KK.CW, Math.floor(i / KK.COLS) * KK.CH, KK.CW, KK.CH, 0, 0, KK.CW, KK.CH);
  };
  function kkPose(ctx, img, pose) {   // a pose = a frame number, or [frameA, frameB, u] = A cross-faded into B (no see-through dip)
    ctx.clearRect(0, 0, KK.CW, KK.CH); ctx.globalCompositeOperation = 'source-over';
    if (Array.isArray(pose)) { const u = Math.max(0, Math.min(1, pose[2])); if (u < .001) putFrame(ctx, img, pose[0], 1); else if (u > .999) putFrame(ctx, img, pose[1], 1); else { putFrame(ctx, img, pose[0], u < .55 ? 1 : (1 - u) / .45); putFrame(ctx, img, pose[1], u); } }
    else putFrame(ctx, img, pose | 0, 1);
    ctx.globalAlpha = 1;
  }
  function kkTint(ctx, col, a) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, KK.CW, KK.CH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  const IDLE_SEQ = [0, 4, 5, 4];   // the upright idle frames, played as a slow ping-pong (0.5 s per pose, cross-faded)
  const idlePose = w => { const v = ((((G.frame | 0) / 30 + (w.idx | 0) * 1.7) % 4) + 4) % 4, i = Math.floor(v); return [IDLE_SEQ[i], IDLE_SEQ[(i + 1) % 4], ease(v - i)]; };
  const runPose = w => { const v = (((w.kkPh || 0) % 1) + 1) % 1 * 4, i = Math.floor(v) % 4; return [KK.RUN + i, KK.RUN + (i + 1) % 4, v - Math.floor(v)]; };

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isK(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(w.rob.act); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w); let pose, alpha = 1;
    if (w.state === 'dead') {   // death: 8 frames, then he lies there and fades
      const p = Math.min(1, (w.dt || 0) / 64) * 7, i = Math.min(6, Math.floor(p));
      pose = [KK.DEATH + i, KK.DEATH + i + 1, ease(p - i)]; if (w.dt > 150) return; if (w.dt > 110) alpha = 1 - (w.dt - 110) / 40;
    } else {
      pose = w.actF != null ? w.actF : idlePose(w);
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
      else if (w.state === 'air' && w.actF == null) pose = w.vy < 0 ? [KK.JUMP + 2, KK.JUMP + 3, .5] : [KK.JUMP + 4, KK.JUMP + 5, .5];   // knocked into the air
    }
    kkPose(cx, img, pose);
    if (w.state !== 'dead') { if (w.frozen > 0) kkTint(cx, '#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) kkTint(cx, '#ff4a2a', .6); else if (w.healT > 0) kkTint(cx, '#e8ffee', .55 * w.healT / 36); }
    ctx.save(); ctx.globalAlpha = alpha;
    if (w.state === 'ground' || w.state === 'dead') { const hh = Math.max(0, (w.hop || 0) / 200); ctx.fillStyle = 'rgba(0,0,0,' + (.3 * (1 - Math.min(.7, hh))) + ')'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 95 * s * (1 - Math.min(.4, hh)), 9 * s, 0, 0, 6.283); ctx.fill(); }   // ground shadow
    ctx.translate(w.x, w.y - (w.hop || 0) - (w.flyOff || 0)); ctx.scale((w.face || 1) * s, s);
    ctx.drawImage(cv, -KK.AX, -KK.FY);
    ctx.restore();
    if (w.state === 'dead' || w.state === 'drown') return;
    const T = G.teams[w.team], y = w.y - (w.hop || 0) - 215 * s, bw = 46 * Math.max(1, (w.sc || 1) * .85);   // labels (same as every other worm)
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- sounds ----------
  const _play = Snd.play;
  Snd.play = function (n, a) {
    if (n === 'kk_roar') {   // a deep gorilla roar: low growl + rough noise + a chest boom
      if (!this.ctx || this.muted) return;
      this.tone('sawtooth', 190, 80, 1.3, .3); this.tone('sawtooth', 140, 60, 1.2, .22, .06); this.tone('square', 95, 45, 1.1, .12, .1);
      this.noise(1.3, .4, 'bandpass', 1100, 220); this.tone('sine', 70, 28, 1.0, .6, .05); this.noise(.8, .4, 'lowpass', 900, 70, .1); return;
    }
    return _play.call(this, n, a);
  };

  // ---------- movement helpers ----------
  const stride = w => KK_STRIDE * sz(w);
  const bob = w => Math.abs(Math.sin(Math.PI * 2 * (w.kkPh || 0))) * 6 * px(w);   // two small bounces per run cycle
  const KKX = {
    // one run tick toward tx: 'go' | 'done' | 'blocked'. Speeds up at the start and slows down towards tx (S.v = current speed).
    run(w, S, tx, spMax, goalPad) {
      const d = tx - w.x, ad = Math.abs(d); if (S.v == null) { S.v = spMax * .3; S.rt = 0; if (S.stuck == null) S.stuck = 0; }
      const cap = Math.max(spMax * .4, Math.min(spMax, ad * .06 + 2)); S.v += (cap - S.v) * .16;
      if (ad <= (goalPad || 4) + .5) return 'done';
      const dir = d > 0 ? 1 : -1; w.face = dir; const x0 = w.x, step = Math.min(S.v, ad);
      if (!placeOnGround(w, w.x + dir * step) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) return 'blocked'; } else S.stuck = 0;
      w.kkPh = (w.kkPh || 0) + Math.abs(w.x - x0) / stride(w);   // the legs follow the ground
      S.rt++; w.actF = S.rt < 9 ? [S.from != null ? S.from : KK.IDLE, KK.RUN, ease(S.rt / 9)] : runPose(w); w.hop = bob(w);
      if (S.rt % 6 === 0 && S.v > spMax * .5) addFx('smoke', w.x - w.face * 50 * sz(w), w.y - 4, .7);
      if (S.rt % 12 === 0) shake(2.5);
      return 'go';
    },
    // slow down and settle into the idle pose. true when finished
    stop(w, S) {
      if (!S.rt && !S.st) return true;
      const st = S.st || (S.st = { t: 0, v: Math.max(S.v || 5, 3), from: KK.RUN });
      st.t++;
      if (st.t <= 10) { st.v *= .8; const x0 = w.x; placeOnGround(w, w.x + w.face * st.v); w.kkPh = (w.kkPh || 0) + Math.abs(w.x - x0) / stride(w); w.actF = runPose(w); w.hop = bob(w) * .5; st.from = dom(w.actF); return false; }
      const k = (st.t - 10) / 8; w.hop = 0; w.actF = [st.from, KK.IDLE, ease(k)];
      if (k >= 1) { S.st = null; S.v = null; S.rt = 0; w.kkPh = 0; w.actF = null; return true; }
      return false;
    },
    groundAhead(w, dir) { const T = G.terrain, sc = w.sc || 1, x = w.x + dir * (11 * sc + 8); for (let k = 2; k <= 46; k += 4) if (T.solid(x, w.y + k)) return true; return false; },
    // a free standing spot next to the target, on HIS level (his side first, then the other side, then closer and closer)
    landSpot(w, tg, stop) {
      const T = G.terrain, sc = w.sc || 1, side0 = w.x <= tg.x ? -1 : 1;
      for (const f of [1, .65, .35, 0]) for (const side of [side0, -side0]) {
        const x = clamp(tg.x + side * stop * f, edgeLo(100), edgeHi(100)), y = T.surfaceBelow(x, Math.max(0, tg.y - 90)); if (y < 0 || Math.abs(y - tg.y) > 42 || y > WATER_Y - 60) continue;
        if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue; return { x, y: y - 1 };
      }
      return null;
    },
    // the level the target is on: his own y when he stands, the floor below him when he is in the air (jet / knocked up)
    level(tg) { if (tg.state === 'ground') return tg.y; const sy = G.terrain.surfaceBelow(tg.x, Math.max(0, tg.y - 20)); return sy >= 0 && sy < WATER_Y - 40 ? sy : null; },
    pickJump(w) {   // a random spot to land on: the ground or any floating platform, far from here, not next to a player
      const T = G.terrain, sc = w.sc || 1, fs = foes(w);
      for (let i = 0; i < 60; i++) {
        const x = rnd(300, WORLD_W - 300); if (Math.abs(x - w.x) < 380) continue;
        const y = T.surfaceBelow(x, 0); if (y < 0 || y > WATER_Y - 60) continue;
        if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue;
        if (fs.some(p => Math.abs(p.x - x) < 150 && Math.abs(p.y - y) < 150)) continue;
        return { x, y: y - 1 };
      }
      return null;
    },
    leapStart(w, S, sp, banner, tgName) {
      const s = sz(w), dist = Math.abs(sp.x - w.x), from = w.actF != null ? dom(w.actF) : KK.IDLE;
      S.lp = { sp, t: 0, x0: w.x, y0: w.y, hov0: !!w.hover, c: 12, k: 5, ft: Math.round(clamp(34 + dist / 15, 34, 72)), apex: 190 * s, from };
      w.face = sp.x >= w.x ? 1 : -1; w.hover = true; w.hop = 0; w.actF = null; if (banner) { showBanner('⚠ ' + w.name + ' leaps to ' + tgName + '!', '#ffb347'); Snd.play('slash', .7); } return true;
    },
    leapStep(w, L) {   // crouch -> take off -> flight (arc, arms go up) -> touchdown. true = he has just landed
      L.t++; const t = L.t, sp = L.sp, J = KK.JUMP, T0 = L.c + L.k, FT = L.ft, s = sz(w);
      if (t <= L.c) { w.actF = [L.from, J, sh(t / L.c)]; w.hop = 0; return false; }
      if (t <= T0) { w.actF = [J, J + 1, sh((t - L.c) / L.k)]; return false; }
      if (t <= T0 + FT) {
        const a = (t - T0) / FT, e = a * a * (3 - 2 * a), up = Math.max(0, L.y0 - sp.y);
        w.x = L.x0 + (sp.x - L.x0) * e; w.y = L.y0 + (sp.y - L.y0) * e; w.hop = Math.sin(Math.PI * a) * (L.apex + up * .35); w.face = sp.x >= L.x0 ? 1 : -1;
        w.actF = a < .2 ? [J + 1, J + 2, sh(a / .2)] : a < .42 ? [J + 2, J + 3, sh((a - .2) / .22)] : a < .7 ? [J + 3, J + 4, sh((a - .42) / .28)] : [J + 4, J + 5, sh((a - .7) / .3)];
        if (t % 4 === 0) addFx('smoke', w.x - w.face * 40 * s, w.y - w.hop + 20, .5); return false;
      }
      w.x = sp.x; w.y = sp.y; w.hop = 0; w.hover = L.hov0; w.vx = w.vy = 0; w.state = 'ground'; Snd.mp3('kk_land'); BOSS3.landHit(w, 1.3); return true;
    },
    // ---------- the shared "run to a player, jump onto him" part of every attack. 'go' | 'landed' | 'noleap' | 'abort' ----------
    hunt(w, S) {
      const tg = S.tg, t = S.t, s = sz(w);
      if (!tg || tg.state === 'dead' || tg.state === 'drown') { if (S.ph === 'leap') w.hover = false; return 'abort'; }
      if (S.ph === 'run') {
        const ty = this.level(tg), dy = ty == null ? 0 : ty - w.y, need = dy < -KK_LEAP_DY ? 'up' : dy > KK_LEAP_DY ? 'down' : null, dir = tg.x >= w.x ? 1 : -1, dist = Math.abs(tg.x - w.x);
        const from = need === 'up' ? 380 * s : need === 'down' ? 70 * s : KK_JUMP_FROM * s, edge = need === 'down' && !this.groundAhead(w, dir);
        const r = dist <= from || edge ? 'done' : this.run(w, S, tg.x, KK_RUN * s, from); face(w, tg);
        if (r === 'go' && t - S.t0 < 340) return 'go';
        const sp = ty == null ? null : this.landSpot(w, { x: tg.x, y: ty }, KK_LAND * s);
        if (!sp) { S.ph = 'stopnl'; return 'go'; }
        S.v = null; S.rt = 0; w.kkPh = 0; S.ph = 'leap'; this.leapStart(w, S, sp, true, tg.name); return 'go';   // the run flows straight into the crouch
      }
      if (S.ph === 'stopnl') return this.stop(w, S) ? 'noleap' : 'go';
      if (S.ph === 'leap') { if (this.leapStep(w, S.lp)) { S.lp = null; face(w, tg); return 'landed'; } return 'go'; }
      return 'go';
    },
    // ---------- a ground smash: damage to everybody near the fist, NO knockback ----------
    impact(w, mul, ring) {
      const s = sz(w), ix = w.x + w.face * KK_FRONT * s, iy = w.y, d0 = dmgK(w, mul); let n = 0;
      shake(34); Snd.play('mp3_kk_smash'); addFx('explosion_small', ix, iy - 10, 1.5); debris(ix, iy - 4, 24, 'dirt'); debris(w.x, iy - 4, 10, 'dirt'); ringFx(ix, iy - 4, '#ffcf8a'); ringFx(ix, iy - 4, '#fff2cf', 8);
      for (const p of foes(w)) {
        const [pcx, pcy] = bodyCenter(p), d = Math.hypot(pcx - ix, pcy - (iy - 30)); if (d > KK_SMASH_R * s) continue;
        n++; hurt(p, Math.max(1, Math.round(d0 * (1 - .4 * d / (KK_SMASH_R * s))))); addFx('spark_hit', pcx, pcy, 1.2);
      }
      if (!n) addPop(ix, iy - 120, 'miss', '#cdd', 16);
      showBanner(ring || 'SMASH!', '#ff9a4a');
    },
    // ---------- the roar: a round shockwave around his head, damage + a LITTLE knockback ----------
    roar(w) {
      const [x] = [w.x + w.face * 52 * px(w)], y = w.y - (w.hop || 0) - 125 * px(w), d0 = dmgK(w, KK_ROAR_MUL), R = KK_ROAR_R * sz(w), [bx, by] = bodyCenter(w);
      shake(38); Snd.play('mp3_kk_roar');
      addFx('kk_roar_wave', x, y, 2 * R / 256 * 1.02, { alpha: .6 }); ringFx(x, y, '#ffcf8a'); ringFx(x, y, '#ffffff', 7);
      for (const p of foes(w)) {
        const [pcx, pcy] = bodyCenter(p), d = Math.hypot(pcx - x, pcy - y); if (d > R) continue;
        const k = d / R; BOSS3.later(Math.round(k * 14), () => {
          if (p.state === 'dead' || p.state === 'drown') return;
          hurt(p, Math.max(1, Math.round(d0 * (1 - .35 * k)))); if (p.state !== 'dead') knockWorm(p, (p.x >= x ? 1 : -1) * (1.8 - .8 * k), -(2.6 - 1.0 * k));
          addFx('spark_hit', pcx, pcy, 1.2);
        });
      }
      BOSS3.later(22, () => showBanner('ROAR!  (everyone in the ring is hurt)', '#ffb347'));
    },
    // ---------------- 30% HP: pounds his chest (12 frames) and calls ONE brown clan Kong that falls from the sky beside him ----------------
    thump(w) { const [bx, by] = bodyCenter(w); shake(14); if (!Snd.has('kk_pound')) Snd.play('boom', .8); ringFx(bx + w.face * 20, by, '#ffcf8a'); addFx('smoke', w.x - w.face * 40 * sz(w), w.y - 6, .6); debris(w.x, w.y - 4, 6, 'dirt'); },
    callClan(boss) {
      if (boss.kkClanOut) return; boss.kkClanOut = true;
      const s = sz(boss), tg = nearestFoe(boss), pseudo = { x: tg ? tg.x : boss.x + 1, sc: boss.sc }; let sp = null;
      for (const d of [1, 1.3, 1.6]) { sp = this.landSpot(pseudo, { x: boss.x, y: boss.y }, KK_CLAN_DIST * s * d); if (sp && Math.abs(sp.x - boss.x) > 110 * s) break; sp = null; }
      if (!sp) sp = { x: clamp(boss.x + (boss.x < WORLD_W / 2 ? 1 : -1) * KK_CLAN_DIST * s, edgeLo(120), edgeHi(120)), y: boss.y };
      const hp = Math.max(1, Math.round((boss.maxHp || boss.hp) * KK_CLAN_HP)); G.minionSeq = (G.minionSeq | 0) + 1;
      const rob = Object.assign({}, boss.rob, { id: 'minion_kong', name: 'Clan Kong', act: KK_ACT_BR });
      const mw = { id: 'C18_Kong_Smash', art: 'M0_Blank', name: 'Kong Smash', desc: 'Smash / roar', ammo: Infinity, type: 'melee', range: 0, dmg: Math.round(bossBaseDmg(boss) * KK_CLAN_DMG), knock: 0, fx: 'spark_hit', snd: 'slash', carve: 0, minion: true };
      const m = { team: boss.team, idx: 50 + G.minionSeq, sc: boss.sc, name: 'Clan Kong', minion: true, kkClan: true, kkBoss: boss, hover: false, mw, rob, x: sp.x, y: sp.y, vx: 0, vy: 0, hp, maxHp: hp, face: tg ? (tg.x >= sp.x ? 1 : -1) : boss.face, aim: 0, state: 'ground', knocked: false, bounces: 0, wf: 0, fi: 8, walkAcc: 0, walking: 0, flash: 0, frozen: 0, dt: 0, fallPeak: 0,
        hop: KK_CLAN_DROP * s, kkDrop: { v: 5 }, actF: [KK.JUMP + 3, KK.JUMP + 5, 0] };
      G.worms.push(m); G.queue.push(m); showBanner('⚠ A CLAN KONG answers the call!', '#c58a4a'); Snd.play('slash', .8);
    },
    s_kk_pound(w, S) {
      const u = S.t; w.hop = 0; w.actF = keys(KK_T_POUND, u);
      if (u === 1) { const n = nearestFoe(w); if (n) face(w, n); showBanner('⚠ ' + w.name + ' pounds his chest - he calls his CLAN!', '#ffb347'); }
      if (u === 26) Snd.file('kk_pound');   // chest-pounding sound file
      if (u === 30 || u === 90) Snd.play('mp3_kk_roar');
      if (u === 32 || u === 62 || u === 92 || u === 122) this.thump(w);
      if (u === 66) this.callClan(w);
      if (u > 150) { w.actF = null; return true; } return false;
    },
    pickTarget(w, S, msg) {
      const fs = foes(w); if (!fs.length) return false; S.tg = fs[rint(0, fs.length - 1)]; S.ph = 'run'; S.stuck = 0; S.t0 = S.t; S.u = 0; S.v = null; S.rt = 0; w.kkPh = 0; face(w, S.tg);
      showBanner('⚠ ' + w.name + ' hunts ' + S.tg.name + '!  ' + msg, '#ffb347'); Snd.play('slash', .6); return true;
    },
    // ---------------- 1) move first: run OR jump to a random spot ----------------
    s_kk_move(w, S) {
      const t = S.t, s = sz(w);
      if (t === 1) {
        S.stuck = 0; S.v = null; S.rt = 0; w.kkPh = 0; S.mode = null;
        if (Math.random() < KK_JUMP_CHANCE) { const sp = this.pickJump(w); if (sp) { S.mode = 'jump'; this.leapStart(w, S, sp, false); } }
        if (!S.mode) { let dir = Math.random() < .5 ? -1 : 1; if (AI.edgeNear(w, dir)) dir = -dir; if (AI.edgeNear(w, dir)) return true; S.mode = 'run'; S.ph = 'run'; S.tx = clamp(w.x + dir * rnd(KK_STEP_MIN, KK_STEP_MAX), 300, WORLD_W - 300); w.face = dir; }
      }
      if (S.mode === 'jump') {
        if (S.ph !== 'land') { if (this.leapStep(w, S.lp)) { S.ph = 'land'; S.u = 0; shake(18); debris(w.x, w.y - 4, 12, 'dirt'); addFx('smoke', w.x, w.y - 10, 1.1); } return false; }
        S.u++; w.hop = 0; w.actF = keys([[0, KK.JUMP + 5], [4, KK.JUMP + 6], [10, KK.JUMP + 6], [20, KK.JUMP + 7], [32, KK.IDLE]], S.u); if (S.u > 32) { w.actF = null; return true; } return false;
      }
      if (S.ph === 'run') { const r = this.run(w, S, S.tx, KK_RUN * s, 20 * s); if (r !== 'go' || t > 220) S.ph = 'stop'; return false; }
      return this.stop(w, S);
    },
    // ---------------- 2) turn 1: run, jump onto a player, ONE smash ----------------
    s_kk_smash(w, S) {
      if (S.t === 1 && !this.pickTarget(w, S, 'SMASH!')) return true;
      if (S.ph !== 'act') { const r = this.hunt(w, S); if (r === 'abort') return true; if (r === 'landed' || r === 'noleap') { S.ph = 'act'; S.u = 0; } return false; }
      const u = ++S.u; w.hop = 0; w.actF = keys(KK_T_SMASH, u); if (u === 1) { face(w, S.tg && S.tg.state !== 'dead' ? S.tg : null); this.impact(w, KK_SMASH_MUL); }
      if (u > 62) { w.actF = null; return true; } return false;
    },
    // ---------------- 3) turn 2: run, jump onto a player, TWO smashes ----------------
    s_kk_double(w, S) {
      if (S.t === 1 && !this.pickTarget(w, S, 'DOUBLE SMASH!')) return true;
      if (S.ph !== 'act') { const r = this.hunt(w, S); if (r === 'abort') return true; if (r === 'landed' || r === 'noleap') { S.ph = 'act'; S.u = 0; } return false; }
      const u = ++S.u; w.hop = 0; w.actF = keys(KK_T_DOUBLE, u);
      if (u === 1) { face(w, S.tg && S.tg.state !== 'dead' ? S.tg : null); this.impact(w, KK_DBL_MUL, 'SMASH!  (1 of 2)'); }
      if (u === 36) { const n = nearestFoe(w); if (n) face(w, n); }
      if (u === 65) this.impact(w, KK_DBL_MUL, 'SMASH!  (2 of 2)');
      if (u > 112) { w.actF = null; return true; } return false;
    },
    // ---------------- 4) turn 3: run, jump onto a player, ROAR ----------------
    s_kk_roar(w, S) {
      if (S.t === 1 && !this.pickTarget(w, S, 'He is going to ROAR!')) return true;
      if (S.ph !== 'act') { const r = this.hunt(w, S); if (r === 'abort') return true; if (r === 'landed' || r === 'noleap') { S.ph = 'act'; S.u = 0; } return false; }
      const u = ++S.u; w.hop = 0; w.actF = keys(KK_T_ROAR, u);
      if (u === 1) { face(w, S.tg && S.tg.state !== 'dead' ? S.tg : null); shake(20); debris(w.x, w.y - 4, 14, 'dirt'); addFx('smoke', w.x, w.y - 10, 1.2); }
      if (u === 46) this.roar(w);
      if (u > 46 && u < 70 && u % 8 === 0) shake(8);
      if (u > 98) { w.actF = null; return true; } return false;
    },
  };
  window.KKX = KKX;

  // ---------- hook the boss3 framework ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (!isK(w)) return _think.call(this, w, ai);
    if (!w.kkCalled && w.maxHp && w.hp > 0 && w.hp <= w.maxHp * KK_POUND_HP) { w.kkCalled = true; return this.start(w, ai, 'kk_pound'); }   // 0) 30% health or below: pound the chest, call the clan (once), then the normal turn goes on
    if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; w.kkPh = 0; return this.start(w, ai, 'kk_move'); }                                        // 1) move first (run or jump)
    if (!ai.b3done) { ai.b3done = true; const m = (w.bt | 0) % 3; return this.start(w, ai, m === 1 ? 'kk_smash' : m === 2 ? 'kk_double' : 'kk_roar'); }   // 2) turn 1 smash, turn 2 double smash, turn 3 roar
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('kk_') !== 0) return _step.call(this, w, ai);
    S.t++; let fin; try { fin = KKX['s_' + S.k](w, S); } catch (e) { console.error('kong script error', e); fin = true; }
    if (!fin) return;
    w.b3 = null; w.actF = null; w.hop = 0; w.hover = false; w.kkPh = 0;
    if (S.k === 'kk_move' || S.k === 'kk_pound') { ai.st = 'think'; ai.t = 10; } else this.endTurn(w, ai);
  };
  const _as = BOSS3.assets; BOSS3.assets = function (st) {
    if (Assets.fx) Assets.fx.kk_roar_wave = WAVE_FX; const pre = p => loadImage(p).then(im => (im && im.decode ? im.decode().catch(() => { }) : 0)).catch(() => { });
    return _as.call(this, st).concat([pre(KK_ACT), pre(KK_ACT_BR), pre(KK_POUND), pre(KK_WAVE), pre('fx/spark_hit.webp'), pre('fx/smoke.webp'), pre('fx/explosion_small.webp')]);
  };
  // ---------- clan Kong: falls from the sky when called, then acts in the shared minion turn with the same moves (move -> smash / double smash / roar), no chest pound ----------
  const _up = BOSS3.update;
  BOSS3.update = function () {
    _up.call(this);
    if (!G.adv) return;
    for (const m of G.worms) {
      const D = m.kkDrop; if (!D || m.state === 'dead' || m.state === 'drown') continue;
      const s = sz(m), H = KK_CLAN_DROP * s;
      if (!D.land) {   // falling: arms go up, then he braces for the landing
        D.v += .8; m.hop -= D.v; m.actF = [KK.JUMP + 3, KK.JUMP + 5, ease(1 - m.hop / H)];
        if (m.hop <= 0) { m.hop = 0; D.land = 1; D.u = 0; shake(30); Snd.mp3('kk_land'); debris(m.x, m.y - 4, 22, 'dirt'); addFx('smoke', m.x, m.y - 10, 1.4); addFx('explosion_small', m.x, m.y - 10, 1.2); ringFx(m.x, m.y - 4, '#ffcf8a'); ringFx(m.x, m.y - 4, '#fff2cf', 8); showBanner('CLAN KONG lands!', '#c58a4a'); }
      } else {         // crouch on landing, then stand up
        D.u++; m.actF = keys([[0, KK.JUMP + 5], [4, KK.JUMP + 6], [10, KK.JUMP + 6], [20, KK.JUMP + 7], [32, KK.IDLE]], D.u);
        if (D.u > 32) { m.actF = null; m.kkDrop = null; }
      }
    }
  };
  const _ss = AI.swarmStep;
  AI.swarmStep = function (m) {
    if (!m.kkClan) return _ss.call(this, m);
    if (m.state === 'dead' || m.state === 'drown') { m.done = true; return; }
    if (m.kkDrop) { G.timer = Math.max(G.timer, 120); return; }   // still falling in: wait
    if (m.state !== 'ground' && !m.hover) return;
    if (m.kkSw !== G.swarm) {   // a new minion turn: turn 1 smash, turn 2 double smash, turn 3 roar (then it repeats), always moving first
      m.kkSw = G.swarm; m.kkTurn = (m.kkTurn | 0) + 1; const k = m.kkTurn % 3; m.kkQ = ['move', k === 1 ? 'smash' : k === 2 ? 'double' : 'roar']; m.kkS = null; m.hover = false; m.hop = 0; m.flyOff = 0; m.actF = null; m.kkPh = 0; m.lp = null;
    }
    if (!m.kkQ || !m.kkQ.length) { m.done = true; return; }
    if (!m.kkS) m.kkS = { k: 'kk_' + m.kkQ[0], t: 0 };
    G.timer = Math.max(G.timer, 120);   // the whole run + jump + smash takes longer than the normal 12 s minion turn: keep the turn alive while he is busy
    const S = m.kkS; S.t++; let fin; try { fin = KKX['s_' + S.k](m, S); } catch (e) { console.error('clan kong script error', e); fin = true; }
    if (fin) { m.kkQ.shift(); m.kkS = null; m.kkPh = 0; if (!m.kkQ.length) { m.kkQ = null; m.actF = null; m.hop = 0; m.hover = false; m.done = true; } }
  };
  console.log('kong.js loaded - King Kong (Ember Forge HEROIC, replaces the Cinder Drake there)');
})();
;


/* ======================================================================== */
/* ===== golem_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of golem.js - upload this file to GitHub (online game only).
   The offline app keeps using golem.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  MAGMA GOLEM  (the new last Adventure map "Molten Quarry" - the map is WIDER (3400 px) than the other maps, the golem is its boss on NORMAL, HARD and HEROIC)
//
//  EVERY TURN, first:  MOVE - the golem walks a few steps left or right on his own (to find his throwing angle).
//  Then, depending on the turn:
//    turn 1, 2, 5, 7, 10, 11 ...  THROW ROCK     winds up (throw sprites), a big lava rock grows in his fist, the arm swings over and he throws it at a random
//                                                player. The rock turns very slowly, leaves a rock-chip trail, and when it hits the ground or a player: rock-hit
//                                                sprite + brown smoke + a small crater. Everybody close to the blast is hurt, the closer the more (no knockback).
//    every 3rd turn               SMASH GROUND   walks up to a random player, raises both fists and smashes the ground (area damage by distance, no knockback),
//                                                then walks back to the spot he started from.
//    every 4th turn               STOMP          faces the nearest player and stomps: a rock shockwave runs over the FLOOR toward the player (not very fast).
//                                                Everybody the wave touches takes strong damage. Players standing on a floating platform / flying are safe.
//                                                (turn 12, 24 ... are both a 3rd and a 4th turn: the stomp wins)
//  Sheet  adventure/boss_golem_act.webp  (28 frames, 352x352, 7 per row).  EVERY frame has the same scale, the same cell and is anchored on his feet (y) and
//  body (x) so nothing jumps or changes size when the picture changes.   idle 0-3 | walk 4-7 | throw 8-11 | smash 12-15 | stomp 16-19 | death 20-27
//  Neighbouring frames are always cross-faded (smooth), the walk cycle follows the distance he really walks (no foot sliding).
//  Built on the boss3.js framework (same pattern as kong.js): wraps BOSS3.think / step / assets / update, drawWorm, bodyShapes, detonate, newGame.
//  Tuning numbers are all at the top of this file.
// ============================================================================================================

// ---- TUNING ----
const GM_W = 3400;                  // width of the Molten Quarry maps (the other maps are 2800)
const GM_SC = 3.0;                  // collision size (he must fit under the floating platforms); the picture size is GM_PX
const GM_PX = 1.5;                  // world px per sprite px (boss size). Idle = 388 px tall = 35% taller than King Kong (288 px)
const GM_WALK = 4.2;                // "move first" walking speed (px per tick)
const GM_WALK_MAX = 1300;           // longest walk (ticks) to a player / back home: the map is 3400 wide + the corner ground, 420 was too short from the far side
const GM_RUN = 9;                 // walking speed when he goes to a player (smash) and back
const GM_STRIDE = 450;              // world px for ONE full walk cycle (4 frames). Bigger = slower legs for the same speed
const GM_STEP_MIN = 240, GM_STEP_MAX = 470;   // the "move first" distance
const GM_ROCK_DMG = 96;             // boss weapon damage (rock throw); smash and stomp are multiples of it
const GM_ROCK_BLAST = 115;          // rock blast radius: damage = full at the centre, 0 at the edge
const GM_ROCK_SS = .27;             // rock picture size (the rock is about as big as a player robot)
const GM_ROCK_SPIN = .028;          // rock rotation per tick (very slow)
const GM_G = .12;                   // rock gravity
const GM_AIM_ERR = 55;              // aim error (px) - he is good, but not perfect
const GM_SMASH_R = 380;             // reach of a ground smash (px from the fists, every player inside is hit)
const GM_SMASH_MUL = 1.5;           // smash damage = boss weapon damage x this (at the fists, down to 35% at the edge)
const GM_SMASH_STAND = 100;         // he stops this close (px) to the player before he smashes
const GM_WAVE_SPEED = 6;            // stomp shockwave speed (px per tick) - slower than the minotaur wave (9)
const GM_WAVE_MAX = 3300;          // how far the shockwave runs (the whole wide map)
const GM_WAVE_R = 62;               // how wide it hurts (px each side of the crest)
const GM_WAVE_MUL = 2.2;            // shockwave damage = boss weapon damage x this (strong)
const GM_JUMP_IMG = 'adventure/boss_golem_jump.png';   // 10 frames, 5 per row, SAME 352x352 cell / scale / feet line as the act sheet (poses 100-109 in the code)
const GM_JUMP_MUL = 1.7;            // jump landing damage = boss weapon damage x this (by distance from the landing spot, no knockback)
const GM_JUMP_UP_MUL = 2.6;         // ... x this instead when he lands UP on a floating platform (stronger)
const GM_JUMP_R = 330;              // landing blast reach (px) - damage falls to 35% at the edge
const GM_JUMP_APEX = 250;           // jump height above the straight line (px, boss size)
const GM_LAND = 150;                // he lands this far (px, boss size) from the player
const GM_LEAP_DY = 55;              // height difference (px) that means the player stands on another floor (jump up / down)
const GM_SHAKE_SMASH = 40;          // camera shake when the fists hit the ground (smash)
const GM_SHAKE_STEP = 7, GM_SHAKE_TAKEOFF = 18, GM_SHAKE_LAND = 46;   // camera shake: foot on the ground / take-off / landing
const GM_WAVE_FX = .75;             // size of the rock burst sprites along the wave

// Molten Quarry solid ground (same numbers the PNGs were painted with)
const GM_ARENA_PLAT = [[800, 1220, 330, 56], [1380, 2020, 210, 60], [2180, 2600, 330, 56], [2640, 2880, 170, 44]];   // floating platforms: x0, x1, top y, thickness
const GM_QUARRY_PLAT = [[1000, 1350, 500, 52], [1700, 2150, 420, 56], [2250, 2520, 520, 48]];

const GM = { CW: 352, CH: 352, AX: 176, FY: 338, COLS: 7, IDLE: 0, WALK: 4, THROW: 8, SMASH: 12, STOMP: 16, DEATH: 20 };
const GM_ACT = 'adventure/boss_golem_act.webp', GM_JUMP = GM_JUMP_IMG, GM_ROCK = 'proj/C19_Golem_Rock_proj.png';
const GM_HAND = { 9: [100, 135], 10: [100, 80], 11: [268, 172] };   // fist position (sprite px in the 352 cell) in the throw frames 9 / 10 / 11
// timelines (tick -> frame; frames are cross-faded between the keys)
const GM_T_THROW = [[0, 0], [12, 8], [26, 8], [38, 9], [52, 10], [68, 10], [78, 11], [100, 11], [118, 0]];
const GM_T_SMASH = [[0, 0], [10, 12], [20, 12], [34, 13], [48, 14], [60, 14], [66, 15], [84, 15], [104, 0]];
const GM_JF = [338, 300, 256, 271, 260, 338, 338, 338, 338, 338];   // jump poses: cell y of the body bottom (feet). Flight poses are higher in the cell, the code lifts the sprite by the difference
const GM_T_LAND = [[0, 105], [8, 105], [16, 106], [26, 107], [38, 108], [50, 109], [64, 109], [82, 0]];   // after touch-down: dust burst -> settle -> idle
const GM_T_LAND2 = [[0, 105], [6, 106], [14, 107], [22, 108], [30, 109], [40, 0]];   // short touch-down recovery before a jump-smash
const GM_T_STOMP = [[0, 0], [12, 16], [26, 17], [44, 18], [58, 18], [66, 19], [90, 19], [112, 0]];

(function () {
  const isG = w => !!(w && w.rob && w.rob.b3 === 'golem');
  const ease = a => { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
  const px = w => GM_PX * (w.sc || GM_SC) / GM_SC;                        // world px per sprite px
  const face = (w, t) => { if (t) w.face = t.x >= w.x ? 1 : -1; };
  const foes = w => BOSS3.foes(w);
  const dmgG = (w, mul) => BOSS3.dmg(w, mul);
  const lerpA = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const dom = p => Array.isArray(p) ? (p[2] < .5 ? p[0] : p[1]) : p;     // the frame a pose looks most like
  const keys = (K, t, hold) => {                                          // timeline -> pose. hold = share of each step the frame stays still before it blends on
    hold = hold == null ? .25 : hold; if (t <= K[0][0]) return K[0][1];
    for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const a = K[i], b = K[i + 1]; return a[1] === b[1] ? a[1] : [a[1], b[1], ease(((t - a[0]) / (b[0] - a[0]) - hold) / (1 - hold))]; }
    return K[K.length - 1][1];
  };
  const groundOf = w => w.y;

  // ---------- the boss weapon: the thrown rock ----------
  SIG_WMETA['C19_Golem_Rock'] = { muzzle: [170, 128], bbox: [0, 0, 1, 1] };
  if (!WEAPONS.find(x => x.id === 'C19_Golem_Rock')) WEAPONS.push(CBOSS_W('C19_Golem_Rock', 'boss_golem', 'Lava Boulder', 'A huge lava rock thrown by the golem. Damage by distance, no knockback. Every 3rd turn he smashes the ground, every 4th turn he stomps a shockwave.', { dmg: GM_ROCK_DMG, blast: GM_ROCK_BLAST, knock: 0, ss: GM_ROCK_SS, spin: GM_ROCK_SPIN, g: GM_G, hit: null, hs: 1, snd: 'rocket' }));
  const wd = WEAPONS.find(x => x.id === 'C19_Golem_Rock');
  if (wd) { wd.art = 'M0_Blank'; Object.assign(wd.proj, { wind: 0, knock: 0, noKnock: true, carve: 0, golem: true, hit: null, spin: GM_ROCK_SPIN, g: GM_G, life: 1400 }); }

  // ---------- new Adventure map (the new last one) ----------
  const gtop = x => x < 300 ? 800 + Math.pow((300 - x) / 300, 1.7) * 150 : x > 3100 ? 800 + Math.pow((x - 3100) / 300, 1.7) * 150 : 800;
  const qtop = x => 790 + 34 * Math.sin(x / 310) + 20 * Math.sin(x / 97 + 1) + (x < 300 ? Math.pow((300 - x) / 300, 1.7) * 150 : x > 3100 ? Math.pow((x - 3100) / 300, 1.7) * 150 : 0);
  const pbot = (x, p) => { const u = (x - p[0]) / (p[1] - p[0]); return p[2] + 14 + (p[3] - 14) * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1))); };
  const runs = (top, plats) => Array.from({ length: GM_W }, (_, x) => { const r = []; for (const p of plats) if (x >= p[0] && x < p[1]) r.push(Math.floor(p[2]), Math.round(pbot(x + .5, p))); r.push(Math.round(top(x + .5)), WORLD_H); return r; });
  const ANCH = Array.from({ length: 9 }, () => ({ n: [238, 300], f: [238, 300] }));
  ADV_MAPS.push({
    id: 'quarry', name: 'Molten Quarry', thumb: 'assets/adventure/thumb_golem_quarry.png',
    desc: 'A huge, wide basalt quarry split by lava cracks and floating rock. Cross it and face the Magma Golem: he throws lava boulders, smashes the ground and stomps shockwaves across the floor.',
    maps: {
      main:  { id: 'adv_quarry', name: 'Molten Quarry', bg: 'night', img: 'adventure/golem_quarry.png', w: GM_W },
      arena: { id: 'adv_quarry_arena', name: 'Golem Forge', bg: 'night', img: 'adventure/arena_golem.png', w: GM_W },
    },
    stages: [   // continues the climb of the Void Rift (hp 228-258, attack +46-58%)
      { name: 'Slag Gate',       map: 'main', n: 3, hp: 268, diff: 2, robot: 5, pow: 62, px: [600, 720, 840], ex: [2640, 2740, 2840] },
      { name: 'Basalt Steps',    map: 'main', n: 3, hp: 278, diff: 2, robot: 2, pow: 66, px: [600, 720, 840], ex: [2640, 2740, 2840] },
      { name: 'Cinder Foundry',  map: 'main', n: 4, hp: 288, diff: 2, robot: 9, pow: 70, px: [600, 720, 840], ex: [2600, 2700, 2800, 2900] },
      { name: 'Obsidian Gate',   map: 'main', n: 4, hp: 298, diff: 2, robot: 4, pow: 74, px: [600, 720, 840], ex: [2600, 2700, 2800, 2900] },
      { name: 'Golem Forge', map: 'arena', boss: true, boss2: true, boss3: true, b3: 'golem', noMinions: true, n: 1, hp: 6700, sc: GM_SC, diff: 2, def: 47, pow: 78,
        px: [450, 580, 710], ex: [2950], bossName: 'Magma Golem', bossId: 'boss_golem', sheet: 'adventure/boss_golem_hold.webp', death: 'adventure/boss_golem_hold.webp', act: GM_ACT, anchors: ANCH },
    ],
  });
  // HARD / HEROIC: the golem stays the last boss of the map but gets stronger, so the climb of the earlier maps continues (HP, armor, attack on top of the HARD x1.6 / HEROIC x2.5 multipliers)
  const GM_DIFF = [null, { hp: 1.9, def: 4, pow: 6 }, { hp: 2.5, def: 4, pow: 5 }], GM_CACHE = {};
  const _so = Adventure.stagesOf;
  Adventure.stagesOf = function (M, d) {
    const L = _so.call(this, M, d); if (!M || M.id !== 'quarry') return L;
    d = d == null ? this.diff : d; const k = GM_DIFF[d | 0]; if (!k) return L;
    if (!GM_CACHE[d]) { const last = L[L.length - 1]; GM_CACHE[d] = L.slice(0, -1).concat([Object.assign({}, last, { hp: Math.round(last.hp * k.hp), def: (last.def || 0) + k.def, pow: (last.pow || 0) + k.pow })]); }
    return GM_CACHE[d];
  };
  BOSS_GLOW.golem = '#ff8a2a';
  B3_BY_KIND.golem = { kind: 'golem', key: 'golem', name: 'Magma Golem', wide: 1 };
  const bgs = typeof GAME_DATA !== 'undefined' ? GAME_DATA['bg.json'] : null;
  BG_FILL.b3_golem = [[96, 34, 40], [58, 24, 30], [28, 14, 18]];
  const _dwt = drawWater; drawWater = (ctx, t, th) => _dwt(ctx, t, th === 'b3_golem' ? 'sunset' : th);

  // ---------- the map width: this map is wider than the others ----------
  const _ng = newGame;
  newGame = function (setup) {
    { const dm = setup && setup.map && typeof MAP_DIM !== 'undefined' && MAP_DIM[setup.map.id]; WORLD_W = dm ? dm[0] : (setup && setup.map && setup.map.w) || 2800; WORLD_H = dm ? dm[1] - (typeof MAP_CROP !== 'undefined' ? (MAP_CROP[setup.map.id] | 0) : 0) : 1000; }   // every Adventure map has its own size (MAP_DIM in adventure_server.js), everything else is 2800 x 1000
    const r = _ng.apply(this, arguments); G.gmWaves = []; return r;
  };

  // ---------- effect sheets ----------
  const FX = {
    golem_hit:   { file: 'fx/golem_hit.webp',   frames: 12, cols: 4, fw: 296, fh: 248, fps: 22, loop: false },
    golem_shock: { file: 'fx/golem_shock.webp', frames: 16, cols: 4, fw: 296, fh: 200, fps: 22, loop: false },
    golem_smoke: { file: 'fx/golem_smoke.webp', frames: 12, cols: 6, fw: 128, fh: 128, fps: 14, loop: false },
    golem_trail: { file: 'fx/golem_trail.webp', frames: 8,  cols: 4, fw: 96,  fh: 96,  fps: 20, loop: false },
  };
  Object.assign(DIVINE_FX, FX); if (Assets.fx) Object.assign(Assets.fx, FX);

  // ---------- hit shapes / body centre ----------
  const _bs = bodyShapes; bodyShapes = w => {
    if (!isG(w)) return _bs(w);
    const s = px(w), f = w.face || 1, fy = w.y - (w.flyOff || 0) - (w.gmH || 0);
    return [[w.x, fy - 100 * s, 78 * s, 100 * s], [w.x + f * 40 * s, fy - 200 * s, 44 * s, 38 * s]];
  };
  const _bc = bodyCenter; bodyCenter = w => isG(w) ? [w.x, w.y - (w.flyOff || 0) - (w.gmH || 0) - 105 * px(w)] : _bc(w);

  // ---------- drawing ----------
  const cv = document.createElement('canvas'); cv.width = GM.CW; cv.height = GM.CH; const cx = cv.getContext('2d');
  let jimg = null;   // the jump sheet (poses 100-109: 5 per row)
  const putFrame = (ctx, img, i, al) => {
    ctx.globalAlpha = al;
    if (i >= 100) { if (jimg) { const j = i - 100; ctx.drawImage(jimg, (j % 5) * GM.CW, Math.floor(j / 5) * GM.CH, GM.CW, GM.CH, 0, 0, GM.CW, GM.CH); } return; }
    ctx.drawImage(img, (i % GM.COLS) * GM.CW, Math.floor(i / GM.COLS) * GM.CH, GM.CW, GM.CH, 0, 0, GM.CW, GM.CH);
  };
  const footOf = i => i >= 100 ? GM_JF[(i - 100) | 0] : GM.FY;
  const poseFoot = pose => Array.isArray(pose) ? footOf(pose[0]) + (footOf(pose[1]) - footOf(pose[0])) * Math.max(0, Math.min(1, pose[2])) : footOf(pose | 0);
  function gmPose(ctx, img, pose) {   // a pose = a frame number, or [frameA, frameB, u] = A cross-faded into B (no see-through dip)
    ctx.clearRect(0, 0, GM.CW, GM.CH); ctx.globalCompositeOperation = 'source-over';
    if (Array.isArray(pose)) { const u = Math.max(0, Math.min(1, pose[2])); if (u < .001) putFrame(ctx, img, pose[0], 1); else if (u > .999) putFrame(ctx, img, pose[1], 1); else { putFrame(ctx, img, pose[0], u < .55 ? 1 : (1 - u) / .45); putFrame(ctx, img, pose[1], u); } }
    else putFrame(ctx, img, pose | 0, 1);
    ctx.globalAlpha = 1;
  }
  function gmTint(ctx, col, a) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, GM.CW, GM.CH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  const IDLE_SEQ = [0, 1, 2, 3, 2, 1];   // the 4 idle pictures as a slow ping-pong (cross-faded)
  const idlePose = w => { const n = IDLE_SEQ.length, v = ((((G.frame | 0) / 16 + (w.idx | 0) * 1.7) % n) + n) % n, i = Math.floor(v); return [IDLE_SEQ[i], IDLE_SEQ[(i + 1) % n], ease(v - i)]; };
  const walkPose = w => { const v = (((w.gmPh || 0) % 1) + 1) % 1 * 4, i = Math.floor(v) % 4; return [GM.WALK + i, GM.WALK + (i + 1) % 4, ease(v - Math.floor(v))]; };
  const handWorld = (w, fr) => { const h = GM_HAND[fr], s = px(w); return [w.x + (w.face || 1) * (h[0] - GM.AX) * s, w.y - (GM.FY - h[1]) * s]; };

  const _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    if (!isG(w)) return _dw(ctx, w, isActive, t);
    const img = getImg(w.rob.act); if (!img) return _dw(ctx, w, isActive, t);
    const s = px(w); let pose, alpha = 1;
    if (w.state === 'dead') {   // death: 8 frames, then the pile lies there and fades
      const p = Math.min(1, (w.dt || 0) / 90) * 7, i = Math.min(6, Math.floor(p));
      pose = [GM.DEATH + i, GM.DEATH + i + 1, ease(p - i)]; if (w.dt > 190) return; if (w.dt > 150) alpha = 1 - (w.dt - 150) / 40;
    } else {
      pose = w.actF != null ? w.actF : idlePose(w);
      if (w.state === 'drown') alpha = Math.max(0, 1 - w.dt / 40);
    }
    jimg = getImg(GM_JUMP); gmPose(cx, img, pose);
    if (w.state !== 'dead') { if (w.frozen > 0) gmTint(cx, '#9fe4ff', .55); if (w.flash > 0 && (w.flash % 4) < 2) gmTint(cx, '#ff4a2a', .6); else if (w.healT > 0) gmTint(cx, '#e8ffee', .55 * w.healT / 36); }
    ctx.save(); ctx.globalAlpha = alpha;
    const lift = w.gmH || 0;
    if (w.state === 'ground' || w.state === 'dead') { const hh = Math.min(.6, lift / (400 * s)); ctx.fillStyle = 'rgba(0,0,0,' + (.32 * (1 - hh)) + ')'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 95 * s * (1 - hh * .5), 9 * s, 0, 0, 6.283); ctx.fill(); }   // ground shadow (smaller in the air)
    ctx.translate(w.x, w.y - (w.flyOff || 0) - lift); ctx.scale((w.face || 1) * s, s);
    ctx.drawImage(cv, -GM.AX, -poseFoot(pose));
    ctx.restore();
    // the rock in his fist (throw wind-up)
    const H = w.gmHeld, ri = getImg(GM_ROCK);
    if (H && ri && w.state !== 'dead') { ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(H.rot || 0); const k = GM_ROCK_SS * Math.max(.05, H.k); ctx.drawImage(ri, -ri.width * k / 2, -ri.height * k / 2, ri.width * k, ri.height * k); ctx.restore(); }
    if (w.state === 'dead' || w.state === 'drown') return;
    const T = G.teams[w.team], y = w.y - (w.gmH || 0) - 335 * s, bw = 46 * Math.max(1, (w.sc || 1) * .85);   // labels (same as every other worm)
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '700 12px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(w.name, w.x, y - 12); ctx.fillStyle = '#fff'; ctx.fillText(w.name, w.x, y - 12);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(w.x - bw / 2 - 1, y - 8, bw + 2, 8); ctx.fillStyle = T.color; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 6);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(w.x - bw / 2, y - 7, bw * clamp(w.hp / (w.maxHp || 100), 0, 1), 2);
    ctx.font = '700 10px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeText(w.hp, w.x, y + 6); ctx.fillText(w.hp, w.x, y + 6);
    if (isActive && (G.phase === 'aim' || G.phase === 'retreat')) { const b = Math.sin(t / 8) * 4; ctx.fillStyle = T.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, y - 24 + b); ctx.lineTo(w.x - 9, y - 40 + b); ctx.lineTo(w.x + 9, y - 40 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    ctx.restore();
  };

  // ---------- sounds ----------
  const _play = Snd.play;
  Snd.play = function (n, a) {
    if (n === 'gm_stomp') {   // a deep rock-on-rock stomp: low thud + grinding noise
      if (!this.ctx || this.muted) return;
      this.tone('sine', 90, 30, .9, .8); this.tone('sawtooth', 70, 35, .8, .3, .02); this.noise(.8, .5, 'lowpass', 700, 80); this.noise(.5, .3, 'bandpass', 1400, 300, .05); return;
    }
    if (n === 'gm_step') { if (!this.ctx || this.muted) return; this.tone('sine', 80, 40, .35, .35); this.noise(.25, .2, 'lowpass', 500, 90); return; }
    return _play.call(this, n, a);
  };

  // ---------- effects ----------
  const puffs = (x, y, n, sc) => { for (let i = 0; i < n; i++) addFx('golem_smoke', x + rnd(-45, 45) * (sc || 1), y - rnd(0, 26) * (sc || 1), rnd(.8, 1.4) * (sc || 1), { alpha: .85 }); };
  const rockFxAt = (x, y, s) => { const f = FX.golem_hit; addFx('golem_hit', x, y - f.fh * s / 2 + 8 * s, s); };   // the sprite's floor is the bottom of the cell
  const shockFxAt = (x, y, s) => { const f = FX.golem_shock; addFx('golem_shock', x, y - f.fh * s / 2 + 6 * s, s); };

  // ---------- ballistics: where does the rock land for (angle, speed)? same maths as updateProj ----------
  function simRock(x0, y0, vx, vy, owner) {
    let x = x0, y = y0; const T = G.terrain;
    for (let age = 0; age < 700; age++) {
      vy += GM_G; const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) / 3));
      for (let i = 0; i < n; i++) {
        x += vx / n; y += vy / n;
        if (T.solid(x, y)) return [x, y];
        if (age > 8) for (const w of G.worms) { if (w.state === 'dead' || w.state === 'drown' || bossAlly(owner, w)) continue; if (onBody(w, x, y, 2)) return [x, y]; }
        if (y > WATER_Y + 4 || x < -100 - sideExt() || x > WORLD_W + 100 + sideExt()) return [x, Math.min(y, WATER_Y)];
      }
    }
    return [x, y];
  }
  function solveThrow(w, from, tx, ty) {   // -> [vx, vy] that lands closest to (tx, ty); the angle is picked at random among the good ones
    const dir = tx >= from[0] ? 1 : -1, good = []; let best = null;
    for (let v = 8; v <= 22; v += .5) for (let a = 12; a <= 80; a += 2) {
      const r = a * Math.PI / 180, vx = Math.cos(r) * v * dir, vy = -Math.sin(r) * v, e = simRock(from[0], from[1], vx, vy, w), d = Math.hypot(e[0] - tx, e[1] - ty);
      if (!best || d < best.d) best = { d, vx, vy }; if (d < 28) good.push({ d, vx, vy });
    }
    if (good.length) { const p = good[rint(0, good.length - 1)]; return [p.vx, p.vy]; }
    return best ? [best.vx, best.vy] : [dir * 12, -9];
  }

  // ---------- movement helpers ----------
  const stride = w => GM_STRIDE * px(w) / GM_PX;
  const GMX = {
    // one walk tick toward tx: 'go' | 'done' | 'blocked'. Speeds up at the start and slows down towards tx (S.v = current speed).
    walk(w, S, tx, spMax, goalPad) {
      const d = tx - w.x, ad = Math.abs(d); if (S.v == null) { S.v = spMax * .3; S.rt = 0; S.stuck = 0; S.from = w.actF != null ? dom(w.actF) : GM.IDLE; }
      const cap = Math.max(spMax * .35, Math.min(spMax, ad * .05 + 1.6)); S.v += (cap - S.v) * .12;
      if (ad <= (goalPad || 4) + .5) return 'done';
      const dir = d > 0 ? 1 : -1; w.face = dir; const x0 = w.x, step = Math.min(S.v, ad);
      if (!this.groundAhead(w, dir) || !placeOnGround(w, w.x + dir * step) || Math.abs(w.x - x0) < .05) { if (++S.stuck > 8) return 'blocked'; } else S.stuck = 0;
      const ph0 = w.gmPh || 0; w.gmPh = ph0 + Math.abs(w.x - x0) / stride(w);
      if (Math.floor(w.gmPh * 2) !== Math.floor(ph0 * 2)) { shake(GM_SHAKE_STEP); if (!Snd.has('gm_walk')) Snd.play('gm_step'); else { w.gmFoot = !w.gmFoot; Snd.file('gm_walk', w.gmFoot ? 1 : .9); } puffs(w.x - w.face * 40 * px(w), w.y - 2, 1, .55); }   // a foot lands
      S.rt++; w.actF = S.rt < 10 ? [S.from, walkPose(w)[0], ease(S.rt / 10)] : walkPose(w);
      return 'go';
    },
    // slow down and settle into the idle pose. true when finished
    stop(w, S) {
      if (!S.rt && !S.st) return true;
      const st = S.st || (S.st = { t: 0, v: Math.max(S.v || 3, 2), from: GM.WALK });
      st.t++;
      if (st.t <= 8) { st.v *= .75; const x0 = w.x; placeOnGround(w, w.x + w.face * st.v); w.gmPh = (w.gmPh || 0) + Math.abs(w.x - x0) / stride(w); w.actF = walkPose(w); st.from = dom(w.actF); return false; }
      const k = (st.t - 8) / 12; w.actF = [st.from, GM.IDLE, ease(k)];
      if (k >= 1) { S.st = null; S.v = null; S.rt = 0; w.actF = null; return true; }
      return false;
    },
    groundAhead(w, dir) { const T = G.terrain, sc = w.sc || 1, x = w.x + dir * (11 * sc + 8); for (let k = 2; k <= 46; k += 4) if (T.solid(x, w.y + k)) return true; return false; },
    // ---------- JUMP: crouch -> take-off -> flight arc -> touch-down (poses 100-109 of the jump sheet) ----------
    // the floor the target stands on: his own y when he stands, the floor below him when he is in the air
    level(tg) { if (tg.state === 'ground') return tg.y; const sy = G.terrain.surfaceBelow(tg.x, Math.max(0, tg.y - 20)); return sy >= 0 && sy < WATER_Y - 40 ? sy : null; },
    landSpot(w, tg, stop) {   // a free spot next to the target (same floor) where he can land
      const T = G.terrain, sc = w.sc || 1, side0 = w.x <= tg.x ? -1 : 1;
      for (const f of [1, .65, .35, 0]) for (const side of [side0, -side0]) {
        const x = clamp(tg.x + side * stop * f, edgeLo(100), edgeHi(100)), y = T.surfaceBelow(x, Math.max(0, tg.y - 90)); if (y < 0 || Math.abs(y - tg.y) > 42 || y > WATER_Y - 60) continue;
        if (blocked(x, y - 2, sc) || !onGround(x, y, sc) || !T.solid(x - 8 * sc, y + 2) || !T.solid(x + 8 * sc, y + 2)) continue; return { x, y: y - 1 };
      }
      return null;
    },
    leapStart(w, sp, up) {
      const s = px(w), dist = Math.abs(sp.x - w.x), from = w.actF != null ? dom(w.actF) : GM.IDLE;
      w.face = sp.x >= w.x ? 1 : -1; w.hover = true; w.gmH = 0;
      return { sp, t: 0, x0: w.x, y0: w.y, c: 14, k: 8, ft: Math.round(clamp(46 + dist / 14, 46, 84)), apex: GM_JUMP_APEX * s / GM_PX, h1: 38 * s, from, up };
    },
    leapStep(w, L) {   // true = he has just touched down
      L.t++; const t = L.t, sp = L.sp, s = px(w), T0 = L.c + L.k, FT = L.ft, sh = u => ease((u - .3) / .4);
      if (t <= L.c) { w.actF = [L.from, 100, sh(t / L.c)]; w.gmH = 0; return false; }                                   // crouch
      if (t <= T0) {                                                                                                  // push off the ground
        const a = (t - L.c) / L.k; w.actF = [100, 101, sh(a)]; w.gmH = L.h1 * ease(a);
        if (t === L.c + 1) { shake(GM_SHAKE_TAKEOFF); Snd.play('gm_stomp'); Snd.play('boom', .8); puffs(w.x, w.y - 2, 4, 1.2); debris(w.x, w.y - 4, 14, 'dirt'); ringFx(w.x, w.y - 4, '#ffb36b'); }
        return false;
      }
      if (t <= T0 + FT) {                                                                                             // flight
        const a = (t - T0) / FT, e = a * a * (3 - 2 * a), up = Math.max(0, L.y0 - sp.y);
        w.x = L.x0 + (sp.x - L.x0) * e; w.y = L.y0 + (sp.y - L.y0) * e; w.face = sp.x >= L.x0 ? 1 : -1;
        w.gmH = L.h1 * (1 - e) + Math.sin(Math.PI * a) * (L.apex + up * .35);
        w.actF = a < .22 ? [101, 102, sh(a / .22)] : a < .5 ? [102, 103, sh((a - .22) / .28)] : a < .78 ? [103, 104, sh((a - .5) / .28)] : [104, 105, sh((a - .78) / .22)];
        if (t % 4 === 0) addFx('golem_trail', w.x - w.face * 50 * s, w.y - w.gmH + rnd(-30, 30), rnd(.9, 1.3));
        return false;
      }
      w.x = sp.x; w.y = sp.y; w.gmH = 0; w.hover = false; w.vx = w.vy = 0; w.state = 'ground'; w.actF = 105; return true;
    },
    // touch-down: camera shake + blast around him, damage by distance, NO knockback. 'up' = he landed UP on a floating platform = stronger
    land(w, up) {
      const s = px(w), ix = w.x, iy = w.y, R = GM_JUMP_R * s / GM_PX, d0 = dmgG(w, up ? GM_JUMP_UP_MUL : GM_JUMP_MUL); let n = 0;
      shake(GM_SHAKE_LAND); Snd.play('mp3_gm_land');
      rockFxAt(ix, iy + 4, 1.5); shockFxAt(ix - 70 * s, iy, .9); shockFxAt(ix + 70 * s, iy, .9); puffs(ix, iy - 4, 7, 1.5); debris(ix, iy - 4, 30, 'dirt'); ringFx(ix, iy - 4, '#ffb36b'); ringFx(ix, iy - 4, '#fff2cf', 8);
      for (const p of foes(w)) {
        const [pcx, pcy] = bodyCenter(p), d = Math.hypot(pcx - ix, pcy - (iy - 30)); if (d > R) continue;
        n++; hurt(p, Math.max(1, Math.round(d0 * (1 - .65 * d / R)))); addFx('spark_hit', pcx, pcy, 1.3); puffs(pcx, pcy + 20, 1, .6);
      }
      if (!n) addPop(ix, iy - 140, 'miss', '#cdd', 16);
      showBanner(up ? 'CRUSHING LANDING!' : 'JUMP SMASH!', '#ff9a4a');
      setTimeout(() => shake(24), 330);   // the dust burst (pose 106/107) rumbles once more
    },
    // ---------- 5) every 2nd turn (and every 3rd turn when nobody stands on his floor): jump to a random player, land next to him ----------
    s_gm_jump(w, S) {
      const s = px(w);
      if (S.t === 1) {
        const fs = foes(w); if (!fs.length) return true; S.tg = fs[rint(0, fs.length - 1)]; const ty = this.level(S.tg);
        const sp = ty == null ? null : this.landSpot(w, { x: S.tg.x, y: ty }, GM_LAND * s / GM_PX);
        if (!sp) return true;   // no free spot to land on
        const up = ty < w.y - GM_LEAP_DY, down = ty > w.y + GM_LEAP_DY; S.up = up; S.ph = 'leap'; S.lp = this.leapStart(w, sp, up);
        showBanner('⚠ ' + w.name + (up ? ' leaps UP onto ' : down ? ' jumps down to ' : ' leaps to ') + S.tg.name + '!', '#ff9a4a'); Snd.play('slash', .7);
      }
      if (S.ph === 'leap') { if (this.leapStep(w, S.lp)) { this.land(w, S.up); S.ph = 'after'; S.u = 0; S.lp = null; } return false; }
      if (S.ph === 'after') {
        const u = ++S.u; w.actF = keys(GM_T_LAND, u); if (u > 82) { w.actF = null; const n = nearestFoe(w); if (n) face(w, n); return true; } return false;
      }
      return true;
    },
    // the lowest floor under him (the ground level). null when he already stands on it
    groundLevel(w) {
      const T = G.terrain; let y = T.surfaceBelow(w.x, Math.max(0, w.y - 2)); if (y < 0) return null;
      for (let n = 0; n < 6; n++) {   // go down through every thin floating floor until the solid ground (a solid run that reaches the bottom of the map)
        let e = y; while (e < T.H && T.solid(w.x, e)) e++;
        if (e >= T.H) break;
        const nx = T.surfaceBelow(w.x, e); if (nx < 0 || nx > WATER_Y - 60) break; y = nx;
      }
      return y > w.y + 100 ? y : null;
    },
    reachable(w, t) { return t.state === 'ground' && Math.abs(t.y - w.y) < 90; },   // standing on the same floor as the golem
    // ---------- 1) move first: walk a few steps left or right ----------
    s_gm_move(w, S) {
      const t = S.t;
      if (t === 1) {
        S.stuck = 0; S.v = null; S.rt = 0; w.gmPh = 0; let dir = Math.random() < .5 ? -1 : 1;
        // a player far away (hiding in a corner): walk TOWARD him with longer steps, so the golem can go to the very corner and reach him
        const nf = nearestFoe(w), far = !!(nf && Math.abs(nf.x - w.x) > 600); if (far) dir = nf.x < w.x ? -1 : 1;
        // only the real end of the map stops him (AI.edgeNear looks ~110 body-widths ahead, which kept the golem ~400 px away from the corners)
        const atEnd = d => d < 0 ? w.x - edgeLo(60) < 70 : edgeHi(60) - w.x < 70; if (atEnd(dir)) dir = -dir; if (atEnd(dir)) return true;
        const dd = rnd(GM_STEP_MIN, GM_STEP_MAX) * (far ? 1.6 : 1); S.tx = clamp(w.x + dir * dd, edgeLo(300), edgeHi(300)); if (Math.abs(S.tx - w.x) < 120) { dir = -dir; S.tx = clamp(w.x + dir * dd, edgeLo(300), edgeHi(300)); } w.face = dir; S.ph = 'walk';   // near a map end: walk the other way
      }
      if (S.ph === 'walk') { const r = this.walk(w, S, S.tx, GM_WALK, 16); if (r !== 'go' || t > 260) S.ph = 'stop'; return false; }
      return this.stop(w, S);
    },
    // ---------- 2) throw a rock at a random player ----------
    s_gm_throw(w, S) {
      const s = px(w);
      if (S.t === 1) {
        const fs = foes(w); if (!fs.length) return true; S.tg = fs[rint(0, fs.length - 1)]; S.u = 0; face(w, S.tg);
        showBanner('⚠ ' + w.name + ' lifts a lava boulder - he aims at ' + S.tg.name + '!', '#ff9a4a'); Snd.play('slash', .6);
        S.rel = handWorld(w, 11); const [bx, by] = bodyCenter(S.tg);   // release point = his fist in the throw picture; aim a little off so he can miss
        S.sol = solveThrow(w, S.rel, bx + rnd(-GM_AIM_ERR, GM_AIM_ERR), by + rnd(-GM_AIM_ERR * .4, GM_AIM_ERR * .4));
      }
      if (S.tg && S.tg.state !== 'dead' && S.tg.state !== 'drown' && !S.fired) face(w, S.tg);
      const u = ++S.u; w.actF = keys(GM_T_THROW, u);
      // the rock grows in his raised fist, swings over his head and leaves the hand
      const h9 = handWorld(w, 9), h10 = handWorld(w, 10), h11 = S.rel || handWorld(w, 11);
      if (!S.fired) {
        if (u >= 26 && u < 52) { const k = (u - 26) / 26; w.gmHeld = { x: lerpA(h9, h10, ease(k))[0], y: lerpA(h9, h10, ease(k))[1], k: ease(Math.min(1, k * 1.6)), rot: u * .02 }; }
        else if (u >= 52 && u < 68) w.gmHeld = { x: h10[0], y: h10[1] + Math.sin(u * .5) * 2, k: 1, rot: u * .02 };
        else if (u >= 68 && u < 79) { const k = ease((u - 68) / 11), p = lerpA(h10, h11, k); w.gmHeld = { x: p[0], y: p[1] - Math.sin(Math.PI * k) * 70 * s, k: 1, rot: u * .02 }; }
        if (u === 40) Snd.play('gm_step', .6);
        if (u === 79) {   // let go
          S.fired = true; w.gmHeld = null; const wp = WEAPONS.find(x => x.id === 'C19_Golem_Rock'), pr = wp.proj, [vx, vy] = S.sol;
          const pj = spawnProj({ x: h11[0], y: h11[1], vx, vy, w: wp, p: pr, owner: w, kind: 'shot', fuse: 0, life: pr.life || 1400 }); pj.rot = 0;
          shake(10); Snd.mp3('gm_rock_throw'); puffs(h11[0], h11[1] + 20, 2, .7); addFx('spark_hit', h11[0], h11[1], 1.1);
        }
      }
      if (u > 118) {   // wait until the rock has landed
        w.actF = null; S.w = (S.w | 0) + 1;
        if (G.projs.some(p => !p.dead && p.p && p.p.golem) && S.w < 900) return false;
        return S.w > 24;
      }
      return false;
    },
    // the rock hits the ground or a player
    rockHit(x, y) {
      const T = G.terrain, onGroundHit = T.solid(x, y) || T.solid(x, y + 6);
      let gy = y; if (!onGroundHit) { const sy = T.surfaceBelow(x, Math.max(0, y - 40)); if (sy >= 0 && sy - y < 220) gy = sy; }   // the rock hit a player in the air-space: play the effect on the floor under him, at his feet
      rockFxAt(x, gy + 6, 1.0); puffs(x, gy + 4, 4, 1.1); shake(20); Snd.mp3('gm_rock_hit'); debris(x, gy, 16, 'dirt'); ringFx(x, gy, '#ffb36b');
      if (onGroundHit) T.carve(x, y, 26);   // a small crater (no big hole - the floating floors stay)
    },
    // ---------- 3) every 3rd turn: walk to a random player, smash the ground, walk back ----------
    s_gm_smash(w, S) {
      const s = px(w);
      if (S.t === 1) {
        const fs = foes(w); if (!fs.length) return true;
        S.tg = fs[rint(0, fs.length - 1)]; S.home = w.x; S.ph = 'go'; S.v = null; S.rt = 0; S.stuck = 0; S.t0 = S.t; w.gmPh = 0; face(w, S.tg);
        if (!this.reachable(w, S.tg)) {   // the target stands on a floating floor (or he does): JUMP onto it, strong landing, then smash
          const ty = this.level(S.tg), sp = ty == null ? null : this.landSpot(w, { x: S.tg.x, y: ty }, GM_LAND * s / GM_PX);
          if (sp) { S.up = ty < w.y - GM_LEAP_DY; S.ph = 'leap'; S.lp = this.leapStart(w, sp, S.up); S.jumped = true; showBanner('⚠ ' + w.name + (S.up ? ' leaps UP onto ' : ' jumps down to ') + S.tg.name + ' to SMASH!', '#ff9a4a'); Snd.play('slash', .7); return false; }
        }
        showBanner('⚠ ' + w.name + ' stomps over to ' + S.tg.name + ' to SMASH!', '#ff9a4a'); Snd.play('slash', .6);
      }
      if (S.ph === 'leap') { if (this.leapStep(w, S.lp)) { this.land(w, S.up); S.ph = 'after'; S.u = 0; S.lp = null; } return false; }
      if (S.ph === 'after') {   // recover from the landing, then smash the player
        const u = ++S.u; w.actF = keys(GM_T_LAND2, u); if (u > 40) { w.actF = null; face(w, S.tg && S.tg.state !== 'dead' ? S.tg : nearestFoe(w)); S.ph = 'act'; S.u = 0; } return false;
      }
      if (S.ph === 'go') {
        const tg = S.tg; if (!tg || tg.state === 'dead' || tg.state === 'drown') { S.ph = 'stop1'; return false; }
        const r = this.walk(w, S, tg.x, GM_RUN * s / GM_PX, GM_SMASH_STAND * s); face(w, tg);
        if (r !== 'go' || S.t - S.t0 > GM_WALK_MAX) S.ph = 'stop1'; return false;   // GM_WALK_MAX: long enough to cross the whole map (he used to give up after 420 ticks and smash from far away)
      }
      if (S.ph === 'stop1') { if (this.stop(w, S)) { S.ph = 'act'; S.u = 0; face(w, S.tg && S.tg.state !== 'dead' ? S.tg : nearestFoe(w)); } return false; }
      if (S.ph === 'act') {
        const u = ++S.u; w.actF = keys(GM_T_SMASH, u);
        if (u === 48) shake(8);   // fists come down: small rumble before the hit
        if (u === 66) this.smash(w);
        if (u > 104) { w.actF = null; if (S.jumped) { const n = nearestFoe(w); if (n) face(w, n); return true; } S.ph = 'back'; S.v = null; S.rt = 0; S.stuck = 0; w.gmPh = 0; S.t0 = S.t; } return false;   // after a jump-smash he stays where he landed
      }
      if (S.ph === 'back') {   // walk back to his spot
        const r = this.walk(w, S, S.home, GM_RUN * s / GM_PX, 14); if (r !== 'go' || S.t - S.t0 > GM_WALK_MAX) S.ph = 'stop2'; return false;
      }
      if (S.ph === 'stop2') { if (this.stop(w, S)) { const n = nearestFoe(w); if (n) face(w, n); return true; } return false; }
      return true;
    },
    smash(w) {   // damage to everybody near the fists, by distance, NO knockback
      const s = px(w), ix = w.x + (w.face || 1) * 95 * s, iy = w.y, d0 = dmgG(w, GM_SMASH_MUL); let n = 0;
      shake(GM_SHAKE_SMASH); setTimeout(() => shake(26), 120); setTimeout(() => shake(14), 380); Snd.play('mp3_gm_smash'); rockFxAt(ix, iy + 4, 1.25); puffs(ix, iy - 4, 6, 1.4); debris(ix, iy - 4, 26, 'dirt'); ringFx(ix, iy - 4, '#ffb36b'); ringFx(ix, iy - 4, '#fff2cf', 8);
      for (const p of foes(w)) {
        const [pcx, pcy] = bodyCenter(p), d = Math.hypot(pcx - ix, pcy - (iy - 30)); if (d > GM_SMASH_R * s / GM_PX) continue;
        n++; hurt(p, Math.max(1, Math.round(d0 * (1 - .65 * d / (GM_SMASH_R * s / GM_PX))))); addFx('spark_hit', pcx, pcy, 1.2); puffs(pcx, pcy + 20, 1, .6);
      }
      if (!n) addPop(ix, iy - 140, 'miss', '#cdd', 16);
      showBanner('SMASH!', '#ff9a4a');
    },
    // ---------- 4) every 4th turn: stomp, a rock shockwave runs over the floor ----------
    s_gm_stomp(w, S) {
      const s = px(w);
      if (S.t === 1) {
        if (!nearestFoe(w)) return true; S.side = Math.random() < .5 ? -1 : 1; S.ph = 'go'; S.v = null; S.rt = 0; S.stuck = 0; S.t0 = S.t; w.gmPh = 0; w.face = S.side;
        const gy = this.groundLevel(w), sp = gy == null ? null : this.landSpot(w, { x: w.x, y: gy }, GM_LAND * 2 * s / GM_PX);
        if (sp) { S.ph = 'leap'; S.lp = this.leapStart(w, sp, false); showBanner('⚠ ' + w.name + ' jumps down to the ground...', '#ff7a3a'); Snd.play('slash', .7); }   // he stands on a floating floor: down to the ground first
        else { showBanner('⚠ ' + w.name + ' marches to the ' + (S.side < 0 ? 'LEFT' : 'RIGHT') + ' corner...', '#ff7a3a'); Snd.play('slash', .5); }
      }
      if (S.ph === 'leap') { if (this.leapStep(w, S.lp)) { this.land(w, false); S.ph = 'after'; S.u = 0; S.lp = null; } return false; }
      if (S.ph === 'after') {   // recover from the landing, then march to the corner
        const u = ++S.u; w.actF = keys(GM_T_LAND2, u);
        if (u > 40) { w.actF = null; S.ph = 'go'; S.v = null; S.rt = 0; S.stuck = 0; S.t0 = S.t; w.gmPh = 0; w.face = S.side; showBanner('⚠ ' + w.name + ' marches to the ' + (S.side < 0 ? 'LEFT' : 'RIGHT') + ' corner...', '#ff7a3a'); } return false;
      }
      if (S.ph === 'go') {   // walk until the floor ends (the corner), or the map ends
        const r = this.walk(w, S, S.side < 0 ? edgeLo(40) : edgeHi(40), GM_RUN * s / GM_PX, 4); if (r !== 'go' || S.t - S.t0 > 700) S.ph = 'stop'; return false;
      }
      if (S.ph === 'stop') { if (this.stop(w, S)) { S.ph = 'act'; S.u = 0; w.face = -S.side; showBanner('⚠ ' + w.name + ' raises his foot... SHOCKWAVE! (jump / fly over it)', '#ff7a3a'); } return false; }   // faces away from the corner = toward the players
      const u = ++S.u; w.actF = keys(GM_T_STOMP, u);
      if (u === 48) shake(8);
      if (u === 66) {
        const dir = w.face || 1; shake(GM_SHAKE_SMASH + 6); setTimeout(() => shake(26), 120); setTimeout(() => shake(14), 380); Snd.play('mp3_gm_smash'); ringFx(w.x + dir * 90 * s, w.y - 4, '#ffb36b'); ringFx(w.x + dir * 90 * s, w.y - 4, '#fff2cf', 8);
        puffs(w.x + dir * 90 * s, w.y - 2, 5, 1.3); debris(w.x + dir * 90 * s, w.y - 4, 22, 'dirt');
        (G.gmWaves = G.gmWaves || []).push({ x: w.x + dir * 100 * s, y: w.y, dir, dist: 0, age: 0, hit: [], owner: w, dmg: dmgG(w, GM_WAVE_MUL), fxAt: 0 });
      }
      if (u > 112) {   // wait for the shockwave to run out
        w.actF = null; S.w = (S.w | 0) + 1; if ((G.gmWaves || []).length && S.w < 700) return false; return S.w > 18;
      }
      return false;
    },
  };
  window.GMX = GMX;

  // ---------- the shockwave and the rock trail: every frame ----------
  function updateWaves2() {
    const L = G.gmWaves; if (!L || !L.length) return; const T = G.terrain, s = GM_WAVE_FX;
    for (const wv of L) {
      wv.age++; wv.x += wv.dir * GM_WAVE_SPEED; wv.dist += GM_WAVE_SPEED;
      const sy = T.surfaceBelow(wv.x, Math.max(0, wv.y - 70)); if (sy >= 0 && Math.abs(sy - wv.y) < 90) wv.y = sy;   // hugs the floor (floating platforms are NOT in its way)
      if (wv.dist >= wv.fxAt) { wv.fxAt = wv.dist + 40; shockFxAt(wv.x, wv.y, s); }
      if (wv.age % 5 === 0) debris(wv.x, wv.y - 4, 2, 'dirt'); if (wv.age % 14 === 0) { shake(5); puffs(wv.x, wv.y - 4, 1, .8); }
      for (const t of G.worms) {
        if (wv.hit.includes(t) || t.state === 'dead' || t.state === 'drown' || bossAlly(wv.owner, t) || t.team === wv.owner.team) continue;
        if (Math.abs(t.x - wv.x) < GM_WAVE_R + 10 * (t.sc || 1) && t.y > wv.y - 70 && t.y < wv.y + 90 && t.state === 'ground') {   // players in the air or on a floating floor jump over it
          wv.hit.push(t); hurt(t, wv.dmg); addFx('spark_hit', t.x, t.y - 40, 1.3); rockFxAt(t.x, t.y, .8); puffs(t.x, t.y, 2, .8); Snd.play('boom', .9); shake(14);   // NO knockback
        }
      }
      if (wv.x < edgeLo(20) || wv.x > edgeHi(20) || wv.dist > GM_WAVE_MAX || !wv.owner || wv.owner.state === 'dead') wv.dead = true;
    }
    G.gmWaves = L.filter(wv => !wv.dead);
  }
  function rockTrails() {
    for (const p of G.projs) {
      if (p.dead || !p.p || !p.p.golem) continue;
      if (p.age % 2 === 0) addFx('golem_trail', p.x - p.vx * 1.1 + rnd(-6, 6), p.y - p.vy * 1.1 + rnd(-6, 6), rnd(.8, 1.15));
      if (p.age % 5 === 0) addFx('golem_smoke', p.x - p.vx * 1.6, p.y - p.vy * 1.6, rnd(.35, .55), { alpha: .7 });
    }
  }

  // ---------- camera: follow the stomp shockwave while it runs (the golem's turn is in the 'aim' phase, where fx are not followed) ----------
  const _uc = updateCamera;
  updateCamera = function () {
    const L = G.gmWaves, c = G.cam;
    if (L && L.length && !c.free && !G.projs.some(p => !p.dead && p.kind !== 'mine')) { const wv = L[L.length - 1]; c.x += (wv.x - c.x) * .09; c.y += ((wv.y - 140) - c.y) * .09; return; }
    return _uc.apply(this, arguments);
  };

  // ---------- rock hit: sprite + brown smoke + small crater ----------
  const _det = detonate;
  detonate = function (p) { const g = !!(p && p.p && p.p.golem), x = p.x, y = p.y; _det.apply(this, arguments); if (g) GMX.rockHit(x, y); };

  // ---------- hook the boss3 framework ----------
  const _think = BOSS3.think;
  BOSS3.think = function (w, ai) {
    if (!isG(w)) return _think.call(this, w, ai);
    if (!ai.b3hop) { ai.b3hop = true; ai.bmoved = true; w.gmPh = 0; return this.start(w, ai, 'gm_move'); }                                   // 1) move first (left or right)
    if (!ai.b3done) { ai.b3done = true; const bt = w.bt | 0; const k = bt % 4 === 0 ? 'gm_stomp' : bt % 3 === 0 ? 'gm_smash' : bt % 2 === 0 ? 'gm_jump' : 'gm_throw';   // 2) every 4th turn corner STOMP | every 3rd SMASH (jumps onto platform targets) | every 2nd JUMP | else throw rock
      return this.start(w, ai, k); }
    return false;
  };
  const _step = BOSS3.step;
  BOSS3.step = function (w, ai) {
    const S = w.b3; if (!S || String(S.k).indexOf('gm_') !== 0) return _step.call(this, w, ai);
    S.t++; let fin; try { fin = GMX['s_' + S.k](w, S); } catch (e) { console.error('golem script error', e); fin = true; }
    if (!fin) return;
    w.b3 = null; w.actF = null; w.gmHeld = null; w.gmPh = 0; w.gmH = 0; w.hover = false;
    if (S.k === 'gm_move') { ai.st = 'think'; ai.t = 10; } else this.endTurn(w, ai);
  };
  const _as = BOSS3.assets; BOSS3.assets = function (st) {
    if (Assets.fx) Object.assign(Assets.fx, FX); const pre = p => loadImage(p).then(im => (im && im.decode ? im.decode().catch(() => { }) : 0)).catch(() => { });
    return _as.call(this, st).concat([pre(GM_ACT), pre(GM_JUMP), pre(GM_ROCK), pre(FX.golem_hit.file), pre(FX.golem_shock.file), pre(FX.golem_smoke.file), pre(FX.golem_trail.file), pre('fx/spark_hit.webp'), pre('fx/explosion_small.webp')]);
  };
  const _up = BOSS3.update;
  BOSS3.update = function () { _up.call(this); if (!G.adv) return; updateWaves2(); rockTrails(); };
  console.log('golem.js loaded - Magma Golem (new last Adventure map, Molten Quarry, ' + GM_W + ' px wide)');
})();
;


/* ======================================================================== */
/* ===== platfix_server.js ===== */
/* ======================================================================== */
// ============================================================================================================
//  PLATFIX - boss stage enemies that can stand on the floating platforms (werewolf + small wolves, minotaur)
//  must COME DOWN FIRST when a player stands lower than they do, and only then use their skill.
//  Before this, the werewolf "strike forward" (berserker dash) and the minotaur "shockwave" were started from the
//  platform: the dash ran along the platform in the air and never reached the players below.
//
//  How it works: it wraps the turn scripts. At the start of the script, if the enemy stands on a floating platform
//  (above the flat floor of the arena) and some player is lower than it, it first runs to the edge of the platform,
//  jumps down next to that player (the same run + leap the claw attack already used), then the normal script starts
//  from the ground exactly as if the turn had just begun.
//  Ranged skills (golem rock throw, slime splash that hits everyone on the ground) are not touched.
// ============================================================================================================
(function () {
  const LOW_DY = 55;   // a player lower than this many px counts as "below"
  const PF = window.PF = {
    onPlat(w) { const T = G.terrain; if (!T || !T.floor || w.state !== 'ground' || w.hover) return false; const x = Math.max(0, Math.min(T.W - 1, Math.round(w.x))); return w.y < T.floor[x] - 45; },
    lowTarget(w, foes) { const c = foes.filter(f => f.state !== 'dead' && f.state !== 'drown' && f.y > w.y + LOW_DY); if (!c.length) return null; c.sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)); return c[0]; },
    // one tick of the "come down first" routine. true = finished (on the ground, script can start)
    step(ad, w, S) {
      const P = S.pf, tg = P.tg;
      if (!tg || tg.state === 'dead' || tg.state === 'drown') { ad.end(w, S); return true; }
      if (P.ph === 'edge') {
        const dir = tg.x >= w.x ? 1 : -1; w.face = dir; P.et++;
        const r = ad.run(w, S, tg.x, dir), edge = !ad.groundAhead(w, dir);
        if (edge || r !== 'go' || P.et > 260) P.ph = 'stop';
        return false;
      }
      if (P.ph === 'stop') {
        if (!ad.stop(w, S)) return false;
        let ok = ad.leapStart(w, S, tg);
        if (!ok) { const T = G.terrain, fy = T.floor[Math.max(0, Math.min(T.W - 1, Math.round(w.x)))]; ok = ad.leapStart(w, S, { x: w.x, y: fy - 1, state: 'ground', name: '', hp: 1 }); }   // nobody's level reachable: just drop to the floor below the edge
        if (!ok) { ad.end(w, S); return true; }
        P.ph = 'leap'; return false;
      }
      if (P.ph === 'leap') { if (ad.leapStep(w, S)) { S.lp = null; ad.end(w, S); return true; } return false; }
      return true;
    },
  };
  function wrap(obj, name, ad, cond) {
    const orig = obj[name]; if (typeof orig !== 'function') return;
    obj[name] = function (w, S) {
      if (S.pf === undefined) {   // first tick of this script
        S.pf = null;
        if (cond(w) && PF.onPlat(w)) { const tg = PF.lowTarget(w, BOSS3.foes(w)); if (tg) { S.pf = { ph: 'edge', tg, et: 0 }; S.stuck = 0; } }
      }
      if (S.pf) {
        if (!PF.step(ad, w, S)) return false;
        S.pf = null; S.t = 1;   // on the ground now: the real script starts as if the turn had just begun
      }
      return orig.call(this, w, S);
    };
  }
  // ---------- werewolf (boss + small wolves): the strike forward always; the move too ----------
  if (typeof WWX !== 'undefined') {
    const sz = w => (w.sc || 3) / 3;
    const ww = {
      run: (w, S, tx) => WWX.run(w, S, tx, WW_RUN * sz(w), 40 * sz(w)),
      stop: (w, S) => WWX.stop(w, S),
      groundAhead: (w, dir) => WWX.groundAhead(w, dir),
      leapStart: (w, S, tg) => WWX.leapStart(w, S, tg),
      leapStep: (w, S) => WWX.leapStep(w, S.lp),
      end: (w, S) => { S.v = null; S.rt = 0; S.st = null; S.noBlend = false; S.stuck = 0; w.hover = false; w.hop = 0; w.actF = null; w.wwPh = 0; },
    };
    wrap(WWX, 's_ww_strike', ww, () => true);
    wrap(WWX, 's_ww_move', ww, () => true);
  }
  // ---------- minotaur / centaur boss: the big smash (shockwave / gallop) ----------
  if (typeof MC !== 'undefined') {
    const mc = {
      run: (w, S, tx, dir) => { const r = MC.walk(w, S, tx, MC.isMino(w) ? MINO_WALK * BOSS_RUN_MUL : CEN_RUN); S.et = (S.et | 0) + 1; if (MC.isMino(w)) { w.actF = MN.WALK + (Math.floor(S.et / 2) % MN_WALK_N); if (S.et % 9 === 0) shake(3); } else w.actF = CN.RUN + (Math.floor(S.et / 2) % 7); return r; },
      stop: () => true,
      groundAhead: (w, dir) => MC.groundAhead(w, dir),
      leapStart: (w, S, tg) => MC.leapStart(w, S, tg, true),
      leapStep: (w, S) => MC.leapStep(w, S.lp, true),
      end: (w, S) => { S.stuck = 0; S.et = 0; w.hover = false; w.hop = 0; w.actF = null; },
    };
    wrap(MC, 's_mc_special', mc, () => true);
    wrap(MC, 's_mc_move', mc, () => true);
  }
  console.log('platfix.js loaded - platform enemies come down first before their skills');
})();
;


/* ======================================================================== */
/* ===== balance_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of balance.js - add to GitHub next to golem_server.js (online game only). */
// ===== ADVENTURE BALANCE PATCH =====
// Fixes the power ladder of every Adventure map on NORMAL / HARD / HEROIC. Loaded AFTER golem_server.js, it wraps Adventure.stagesOf and hands out stage lists with corrected numbers,
// so Power needed, the map screen and the real fights all use the same values. Nothing else in the game was changed.
// Rules used: inside a map every boss is stronger than the one before it; every boss is stronger than the same boss slot (and the last boss stronger than the last boss) of the map before it;
// stage enemies never hit weaker than the designer ramp of the stage before. Numbers only go UP where something was too weak (nothing strong was nerfed).
// BAL[map][difficulty 0 NORMAL / 1 HARD / 2 HEROIC][stage index] = [hp (table value, before the x3 / difficulty multipliers), armor % (null = unchanged), attack bonus % (table value)]
// MINION_GROW: the small creature minions of boss stages get this much more health per map (map 1 = x1), so late-map minions are not paper.
const BAL = {
  canyon: { 0: {0:[80,null,5], 1:[85,null,0], 2:[115,null,0], 3:[115,null,23], 4:[600,15,25]},
      1: {0:[80,null,4], 1:[85,null,0], 2:[115,null,0], 3:[115,null,23], 4:[600,15,25], 5:[780,19,31], 6:[1080,23,80]},
      2: {0:[80,null,4], 1:[85,null,0], 2:[115,null,0], 3:[115,null,23], 4:[600,15,25], 5:[780,19,31], 6:[1080,23,80]} },
  glacier: { 0: {0:[100,null,13], 1:[100,null,5], 2:[120,null,14], 3:[135,null,20], 4:[900,20,30]},
      1: {0:[100,null,12], 1:[100,null,4], 2:[120,null,15], 3:[135,null,20], 4:[900,20,30], 5:[1170,24,36]},
      2: {0:[100,null,13], 1:[100,null,4], 2:[120,null,14], 3:[135,null,20], 4:[900,20,30], 5:[1170,24,36]} },
  citadel: { 0: {0:[130,null,0], 1:[140,null,15], 2:[130,null,16], 3:[150,null,20], 4:[1300,25,40]},
      1: {0:[130,null,0], 1:[140,null,15], 2:[130,null,15], 3:[150,null,20], 4:[1300,25,40], 5:[1690,29,46]},
      2: {0:[130,null,0], 1:[140,null,15], 2:[130,null,15], 3:[150,null,20], 4:[1300,25,40], 5:[1690,29,46]} },
  ember: { 0: {0:[156,null,27], 1:[166,null,41], 2:[176,null,46], 3:[186,null,39], 4:[1700,26,45]},
      1: {0:[156,null,27], 1:[166,null,42], 2:[176,null,46], 3:[186,null,39], 4:[1700,26,45], 5:[2210,30,51]},
      2: {0:[156,null,27], 1:[166,null,42], 2:[176,null,46], 3:[186,null,40], 4:[1700,26,45], 5:[3400,38,61]} },
  ruins: { 0: {0:[168,null,31], 1:[178,null,30], 2:[188,null,50], 3:[198,null,38], 4:[2100,29,49]},
      1: {0:[168,null,31], 1:[178,null,30], 2:[188,null,50], 3:[198,null,38], 4:[2100,29,49], 5:[2730,33,82]},
      2: {0:[168,null,32], 1:[178,null,30], 2:[188,null,50], 3:[198,null,38], 4:[2100,29,49], 5:[3570,39,55]} },
  dunes: { 0: {0:[180,null,30], 1:[190,null,34], 2:[200,null,44], 3:[210,null,42], 4:[2500,32,53]},
      1: {0:[180,null,30], 1:[190,null,34], 2:[200,null,44], 3:[210,null,42], 4:[2500,32,53], 5:[3250,36,68]},
      2: {0:[180,null,30], 1:[190,null,34], 2:[200,null,44], 3:[210,null,42], 4:[2500,32,53], 5:[3749,40,67], 6:[4500,42,67]} },
  marble: { 0: {0:[192,null,34], 1:[202,null,44], 2:[212,null,59], 3:[222,null,64], 4:[2900,35,57]},
      1: {0:[192,null,34], 1:[202,null,44], 2:[212,null,60], 3:[222,null,64], 4:[2900,35,57], 5:[3770,39,63]},
      2: {0:[192,null,34], 1:[202,null,44], 2:[212,null,60], 3:[222,null,64], 4:[2900,35,57], 5:[3936,41,63], 6:[5220,45,144]} },
  bog: { 0: {0:[204,null,55], 1:[214,null,48], 2:[224,null,46], 3:[234,null,68], 4:[3400,38,61]},
      1: {0:[204,null,55], 1:[214,null,48], 2:[224,null,46], 3:[234,null,68], 4:[3400,38,61], 5:[4420,42,164]},
      2: {0:[204,null,55], 1:[214,null,48], 2:[224,null,46], 3:[234,null,69], 4:[3400,38,61], 5:[4420,42,164], 6:[6120,48,85]} },
  prism: { 0: {0:[216,null,59], 1:[226,null,46], 2:[236,null,50], 3:[246,null,61], 4:[3900,41,65]},
      1: {0:[216,null,60], 1:[226,null,46], 2:[236,null,50], 3:[246,null,60], 4:[3900,41,65], 5:[5070,45,71], 6:[7020,51,79]},
      2: {0:[216,null,60], 1:[226,null,46], 2:[236,null,50], 3:[246,null,61], 4:[3900,41,65], 5:[5070,45,71], 6:[7020,51,208]} },
  void: { 0: {0:[228,null,52], 1:[238,null,50], 2:[248,null,61], 3:[258,null,77], 4:[4600,44,69]},
      1: {0:[228,null,53], 1:[238,null,50], 2:[248,null,60], 3:[258,null,78], 4:[4600,44,69], 5:[7371,52,75]},
      2: {0:[228,null,52], 1:[238,null,50], 2:[248,null,61], 3:[258,null,77], 4:[4600,44,69], 5:[5980,48,75], 6:[8280,54,139]} },
  quarry: { 0: {0:[268,null,62], 1:[278,null,73], 2:[288,null,77], 3:[298,null,95], 4:[6700,47,78]},
      1: {0:[268,null,62], 1:[278,null,73], 2:[288,null,77], 3:[298,null,96], 4:[12730,53,84]},
      2: {0:[268,null,62], 1:[278,null,73], 2:[288,null,77], 3:[298,null,95], 4:[16750,55,83]} },
};
const MINION_GROW = 0.4;
(function () {
'use strict';
  if (typeof Adventure === 'undefined' || typeof ADV_MAPS === 'undefined') return;
  const _so = Adventure.stagesOf, CACHE = {};
  Adventure.stagesOf = function (M, d) {
    const L = _so.apply(this, arguments); if (!M || !BAL[M.id]) return L;
    d = (d == null ? this.diff : d) | 0; const B = BAL[M.id][d]; if (!B) return L;
    const key = M.id + '_' + d, mi = Math.max(0, ADV_MAPS.indexOf(M));
    const c = CACHE[key]; if (c && c.B === B && c.src.length === L.length && c.src.every((s, i) => s.name === L[i].name)) return c.out;
    const out = L.map((st, i) => {
      const b = B[i]; if (!b) return st;
      const o = Object.assign({}, st, { hp: b[0], pow: b[2] }); if (b[1] != null) o.def = b[1];
      if (o.minionKind && o.minionKind.hpMul) o.minionKind = Object.assign({}, o.minionKind, { hpMul: +(o.minionKind.hpMul * (1 + MINION_GROW * mi)).toFixed(2) });
      return o;
    });
    CACHE[key] = { src: L, out, B }; return out;
  };
})();

// ===== ADVENTURE MAP ORDER SWAP =====
// Swaps the WHOLE map (picture, stages, enemies, bosses, music, NORMAL / HARD / HEROIC) between two places of the map list.
// This code sits at the END of balance_server.js (the last Adventure patch), so every patch that finds its map by id (slimeboss.js, balance.js, golem.js ...) already ran. Everything a map owns moves with it.
//   Ember Forge  <->  Sandstorm Dunes   (Ember Forge is now map 6 with its King Kong ending, Sandstorm Dunes is map 4)
//   Skyreach Terraces <-> Void Rift     (Skyreach is now map 10, Void Rift is map 7)
// EVERYTHING that depends on the PLACE follows the place: enemy / boss stats (the BAL table is swapped below), minion health growth, agility, rewards (chips / XP / item level) and the Guardian Scroll start.
// Change SWAPS to change the order.
const MAP_SWAPS = [['ember', 'dunes'], ['marble', 'void']];
(function () {
'use strict';
  if (typeof ADV_MAPS === 'undefined') return;
  const scrollSlot = ADV_MAPS.findIndex(m => m.id === Loot.SCROLL_FROM);
  for (const [a, b] of MAP_SWAPS) {
    const i = ADV_MAPS.findIndex(m => m.id === a), j = ADV_MAPS.findIndex(m => m.id === b);
    if (i < 0 || j < 0 || i === j) continue;
    const t = ADV_MAPS[i]; ADV_MAPS[i] = ADV_MAPS[j]; ADV_MAPS[j] = t;
  }
  if (scrollSlot >= 0 && ADV_MAPS[scrollSlot]) Loot.SCROLL_FROM = ADV_MAPS[scrollSlot].id;   // "Sandstorm Dunes and later" = from the same PLACE as before
  // STATS FOLLOW THE PLACE (like levels): the numbers of BAL belong to a PLACE of the list, not to the map. A map moved to a later place gets the stronger numbers of that place
  // (hp / armor / attack of every stage + boss), a map moved earlier gets the weaker ones. Stage-for-stage from the first stage; when one map has more bosses than the other
  // the LAST stages are lined up (the final boss gets the final-boss numbers; a missing slot is extrapolated: hp x1.2, armor +2 per step).
  const bal = (donor, n) => { const m = Object.keys(donor).length, out = {}; for (let i = 0; i < n; i++) { const src = i < 5 ? i : (m > n ? i + (m - n) : i); if (src < m) out[i] = donor[src].slice(); else { const l = donor[m - 1], k = src - (m - 1); out[i] = [Math.round(l[0] * Math.pow(1.2, k)), l[1] == null ? null : l[1] + 2 * k, l[2]]; } } return out; };
  for (const [a, b] of MAP_SWAPS) { if (!BAL[a] || !BAL[b]) continue; for (const d of [0, 1, 2]) { const ra = BAL[a][d], rb = BAL[b][d]; if (!ra || !rb) continue; BAL[a][d] = bal(rb, Object.keys(ra).length); BAL[b][d] = bal(ra, Object.keys(rb).length); } }
  // HEROIC FIX: Scorpion King (Sandstorm Dunes, last heroic stage, map 4) was stronger than Temple Minotaur (Overgrown Ruins, heroic creature boss, map 5) which comes AFTER it.
  // The two bosses swap their [hp, armor, attack] numbers so the later map has the stronger boss.
  { const A = BAL.dunes && BAL.dunes[2], R = BAL.ruins && BAL.ruins[2]; if (A && R && A[6] && R[5]) { const t = A[6]; A[6] = R[5]; R[5] = t; } }
  console.log('mapswap.js loaded - map order: ' + ADV_MAPS.map(m => m.id).join(', '));
})();
;


/* ======================================================================== */
/* ===== bluedivine_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of bluedivine.js - upload this file to GitHub (online game only).
   The offline app keeps using bluedivine.js. Edit the two files separately on purpose. */
/* ===== RARE DIVINE HEAL (light blue) =====
   A second Divine Heal for the Shop, RARE, light-blue look. Stats are exactly 50% of the legendary one (Health 250 -> 125, Heal 105 -> 53 (52.5 rounded)).
   Upgrades use the same scale as the legendary one, so every upgrade bonus is 50% too (the bonus is a % of the base stats, and the base is half).
   Same Profile slot, same Heal button, same throws per match as the legendary Divine Heal.
   In battle the flying orb, its sparkle trail, the blast, the "healed" glow, the robot's hand-held picture and the pop-up texts are light blue (world.js / render.js check isAzureHeal; the blue sheets are made here from your own Divine Heal pictures when the game loads).
   Drops: one card on EVERY boss loot board (all maps, all difficulties). Also listed in the map's boss drop list.
   To rebalance: change RARE_HEAL_PRICE / the stats below. */
const RARE_HEAL_ID = 'heal_divine_rare', RARE_HEAL_PRICE = 20000;
HEAL_ITEMS.push({ id: RARE_HEAL_ID, img: 'assets/items/heal_divine_rare.png', name: 'Azure Divine Heal', type: 'heal', rar: 'rare', stats: { hp: 125, heal: 53 }, heal: true,
  desc: 'Light-blue angelic orb. Hold FIRE and release to throw it: everyone in its blast heals together (the Heal is split between them), no terrain damage. Half as strong as the legendary Divine Heal, with the same upgrades. Every upgrade adds +1 throw.' });
ITEM_PRICE[RARE_HEAL_ID] = RARE_HEAL_PRICE;

// ---------- light-blue picture for the robot's HANDS (assets/weapons/H01_Divine_Heal.png recoloured when the game runs: pink/purple -> light blue, same shading) ----------
function blueSheet(im) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!(w > 1 && h > 1)) return im;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  try {
    const id = x.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn, s = mx ? df / mx : 0; if (s < .06) continue;
      let hu = df ? (mx === r ? ((g - b) / df + 6) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4) * 60 : 0;
      const nh = (hu >= 235 || hu <= 30) ? 205 : 197 + (Math.max(150, Math.min(235, hu)) - 190) * .15, s2 = Math.min(1, s * .85), v2 = Math.min(1, mx * 1.02 + (s > .15 ? .03 : 0));
      const k = nh / 60, ii = Math.floor(k) % 6, f = k - Math.floor(k), p = v2 * (1 - s2), q = v2 * (1 - f * s2), t = v2 * (1 - (1 - f) * s2), o = [[v2, t, p], [q, v2, p], [p, v2, t], [p, q, v2], [t, p, v2], [v2, p, q]][ii];
      d[i] = o[0] * 255; d[i + 1] = o[1] * 255; d[i + 2] = o[2] * 255;
    }
    x.putImageData(id, 0, 0);
  } catch (e) {   // pixel reading blocked: tint with the 'color' blend instead
    x.clearRect(0, 0, w, h); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'color'; x.fillStyle = 'hsl(200,85%,64%)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  }
  return c;
}

// ---------- the robot holding / throwing it: light-blue weapon picture (render.js calls this when a Divine Heal is in the robot's hands) ----------
function azureHealImg(team, wi) {
  const tb = typeof teamBonus === 'function' ? teamBonus(team) : null; if (!(tb && tb.hid === RARE_HEAL_ID) || !wi) return wi;
  if (!wi._azure || wi._azureSrc !== wi.width) { wi._azure = blueSheet(wi); wi._azureSrc = wi.width; } return wi._azure;
}
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#hbtn.azure.on{border-color:#8fd8ff;box-shadow:0 0 0 2px #8fd8ff,0 0 14px rgba(120,200,255,.55)}' }));
// Heal button picture in battle follows the worn Divine Heal
setInterval(() => {
  try { const im = document.getElementById('himg'); if (!im || typeof G === 'undefined' || !G.teams) return; const t = viewTeam(), blue = !!(t && t.bonus && t.bonus.hid === RARE_HEAL_ID), myth = !!(t && t.bonus && t.bonus.hid === 'heal_divine_myth'), want = myth ? 'assets/items/heal_divine_myth.png' : blue ? 'assets/items/heal_divine_rare.png' : 'assets/items/heal_divine.png'; if (!im.src.endsWith(want)) im.src = want; const hb = document.getElementById('hbtn'); if (hb) hb.classList.toggle('azure', blue); } catch (e) { }
}, 400);

console.log('bluedivine.js loaded - rare light-blue Divine Heal');
;


/* ======================================================================== */
/* ===== mythdivine_server.js ===== */
/* ======================================================================== */
/* ONLINE VERSION of mythdivine.js - upload this file to GitHub (online game only). The offline app keeps using mythdivine.js.
   ===== MYTHICAL DIVINE HEAL (green) =====
   New Heal item for the COIN SHOP, row "Mythical items" (mythical background card). FREE for now (like every Coin Shop item): tap it, then press Take.
   Stats: Health 350, Heal 270. Same Profile slot (Angelic Arm), same Heal button, same throws per match and same upgrades as the other Divine Heals.
   Pictures (all new, made from mythical_divine_heal.png):
     assets/items/heal_divine_myth.png        icon (Profile / Heal button)
     assets/cards/heal_divine_myth.png        Coin Shop card on the mythical background
     assets/fx/divine_fly_myth.png            flying orb, 8 frames 192x192 (4 columns)
     assets/fx/divine_trail_myth.png          sparkle trail, 8 frames 64x64 (4 columns)
     assets/fx/divine_burst_myth.png          heal blast, 16 frames 256x256 (4 columns)
     assets/fx/divine_heal_on_myth.png        "healed" effect on the robot, 12 frames 192x192 (4 columns)
   world.js / render.js check isMythHeal to pick the green sheets; the robot's hand-held picture is recoloured green below.
   To rebalance: change the stats below. */
const MYTH_HEAL_ID = 'heal_divine_myth';
MYTH_ITEMS.push({ id: MYTH_HEAL_ID, img: 'assets/items/heal_divine_myth.png', name: 'Mythical Divine Heal', type: 'heal', rar: 'mythical', stats: { hp: 350, heal: 270 }, heal: true, myth: true,
  desc: 'Emerald winged orb. Hold FIRE and release to throw it: everyone in its blast heals together (the Heal is split between them), no terrain damage. The strongest Divine Heal. Every upgrade adds +1 throw and raises Health and a lot more Heal.' });

// effect sheets (loaded with the other Divine Heal sheets when the game starts)
Object.assign(DIVINE_FX, {
  divine_fly_m: { file: 'fx/divine_fly_myth.png', frames: 8, cols: 4, fw: 192, fh: 192, fps: 30, loop: true },
  divine_trail_m: { file: 'fx/divine_trail_myth.png', frames: 8, cols: 4, fw: 64, fh: 64, fps: 16, loop: false },
  divine_burst_m: { file: 'fx/divine_burst_myth.png', frames: 16, cols: 4, fw: 256, fh: 256, fps: 24, loop: false },
  divine_heal_on_m: { file: 'fx/divine_heal_on_myth.png', frames: 12, cols: 4, fw: 192, fh: 192, fps: 18, loop: false },
});

// ---------- green picture for the robot's HANDS (assets/weapons/H01_Divine_Heal.png recoloured when the game runs: pink/purple/blue -> green, same shading) ----------
function greenSheet(im) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!(w > 1 && h > 1)) return im;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  try {
    const id = x.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn, s = mx ? df / mx : 0; if (s < .06) continue;
      const hu = df ? (mx === r ? ((g - b) / df + 6) % 6 : mx === g ? (b - r) / df + 2 : (r - g) / df + 4) * 60 : 0;
      const nh = (hu >= 235 || hu <= 30) ? 125 : 95 + (Math.max(150, Math.min(235, hu)) - 150) * .35, s2 = Math.min(1, s * 1.05), v2 = Math.min(1, mx * 1.02);
      const k = nh / 60, ii = Math.floor(k) % 6, f = k - Math.floor(k), p = v2 * (1 - s2), q = v2 * (1 - f * s2), t = v2 * (1 - (1 - f) * s2), o = [[v2, t, p], [q, v2, p], [p, v2, t], [p, q, v2], [t, p, v2], [v2, p, q]][ii];
      d[i] = o[0] * 255; d[i + 1] = o[1] * 255; d[i + 2] = o[2] * 255;
    }
    x.putImageData(id, 0, 0);
  } catch (e) {   // pixel reading blocked: tint with the 'color' blend instead
    x.clearRect(0, 0, w, h); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'color'; x.fillStyle = 'hsl(120,90%,50%)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  }
  return c;
}
// the robot holding / throwing it: green weapon picture (render.js calls this when a Divine Heal is in the robot's hands)
function mythHealImg(team, wi) {
  const tb = typeof teamBonus === 'function' ? teamBonus(team) : null; if (!(tb && tb.hid === MYTH_HEAL_ID) || !wi) return wi;
  if (!wi._myth || wi._mythSrc !== wi.width) { wi._myth = greenSheet(wi); wi._mythSrc = wi.width; } return wi._myth;
}
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#hbtn.myth.on{border-color:#7dff8a;box-shadow:0 0 0 2px #7dff8a,0 0 14px rgba(90,255,110,.6)}' }));
setInterval(() => {   // Heal button glows green while the Mythical Divine Heal is worn (its picture is set in bluedivine.js)
  try { if (typeof G === 'undefined' || !G.teams) return; const t = viewTeam(), hb = document.getElementById('hbtn'); if (hb) hb.classList.toggle('myth', !!(t && t.bonus && t.bonus.hid === MYTH_HEAL_ID)); } catch (e) { }
}, 400);
console.log('mythdivine.js loaded - Mythical Divine Heal (Coin Shop, mythical items)');
;


/* ======================================================================== */
/* ===== BOSS TEST MODE (temporary) ===== */
/* ======================================================================== */
// TEST: every Adventure map (NORMAL / HARD / HEROIC) has ONLY its last stage = the last boss. To get ALL the stages back: change true to false (or delete this block) and upload the file again.
const TEST_ONLY_LAST_STAGE = true;
if (TEST_ONLY_LAST_STAGE) {
  const _soTest = Adventure.stagesOf;
  Adventure.stagesOf = function (M, d) { const L = _soTest.call(this, M, d); return L && L.length > 1 ? L.slice(-1) : L; };
  console.log('TEST MODE: Adventure has only the last stage (boss) of every map');
}
