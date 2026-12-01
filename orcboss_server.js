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
  const OR_WS_SS = 0.5, OR_WS_DMG = 20, OR_WS_BLAST = 32, OR_WS_REACH = 520, OR_WS_AIM = 22, OR_WS_AFTER = 36;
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