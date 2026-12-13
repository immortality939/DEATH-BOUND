/* ONLINE VERSION of ai.js - upload this file to GitHub (online game only).
   The offline app keeps using ai.js. Edit the two files separately on purpose. */ 
'use strict';
// How long (ms) the CPU may think per frame. ONLINE: unlimited = the CPU thinks in ONE go. The online Adventure runs the same fight on every phone frame by frame (lock-step); thinking over a number of frames that depends on how fast each phone is would put the phones out of sync.
const AI_SLICE_MS = Infinity;
const AI = {
  input: { left: false, right: false, up: false, down: false, fire: false, firePressed: false, jump: false, flip: false, fast: true },
  plan: null, st: 'think', t: 0, moved: 0, thinks: 0, lastX: 0, stuck: 0, bdir: 0,
  err: [[6, .16], [2.6, .07], [.8, .025]],
  reset() { const i = this.input; i.left = i.right = i.up = i.down = i.fire = i.firePressed = i.jump = i.flip = false; },
  begin(w) { this._g = null; this.reset(); this.plan = null; this.st = 'think'; this.t = 40 + rint(0, 40); this.thinks = 0; this.moved = 0; this.stuck = 0; this.lastX = w.x; this.bdir = 0; this.bmoved = false; this.emoved = false; w.bt = (w.bt | 0) + 1; w.spMul = 0; this.bdone = false; this.b3hop = false; this.b3done = false; this.bspecial = !!(isBoss(w) && w.rob.spec && w.bt % SPECIAL_EVERY === 0); },   // every 3rd boss turn = its special move
  // simulate a projectile shot and return where it ends
  // PERFORMANCE: bodyShapes() goes through ~13 stacked boss wrappers; calling it at every step of every simulated shot (hundreds of thousands of times per think) froze the game for seconds.
  // prep() reads every worm's shapes ONCE (a worm does not move while the CPU thinks) and sim() only does a bounding-box test + the same ellipse test (pad 2, same result as onBody(t, x, y, 2)).
  prep() {
    const L = []; for (const t of G.worms) { if (t.state === 'dead' || t.state === 'drown') continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const sh = bodyShapes(t).map(([cx, cy, rx, ry]) => { rx += 2; ry += 2; if (cx - rx < x0) x0 = cx - rx; if (cx + rx > x1) x1 = cx + rx; if (cy - ry < y0) y0 = cy - ry; if (cy + ry > y1) y1 = cy + ry; return [cx, cy, rx, ry]; }); L.push({ t, sh, x0, x1, y0, y1 }); }
    this._sh = L;
  },
  sim(w, wd, rel, power) {
    const pr = wd.proj, save = w.aim; w.aim = rel; const [mx, my] = muzzleWorld(w, wd), d = aimDir(w); w.aim = save;
    const sp = Array.isArray(pr.speed) ? powSpeed(pr.speed[0], pr.speed[1], power) : pr.speed;
    let x = mx, y = my, vx = d[0] * sp, vy = d[1] * sp; const T = G.terrain, wa = pr.wind ? windAcc() * pr.wind : 0, SH = this._sh || (this.prep(), this._sh), nS = SH.length, gg = pr.g || 0;
    const xMin = -100 - sideExt(), xMax = WORLD_W + 100 + sideExt();
    for (let i = 0; i < 700; i++) {
      vx += wa; vy += gg; const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) / 3)), sx = vx / n, sy = vy / n;
      for (let k = 0; k < n; k++) {
        x += sx; y += sy;
        if (T.solid(x, y)) return { x, y, hit: null };
        for (let q = 0; q < nS; q++) { const e = SH[q]; if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1) continue; if (e.t === w && i < 8) continue; const sh = e.sh; for (let z = 0; z < sh.length; z++) { const c = sh[z], dx = (x - c[0]) / c[2], dy = (y - c[1]) / c[3]; if (dx * dx + dy * dy <= 1) return { x, y, hit: e.t }; } }
        if (y > WATER_Y || x < xMin || x > xMax) return { x, y, hit: null, out: true };
      }
      if (y < -1200) return null;
    }
    return null;
  },
  los(x1, y1, x2, y2) { const T = G.terrain, n = Math.ceil(dist(x1, y1, x2, y2) / 4); for (let i = 1; i < n; i++) if (T.solid(lerp(x1, x2, i / n), lerp(y1, y2, i / n))) return false; return true; },
  think(w) { const g = this.thinkG(w); let r; do r = g.next(); while (!r.done); return r.value; },   // same as before: runs to the end at once (kept for any caller that needs the answer right now)
  // The CPU shot search is a generator: update() runs it for a few milliseconds per frame (runThink), so a slow phone never freezes while the CPU is thinking.
  runThink(w, ms = AI_SLICE_MS) {
    const g = this._g, fb = w.face, t0 = performance.now(); if (this._tf != null) w.face = this._tf; let r;
    try { do r = g.next(); while (!r.done && performance.now() - t0 < ms); } finally { this._tf = w.face; w.face = fb; }
    return r;
  },
  *thinkG(w) {
    this.prep();
    const team = G.teams[w.team], enemies = aliveWorms().filter(e => e.team !== w.team);
    if (!enemies.length) return null;
    enemies.sort((a, b) => dist(w.x, w.y, a.x, a.y) * (1 + a.hp / 200) - dist(w.x, w.y, b.x, b.y) * (1 + b.hp / 200));
    const [er, ep] = this.err[G.diff]; let best = null;
    const targets = enemies.slice(0, 3);
    const faceBefore = w.face;
    for (const tg of targets) {
      const [tx, ty] = bodyCenter(tg), dx = tx - w.x, dd = dist(w.x, w.y, tx, ty); w.face = dx >= 0 ? 1 : -1;
      for (const wd of WEAPONS) {
        if (team.ammo[wd.id] <= 0) continue;
        let cand = null;
        if (wd.type === 'melee') { if (Math.abs(dx) < wd.range - 6 && Math.abs(ty - (w.y - 40)) < 42) cand = { wd, rel: 0, power: 1, score: -wd.dmg * 1.4 }; }
        else if (wd.type === 'place') {
          if (Math.abs(dx) < (wd.mine ? 150 : 110) && Math.abs(ty - w.y) < 80 && (!wd.mine || Math.random() < .5)) cand = { wd, rel: 0, power: 1, score: -wd.proj.dmg * .5 + 25, place: true };
        } else if (wd.type === 'beam' || wd.type === 'arc' || wd.type === 'flame') {
          const rng = wd.range || 150; if (wd.type === 'flame' && dd > 150) continue; if (dd > rng) continue;
          const [mx, my] = muzzleWorld(w, wd); if (wd.type !== 'arc' && wd.stop !== false && !this.los(mx, my, tx, ty)) continue;
          const ang = Math.atan2(-(ty - my), Math.abs(tx - mx)) / D2R; if (Math.abs(ang) > 80) continue;
          cand = { wd, rel: ang, power: 1, score: -(wd.dmg || (wd.dmgs ? wd.dmgs[0] : 30)) * 1.2 - (wd.type === 'flame' ? 40 : 0) };
        } else if (wd.proj && wd.proj.speed) {
          const charge = !!wd.charge, powers = charge ? [.3, .38, .46, .54, .62, .7, .78, .86, .94, .96] : [1]; let bestE = 1e9, ba = 0, bp = 1, hitT = false;
          for (let a = -50; a <= 80; a += 2.5) for (const pw of powers) {
            if (pw === powers[0]) yield;
            const r = this.sim(w, wd, a, pw); if (!r) continue; let e = dist(r.x, r.y, tx, ty); if (r.hit === tg) e = 0; else if (r.hit && r.hit.team === w.team) e = 1e8;
            const selfD = dist(r.x, r.y, w.x, w.y - 30); const blast = wd.proj.blast || 12; if (selfD < blast + 36 && wd.type !== 'burst') e += 400;
            if (e < bestE) { bestE = e; ba = a; bp = pw; hitT = r.hit === tg; }
          }
          const tol = (wd.proj.blast || 12) + (wd.type === 'timed' ? 4 : 10);
          if (bestE <= tol + 10) cand = { wd, rel: ba, power: bp, score: bestE * .4 - (wd.proj.dmg || 10) * (wd.type === 'burst' ? (wd.shots || 1) * .35 : 1) * (wd.pellets ? 2 : 1) - (hitT ? 12 : 0) + (wd.type === 'timed' ? 10 : 0) };
        }
        if (cand) { cand.tg = tg; cand.face = w.face; cand.score += Math.random() * 14; if (G.diff === 0) cand.score += Math.random() * 60; if (!best || cand.score < best.score) best = cand; }
      }
    }
    w.face = faceBefore; this._sh = null;
    if (G.adv && !isBoss(w) && !w.minion) return yield* this.accG(w, best);   // stage bots: accuracy by difficulty (ACC)
    if (best) { best.rel += rnd(-er, er); best.power = clamp(best.power * (1 + rnd(-ep, ep)), .1, .96); }
    return best;
  },
  ACC:[.8,.87,1],*accG(t,plan){const lvl="undefined"!=typeof Adventure?0|Adventure.diff:0,want=Math.random()<this.ACC[lvl],ammo=G.teams[t.team].ammo,foes=aliveWorms().filter(e=>e.team!==t.team).sort((a,b)=>dist(t.x,t.y,a.x,a.y)-dist(t.x,t.y,b.x,b.y));if(!foes.length)return plan;if(plan&&"melee"===plan.wd.type)return plan;const tg=plan&&foes.includes(plan.tg)?plan.tg:foes[0],wds=WEAPONS.filter(w=>ammo[w.id]>0&&w.proj&&w.proj.speed&&"melee"!==w.type&&"place"!==w.type);plan&&wds.includes(plan.wd)&&(wds.splice(wds.indexOf(plan.wd),1),wds.unshift(plan.wd));const keep=t.face;for(const wd of wds){const pows=wd.charge?[.3,.34,.38,.42,.46,.5,.54,.58,.62,.66,.7,.74,.78,.82,.86,.9,.94,.96,1.02,1.1,1.18,1.26,1.34,1.42,1.5]:[1],blast=wd.proj.blast||12,hits=[],miss=[],map=new Set;for(let a=-60;a<=84;a+=2){const[cx,cy]=bodyCenter(tg),face=cx>=t.x?1:-1;t.face=face,this.prep();for(let k=0;k<pows.length;k++){const c=this.sim(t,wd,a,pows[k]);if(!c)continue;const d=dist(c.x,c.y,cx,cy),self=dist(c.x,c.y,t.x,t.y-30)<blast+36&&"burst"!==wd.type;if(self)continue;if(c.hit===tg||(!c.hit&&!c.out&&"timed"!==wd.type&&d<.4*blast))hits.push({a:a,k:k,face:face}),map.add(a+"_"+k);else if(d>blast+60&&d<blast+240&&!(c.hit&&c.hit.team!==t.team))miss.push({a:a,k:k,face:face})}t.face=keep,this._sh=null,yield}const list=want?hits:miss;if(!list.length)continue;let pick=null;if(want){let best=-1;for(const h of list){let n=0;for(const da of[-2,0,2])for(const dk of[-1,0,1])map.has(h.a+da+"_"+(h.k+dk))&&n++;n+=Math.random()*.5,n>best&&(best=n,pick=h)}}else pick=list[rint(0,list.length-1)];return{wd:wd,rel:pick.a,power:pows[pick.k],tg:tg,face:pick.face,score:0}}return plan},
  // ---- HARD / HEROIC STAGE BOTS (every stage except the boss stage): BEFORE they shoot they MOVE to a new spot, so a player cannot just wait for them ----
  // Every turn the bot first walks away from where it stood (HARD: a few steps, HEROIC: a good bit further), then aims and shoots from the new place.
  // simWalk (world.js) gives the exact walking path, so it never walks off a cliff / into a wall. Nothing to walk on = it just shoots from where it is.
  //   HARD = 45 - 80 ticks of walking (about 65 - 115 px)      HEROIC = 90 - 150 ticks (about 130 - 220 px)   (change the numbers in 'want' below to tune)
  relocate(w) {
    if (this.emoved) return false; this.emoved = true;
    const d = (G.adv && typeof Adventure !== 'undefined') ? Adventure.diff | 0 : 0;
    if (d < 1 || !G.adv || isBoss(w) || w.minion || w.wingBot || w.hover || w.ghost || w.state !== 'ground') return false;
    const want = d >= 2 ? 90 + rint(0, 60) : 45 + rint(0, 35), sc = w.sc || 1, reach = dir => { let p = { x: w.x, y: w.y }, k = 0; for (; k < want; k++) { const q = simWalk(p, dir, sc); if (!q) break; p = q; } return k; };
    const first = Math.random() < .5 ? -1 : 1, a = reach(first), b = reach(-first);   // try a random side first; the other side only if that one is blocked
    let dir = first, n = a; if (a < 25 && b > a) { dir = -first; n = b; }
    if (n < 25) return false;   // boxed in (wall / drop on both sides): shoot from here
    this.st = 'move'; this.moved = 0; this.dir = dir; this.t = n; this.stuck = 0; this.lastX = w.x; return true;
  },
  // ---- boss safety: is there a drop (cliff / pit / sea) within the boss's reach on this side? ----
  edgeNear(w, dir) {
    const T = G.terrain, sc = w.sc || 1;
    for (let d = 60 * sc / 2; d <= 110 * sc; d += 18) { const x = w.x + dir * d; if (x < edgeLo(90) || x > edgeHi(90)) return true; let ok = false; for (let dy = -50; dy <= 150; dy += 6) if (T.solid(x, w.y + dy)) { ok = true; break; } if (!ok) return true; }
    return false;
  },
  edgeFlee(w) { const l = this.edgeNear(w, -1), r = this.edgeNear(w, 1); return l && !r ? 1 : r && !l ? -1 : 0; },   // direction to walk away from the fall (0 = safe, or no safe side)
  // ---- boss minions (melee bots): ALL of them act at the same time in one shared turn (see swarmControl in world.js) ----
  // Each bot walks to the closest player and swings once. Obstacles are solved with exact physics (simWalk / simJump in world.js):
  //  - hole in the ground: walk to the very edge, then jump
  //  - wall / hill higher than a step: pick the take-off spot where the jump really clears the top (backing up for a run-up if needed)
  //  - nothing it can clear: it gives up at once instead of burning the whole timer
  scan(m, dir, foe) {   // look ahead along the path. Returns {free:true} or {jx: x to jump from} or {stuck:true}
    const sc = m.sc || 1, L = 70; let p = { x: m.x, y: m.y }, path = [p], o = -1;
    for (let k = 0; k < L; k++) { const q = simWalk(p, dir, sc); if (!q) { o = k; break; } p = q; path.push(q); }
    if (o < 0) return { free: true };
    const last = path[path.length - 1];
    if (foe && foe.y > m.y + 20 && this.safeDrop(last.x + dir * 3, last.y)) return { free: true };   // the player is lower: just step off a safe ledge
    const ok = q => { const r = simJump(q, dir, sc); return r && (r.x - last.x) * dir > 6 && r.y <= last.y + 24 && r.vy < 11 && !blocked(r.x, r.y, sc) ? r : null; };
    for (let k = path.length - 1; k >= 0; k -= (k === path.length - 1 ? 1 : 2)) if (ok(path[k])) return { jx: path[k].x };   // closest-to-the-obstacle spot that works (the edge, for a gap)
    let b = { x: m.x, y: m.y };   // no luck: back up for a run-up
    for (let k = 1; k <= 45; k++) { const q = simWalk(b, -dir, sc); if (!q) break; b = q; if (k % 3 === 0 && ok(b)) return { jx: b.x }; }
    return { stuck: true };
  },
  safeDrop(x, y) { if (x < edgeLo(90) || x > edgeHi(90)) return false; for (let d = 4; d <= 100; d += 4) if (G.terrain.solid(x, y + d)) return y + d < WATER_Y - 40; return false; },
  flyStep(m) {   // BABY DRAGONS: no melee. Every turn they fly to a NEW spot, hover, and spit 2 fireballs at the nearest player
    if (m.frozen > 0) { m.done = true; return; }
    const foes = aliveWorms().filter(e => e.team !== m.team); if (!foes.length) { m.done = true; return; }
    foes.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); const tg = foes[0];
    if (m.fp == null) { const side = Math.random() < .5 ? -1 : 1; m.fx = clamp(tg.x + side * rnd(230, 430), edgeLo(90), edgeHi(90)); m.fp = 1; m.ft = 0; m.flyGoal = rnd(115, 190); }
    if (m.fp === 1) {   // glide to the new hover spot
      const dx = m.fx - m.x; m.ft++;
      if (Math.abs(dx) > 3 && m.ft < 420) { m.x += Math.sign(dx) * Math.min(2.8, Math.abs(dx)); m.face = dx > 0 ? 1 : -1; const sy = G.terrain.surfaceBelow(m.x, Math.max(0, m.y - 260)); if (sy >= 0 && sy < WATER_Y - 40) m.y += clamp(sy - m.y, -2, 2); }
      else { m.fp = 2; m.ft = 0; }
    } else if (m.fp === 2) {   // hold still, aim
      m.face = tg.x >= m.x ? 1 : -1; if (++m.ft > 26 && Math.abs((m.flyOff || 0) - m.flyGoal) < 8) { m.fp = 3; m.ft = 0; m.shots = 0; }
    } else if (m.fp === 3) {   // spit fireballs
      m.face = tg.x >= m.x ? 1 : -1; if (m.ft % 16 === 0 && m.shots < 2) { flyShot(m, tg, m.shots ? 4 : 0); m.shots++; }
      if (++m.ft > 40) m.done = true;
    }
  },
  // ---- BOSS-STAGE MELEE BOTS (the robot bots of every boss stage + the Skeleton King's imps). NO wings, they cannot fly: they WALK. ----
  // Every turn each bot picks ONE RANDOM player as its target and walks to him (jumping holes / walls, see scan below), then swings once.
  // It SHOOTS instead (its weapon's projectile m.mw.proj, with the weapon's shoot + hit mp3, see minionShot in world.js) when
  //   - the target stands on FLOATING GROUND: it walks to about MINION_SHOOT_STAND px from him and fires up at him. When the target comes back down to the floor it does NOT shoot: it walks to him and hits him.
  //   - the target cannot be reached on foot (wall, deep hole, far corner): it fires from where it stands (while he is within MINION_SHOOT_RANGE px).
  // The other small creatures (whelps, calves, wolves, slimes, baby dragons) have no m.mw.proj / their own scripts: they are not touched.
  perchSolve(x,y,tx,ty,sp,g){const d=tx>=x?1:-1,el0=Math.round(Math.atan2(y-ty,Math.abs(tx-x))/D2R),els=[];for(let e=el0;e<=86;e+=2)els.push(e);for(let e=el0-2;e>=-30;e-=2)els.push(e);let best={a:Math.atan2(ty-y,tx-x),v:sp,md:1e9};for(const k of[1,1.25,1.5,1.8]){const v=Math.min(17,sp*k);for(const el of els){const a=d>0?-el*D2R:Math.PI+el*D2R;let px=x,py=y,vx=Math.cos(a)*v,vy=Math.sin(a)*v,m=1e9;for(let i=0;i<320;i++){vy+=g;const n=Math.max(1,Math.ceil(Math.hypot(vx,vy)/3));let stop=!1;for(let j=0;j<n;j++){px+=vx/n,py+=vy/n;const q=Math.hypot(px-tx,py-ty);q<m&&(m=q);if(G.terrain.solid(px,py)){stop=!0;break}}if(stop||m<14||(vy>0&&py>ty+240)||py<-900)break}if(m<best.md){best={a:a,v:v,md:m};if(m<14)return best}}}return best},perchStep(t,tg){if(t.pT!==G.turnCount){t.pT=G.turnCount,t.pn=0,t.pw=0,t.pg=null,t.pb=null;const sc=t.sc||1,list=[{x:t.x,y:t.y}],side=tg.x>=t.x?1:-1;for(const dir of[side,-side]){let q={x:t.x,y:t.y};for(let i=1;i<=96;i++){const n=simWalk(q,dir,sc);if(!n)break;q=n,i%16==0&&list.push({x:q.x,y:q.y})}}t.pk=list}if(!t.pg){const s=t.pk[t.pn++];if(s){const ox=t.x,oy=t.y,of=t.face,oa=t.aim;t.x=s.x,t.y=s.y,t.face=tg.x>=s.x?1:-1,t.aim=45;const[cx,cy]=bodyCenter(tg),[gx,gy]=gripWorld(t),p=t.mw.proj,md=this.perchSolve(gx,gy,cx,cy,p.speed||9,p.g||0).md;t.x=ox,t.y=oy,t.face=of,t.aim=oa;(!t.pb||md<t.pb.md-6)&&(t.pb={x:s.x,md:md});md<20&&(t.pg={x:s.x,md:md});return}t.pg=t.pb||{x:t.x}}if(Math.abs(t.x-t.pg.x)>1.5&&t.pw<110){const x0=t.x;t.pw++,walkWorm(t,t.pg.x>t.x?1:-1),Math.abs(t.x-x0)<.01&&(t.pw=999);return}this.shootStart(t,tg)},
  shooter(m) { return !!(m.minion && !m.hover && !m.ghost && m.mw && m.mw.proj); },
  onPlatform(m, tg) {   // is the target on floating ground (higher than a bot can ever jump)?
    const T = G.terrain, x = Math.max(0, Math.min(T.W - 1, Math.round(tg.x))), fy = T.floor && T.floor[x] != null ? T.floor[x] : null;
    return fy != null ? (tg.y < fy - 60 && tg.y < m.y - 50) : tg.y < m.y - 80;
  },
  shootStart(m, tg) { m.sh = 1; m.st = 0; m.face = tg.x >= m.x ? 1 : -1; },
  shootRun(m, tg) {   // aim a moment (the gun tilts up to him), fire ONE shot, short pause so the shot can leave, then this bot is finished
    m.face = tg.x >= m.x ? 1 : -1; m.st = (m.st | 0) + 1;
    if (m.sh === 1) {
      const [cx, cy] = bodyCenter(tg); m.aim = clamp(-Math.atan2(cy - (m.y - 40), Math.max(10, Math.abs(cx - m.x))) / D2R, -75, 75);
      if (m.st >= 18) { minionShot(m, tg); m.sh = 2; m.st = 0; }
    } else if (m.st >= 36) { m.sh = 0; m.aim = 0; m.done = true; }
  },
  swarmStep(m) {
    if (m.ghost) return BOSS3.ghostStep(m);   // Death Reaper's ghosts: float to a player and explode (boss3.js)
    if (m.hover) return this.flyStep(m);
    if (m.state !== 'ground') return;   // in the air: wait to land
    if (m.frozen > 0) { m.done = true; return; }
    const foes = aliveWorms().filter(e => e.team !== m.team); if (!foes.length) { m.done = true; return; }
    const shoots = this.shooter(m); let tg;
    if (shoots) {   // a random player, picked once per turn (a new one only if he is gone)
      if (m.tgT !== G.turnCount) { m.tgT = G.turnCount; m.tg = null; m.sh = 0; m.st = 0; m.bt = 0; m.bd = 0; m.bs = 0; m.aim = 0; }
      if (!m.tg || !foes.includes(m.tg)) m.tg = foes[rint(0, foes.length - 1)];
      tg = m.tg;
    } else { foes.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); tg = foes[0]; }
    const wd = m.mw, dir = tg.x >= m.x ? 1 : -1, sc = m.sc || 1;
    const [cx, cy] = bodyCenter(tg), dx = (cx - m.x) * dir, dy = cy - (m.y - 40), adx = Math.abs(cx - m.x);
    if (shoots && m.sh) return this.shootRun(m, tg);   // already shooting
    if (shoots && G.adv) { m.perch = this.onPlatform(m, tg) || tg.y < m.y - 90; if (m.perch) return this.perchStep(m, tg); }   // target up high / on an isle: do not travel to him, find an angle and shoot
    const plat = shoots && this.onPlatform(m, tg);
    const giveUp = () => { if (shoots && adx <= MINION_SHOOT_RANGE) this.shootStart(m, tg); else m.done = true; };   // cannot walk to him: shoot from here if he is in range
    if (!plat && dx < wd.range + 8 && dx > -14 && Math.abs(dy) < 46) {   // in reach: swing once, then it is finished
      m.face = dir; if (++m.mt > 12) { fireMelee(m, wd); m.done = true; } return;
    }
    if (plat && adx <= MINION_SHOOT_STAND + 60) {   // target on floating ground and close enough: find a spot on the floor with a CLEAR shot up at him (not blocked by the underside of his platform), then fire
      if (m.bt % 6 === 0 && minionLine(m, tg) < 24 || m.bt > 320) { this.shootStart(m, tg); return; }
      m.bt++; if (!m.bd) m.bd = dir; if (adx < 40 || adx > MINION_SHOOT_STAND + 60) m.bd = adx < 40 ? -dir : dir;   // sweep: toward him, past his platform edge, then back the other way
      const x0 = m.x; walkWorm(m, m.bd); if (Math.abs(m.x - x0) < .01) { if (++m.bs > 6) { m.bd = -m.bd; m.bs = 0; } } return;
    }
    if (++m.mwalk > 600) { m.done = true; return; }   // walked as long as a turn allows (a far player on a free floor): just stop, it does not shoot
    if (m.fail > 3 || m.jumps > 6) { giveUp(); return; }   // the way is really blocked: shoot instead
    if (m.jx != null) {   // walking to the exact take-off spot
      if (Math.abs(m.x - m.jx) < .73) { m.face = dir; jumpWorm(m, false); m.jx = null; m.jumps++; m.scanT = 0; return; }
      const mv = m.jx > m.x ? 1 : -1; const x0 = m.x; walkWorm(m, mv); if (Math.abs(m.x - x0) < .01) { if (++m.mstuck > 8) { m.jx = null; m.fail++; m.mstuck = 0; m.scanT = 0; } } else m.mstuck = 0;
      return;
    }
    if (--m.scanT <= 0) { m.scanT = 6; m.scanR = this.scan(m, dir, tg); }
    const r = m.scanR;
    if (r.free) { const x0 = m.x; walkWorm(m, dir); if (Math.abs(m.x - x0) < .01) { if (++m.mstuck > 6) { m.mstuck = 0; m.scanT = 0; m.fail++; } } else m.mstuck = 0; return; }
    if (r.jx != null) { m.jx = r.jx; m.scanR = null; m.mstuck = 0; return; }
    giveUp();   // cannot get past: shoot from here (or stop)
  },
  // ---- boss minion (melee bot): walk to the closest player and swing its weapon ----
  minion(w) {
    const I = this.input; I.firePressed = false; I.up = I.down = false;
    if (G.phase !== 'aim') { I.left = I.right = false; return; }   // after the swing it just stands there until the turn ends
    if (w.state !== 'ground') { I.left = I.right = false; return; }
    const foes = aliveWorms().filter(e => e.team !== w.team); if (!foes.length) { I.left = I.right = false; return; }
    foes.sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)); const tg = foes[0], wd = w.mw, dir = tg.x >= w.x ? 1 : -1;
    w.face = dir; const [cx, cy] = bodyCenter(tg), dx = (cx - w.x) * dir, dy = cy - (w.y - 40);
    if (dx < wd.range + 8 && dx > -14 && Math.abs(dy) < 46) {   // in reach: swing
      I.left = I.right = false; w.mt = (w.mt | 0) + 1; if (w.mt > 12) { I.firePressed = true; w.mt = 0; } return;
    }
    w.mwalk = (w.mwalk | 0) + 1; if (w.mwalk > 260) { I.left = I.right = false; w.mwalk = 0; endTurnNow(); return; }   // walked far enough this turn
    const ahead = w.x + dir * 24; let ok = false; for (let k = 0; k < 90; k += 4) if (G.terrain.solid(ahead, w.y + k)) { ok = true; break; }
    if (!ok) {   // a hole / gap ahead: if there is ground on the other side within jumping reach, JUMP across it, otherwise stop
      let land = false; for (let d = 30; d <= 110 && !land; d += 8) for (let k = -30; k < 90; k += 6) if (G.terrain.solid(w.x + dir * d, w.y + k) && !G.terrain.solid(w.x + dir * d, w.y + k - 70)) { land = true; break; }
      if (land) { I.left = dir < 0; I.right = dir > 0; I.jump = true; return; }
      I.left = I.right = false; w.mwalk = 0; endTurnNow(); return;
    }
    I.left = dir < 0; I.right = dir > 0;
    if (Math.abs(w.x - (w.lx == null ? w.x - 9 : w.lx)) < .2) w.mstuck = (w.mstuck | 0) + 1; else w.mstuck = 0; w.lx = w.x;
    if (w.mstuck > 10) { I.jump = true; w.mstuck = 0; }   // blocked by a ledge or crater edge: hop
  },
  afterPlan(w) {   // what to do with the answer of the shot search
    if (this.plan) { this.st = 'aim'; w.face = this.plan.face; const t = curTeam(); t.sel = WEAPONS.indexOf(this.plan.wd); this.t = 0; }
    else if (G.timer < 420 || this.thinks > 5) { // desperate shot with whatever is available
      const e = aliveWorms().filter(x => x.team !== w.team)[0], fb = WEAPONS.find(x => curTeam().ammo[x.id] > 0) || WEAPONS[0]; if (e) { this.plan = { wd: fb, rel: 20, power: 1, face: e.x > w.x ? 1 : -1 }; this.st = 'aim'; w.face = this.plan.face; curTeam().sel = WEAPONS.indexOf(fb); }   // desperate shot with the weapon this team really owns (never a locked one)
    } else { this.st = 'move'; this.moved = 0; this.t = 70 + rint(0, 40); const e = aliveWorms().filter(x => x.team !== w.team).sort((a, b) => dist(w.x, w.y, a.x, a.y) - dist(w.x, w.y, b.x, b.y))[0]; this.dir = e && e.x < w.x ? -1 : 1;
      if (isBoss(w)) { if (!this.bdir) this.bdir = this.dir; else if (this.thinks % 2 === 0) this.bdir = -this.bdir; this.dir = this.bdir; this.t = 30 + rint(0, 25); }   // boss: short steps in either direction, re-aiming after each one (never just backing off)
    }
  },
  update(w) {
    if (w.minion) { this.minion(w); return; }
    const I = this.input; I.firePressed = false; if (G.phase === 'retreat') { this.retreat(w); return; }
    if (G.phase !== 'aim') { this.reset(); return; }
    if (w.state !== 'ground') { I.left = I.right = false; return; }
    if (this.st === 'think') {
      this.reset(); if (this._g) { const rr = this.runThink(w); if (!rr.done) return; this._g = null; this.plan = rr.value; this.afterPlan(w); return; }   // still thinking: continue next frame
      if (this.t-- > 0) return;
      if (w.rob.b3 && BOSS3.think(w, this)) return;   // HEROIC third bosses: their own turn scripts (hop / slash / charge / lightning), see boss3.js
      if (isBoss(w)) { const fl = this.edgeFlee(w); if (fl) { this.st = 'flee'; this.dir = fl; this.t = 150; this.stuck = 0; this.lastX = w.x; showBanner('⚠ ' + w.name + ' backs away from the edge', '#ffb347'); return; } }   // boss near a fall: step away from it first
      if (isBoss(w) && bossStompTargets(w).length && !(this.bspecial && !this.bdone) && !(w.flyOff > 20)) { this.st = 'stomp'; this.t = 0; w.stompT = 0; showBanner('⚠ ' + w.name + ' raises a foot…', '#ff4a4a'); return; }   // boss: a player is too close, stomp instead of shooting
      if (isBoss(w) && !this.bmoved) {   // EVERY boss turn (robot bosses and creature bosses): walk a few steps left or right FIRST, then aim and shoot from the new spot
        this.bmoved = true; let pick = Math.random() < .5 ? -1 : 1; let d = pick;
        // a player far away (hiding in a corner): walk TOWARD him (longer steps) instead of a random step, so the boss can go to the very side and reach him
        const far = aliveWorms().filter(x => x.team !== w.team && !x.minion).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0]; this.bfar = !!(far && Math.abs(far.x - w.x) > 450); if (this.bfar) pick = d = far.x < w.x ? -1 : 1;
        if (this.edgeNear(w, d)) d = -d;   // never walk toward a drop
        if (!this.edgeNear(w, d)) { this.st = 'move'; this.moved = 0; this.dir = d; this.bdir = d; this.t = (this.bfar ? 130 : 50) + rint(0, 45); this.stuck = 0; this.lastX = w.x; return; }
      }
      if (!isBoss(w) && !w.minion && this.relocate(w)) return;   // HARD / HEROIC stage bots: move to a new spot FIRST, then think and shoot (see relocate)
      if (this.bspecial && !this.bdone) {   // SPECIAL TURN (after the walk): smash / roar / jump on the spot, or take off (dragon)
        this.bdone = true; const sp = w.rob.spec;
        if (sp === 'fly') { w.flyGoal = 150; w.spMul = SPECIAL_MUL; this.st = 'flyup'; this.t = 0; showBanner('⚠ ' + w.name + ' takes to the air!', '#ff7a3a'); return; }
        this.st = 'special'; w.spT = 0; w.actF = 0; showBanner('⚠ ' + w.name + (sp === 'roar' ? ' takes a deep breath…' : sp === 'jump' ? ' crouches to jump…' : ' raises both hands…'), '#ff4a4a'); return;
      }
      this.thinks++;
      this._g = this.thinkG(w); this._tf = null; const rr = this.runThink(w); if (!rr.done) return;   // first slice now, the rest over the next frames
      this._g = null; this.plan = rr.value; this.afterPlan(w);
    } else if (this.st === 'flee') {
      if (this.t-- <= 0 || !this.edgeNear(w, -this.dir) && !this.edgeNear(w, this.dir) || this.edgeNear(w, this.dir)) { this.reset(); this.st = 'think'; this.t = 25; return; }
      I.left = this.dir < 0; I.right = this.dir > 0; if (Math.abs(w.x - this.lastX) < .2) this.stuck++; else this.stuck = 0; this.lastX = w.x; if (this.stuck > 14) { I.jump = true; this.stuck = 0; }
    } else if (this.st === 'move') {
      if (isBoss(w) && this.edgeNear(w, this.dir)) { this.bdir = -this.dir; this.reset(); this.st = 'think'; this.t = 10; return; }   // never step toward a drop
      if (this.t-- <= 0) { this.reset(); this.st = 'think'; this.t = 20; return; }
      // don't walk off a cliff
      const ahead = w.x + this.dir * 34; let ok = false; for (let dy = 0; dy < 70; dy += 4) if (G.terrain.solid(ahead, w.y + dy)) { ok = true; break; }
      if (!ok || this.stuck > 25) { if (this.stuck > 25 && ok) { I.jump = true; this.stuck = 0; } else { if (isBoss(w)) this.bdir = -this.dir; this.reset(); this.st = 'think'; this.t = 10; return; } }
      I.left = this.dir < 0; I.right = this.dir > 0;
      if (Math.abs(w.x - this.lastX) < .2) this.stuck++; else this.stuck = 0; this.lastX = w.x;
    } else if (this.st === 'aim') {
      const p = this.plan; I.left = I.right = false; w.face = p.face; const diff = p.rel - w.aim;
      I.up = diff > 1.2; I.down = diff < -1.2; I.fast = true;
      if (Math.abs(diff) <= 1.2) {
        I.up = I.down = false; this.t++; if (this.t < 18) return;
        const wd = p.wd; curTeam().sel = WEAPONS.indexOf(wd); w.aim = p.rel;
        if (wd.charge && G.adv) { startFire(p.power); this.st = 'fired'; }   // ADVENTURE BOSSES shoot straight away: no power ruler, no waiting - the shot leaves with the power the AI worked out
        else if (wd.charge) { this.st = 'charge'; this.cf = 0; I.fire = true; I.firePressed = true; } else { I.firePressed = true; this.st = 'fired'; }
      }
    } else if (this.st === 'charge') {
      I.fire = true; this.cf++; if (this.cf > 4 && (G.charge >= this.plan.power || !G.charging)) { I.fire = false; this.st = 'fired'; }
    } else if (this.st === 'fired') { I.fire = false; }
    else if (this.st === 'stomp') { this.reset(); if (bossStompStep(w)) this.st = 'fired'; }
    else if (this.st === 'special') { this.reset(); if (bossSpecialStep(w)) this.st = 'fired'; }
    else if (this.st === 'b3') { this.reset(); BOSS3.step(w, this); }
    else if (this.st === 'flyup') { this.reset(); if (w.flyOff >= 146 || ++this.t > 110) { this.st = 'think'; this.t = 25; } }
  },
  retreat(w) {
    const I = this.input; I.firePressed = false; I.up = I.down = false; this.reset();
    if (isBoss(w)) { const fl = this.edgeFlee(w); if (fl && w.state === 'ground') { I.left = fl < 0; I.right = fl > 0; } return; }   // bosses never back away from players, but they do step away from an edge
    if (!this.plan || w.state !== 'ground') return;
    const wd = this.plan.wd;
    if (wd.type === 'place' || (wd.proj && wd.proj.blast > 60) || wd.type === 'timed') {
      const away = this.plan.tg && this.plan.tg.x > w.x ? -1 : 1; const ahead = w.x + away * 34; let ok = false; for (let dy = 0; dy < 70; dy += 4) if (G.terrain.solid(ahead, w.y + dy)) { ok = true; break; }
      if (ok && G.timer > 20) { I.left = away < 0; I.right = away > 0; if (Math.abs(w.x - this.lastX) < .2 && this.stuck++ > 15) { I.jump = true; this.stuck = 0; } this.lastX = w.x; }
    }
  }
};

