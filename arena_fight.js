/* ARENA FIGHT (client) - downloaded from GitHub by online_v2.js (startFight) when the VS screen of a match is shown.
   It plays the real battle of the game (the same engine as Play: world.js / weapons.js / pow.js ...) between the REAL players of the match, on the match's arena map.

   HOW THE TWO PHONES STAY TOGETHER (lockstep)
   - Both phones build the SAME battle: same map, same random seed (match.mapSeed), same robots + gear (every player sends his loadout, the server hands all loadouts to everybody at once).
   - While the engine runs a step, Math.random is replaced by one seeded generator (the same on every phone), so the battle plays out identically.
   - Only the player whose turn it is controls the battle. His keys (walk / aim / fire / jump), weapon choice, potion, POW, teleport and PASS are sent to the server
     tagged with the frame number ("events") plus "thr" = up to which frame his input is complete. The other phones feed those events into their own copy at exactly
     the same frame, and simply wait (shown as "Waiting for ...") if the data is late.
   - At every turn change the player whose turn just ended sends a small snapshot (positions, health, wind). A phone that is at exactly that frame corrects itself
     if anything differs (safety net only, nobody waits for it).
   - The end of the battle is decided by the engine itself on both phones (last team standing); the result is reported to the server.
   EVERY PLAYER IS HIS OWN TEAM IN THE ENGINE (own robot, own gear, own weapon / potions / POW); Red and Blue are only 'sides' (G.teams[i].side) that decide who is an ally and who wins.
   COMING BACK: the server keeps the log of the whole fight. A player who closed the game (or lost the signal for good) rebuilds the battle from that log: same seed, same loadouts,
   the events of everybody replayed at full speed ("catching") until he is at the present, then he plays on. A skipped turn is ONE decision of the server ('sk' event), so a replay matches what the others saw.
   Server calls: only POST /api/arena/fight (see server.js: loading barrier, event relay, "over", "gone").
   Nothing of the offline game files is changed: the hooks below replace a few game functions while the fight runs and put them back when it ends. */