/* ===== ADVENTURE BOTS: accuracy 70 / 80 / 90 % and "step back from tall walls" ===== */
(function () {
  AI.ACC = [.7, .8, .9];            // Normal, Hard, Heroic
  const POWS = [.3,.34,.38,.42,.46,.5,.54,.58,.62,.66,.7,.74,.78,.82,.86,.9,.94,.96,1.02,1.1,1.18,1.26,1.34,1.42,1.5];
  const BACK_STEPS = 240, EVERY = 24, COOP_THINK_STEPS = 6;

  // try every angle and power from position "at" (the bot is put back before each yield)
  AI.solveShot = function* (t, at, tg, wd, coarse) {
    const out = { hits: [], miss: [], far: [], map: new Set() };
    const blast = wd.proj.blast || 12, pows = wd.charge ? POWS : [1], da = coarse ? 4 : 2, dk = coarse ? 2 : 1;
    for (let a = -60; a <= 84; a += da) {
      const ox = t.x, oy = t.y, of = t.face;
      t.x = at.x; t.y = at.y;
      const [cx, cy] = bodyCenter(tg), face = cx >= t.x ? 1 : -1;
      t.face = face; this.prep();
      for (let k = 0; k < pows.length; k += dk) {
        const c = this.sim(t, wd, a, pows[k]);
        if (!c) continue;
        if (dist(c.x, c.y, t.x, t.y - 30) < blast + 36 && wd.type !== 'burst') continue;   // would blow himself up
        const d = dist(c.x, c.y, cx, cy), h = { a, k, face };
        if (c.hit === tg || (!c.hit && !c.out && wd.type !== 'timed' && d < .4 * blast)) { out.hits.push(h); out.map.add(a + '_' + k); }
        else if (!(c.hit && c.hit.team !== t.team) && d > blast + 60) (d < blast + 240 ? out.miss : out.far).push(h);
      }
      t.x = ox; t.y = oy; t.face = of; this._sh = null;
      yield;
    }
    return out;
  };

  // no clear shot: find the arc to the player that goes through the THINNEST wall, and shoot the first block on it.
  // Each hit digs deeper, so after a few turns the hole is open and the bot can hit the player.
  AI.breachShot = function* (t, tg, wd) {
    const pr = wd.proj, blast = pr.blast || 12, T = G.terrain, wind = pr.wind ? windAcc() * pr.wind : 0, grav = pr.g || 0;
    const pows = wd.charge ? POWS : [1];
    let best = null;
    for (let a = -60; a <= 84; a += 2) {
      const [cx, cy] = bodyCenter(tg), face = cx >= t.x ? 1 : -1, of = t.face, oa = t.aim;
      t.face = face; t.aim = a; this.prep();
      const [mx, my] = muzzleWorld(t, wd), dr = aimDir(t);
      t.face = of; t.aim = oa;
      for (let k = 0; k < pows.length; k++) {
        const sp = Array.isArray(pr.speed) ? powSpeed(pr.speed[0], pr.speed[1], pows[k]) : pr.speed;
        let x = mx, y = my, vx = dr[0] * sp, vy = dr[1] * sp, thick = 0, first = null, end = null;
        for (let s = 0; s < 400 && !end; s++) {
          vx += wind; vy += grav;
          const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) / 3)), sx = vx / n, sy = vy / n;
          for (let i = 0; i < n && !end; i++) {
            x += sx; y += sy;
            if (T.solid(x, y)) {
              const col = Math.max(0, Math.min(T.W - 1, Math.round(x)));
              if (T.floor && y >= T.floor[col]) end = 'no';                  // unbreakable ground
              else { thick += Math.hypot(sx, sy); if (!first) first = [x, y]; }
            }
            if (Math.abs(x - cx) < 18 && Math.abs(y - cy) < 30) end = 'ok';
            else if (y > WATER_Y || y < -1200 || x < -100 - sideExt() || x > WORLD_W + 100 + sideExt()) end = 'no';
            else if (!first) for (const w of this._sh) if (w.t !== t && w.t.team === t.team && x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1) end = 'no';   // a friend is in the way
          }
        }
        if (end !== 'ok' || !first) continue;
        if (dist(first[0], first[1], t.x, t.y - 30) < blast + 36) continue;   // too close: he would hurt himself
        if (G.worms.some(w => w !== t && w.team === t.team && w.state !== 'dead' && dist(first[0], first[1], w.x, w.y - 40) < blast + 20)) continue;
        if (!best || thick < best.thick) best = { thick, a, k, face };
      }
      this._sh = null;
      yield;
    }
    return best && { wd, rel: best.a, power: wd.charge ? POWS[best.k] : 1, tg, face: best.face, score: 0, breach: true };
  };

  AI.accG = function* (t, plan) {
    const lvl = 'undefined' != typeof Adventure ? 0 | Adventure.diff : 0, want = Math.random() < this.ACC[lvl];
    const ammo = G.teams[t.team].ammo;
    const foes = aliveWorms().filter(e => e.team !== t.team).sort((a, b) => dist(t.x, t.y, a.x, a.y) - dist(t.x, t.y, b.x, b.y));
    if (!foes.length || (plan && plan.wd.type === 'melee')) return plan;
    if (plan && foes.includes(plan.tg)) { foes.splice(foes.indexOf(plan.tg), 1); foes.unshift(plan.tg); }
    const wds = WEAPONS.filter(w => ammo[w.id] > 0 && w.proj && w.proj.speed && w.type !== 'melee' && w.type !== 'place');
    if (plan && wds.includes(plan.wd)) { wds.splice(wds.indexOf(plan.wd), 1); wds.unshift(plan.wd); }
    if (!wds.length) return plan;
    const here = { x: t.x, y: t.y };

    for (const tg of foes) for (const wd of wds) {
      const r = yield* this.solveShot(t, here, tg, wd, false);
      if (!r.hits.length) continue;                       // wall in the way for this target / weapon
      const dk = 1;
      let pick = null;
      if (want) {                                         // the safest hit: most neighbour settings also hit
        let best = -1;
        for (const h of r.hits) {
          let n = Math.random() * .5;
          for (const x of [-2, 0, 2]) for (const y of [-dk, 0, dk]) if (r.map.has((h.a + x) + '_' + (h.k + y))) n++;
          if (n > best) { best = n; pick = h; }
        }
      } else {
        const list = r.miss.length ? r.miss : r.far;
        pick = list.length ? list[rint(0, list.length - 1)] : r.hits[0];
      }
      return { wd, rel: pick.a, power: wd.charge ? POWS[pick.k] : 1, tg, face: pick.face, score: 0 };
    }

    // ---- no shot from here (usually a tall wall): walk BACK first, then forward, until there is an angle ----
    const breach = function* () { for (const e of foes) { const b = yield* AI.breachShot(t, e, wds[0]); if (b) return b; } return null; };
    if (this.repo || G.timer < 480) return (yield* breach()) || plan;
    const tg = foes[0], sc = t.sc || 1, away = tg.x >= t.x ? -1 : 1;
    let retreat = null;
    for (const dir of [away, -away]) {
      const spots = [];
      let q = { x: t.x, y: t.y };
      for (let i = 1; i <= BACK_STEPS; i++) {
        const n = simWalk(q, dir, sc);
        if (!n) break;
        q = n;
        if (i % EVERY === 0) spots.push({ x: q.x, y: q.y });
      }
      if (q.x !== t.x && (!spots.length || spots[spots.length - 1].x !== q.x)) spots.push({ x: q.x, y: q.y });
      if (dir === away && spots.length) retreat = spots[spots.length - 1];
      for (const s of spots) {
        const r = yield* this.solveShot(t, s, tg, wds[0], true);
        if (r.hits.length) return { go: s.x };
      }
    }
    const b = yield* breach();                             // nowhere to walk for a clear shot: blast the wall
    if (b) return b;
    return retreat && Math.abs(retreat.x - t.x) > 20 ? { go: retreat.x } : plan;   // too close to the wall: step back, then blast it
  };

  const begin = AI.begin, afterPlan = AI.afterPlan, update = AI.update;
  AI.begin = function (t) { this.repo = false; return begin.apply(this, arguments); };

  AI.afterPlan = function (t) {
    const p = this.plan;
    if (p && p.breach) showBanner(t.name + ' blasts the wall!', '#ffb347');
    if (!p || p.go == null) return afterPlan.apply(this, arguments);
    this.plan = null; this.repo = true; this.st = 'repos'; this.goal = p.go;
    this.dir = p.go > t.x ? 1 : -1; this.stuck = 0; this.lastX = t.x;
  };

  AI.update = function (t) {
    if (this.st !== 'repos' || t.minion || G.phase !== 'aim' || t.state !== 'ground') return update.apply(this, arguments);
    const inp = this.input;
    this.reset();
    Math.abs(t.x - this.lastX) < .2 ? this.stuck++ : this.stuck = 0;
    this.lastX = t.x;
    if ((this.goal - t.x) * this.dir <= 1 || this.stuck > 12 || G.timer < 360) { this.st = 'think'; this.t = 14; return; }
    inp.left = this.dir < 0; inp.right = this.dir > 0;
  };

  // online co-op: every phone must finish thinking on the SAME frame, so count steps instead of milliseconds
  const runThink = AI.runThink;
  AI.runThink = function (t) {
    if (!G.mp) return runThink.apply(this, arguments);
    const g = this._g, face = t.face;
    let n, i = 0;
    if (this._tf != null) t.face = this._tf;
    try { do { n = g.next(); } while (!n.done && ++i < COOP_THINK_STEPS); }
    finally { this._tf = t.face; t.face = face; }
    return n;
  };
})();