'use strict';
const ArenaFight = (() => {
  const $ = id => document.getElementById(id);
  const IN_KEYS = ['left', 'right', 'up', 'down', 'fire', 'fast'];
  const STATE_CODE = { ground: 0, air: 1, dead: 2, drown: 3 };
  const BUF = 3;                  // frames of input the watcher keeps in hand before it (re)starts after a wait (smooth play on slow phones)
  const POLL_MS = 100, POLL_FAST_MS = 50;
  const GRACE = 36;               // frames at the start of every turn where nobody can act (same on every phone): hides the network delay of the hand-over, so nobody freezes after a shot
  const SNAP_WAIT_MS = 1500, LOST_MS = 9000, CATCH_MS = 40;   // CATCH_MS = how long one picture may spend on replaying (catching up) after a reconnect
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let F = null;                   // the running fight (null = none)
  { const prev = window.POW_MY_TEAM; window.POW_MY_TEAM = () => { const i = (F && !F.ended && F.pl) ? F.pl.indexOf(F.me) : -1; return i >= 0 ? i : (prev ? prev() : -1); }; }   // the POW button shows MY meter in an online fight
  let H = null;                   // the game functions we replaced (to put them back)
  let _rand = null;               // the real Math.random

  // ---------- who controls what ----------
  const ownerOf = w => (w && F && F.pl) ? F.pl[w.team] || null : null;   // engine team = one player
  const myTurn = () => !!F && !F.catching && !!G.activeWorm && ownerOf(G.activeWorm) === F.me;
  const inputPhase = () => G.phase === 'aim' || G.phase === 'retreat';
  const sigNow = () => { const t = curTeam(); return t ? [t.sel | 0, t.prevSel == null ? -1 : t.prevSel | 0, G.flyMode ? 1 : 0, G.powArmed ? 1 : 0] : [0, -1, 0, 0]; };
  const sigSet = s => { const t = curTeam(); if (!t) return; t.sel = s[0]; t.prevSel = s[1] < 0 ? undefined : s[1]; G.flyMode = !!s[2]; G.powArmed = !!s[3]; };
  const sigEq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  const seeded = fn => { const r = Math.random; Math.random = F.rng; try { return fn(); } finally { Math.random = r; } };
  const push = ev => {
    const f = F; ev.n = ++f.n; ev.t = G.turnCount; f.out.push(ev);
    if (f.wsq) { f.wsq.push(ev); if (f.wsq.length > 3000) f.wsq.shift(); if (!f.wsPend) { f.wsPend = true; Promise.resolve().then(() => { f.wsPend = false; if (F === f) wsFlush(); }); } }   // goes out at once over the WebSocket (after the current step, so 'thr' is up to date)
  };

  // ---------- the engine step ----------
  /* While the battle waits for the next player's first input (the hand-over after a shot costs one network round trip), the explosion, the sparks and the damage numbers used to FREEZE for that moment
     (that was the little "stuck" right when the shot lands, only on the phone of the player who just fired). Now the purely visual things keep moving while we wait: they do not touch the battle itself. */
  function idleFx() {
    try {
      for (const x of G.fxs) x.t++; G.fxs = G.fxs.filter(x => x.t * x.d.fps / 60 < x.d.frames);
      for (const x of G.pops) x.t++; G.pops = G.pops.filter(x => x.t < 70);
      for (const x of G.parts) { x.t++; x.vy += .25; x.x += x.vx; x.y += x.vy; x.rot += x.spin; if (G.terrain.solid(x.x, x.y)) { x.vy *= -.35; x.vx *= .6; x.y -= 2; } } G.parts = G.parts.filter(x => x.t < x.life);
      if (G.banner) { G.banner.t++; if (G.banner.t > 130) G.banner = null; }
      G.cam.shake *= .88; updateCamera();
    } catch (e) { }
  }
  const calm = idleFx;
  const inGrace = () => !!F && G.frame < F.graceEnd;
  const canAct = () => myTurn() && !inGrace();
  function leadFrames() { const f = F; let m = -1; for (const id in f.rem) if (f.rem[id].thr > m) m = f.rem[id].thr; return m - G.frame; }
  function wantCatchUp() {   // a watcher that is behind the player who steers runs extra steps while no input is needed (flight, explosions, settling)
    const f = F; if (!f || !f.live || f.ended || G.mode !== 'play' || f.snapWait) return false;
    if (f.catching) return true;   // rebuilding the fight after a reconnect: run as fast as the phone can (stepOnce stops by itself where the data ends)
    if (ownerOf(G.activeWorm) === f.me) return false;
    if (inputPhase() && !inGrace()) return false;
    return leadFrames() > 3;
  }
  function stepOnline() {
    const f = F, ug = H && H.ug;
    if (!f || !f.live || f.ended || G.mode !== 'play') return ug.apply(this, arguments);
    if (!stepOnce.call(this, f, ug, arguments)) return;
    if (!wantCatchUp()) return;
    const t0 = performance.now(), lead = leadFrames(), cu = f.catching, max = cu ? 4000 : lead > 60 ? 6 : lead > 20 ? 3 : 2, budget = cu ? CATCH_MS : 10;
    for (let i = 0; i < max && F === f && wantCatchUp() && performance.now() - t0 < budget; i++) if (!stepOnce.call(this, f, ug, arguments)) break;
  }
  function stepOnce(f, ug, args) {   // one engine step. true = the battle advanced, false = we are waiting
    if (f.catching) tryGoLive();
    trySnaps();
    const w = G.activeWorm, owner = ownerOf(w), inp = inputPhase(), mine = owner === f.me && !f.catching && !f.sks.has(G.turnCount);   // while I catch up, my own old turns are replayed from the log like anybody else's; a turn of mine that the server skipped is not mine to play any more
    // the new player waits for the snapshot of the player whose turn just ended
    if (f.snapWait && mine) {
      const sn = f.snaps.find(x => x.d[0] === f.snapWait.tc && x.f === G.frame);
      if (sn) { applySnap(sn); f.snaps.splice(f.snaps.indexOf(sn), 1); f.snapWait = null; }
      else if (Date.now() < f.snapWait.until) { markStall(null, 'sync'); idleFx(); return false; }
      else f.snapWait = null;
    }
    let steer = null, held = null;
    if (w && inp && owner && !mine) {                                 // somebody else steers this turn
      const R = f.rem[owner]; steer = owner;
      if (G.frame < f.graceEnd) {                                     // start of the turn: he cannot act yet, so there is nothing to wait for
        if (!sigEq(sigNow(), f.post)) sigSet(f.post);
        for (const k of IN_KEYS) In[k] = false; In.firePressed = In.jump = In.flip = false; In.weaponMenu = false;
      } else {
        const sk = f.sks.has(G.turnCount) ? f.sks.get(G.turnCount) : null;   // the server skipped this turn (he went silent): his input ends at the frame it wrote down, the same on every phone
        if (sk == null || G.frame < sk) {                             // (before that frame his input still counts, so we need his data up to there)
          if (R.wait) { if (R.thr - G.frame < BUF) { markStall(owner); idleFx(); return false; } R.wait = false; }
          if (G.frame >= R.thr) { R.wait = true; markStall(owner); idleFx(); return false; }
          if (!sigEq(sigNow(), f.post)) sigSet(f.post);                   // anything this phone changed on his behalf (keyboard P ...) is undone
          while (R.q.length && R.q[0].f <= G.frame) applyEv(R, R.q.shift());
          f.post = sigNow();
          for (let i = 0; i < IN_KEYS.length; i++) In[IN_KEYS[i]] = !!(R.bits & (1 << i));
          In.firePressed = !!(R.pulse & 1); if (R.pulse & 2) R.pj = true; if (R.pulse & 4) R.pfl = true; R.pulse = 0;
          In.jump = !!R.pj; In.flip = !!R.pfl; In.weaponMenu = false;
        } else {                                                      // his turn was skipped and his last input is behind us: nobody steers, his turn ends right away (same frame everywhere)
          R.q.length = 0; R.bits = 0; R.pulse = 0; R.pj = R.pfl = false;
          for (const k of IN_KEYS) In[k] = false; In.firePressed = In.jump = In.flip = false; In.weaponMenu = false;
          if (G.phase === 'aim') endTurnNow();
        }
      }
    } else if (w && inp && owner && mine) {                           // my turn: my keys become events
      steer = owner;
      if (G.frame < f.graceEnd) { held = IN_KEYS.map(k => In[k]); for (const k of IN_KEYS) In[k] = false; In.firePressed = In.jump = In.flip = false; }
      else sample();
    }
    if (f.stallSince) { const d = Date.now() - f.stallSince; f.lastStall = d; if (d > f.maxStall) f.maxStall = d; f.stallSince = 0; }
    f.steps++;
    { const self = this; seeded(() => ug.apply(self, args)); }   // the engine runs on the shared random numbers
    if (held) IN_KEYS.forEach((k, i) => { In[k] = held[i]; });          // my fingers are still down after the grace frames
    f.thr = G.frame;
    if (steer === f.me && !f.catching) { f.pj = !!In.jump; f.pfl = !!In.flip; } else if (steer && f.rem[steer]) { f.rem[steer].pj = !!In.jump; f.rem[steer].pfl = !!In.flip; }
    f.post = sigNow();
    if (G.turnCount !== f.tc) {                                       // a new turn started inside this step
      const ended = f.tcOwner; f.tc = G.turnCount; f.tcOwner = ownerOf(G.activeWorm); newTurn(ended);
    }
    wsFlush();   // tell the other phone at once how far my input is complete
    return true;
  }
  function tryGoLive() {   // rebuilding after a reconnect: when the whole log is played and we are at the present, take the controls back
    const f = F; if (!f.catching || f.tail < 0 || f.seen < f.tail) return;
    for (const id in f.rem) if (f.rem[id].q.length) return;
    if (leadFrames() > 2) return;
    f.catching = false; f.rebuild = false; const R = f.rem[f.me];
    f.n = Math.max(f.n, f.myN) + 200;   // my next events are numbered after everything the others may have seen of mine (a gap is fine, the other phones accept it)
    f.bits = R.bits; f.pj = R.pj; f.pfl = R.pfl; R.q.length = 0;
    for (const k of IN_KEYS) In[k] = false; In.firePressed = In.jump = In.flip = false;   // my real fingers decide from now on (the replay must not leave a key "held")
    f.post = sigNow(); f.stallSince = 0;
    try { const e = $('arFightMsg'); if (e) e.remove(); const o = $('arFightRej'); if (o) o.remove(); f.C.toast('Back in the fight!'); } catch (e) { }
  }
  function sample() {                                                 // my keys -> events (only when something changed)
    const f = F; let bits = 0; for (let i = 0; i < IN_KEYS.length; i++) if (In[IN_KEYS[i]]) bits |= 1 << i;
    if (bits !== f.bits) { push({ k: 's', f: G.frame, v: bits }); f.bits = bits; }
    let pl = 0; if (In.firePressed) pl |= 1; if (In.jump && !f.pj) pl |= 2; if (In.flip && !f.pfl) pl |= 4;
    if (pl) push({ k: 'p', f: G.frame, v: pl });
    const sg = sigNow(); if (!sigEq(sg, f.post)) { push({ k: 'w', f: G.frame, a: sg[0], b: sg[1], c: sg[2], d2: sg[3] }); f.post = sg; }
  }
  function applyEv(R, ev) {                                           // one event of the player who steers, at its frame
    switch (ev.k) {
      case 's': R.bits = ev.v | 0; break;
      case 'p': R.pulse |= ev.v | 0; break;
      case 'w': sigSet([ev.a | 0, ev.b | 0, ev.c | 0, ev.d2 | 0]); break;
      case 'u': {   // potion: the stock of the potions is HIS, not mine
        const ap = Profile.addStock; F.replay = true; Profile.addStock = () => { };
        try { seeded(() => H.up(ev.a | 0, ev.b | 0)); } catch (e) { } finally { Profile.addStock = ap; F.replay = false; }
        break;
      }
      case 't': F.replay = true; try { seeded(() => H.dt(ev.x, ev.y)); } catch (e) { } finally { F.replay = false; } break;
      case 'x': G.charging = false; G.charge = 0; if (typeof POW !== 'undefined') POW.pass(curTeam()); endTurnNow(); break;
    }
  }
  function newTurn(ended) {
    const f = F;
    f.bits = 0; f.pj = f.pfl = false; In.jump = In.flip = In.firePressed = false;
    for (const id in f.rem) { const R = f.rem[id]; R.bits = 0; R.pulse = 0; R.pj = R.pfl = false; if (R.q.length) R.q = R.q.filter(x => x.f >= G.frame); }   // (an old event of a skipped turn must never act in a later one)
    f.post = sigNow(); f.graceEnd = G.frame + GRACE;
    if (ended === f.me) pushSnap();
    f.snapWait = null;   // nobody waits at a turn change any more (a wait = one full network round trip = a visible freeze after every shot); the snapshot is only a safety net
  }

  // ---------- snapshots (tiny resync at every turn change) ----------
  function pushSnap() {
    const d = [G.turnCount, Math.round(G.wind * 1000)];
    for (const w of G.worms) d.push(Math.round(w.x * 8), Math.round(w.y * 8), Math.max(0, Math.round(w.hp)), STATE_CODE[w.state] != null ? STATE_CODE[w.state] : 4);
    push({ k: 'sn', f: G.frame, d });
  }
  function applySnap(sn) {   // only a REAL difference is corrected (the snapshot is rounded, so tiny differences are normal and left alone)
    const d = sn.d; let fixed = 0;
    if (Math.abs(G.wind - d[1] / 1000) > 0.003) { G.wind = d[1] / 1000; fixed++; }
    G.worms.forEach((w, i) => {
      const o = 2 + i * 4; if (o + 3 >= d.length) return;
      const code = STATE_CODE[w.state] != null ? STATE_CODE[w.state] : 4;
      if (code < 2 && d[o + 3] < 2) {
        if (Math.abs(w.x - d[o] / 8) > 0.5 || Math.abs(w.y - d[o + 1] / 8) > 0.5) { w.x = d[o] / 8; w.y = d[o + 1] / 8; fixed++; }
        if (Math.abs(w.hp - d[o + 2]) > 1) { w.hp = d[o + 2]; fixed++; }
      }
    });
    if (fixed) { try { console.warn('[arena fight] resynced ' + fixed + ' value(s) at turn ' + d[0]); } catch (e) { } }
  }
  function trySnaps() {                                               // watchers (and anybody not waiting) apply a snapshot when they are at exactly its frame
    const f = F; if (!f.snaps.length) return;
    for (let i = f.snaps.length - 1; i >= 0; i--) {
      const sn = f.snaps[i];
      if (sn.d[0] < G.turnCount || (sn.d[0] === G.turnCount && sn.f < G.frame)) f.snaps.splice(i, 1);
      else if (sn.d[0] === G.turnCount && sn.f === G.frame && !(f.snapWait && f.snapWait.tc === sn.d[0])) { applySnap(sn); f.snaps.splice(i, 1); }
    }
  }
  function markStall(owner, why) {   // we wait for 'owner'. If he stays silent, pump() tells the server, which writes ONE skip event for everybody
    const f = F; if (!f.stallSince) f.stallSince = Date.now(); f.stallOwner = owner; f.stallWhy = why || null;
  }

  // ---------- network ----------
  // FAST PATH: events + 'thr' go straight to the other phones over the server's WebSocket (no polling delay).
  // SAFETY NET: the same events also go through the normal HTTP calls (pump). Every event has a number n: each one is used exactly once, in order,
  // whichever path brings it first. A WebSocket message is only trusted when no event is missing before it (otherwise the HTTP path fills the gap).
  function ingest(ev) {   // an event from the HTTP log
    const f = F; if (!f || !ev) return; const R = f.rem[ev.from];
    if (R && ev.n != null) { if (ev.n <= R.lastN) return; R.lastN = ev.n; }
    if (ev.from === 'srv') { if (ev.k === 'sk') gotSkip(ev); else if (ev.k === 'out' && typeof ev.of === 'string') f.outs.set(ev.of, ev.tc | 0); return; }   // out: a player LEFT the fight; from turn tc on his robot is dead (same turn on every phone)
    if (ev.from === f.me && !f.catching) return;   // my own old events only matter while I rebuild the fight
    if (ev.k === 'sn') { if (Array.isArray(ev.d)) f.snaps.push(ev); } else if (R) R.q.push(ev);
  }
  function applyOuts() {
    const f = F;
    for (const [id, tc] of f.outs) {
      if (G.turnCount + 1 < tc) continue;
      for (const w of G.worms) if (ownerOf(w) === id && w.state !== 'dead' && w.state !== 'drown') { w.hp = 0; killWorm(w); w.exploded = true; addPop(w.x, w.y - 90 * (w.sc || 1), 'LEFT', '#ff8a7a', 20); }
    }
  }
  function gotSkip(ev) {   // the server skipped somebody's turn
    const f = F; if (!f || !ev || f.sks.has(ev.tc | 0)) return;
    f.sks.set(ev.tc | 0, ev.f | 0);
    if (ev.of === f.me && !f.catching && !f.finished && !f.ended) resync();   // MY turn was skipped while I was away: my copy of the battle is wrong now, rebuild it from the log
  }
  function wsIn(from, d) {   // a message from the other phone's WebSocket
    const f = F; if (!f || f.stop || f.catching) return; const R = f.rem[from]; if (!R) return;   // (while I rebuild the fight everything comes from the log)
    for (const ev of (Array.isArray(d.ev) ? d.ev : [])) {
      if (!ev || ev.n !== R.lastN + 1) continue; R.lastN = ev.n;
      if (ev.k === 'sn') { if (Array.isArray(ev.d)) f.snaps.push(ev); } else R.q.push(ev);
    }
    if (R.lastN === (d.ln | 0) && typeof d.thr === 'number' && d.thr > R.thr) R.thr = d.thr;
    f.lastData = Date.now();
  }
  function wsFlush() {
    const f = F; if (!f || !f.live || !f.wsq || !f.ws || f.ws.readyState !== 1) return;
    const now = performance.now(); if (!f.wsq.length && now - f.wsLast < 30) return; f.wsLast = now;
    const batch = f.wsq.splice(0, 30), thr = f.wsq.length ? Math.min(f.thr, f.wsq[0].f) : f.thr;
    if (batch.length) f.wsLastN = batch[batch.length - 1].n;
    try { f.ws.send(JSON.stringify({ to: '*', d: { k: 'fx', m: f.id, ev: batch, thr, ln: f.wsLastN } })); } catch (e) { }
  }
  function openWs(f) {
    if (!f.wsq || !f.C.wsUrl || typeof WebSocket === 'undefined') { f.wsq = null; return; }
    const open = () => {
      if (f.stop || f.finished) return; let ws;
      try { ws = new WebSocket(f.C.wsUrl()); } catch (e) { f.wsq = null; return; }
      f.ws = ws;
      ws.onopen = () => { f.wsTries = 0; };
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && m.d && m.d.k === 'fx' && m.d.m === f.id) wsIn(m.from, m.d); };
      ws.onclose = () => { if (f.ws === ws) f.ws = null; if (!f.stop && !f.finished && (f.wsTries = (f.wsTries | 0) + 1) <= 10) setTimeout(open, 1200); };
      ws.onerror = () => { };
    };
    open();
  }
  async function pump() {
    const f = F;
    while (f && !f.stop) {
      const t0 = Date.now(); let sent = 0;
      const body = { match: f.id, since: f.seen, live: f.loads ? 1 : 0 };
      if (f.live && G) body.tc = G.turnCount | 0;   // how far my battle is (the server picks the turn at which a leaver's robot dies from this)
      if (f.catching) body.all = 1;   // rebuilding after a reconnect: give me EVERYTHING from the start, my own old events too
      if (f.ready && !f.loads) body.ready = f.loadout;
      if (f.live && !f.catching && f.stallSince && f.stallOwner && !f.ended) {   // I have been waiting for somebody a while: the server decides whether his turn is skipped (one decision for everybody)
        const ms = Date.now() - f.stallSince; if (ms > (f.gone.has(f.stallOwner) ? 250 : 2500)) body.stall = { of: f.stallOwner, tc: G.turnCount, ms };
      }
      if (f.live) {   // keeps sending after the end of the battle too, so the other phone gets the last inputs
        const batch = f.out.slice(0, 40); sent = batch.length; if (sent) body.out = batch;
        body.thr = f.out.length > sent ? Math.min(f.thr, f.out[sent].f) : f.thr;
      }
      if (f.report) body.done = f.report;
      try {
        const tq = Date.now();
        const j = await f.C.post('fight', body);
        f.rtt = Date.now() - tq;
        if (f.stop) break;
        if (sent) f.out.splice(0, sent);
        handle(j);
      } catch (e) {
        if (f.stop) break;
        if (e && e.status === 401) { try { f.C.expired(); } catch (x) { } return finish({ lost: true }); }
        if (e && e.status === 404) return finish({ gone: true, msg: 'That fight is over.' });
        f.fails = (f.fails | 0) + 1;
      }
      if (f.live && !f.ended && Date.now() - f.lastData > LOST_MS) return finish({ lost: true, msg: 'Connection lost.' });
      await sleep(Math.max(25, (f.stallSince || f.catching ? POLL_FAST_MS : POLL_MS) - (Date.now() - t0)));
    }
  }
  function handle(j) {
    const f = F; if (!f) return;
    f.lastData = Date.now();
    if (Array.isArray(j.gone)) f.gone = new Set(j.gone.filter(id => id !== f.me));
    if (j.kicked) { f.report = f.report || { forfeit: 1 }; return finish({ gone: true, msg: 'You are out of the fight.' }); }   // the server says I left (or was silent too long): no way back
    f.lost = new Set((Array.isArray(j.lost) ? j.lost : []).filter(id => id !== f.me));   // players who LEFT the fight for good. 'gone' (3 s of silence) only makes the others skip his turn
    if (j.go && j.loads && !f.loads) { f.loads = j.loads; if (f.goRes) f.goRes(); }
    if (typeof j.tail === 'number') f.tail = j.tail;
    if (f.rebuild) {   // first answer of a rebuild: where my own numbering and my own old input stand
      if (typeof j.myN === 'number') f.myN = j.myN | 0;
      if (typeof j.myThr === 'number' && f.rem[f.me]) f.rem[f.me].thr = Math.max(f.rem[f.me].thr, j.myThr | 0);
    }
    for (const ev of (j.events || [])) ingest(ev);
    if (typeof j.upto === 'number' && j.upto > f.seen) f.seen = j.upto;
    if (j.thr) for (const id in j.thr) { const R = f.rem[id]; if (R && j.thr[id] > R.thr) R.thr = j.thr[id]; }
    if (j.over && !f.over) { f.over = j.over; if (!f.ended) endByServer(j.over); }
    if (f.live && !f.ended) {   // all the other team's players are gone = they left
      const foes = f.members.flatMap((t, i) => i === f.myTeam ? [] : t);
      if (foes.length && foes.every(id => f.lost.has(id))) { f.report = f.report || { w: f.myTeam }; showResult({ win: true, why: 'The other team left the fight.' }); }
    }
  }

  // ---------- start ----------
  function run(C, match, cb) {
    if (F) { try { finish({ aborted: true }); } catch (e) { } }
    const me = C.player.id, members = match.teams.map(t => t.map(x => x.id)), teamOf = {};
    members.forEach((t, i) => t.forEach(id => { teamOf[id] = i; }));
    if (teamOf[me] == null) return Promise.reject(new Error('You are not in this match.'));
    const f = F = { C, cb: cb || {}, match, id: match.id, me, myTeam: teamOf[me], members, pl: members.flat(), teamOf, names: {}, rem: {}, out: [], seen: 0, tail: -1, myN: 0, n: 0, thr: 0, snaps: [], sks: new Map(), outs: new Map(), catching: !!(cb && cb.resume), rebuild: !!(cb && cb.resume), resume: !!(cb && cb.resume), gone: new Set(), post: [0, -1, 0, 0], bits: 0, pj: false, pfl: false,
      graceEnd: 0, live: false, ended: false, stop: false, finished: false, lastData: Date.now(), stallSince: 0, tc: 0, tcOwner: null, snapWait: null, loads: null, ready: false, loadout: null, report: null, over: null, replay: false, t0: Date.now(), steps: 0, frames: 0, lastStall: 0, maxStall: 0, rtt: 0, wsq: [], wsLast: 0, wsLastN: 0, ws: null, wsPend: false };
    match.teams.forEach(t => t.forEach(x => { f.names[x.id] = x.name; }));
    for (const id of members.flat()) f.rem[id] = { q: [], thr: -1, lastN: 0, bits: 0, pulse: 0, pj: false, pfl: false, wait: false };   // (my own entry is only used while I rebuild the fight)
    f.goP = new Promise(res => { f.goRes = res; });
    f.resultP = new Promise(res => { f.resolve = res; });
    const stat = t => { try { f.cb.onStatus && f.cb.onStatus(t); } catch (e) { } };
    if (f.cb.onControl) f.cb.onControl({ abort: () => { if (!f.live) { f.report = { forfeit: 1 }; flushNow(); finish({ aborted: true }); } else askLeave(); } });
    pump(); openWs(f);
    (async () => {
      try {
        const mp = f.map = ARENA_MAPS[match.mapSeed % ARENA_MAPS.length];
        if (typeof MAP_RUNS === 'undefined' || !MAP_RUNS[mp.id]) throw new Error('map data missing (' + mp.id + ')');
        stat('Loading the battlefield...');
        const R = Assets.robots.robots, used = new Set(match.teams.flat().map(x => Math.max(0, Math.min(x.robot | 0, R.length - 1))));
        await Promise.all([...used].map(k => loadImage(R[k].death)));
        await Promise.all(['sky', 'far', 'mid', 'near'].filter(l => Assets.bg[mp.bg][l]).map(l => loadImage(Assets.bg[mp.bg][l])));
        await Promise.all(R.map(r => loadImage(r.sheet)));
        await loadImage(mp.img);
        await prewarmImages([mp.img, Assets.fx.explosion_big && Assets.fx.explosion_big.file, Assets.fx.explosion_small && Assets.fx.explosion_small.file].concat(['sky', 'far', 'mid', 'near'].filter(l => Assets.bg[mp.bg][l]).map(l => Assets.bg[mp.bg][l]), [...used].flatMap(k => [R[k].sheet, R[k].death])));   // decode the pictures now (loading screen), not in the first frames of the fight
        const im = getImg(mp.img); if (!im || !im.complete || !im.naturalWidth) throw new Error('map picture missing (' + mp.img + ')');
        if (f.finished) return;
        const ridx = Math.max(0, Math.min(C.player.robot | 0, R.length - 1));
        f.loadout = { robot: ridx, lv: (() => { try { return Profile.level(); } catch (e) { return 1; } })(), bonus: profileBonuses(ridx) };
        f.ready = true; stat('Waiting for the other player...');
        await f.goP; if (f.finished) return;
        const wait = f.resume ? 0 : (f.cb.minShowMs || 0) - (Date.now() - f.t0); if (wait > 0) await sleep(wait);   // let the VS screen be seen (not when coming back into a running fight)
        if (f.finished) return;
        stat('Fight!'); begin();
      } catch (e) {
        try { console.error('[arena fight]', e); } catch (x) { }
        try { C.toast('Cannot start the fight: ' + (e && e.message ? e.message : e)); } catch (x) { }
        f.report = { forfeit: 1 }; flushNow(); finish({ error: true });
      }
    })();
    return f.resultP;
  }
  function flushNow() { const f = F; if (!f) return; try { f.C.post('fight', { match: f.id, since: f.seen, live: f.loads ? 1 : 0, done: f.report }).catch(() => { }); } catch (e) { } }

  function buildGame() {   // the battle itself: every PLAYER is his own team (own robot, own gear, own weapon), Red / Blue are the sides
    const f = F, m = f.match, loads = f.loads, TN = (typeof TEAM_NAMES !== 'undefined') ? TEAM_NAMES : ['Red', 'Blue', 'Green', 'Gold'], TC = (typeof TEAM_COLORS !== 'undefined') ? TEAM_COLORS : null;
    const pids = f.pl, sideOf1 = id => f.teamOf[id];
    const teams = pids.map(id => ({ cpu: false, robot: loads[id].robot }));
    const bonuses = pids.map(id => loads[id].bonus || {});                         // each player brings HIS OWN gear (and potions)
    const sides = pids.map(sideOf1);
    const sideNames = f.members.map((ids, i) => ids.length === 1 ? loads[ids[0]].name : TN[i]);
    const names = pids.map(id => sideNames[sideOf1(id)]);
    const colors = TC ? pids.map(id => TC[sideOf1(id)]) : undefined;
    const wagi = pids.map(id => [(loads[id] && loads[id].bonus && +loads[id].bonus.agi) || 0]);   // each player's own Agility = turn order (highest first)
    f.rng = mulberry(((m.mapSeed | 0) * 2654435761 + 977) | 0);
    seeded(() => newGame({ teams, per: 1, diff: 1, theme: f.map.bg, map: f.map, names, colors, sides, sideNames, bonuses, wagi, first: 0 }));
    G.worms.forEach(w => { const id = ownerOf(w); if (id && f.names[id]) w.name = f.names[id]; });
    try { const t = curTeam(); if (t && G.activeWorm) showBanner(t.name + ' · ' + G.activeWorm.name, t.color); } catch (e) { }
    In.left = In.right = In.up = In.down = In.fire = In.firePressed = In.jump = In.flip = false;
    f.tc = G.turnCount; f.tcOwner = ownerOf(G.activeWorm); f.post = sigNow(); f.graceEnd = G.frame + GRACE; f.lastData = Date.now();
  }
  function begin() {
    const f = F;
    hook();
    buildGame();
    UI.paused = false; try { Snd.init(); } catch (e) { }
    UI.show('game'); UI.lastSig = ''; f.C.hideOnline();
    f.msgTimer = setInterval(() => { updateMsg(); updateDbg(); }, 250);
    const raf = () => { if (F === f && !f.finished) { f.frames++; requestAnimationFrame(raf); } }; requestAnimationFrame(raf);
    f.live = true;
  }
  function resync() {   // my copy of the battle is no longer the real one (my turn was skipped while I was away): rebuild it from the log, then play on
    const f = F; if (!f || !f.live || f.finished || f.ended) return;
    f.catching = true; f.rebuild = true; f.seen = 0; f.tail = -1; f.out.length = 0; if (f.wsq) f.wsq.length = 0; f.n = 0; f.myN = 0; f.thr = 0;
    f.snaps = []; f.outs = new Map(); f.sks = new Map(); f.stallSince = 0; f.snapWait = null; f.bits = 0; f.pj = f.pfl = false;
    for (const id in f.rem) f.rem[id] = { q: [], thr: -1, lastN: 0, bits: 0, pulse: 0, pj: false, pfl: false, wait: false };
    try { G.charging = false; G.charge = 0; } catch (e) { }
    buildGame();
  }

  // ---------- FAIR PLAY: on another player's turn my screen shows only MY things (never his ruler, aim line, weapon box, heals, items or energy) ----------
  const ARENA_ENERGY = 70;   // energy bar in the Arena (it was 100)
  const theirTurn = () => !!F && !F.ended && G.mode === 'play' && !!G.activeWorm && ownerOf(G.activeWorm) !== F.me;
  const myRobot = () => G.worms.find(w => ownerOf(w) === F.me && w.state !== 'dead' && w.state !== 'drown') || G.worms.find(w => ownerOf(w) === F.me);
  function fairOn() {
    const hud = UI.hud, meter = UI.meter, render = renderGame;
    window.STAM_FULL = ARENA_ENERGY; window.STAM_THEIRS = theirTurn;
    UI.hud = function () {
      const mine = theirTurn() ? myRobot() : null;
      if (!mine) return hud.apply(this, arguments);
      const a = G.activeWorm, fly = G.flyMode, used = G.potUsed;
      G.activeWorm = mine; G.flyMode = false; G.potUsed = 0;   // only while the buttons are drawn, put back right after
      try { hud.apply(this, arguments); }
      finally { G.activeWorm = a; G.flyMode = fly; G.potUsed = used; }
      $('wbtn').style.opacity = .55; const p = $('bPass'); if (p) p.style.visibility = 'hidden';
    };
    UI.meter = function () {
      if (!theirTurn()) return meter.apply(this, arguments);
      const p = $('pwr'); p.classList.remove('on', 'faint');
      for (const s of ['.last', '.lm', '.lt']) { const el = p.querySelector(s); if (el) el.style.display = 'none'; }
    };
    renderGame = function () {   // his aim line and angle number are only drawn for "not CPU": say CPU for this one picture
      const t = theirTurn() ? curTeam() : null, cpu = t && t.cpu;
      if (t) t.cpu = true;
      try { return render.apply(this, arguments); } finally { if (t) t.cpu = cpu; }
    };
    return () => {
      UI.hud = hud; UI.meter = meter; renderGame = render; delete window.STAM_FULL; delete window.STAM_THEIRS; UI.lastSig = '';
      const p = $('pwr'); if (p) for (const s of ['.last', '.lm', '.lt']) { const el = p.querySelector(s); if (el) el.style.display = 'none'; }
    };
  }

  // ---------- hooks (put back in unhook) ----------
  function hook() {
    _rand = Math.random;
    H = { ug: updateGame, up: usePotion, dt: doTeleport, sp: Snd.play, cp: UI.canPick, tp: UI.togglePause, so: UI.showOver, bPass: $('bPass').onclick, bQuit: $('bQuit').onclick, wbtn: $('wbtn').onclick, fbtn: $('fbtn').onclick, dc: dropCrate };
    H.fair = fairOn();
    updateGame = stepOnline;
    H.st = startTurn; startTurn = function () { if (F && F.outs && F.outs.size) applyOuts(); return H.st.apply(this, arguments); };   // players who left: their robots die at the same turn on every phone
    dropCrate = function () { /* online Arena: no falling item boxes */ };
    Snd.play = function (n, a) { if (F && F.catching) return; const r = Math.random; if (F && r === F.rng) { Math.random = _rand; try { return H.sp.call(this, n, a); } finally { Math.random = r; } } return H.sp.call(this, n, a); };   // sounds must not eat the shared random numbers
    usePotion = function (ti, k) {
      if (!F || !F.live || F.ended || F.replay) return H.up.apply(this, arguments);
      if (!canAct() || ti !== G.activeWorm.team) return false;
      const ok = seeded(() => H.up.call(this, ti, k)); if (ok) push({ k: 'u', f: G.frame, a: ti, b: k }); return ok;
    };
    doTeleport = function (x, y) {
      if (!F || !F.live || F.ended || F.replay) return H.dt.apply(this, arguments);
      if (!canAct()) return false;
      x = Math.round(x); y = Math.round(y);
      const ok = seeded(() => H.dt.call(this, x, y)); if (ok) push({ k: 't', f: G.frame, x, y }); return ok;
    };
    UI.canPick = function () { return H.cp.call(this) && canAct(); };
    UI.togglePause = function (v) { const p = $('pauseScr'); if (!p) return; const on = v === undefined ? p.hidden : !!v; p.hidden = !on; UI.paused = false; };   // the battle never freezes for one player
    UI.showOver = function () { if (!F) return H.so.apply(this, arguments); F.ended = true; F.simOver = true; F.overTimer = setTimeout(() => { const w = G.winner; showResult(w ? { win: sideOf(w.idx) === F.myTeam, draw: false } : { win: false, draw: true }); }, 1600); };
    $('bPass').onclick = () => { if (F && !F.ended && G.mode === 'play' && G.phase === 'aim' && !G.swarm && canAct()) { Snd.play('beep'); G.charging = false; G.charge = 0; if (typeof POW !== 'undefined') POW.pass(curTeam()); endTurnNow(); push({ k: 'x', f: G.frame }); } };
    $('bQuit').onclick = () => askLeave();
    $('wbtn').onclick = e => { if (canAct()) return H.wbtn.call($('wbtn'), e); };
    $('fbtn').onclick = e => { if (canAct()) return H.fbtn.call($('fbtn'), e); };
    const pb = $('powbtn'); if (pb) { H.pow = e => { if (!canAct()) { e.stopImmediatePropagation(); e.preventDefault(); } }; pb.addEventListener('click', H.pow, true); }
  }
  function unhook() {
    if (!H) return;
    try {
      if (H.fair) H.fair();
      if (H.dc) dropCrate = H.dc;
      if (H.st) startTurn = H.st;
      updateGame = H.ug; usePotion = H.up; doTeleport = H.dt; Snd.play = H.sp; UI.canPick = H.cp; UI.togglePause = H.tp; UI.showOver = H.so;
      $('bPass').onclick = H.bPass; $('bQuit').onclick = H.bQuit; $('wbtn').onclick = H.wbtn; $('fbtn').onclick = H.fbtn;
      const pb = $('powbtn'); if (pb && H.pow) pb.removeEventListener('click', H.pow, true);
    } catch (e) { }
    if (_rand) Math.random = _rand;
    H = null;
  }

  // ---------- messages / results ----------
  function overlay(id, html) {
    const old = $(id); if (old) old.remove();
    const d = document.createElement('div'); d.id = id;
    d.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(6,8,18,.72);font-family:var(--body,sans-serif);color:#fff;text-align:center';
    d.innerHTML = '<div style="background:rgba(14,20,38,.96);border:2px solid #ffc15a;border-radius:16px;padding:20px 26px;max-width:min(92vw,420px)">' + html + '</div>';
    document.body.appendChild(d); return d;
  }
  const bigBtn = (txt, fn) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = txt; b.style.margin = '6px'; b.onclick = () => { try { Snd.play('beep'); } catch (e) { } fn(); }; return b; };
  function updateMsg() {
    const f = F; if (!f) return; let el = $('arFightMsg');
    { let ro = $('arFightRej'); if (f.catching && !f.ended) { if (!ro) { ro = document.createElement('div'); ro.id = 'arFightRej'; ro.style.cssText = 'position:fixed;inset:0;z-index:46;display:flex;align-items:center;justify-content:center;background:rgba(6,8,18,.55);font:700 20px var(--body,sans-serif);color:#ffe3b0;pointer-events:none;text-align:center'; document.body.appendChild(ro); } ro.textContent = 'Reconnecting to the fight... ' + Math.max(1, Math.min(99, Math.round(G.frame / Math.max(1, G.frame + Math.max(0, leadFrames())) * 100))) + '%'; } else if (ro) ro.remove(); }
    const show = f.live && !f.ended && !f.catching && ( (f.stallSince && Date.now() - f.stallSince > 700));
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'arFightMsg'; el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:45;background:rgba(10,14,28,.88);border:2px solid #ffc15a;border-radius:99px;padding:6px 18px;font:700 15px var(--body,sans-serif);color:#ffe3b0;pointer-events:none;white-space:nowrap'; document.body.appendChild(el); }
    el.textContent = f.catching ? 'Reconnecting... ' + Math.max(1, Math.min(99, Math.round(G.frame / Math.max(1, G.frame + Math.max(0, leadFrames())) * 100))) + '%' : f.stallWhy === 'sync' ? 'Syncing...' : 'Waiting for ' + ((f.stallOwner && f.names[f.stallOwner]) || 'the other player') + '...';
  }
  // small readout (bottom centre) so a slow fight can be explained: draw = pictures per second of this phone, sim = battle steps per second (60 is full speed),
  // ping = last answer time of the server, wait = longest "Waiting for ..." in the last 10 s
  function updateDbg() {
    const old = $('arFightDbg'); if (old) old.remove(); return;   // the draw / sim / ping / wait readout is switched off (delete this line to show it again)
    const f = F; if (!f || !f.live) return; let el = $('arFightDbg');
    if (!el) { el = document.createElement('div'); el.id = 'arFightDbg'; el.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:44;font:700 11px monospace;color:#9ff;background:rgba(0,0,0,.55);padding:1px 8px;border-radius:6px;pointer-events:none;white-space:nowrap'; document.body.appendChild(el); f.dbgT = Date.now(); f.dbgS = f.steps; f.dbgF = f.frames; }
    const now = Date.now(), dt = (now - f.dbgT) / 1000; if (dt < 1) return;
    f.sim = Math.round((f.steps - f.dbgS) / dt); f.fps = Math.round((f.frames - f.dbgF) / dt); f.dbgT = now; f.dbgS = f.steps; f.dbgF = f.frames;
    if (!f.mxT || now - f.mxT > 10000) { f.mxShow = f.maxStall; f.maxStall = 0; f.mxT = now; }
    el.textContent = 'draw ' + f.fps + '/s  sim ' + f.sim + '/s  ping ' + f.rtt + 'ms  wait ' + f.mxShow + 'ms';
  }
  function showResult(r) {
    const f = F; if (!f || f.resultShown) return; f.resultShown = true; f.ended = true;
    if (!f.report) f.report = r.forfeit ? { forfeit: 1 } : { w: r.draw ? -1 : (r.win ? f.myTeam : (f.members.length === 2 ? 1 - f.myTeam : -1)) };
    flushNow();
    const msg = r.draw ? 'DRAW!' : r.win ? 'VICTORY!' : 'DEFEAT';
    const col = r.draw ? '#fff' : r.win ? '#7dff7a' : '#ff7a6d';
    const o = overlay('arFightEnd', '<h2 style="margin:0 0 8px;font:400 34px var(--disp,sans-serif);color:' + col + '">' + msg + '</h2><p style="margin:6px 0 12px;color:#c9d4ee">' + (r.why || (G.turnCount ? 'The battle lasted ' + G.turnCount + ' turns.' : '')) + '</p>');
    const res = { win: !!r.win, draw: !!r.draw };
    if (f.live && !r.forfeit) o.firstChild.append(bigBtn('Loot cards', () => { o.remove(); lootThenFinish(res); }));   // both fighters flip ONE shared 3x3 board, live
    else o.firstChild.append(bigBtn('Back to Arena', () => finish(res)));
    const m = $('arFightMsg'); if (m) m.remove();
  }
  const ARENA_LOOT = { mi: 1, si: 1, df: 0 };   // how good the Arena loot is (same tables as Adventure map 2, normal difficulty, stage board)
  async function lootThenFinish(res) {
    const f = F; if (!f) return;
    try { if (typeof SharedLoot === 'undefined' && f.C.loadExtra) await f.C.loadExtra('loot_board.js'); } catch (e) { }
    if (typeof SharedLoot === 'undefined' || F !== f) return finish(res);
    try { $('hud').hidden = true; $('touch').hidden = true; } catch (e) { }
    try { await SharedLoot.open({ me: f.C.player.id, boss: false, mi: ARENA_LOOT.mi, si: ARENA_LOOT.si, df: ARENA_LOOT.df, call: (op, x) => f.C.post('board', Object.assign({ op, bid: 'm' + f.id }, x)), fallback: done => done() }); } catch (e) { }
    finish(res);
  }
  function endByServer(over) {
    const f = F; if (!f) return;
    if (!f.live) { try { f.C.toast(over.reason === 'timeout' ? 'The other player could not load the fight.' : over.reason === 'forfeit' && over.by !== f.me ? 'The other player left.' : 'The fight was cancelled.'); } catch (e) { } return finish({ cancelled: true }); }
    if (f.simOver) return;   // the engine already knows who won
    const win = over.winner === f.myTeam, draw = over.winner < 0;
    showResult({ win, draw, why: over.reason === 'forfeit' && over.by !== f.me ? 'The other player left the fight.' : '' });
  }
  function askLeave() {
    const f = F; if (!f || !f.live || f.ended || $('arFightAsk')) return;
    const o = overlay('arFightAsk', '<h2 style="margin:0 0 8px;font:400 26px var(--disp,sans-serif);color:#ffc15a">Leave the fight?</h2><p style="margin:6px 0 12px;color:#c9d4ee">You will be OUT of the fight for good: your robot dies and you cannot come back.</p>');
    o.firstChild.append(bigBtn('Leave', () => { o.remove(); showResult({ win: false, forfeit: true, why: 'You left the fight.' }); }), bigBtn('Stay', () => { o.remove(); }));
    const p = $('pauseScr'); if (p) p.hidden = true;
  }

  function finish(res) {
    const f = F; if (!f || f.finished) return; f.finished = true; f.stop = true;
    clearInterval(f.msgTimer); clearTimeout(f.overTimer);
    try { if (f.ws) { const w = f.ws; f.ws = null; w.close(); } } catch (e) { }
    unhook();
    for (const id of ['arFightMsg', 'arFightEnd', 'arFightAsk', 'arFightDbg', 'arFightRej']) { const e = $(id); if (e) e.remove(); }
    try { if (f.live) { G.mode = 'menu'; G.projs = []; } for (const id of ['over', 'wmenu', 'pauseScr']) { const e = $(id); if (e) e.hidden = true; } UI.paused = false; UI.show('title'); } catch (e) { }
    try { f.C.showOnline(); } catch (e) { }
    if (f.goRes) f.goRes();
    F = null; f.resolve(res || {});
  }

  return { run, active: () => !!F && !F.finished };
})();
