/* extras_server.js - merged online files, same order as before: music_server, goldui_server, pow_server, stamina_server, quests_server, daily_server.
   Keep this order. */


/* ======================================================== */
/* ===== music_server.js ===== */
/* ======================================================== */
/* ============================================================================================================
   BACKGROUND MUSIC   (ONLINE game (runs inside the Online frame; upload to GitHub))
   Your mp3 files live in the APK, folder:  assets/musicbackground/   (exact names, spaces included - copy them in as they are):
     lobby sound track | adventure slection | inside arena selection | map 1..10 adventure | map 1..10 arena
     boss orc stage | boss slime king stage | boss demon dragon stage | boss skeleton king stage | boss kingkong stage | boss minotaur stage
     boss scorpion king stage | boss zeus boss stage | boss cenatur warchief stage | boss lava hound stage | boss werewolf boss stage
     boss death reaper stage | boss golem boss stage
   A file that is not in the folder is simply skipped (silence), it never breaks the game.
   Music follows the sound mute button too, and has its own ON/OFF + volume (saved on the phone).
   Online rules: lobby track in the town (after server + character), Arena room = inside arena selection (also while searching), silent on the VS/loading screen, map N arena in the fight; Adventure room = adventure slection, map N adventure / boss track in the stages.
   ============================================================================================================ */
const Music = (() => {
  const DIR = 'assets/musicbackground/';
  const FILE = {
    lobby: 'lobby sound track', advsel: 'adventure selection', arenasel: 'inside arena selection',
    orc: 'boss orc stage', slime: 'boss slime king stage', dragon: 'boss demon dragon stage', skeleton: 'boss skeleton king stage', kong: 'boss kingkong stage',
    mino: 'boss minotaur stage', scorpion: 'boss scorpion king stage', zeus: 'boss zeus boss stage', centaur: 'boss cenatur warchief stage',
    hound: 'boss lava hound stage', werewolf: 'boss werewolf boss stage', reaper: 'boss death reaper stage', golem: 'boss golem boss stage'
  };
  for (let i = 1; i <= 10; i++) { FILE['adv' + i] = 'map ' + i + ' adventure'; FILE['arena' + i] = 'map ' + i + ' arena'; }

  // which boss track each boss uses (Adventure stage field bossId)
  const BOSS = {
    boss_gutrot: 'orc', boss_slimeking: 'slime', boss_slimeking_bog: 'slime', boss_slimeking_crystal: 'slime',
    boss_frostwyrm: 'dragon', boss_cinderdrake: 'dragon', boss_voiddrake: 'dragon', boss_stormbone: 'skeleton', boss_tombking: 'skeleton',
    boss_kingkong: 'kong', boss_templemino: 'mino', boss_zenithmino: 'mino', boss_scorpionking: 'scorpion', boss_zeus: 'zeus',
    boss_warchief: 'centaur', boss_lavahound: 'hound', boss_werewolf: 'werewolf', boss_deathreaper: 'reaper', boss_golem: 'golem'
  };
  // the 10 arena maps, in this order = "map 1 arena" ... "map 10 arena"  (change the order here if you want a different match-up)
  const ARENA_IDS = ['colosseum', 'frozen', 'jungle', 'lavarift', 'dunes', 'graveyard', 'citadel', 'canyon', 'sakura', 'spire'];

  const st = (k, d) => { try { return store.get(k, d); } catch (e) { return d; } };
  const sv = (k, v) => { try { store.set(k, v); } catch (e) { } };
  let on = st('musicOn', true) !== false, vol = Math.max(0, Math.min(100, +st('musicVol', 60) || 0));
  let el = null, key = null, gest = false, dir = null; const outs = [];
  const target = () => (on && !(typeof Snd !== 'undefined' && Snd && Snd.muted)) ? vol / 100 : 0;

  function tryPlay(a) { try { const p = a.play(); if (p && p.catch) p.catch(() => { a._blocked = true; }); } catch (e) { a._blocked = true; } }
  function play(k) {
    if (k && !FILE[k]) k = null;
    if (k === key) return;
    const old = el; el = null; key = k;
    if (old) outs.push(old);
    if (!k) return;
    const a = new Audio(); a.preload = 'auto'; a.loop = true; a.volume = 0; a._k = k;
    a.onerror = () => { a._bad = true; };   // file not copied into the APK yet: just stay silent
    a.src = DIR + encodeURI(FILE[k] + '.mp3'); el = a; tryPlay(a);
  }
  function tick() {
    if (dir) { try { const t = dir(); if (t !== undefined) play(t); } catch (e) { } }
    const hid = typeof document !== 'undefined' && document.hidden;
    if (el) {
      if (hid) { if (!el.paused) el.pause(); }
      else {
        if (el.paused && !el._bad && (!el._blocked || gest)) { el._blocked = false; tryPlay(el); }
        const tv = target(), d = tv - el.volume; el.volume = Math.max(0, Math.min(1, Math.abs(d) < .02 ? tv : el.volume + d * .35));
      }
    }
    for (let i = outs.length - 1; i >= 0; i--) {   // the old track fades out, then it is released
      const a = outs[i]; a.volume = Math.max(0, a.volume * .55 - .01);
      if (a.volume <= .015 || hid) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { } outs.splice(i, 1); }
    }
  }
  setInterval(tick, 120);
  const unlock = () => { gest = true; if (el && el.paused && !el._bad) { el._blocked = false; tryPlay(el); } };
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => { try { document.addEventListener(ev, unlock, { passive: true }); } catch (e) { } });

  const vis = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
  const bossKey = (M, s) => {   // boss track of a boss stage; a boss without its own mp3 (the robot bosses) uses the track of the map's HEROIC last boss
    let k = BOSS[s && s.bossId];
    if (!k) { try { const L = Adventure.stagesOf(M, 2); k = BOSS[L[L.length - 1].bossId]; } catch (e) { } }
    return k || null;
  };
  const advKey = n => 'adv' + Math.max(1, Math.min(10, n));
  const arenaKey = map => {   // map picture of a fight -> "map N arena"
    let i = map ? ARENA_IDS.indexOf(map.id) : -1;
    if (i < 0 && map && typeof MAPS !== 'undefined') { const j = MAPS.findIndex(m => m.id === map.id); if (j >= 0) i = j % 10; }
    return 'arena' + ((i < 0 ? 0 : i) + 1);
  };
  const gameKey = () => {   // the track of the battle that is running now
    if (G.adv && typeof Adventure !== 'undefined' && Adventure.active) {
      const M = ADV_MAPS[Adventure.mi], s = M && Adventure.stagesOf(M)[Adventure.si];
      if (s && s.boss) return bossKey(M, s) || advKey(Adventure.mi + 1);
      return advKey(Adventure.mi + 1);
    }
    return arenaKey(G.map);
  };

  // volume levels for the little music buttons / settings
  const api = {
    play, vis, gameKey, bossKey, arenaKey, advKey,
    get on() { return on; }, get vol() { return vol; }, get key() { return key; },
    setOn(v) { on = !!v; sv('musicOn', on); }, setVol(v) { vol = Math.max(0, Math.min(100, v | 0)); sv('musicVol', vol); },
    setDirector(f) { dir = f; },
    level() { return !on || vol === 0 ? 'Off' : vol <= 40 ? 'Low' : 'High'; },
    cycle() { const l = this.level(); if (l === 'High') { on = true; vol = 30; } else if (l === 'Low') { on = false; } else { on = true; vol = 70; } sv('musicOn', on); sv('musicVol', vol); return this.level(); }
  };
  return api;
})();

// ---- online (this code runs inside the Online frame): which track plays now ----
let armed = false;   // becomes true when the player reaches the town (after server + character are chosen)
Music.setDirector(() => {
  const root = document.getElementById('onl'), rv = !!root && !root.hidden;
  if (Music.vis('loading')) return null;                                 // a stage / fight is loading: silence
  if (Music.vis('loot')) return null;                                    // flip-card selection after a cleared stage: silence
  if (rv && root.querySelector('.ar')) return root.querySelector('.vsrow') ? null : 'arenasel';   // Arena room + "searching for an opponent" keep playing; the VS screen (opponent found, loading) is silent
  if (rv && root.querySelector('.av')) return 'advsel';                  // Adventure room (also after every cleared stage)
  if (rv && root.querySelector('.stage')) { armed = true; return 'lobby'; }   // the town
  if (rv) { armed = false; return null; }                                // welcome / server list / character select: no music yet
  if (G.mode === 'play') return Music.gameKey();                         // battle: Adventure map / boss track, Arena map track
  if (G.mode === 'over') return undefined;                               // result: keep what is playing until the room comes back
  return armed ? 'lobby' : null;                                         // Profile / Shop / Armory / Adventure map list opened from the town
});
console.log('music_server.js loaded - background music (assets/musicbackground/)');
;


/* ======================================================== */
/* ===== goldui_server.js ===== */
/* ======================================================== */
/* ONLINE VERSION of goldui.js - upload this file to GitHub (online game only).
   The offline app keeps using goldui.js. Edit the two files separately on purpose. */
/* ===== GOLD UI: Shop + Profile (inventory) get the gold / navy tech-frame look (chamfered gold borders, navy panels, framed buttons) =====
   All the pictures are in assets/ui/ (frame_panel, frame_btn, frame_btn_dim, frame_btn_on, frame_slot, frame_slot_can, frame_slot_sel).
   You can redraw those PNGs any time and the look changes; no code change needed.
   To use the same look on other screens, add their ids next to #shop / #profile in the selectors below. */
(function () {
  const css = document.createElement('style'); css.textContent = `
:root{--gold:#ffc23a;--gold2:#ffe08a;--navy1:#26385f;--navy2:#141f3d;--navy3:#0a1022}
/* ---------- big panels (Shop, Profile, robot select) ---------- */
#shop .panel,#profile .panel{position:relative;border:0;border-radius:0;
  background:radial-gradient(ellipse at 50% 38%,#243a63 0%,#142140 52%,#0a1124 100%);
  clip-path:polygon(0 10.4px,10.4px 0,calc(100% - 10.4px) 0,100% 10.4px,100% calc(100% - 10.4px),calc(100% - 10.4px) 100%,10.4px 100%,0 calc(100% - 10.4px));
  box-shadow:none}
#shop .panel::after,#profile .panel::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:6;
  border:24px solid transparent;border-image:url(assets/ui/frame_panel.png) 90 / 24px stretch}
#shop .panel,#profile .panel{filter:none}
.pf-top h2{color:var(--gold2);letter-spacing:2px;text-shadow:0 0 12px rgba(255,170,40,.55),0 2px 0 rgba(0,0,0,.6)}

/* ---------- buttons ---------- */
#shop .btn,#profile .btn{color:#fff4d0;text-shadow:0 1px 2px rgba(0,0,0,.8);background:none;border:8px solid transparent;border-radius:0;box-shadow:none;
  border-image:url(assets/ui/frame_btn.png) 36 fill / 8px stretch;padding:4px 18px;transition:filter .12s}
#shop .btn.alt,#profile .btn.alt{color:#e9dcc2;border-image:url(assets/ui/frame_btn_dim.png) 36 fill / 8px stretch}
#shop .btn.sm,#profile .btn.sm,#profile .btn.alt.sm{padding:1px 12px;font-size:13px;border-width:7px;border-image-width:7px;box-shadow:none}
#shop .pf-top .btn,#profile .pf-top .btn{padding:2px 16px;font-size:14px}
#shop .btn:hover,#profile .btn:hover{filter:brightness(1.18)}
#shop .btn:active,#profile .btn:active{transform:translateY(2px);box-shadow:none}
#shop .btn[disabled],#profile .btn[disabled]{opacity:.45;filter:grayscale(.6);cursor:not-allowed}
/* upgrade / buy-style action buttons: gold fill, dark text */
#profile .pf-up .btn.up,#shop .btn:not(.alt):not(.sm){color:#2a1500;text-shadow:0 1px 0 rgba(255,240,170,.55);
  background:none;border-image:url(assets/ui/frame_btn_on.png) 36 fill / 8px stretch;box-shadow:none}
#profile .pf-up .btn.up{width:100%;border-width:8px}
#profile .pf-up .buy .btn{padding:1px 9px;font-size:12px;border-width:6px;border-image-width:6px}

/* ---------- tabs ---------- */
.pf-tab,.pf-itab{color:#e9dcc2;background:none;border:6px solid transparent;border-radius:0;
  border-image:url(assets/ui/frame_btn_dim.png) 36 fill / 6px stretch;padding:1px 9px}
#profile .pf-tab,#shop .pf-tab{padding:0 8px;font-size:11px}
.pf-itab{padding:2px 8px;font-size:13px}
.pf-tab.on,.pf-itab.on{color:#2a1500;border-color:transparent;background:none;text-shadow:0 1px 0 rgba(255,240,170,.5);
  border-image:url(assets/ui/frame_btn_on.png) 36 fill / 6px stretch}
.pf-tab:hover:not(.on),.pf-itab:hover:not(.on){filter:brightness(1.2)}

/* ---------- inventory cells, equipment slots, portrait, shop cells (frame is an overlay so layout does not change) ---------- */
.pf-cell,.pf-slot,.pf-port,.cs-card,.stb{position:relative}
.pf-cell,.pf-slot,.pf-port,.cs-card,.stb{border:2px solid transparent !important;border-radius:3px;
  background:linear-gradient(180deg,rgba(38,56,95,.75),rgba(10,16,34,.9)) !important;box-shadow:none}
.pf-cell::after,.pf-slot::after,.pf-port::after,.cs-card::after,.stb::after{content:"";position:absolute;inset:-2px;pointer-events:none;z-index:4;
  border:9px solid transparent;border-image:url(assets/ui/frame_slot.png) 42 / 9px stretch}
.pf-slot>small{color:#d9b46a;z-index:5}
.pf-slot.can::after{border-image-source:url(assets/ui/frame_slot_can.png)}
.pf-slot.can{background:linear-gradient(180deg,rgba(120,80,20,.55),rgba(24,18,12,.92)) !important}
.pf-slot.sel::after,.pf-cell.sel::after,.cs-card.on::after,.stb.on::after{border-image-source:url(assets/ui/frame_slot_sel.png)}
.pf-cell.sel,.pf-slot.sel,.cs-card.on{background:linear-gradient(180deg,rgba(140,98,24,.6),rgba(26,20,12,.92)) !important}
.pf-cell.sel,.pf-slot.sel{box-shadow:0 0 10px rgba(255,190,60,.5)}
.pf-cell.off{background:rgba(255,255,255,.02) !important}
.pf-cell.off::after{opacity:.35}
.pf-slot.drop{box-shadow:0 0 0 2px rgba(95,231,255,.35),0 0 14px rgba(95,231,255,.8)}
.pf-slot.drop::after{border-image-source:url(assets/ui/frame_slot_sel.png)}
.pf-port{background:radial-gradient(circle at 50% 45%,rgba(255,176,60,.22),rgba(14,22,44,.92) 72%) !important}
/* item tiles inside the cells keep their rarity colour, on a navy tile */
.pf-it{border-radius:5px;background:linear-gradient(180deg,#1c2b50,#0b1226)}
/* item tile + its badges (+12, count, level) must sit ABOVE the gold frame overlay, never behind it */
.pf-it{position:relative;z-index:6}
.pf-it .lv{z-index:7;background:#0b1226;border:1px solid var(--gold);color:#fff0a8;text-shadow:0 1px 2px #000;box-shadow:0 0 0 1px #0b1226,0 2px 4px rgba(0,0,0,.7);font-weight:800}
.pf-it em{z-index:7;background:linear-gradient(#ffd45a,#ff9a1a);color:#2a1500;box-shadow:0 0 0 1px #0b1226}
.pf-it .cnt,.pf-cell .cnt{z-index:7;background:#0b1226;border-color:var(--gold);color:var(--gold2);box-shadow:0 0 0 1px #0b1226}
/* equipment slots have their name at the top, so the +12 badge sits at the bottom-left of the slot instead of on top of the name */
#profile .pf-slot .pf-it .lv{top:auto;bottom:-4px;left:-3px}
#profile .pf-slot .pf-it{overflow:visible}
.pr{color:var(--gold2)}

/* ---------- shop cells: keep the price row fully visible (it was being covered by the item tile on short phone screens) ---------- */
#shop .pf-cell.sp{padding:3px 3px 2px;overflow:visible}
#shop .pf-cell.sp .pf-it{flex:1 1 0;min-height:0;overflow:hidden;padding:2px 2px 1px}
#shop .pf-cell.sp .pf-it i{display:block;font-size:9px;margin-top:0;line-height:1.1}
#shop .pf-cell.sp .pf-it b{font-size:11px;line-height:1.1}
#shop .pf-cell.sp .pf-it img{width:clamp(24px,8.5vh,42px);height:clamp(24px,8.5vh,42px);margin:0 auto}
#shop .pf-cell.sp .pr{position:relative;z-index:8;flex:0 0 auto;margin:0;padding:2px 0 3px;line-height:1.1;font-size:12px;border-top:1px solid rgba(255,194,58,.3)}
#shop .pf-cell.sp .pr img{width:14px;height:14px}

/* ---------- detail / upgrade / totals boxes ---------- */
.pf-det,.pf-up,.pf-tot{position:relative;border:0 !important;border-radius:0;
  background:linear-gradient(180deg,rgba(38,56,95,.7),rgba(10,16,34,.92));
  clip-path:polygon(0 7px,7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px))}
.pf-det::after,.pf-up::after,.pf-tot::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:4;
  border:16px solid transparent;border-image:url(assets/ui/frame_panel.png) 90 / 16px stretch}
.pf-det{padding:9px 12px !important}.pf-up{padding:8px 11px}.pf-tot{padding:7px 10px}
.pf-det h3{color:var(--gold2)}
.pf-up .pips i.on{background:linear-gradient(#ffe27a,#ff9a1a);box-shadow:0 0 5px rgba(255,170,40,.8)}
.pf-uh b{color:var(--gold2)}.pf-uh span{color:var(--gold)}
.pf-xpbar i{background:linear-gradient(90deg,#ff9a1a,#ffe27a)}
.pf-xpbar{border:1px solid rgba(255,194,58,.4)}
.pf-foot{border-top:1px solid rgba(255,194,58,.35)}
.chipbal{border-color:rgba(255,194,58,.8);background:linear-gradient(#1c2b50,#0b1226)}
/* seg / misc */
.cs-bar .btn{min-width:110px}

/* ---------- FORGE screen: forging-shop picture behind, gold frame (same frame_panel / frame_btn pictures as Shop + Profile) ---------- */
#forge{background:url(assets/forge/forge_bg.png) center/cover no-repeat #0a0a1e}
#forge .fg{position:relative;--s:clamp(28px,8.8vh,54px);padding:16px 24px 16px;border:0;border-radius:0;
  background:linear-gradient(180deg,rgba(16,20,48,.30),rgba(6,8,24,.40));box-shadow:none;
  clip-path:polygon(0 10.4px,10.4px 0,calc(100% - 10.4px) 0,100% 10.4px,100% calc(100% - 10.4px),calc(100% - 10.4px) 100%,10.4px 100%,0 calc(100% - 10.4px))}
#forge .fg::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:6;border:22px solid transparent;border-image:url(assets/ui/frame_panel.png) 90 / 22px stretch}
#forge .fg-top h2{color:var(--gold2);letter-spacing:2px;text-shadow:0 0 12px rgba(255,170,40,.55),0 2px 0 rgba(0,0,0,.6)}
#forge .fg-pan,#forge .fg-info{position:relative;border:0;border-radius:0;background:linear-gradient(180deg,rgba(30,46,82,.62),rgba(6,9,26,.78));
  clip-path:polygon(0 7px,7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px))}
#forge .fg-pan{padding:9px 12px 8px}#forge .fg-info{padding:7px 12px}
#forge .fg-pan::after,#forge .fg-info::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:4;border:12px solid transparent;border-image:url(assets/ui/frame_panel.png) 90 / 12px stretch}
#forge .fg-ph b,#forge .fg-pan b{color:var(--gold2)}
#forge .fg-top .btn{color:#fff4d0;text-shadow:0 1px 2px rgba(0,0,0,.8);background:none;border:8px solid transparent;border-radius:0;box-shadow:none;
  border-image:url(assets/ui/frame_btn.png) 36 fill / 8px stretch;padding:2px 16px;transition:filter .12s}
#forge .fg-top .btn:active{transform:translateY(2px);box-shadow:none}
#forge .fg-go{border:0;color:#2a1500;text-shadow:0 1px 0 rgba(255,240,170,.55);background:linear-gradient(#ffe27a,#ff9a1a);box-shadow:0 4px 0 #8a4a00,0 0 22px rgba(255,150,30,.45)}
#forge .fg-go[disabled]{color:#cdbf9a;background:linear-gradient(#5d5a6e,#3a3850);box-shadow:0 4px 0 #1e1d2c}
#forge .fg-slot,#forge .fg-cell{border-color:rgba(255,194,58,.55)}
#forge .fg-slot.big{border-color:#ffc23a;box-shadow:inset 0 0 22px rgba(255,170,40,.3),0 0 22px rgba(255,150,30,.45),0 0 0 3px rgba(8,8,26,.85)}
#forge .fg-cell.sel{box-shadow:0 0 0 2px #ffc23a,0 0 12px rgba(255,170,40,.85)}

/* ---------- SHOP + PROFILE: plain dark wood floor + dark wood borders (assets/online/ui/wood_dark_tile.png, frame_wood_dark.png); cells / slots / portrait = brown wood (wood_tile.png) ---------- */
#shop,#profile{background:url(assets/online/ui/wood_dark_tile.png) 0 0/256px 256px repeat #140c08}
#shop .panel.shop,#profile .panel.pf{border-radius:12px;clip-path:none;background:linear-gradient(rgba(10,6,4,.35),rgba(10,6,4,.5)),url(assets/online/ui/wood_dark_tile.png) 0 0/256px 256px repeat;
  box-shadow:0 8px 30px rgba(0,0,0,.65)}
#shop .panel.shop::after,#profile .panel.pf::after{border-image:url(assets/online/ui/frame_wood_dark.png) 30 / 22px stretch}
#shop .pf-det,#shop .pf-up,#shop .pf-tot,#profile .pf-det,#profile .pf-up,#profile .pf-tot{border-radius:8px;clip-path:none;background:linear-gradient(rgba(8,5,3,.55),rgba(8,5,3,.72)),url(assets/online/ui/wood_dark_tile.png) 0 0/256px 256px repeat}
#shop .pf-det::after,#shop .pf-up::after,#shop .pf-tot::after,#profile .pf-det::after,#profile .pf-up::after,#profile .pf-tot::after{border-image:url(assets/online/ui/frame_wood_dark.png) 30 / 12px stretch}
/* brown wood behind every item cell, equipment slot and the character (no more light blue) */
#shop .pf-cell,#shop .pf-slot,#profile .pf-cell,#profile .pf-slot,#profile .pf-port{
  background:linear-gradient(rgba(22,11,5,.10),rgba(22,11,5,.34)),url(assets/online/ui/wood_tile.png) 0 0/170px 170px repeat !important}
#profile .pf-port{background:radial-gradient(circle at 50% 42%,rgba(255,214,140,.28),rgba(22,11,5,.0) 70%),linear-gradient(rgba(22,11,5,.05),rgba(22,11,5,.30)),url(assets/online/ui/wood_tile.png) 0 0/170px 170px repeat !important}
#shop .pf-cell.sel,#profile .pf-cell.sel,#profile .pf-slot.sel{background:linear-gradient(rgba(255,196,70,.34),rgba(255,150,30,.14)),url(assets/online/ui/wood_tile.png) 0 0/170px 170px repeat !important}
#profile .pf-slot.can{background:linear-gradient(rgba(255,196,70,.26),rgba(255,150,30,.10)),url(assets/online/ui/wood_tile.png) 0 0/170px 170px repeat !important}
#shop .pf-cell.off,#profile .pf-cell.off{background:linear-gradient(rgba(10,5,2,.62),rgba(10,5,2,.62)),url(assets/online/ui/wood_tile.png) 0 0/170px 170px repeat !important}
#shop .pf-it,#profile .pf-it{background:rgba(24,12,6,.30)}
#shop .pf-it b,#profile .pf-it b{text-shadow:0 1px 2px #000,0 0 4px rgba(0,0,0,.7)}
#profile .pf-slot>small{color:#fff0c8;text-shadow:0 1px 2px #000}
#shop .pf-it .lv,#profile .pf-it .lv,#shop .pf-it .cnt,#profile .pf-it .cnt,#profile .pf-cell .cnt{background:#1b0f08}

/* ---------- PROFILE layout: stats one per line, inventory wide like the Shop, item details in a popup ---------- */
#profile .pf-main{grid-template-columns:auto minmax(0,1fr)}
#profile .pf-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#profile .pf-tabs::-webkit-scrollbar{display:none}
#profile .pf-tab{flex:0 0 auto;white-space:nowrap}
#profile .pf-cells{grid-template-columns:repeat(auto-fill,minmax(clamp(92px,13vw,120px),1fr));grid-auto-rows:clamp(100px,29vh,124px);gap:8px;overflow-y:auto;overflow-x:hidden}
#profile .pf-cell .pf-it img{width:clamp(38px,11.5vh,56px);height:clamp(38px,11.5vh,56px)}
#profile .pf-cell .pf-it b{font-size:11px}
.pf-list{display:flex;flex-direction:column;margin:2px 0 6px}
.pf-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:3px 2px;border-bottom:1px solid rgba(255,214,140,.16);font-size:13px;color:#ead9b8}
.pf-row:last-child{border-bottom:0}
.pf-row b{color:#fff;font-weight:800;text-align:right}
.pf-row em{font-style:normal;font-size:10px;color:#b89c6e;margin-left:4px}
#profile .pf-tot small{color:#e0b860}
.pf-pop{position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.62);padding:10px;box-sizing:border-box;animation:pfpop .15s ease-out both}
@keyframes pfpop{from{opacity:0}to{opacity:1}}
.pf-popc{position:relative;width:min(88%,470px);max-height:100%;overflow-y:auto;box-sizing:border-box;border-radius:10px;
  background:linear-gradient(rgba(8,5,3,.5),rgba(8,5,3,.7)),url(assets/online/ui/wood_dark_tile.png) 0 0/256px 256px repeat;border:14px solid transparent;border-image:url(assets/online/ui/frame_wood_dark.png) 30 / 14px stretch;box-shadow:0 10px 40px rgba(0,0,0,.8)}
.pf-popc .pf-det{background:none !important;margin:0;padding:4px 8px 6px;clip-path:none}
.pf-popc .pf-det::after{display:none}
.pf-popc .pf-det .big{width:76px !important;height:76px !important}
.pf-popc .pf-det h3{font-size:18px !important}
.pf-popc .pf-det .st{font-size:15px !important}
.pf-popc .pf-det .dim{font-size:13px !important}
.pf-x{position:absolute;top:-8px;right:-8px;z-index:3;width:30px;height:30px;border-radius:50%;border:2px solid #ffc23a;background:#2a160a;color:#ffe08a;font:800 14px/1 var(--body);cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.7)}
/* PROFILE: no navy frame art around slots / cells / character box - the dark wood fills right to a thin gold edge */
#profile .pf-cell::after,#profile .pf-slot::after,#profile .pf-port::after{inset:0;border:2px solid #c98f2e !important;border-image:none !important;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 8px rgba(0,0,0,.55);opacity:1}
#profile .pf-cell,#profile .pf-slot,#profile .pf-port{border-radius:4px}
#profile .pf-slot.can::after{border-color:#ffc23a !important}
#profile .pf-slot.sel::after,#profile .pf-cell.sel::after{border-color:#ffe27a !important;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),0 0 8px rgba(255,200,70,.7)}
#profile .pf-slot.drop::after{border-color:#5fe7ff !important;box-shadow:0 0 10px rgba(95,231,255,.8)}
#profile .pf-cell.off::after{opacity:.4}
#profile .pf-it{background:none}
/* SHOP: same as Profile - no navy frame art around the item cells, dark wood fills right to a thin gold edge */
#shop .pf-cell::after{inset:0;border:2px solid #c98f2e !important;border-image:none !important;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 8px rgba(0,0,0,.55);opacity:1}
#shop .pf-cell{border-radius:4px}
#shop .pf-cell.sel::after{border-color:#ffe27a !important;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),0 0 8px rgba(255,200,70,.7)}
#shop .pf-cell.off::after{opacity:.4}
#shop .pf-it{background:none}
/* MYTHICAL items: the mythical background everywhere (Profile slots + inventory, Shop, Forge, character sheet) */
#profile .pf-it.myth,#shop .pf-it.myth,.pf-it.myth,#forge .fg-cell.myth,.fg-cell.myth,#onl .cslot.myth{background:url(assets/ui/mythical_background.png) center/cover !important}
`; document.head.appendChild(css);
})();
console.log('goldui.js loaded - gold/navy frames for Shop + Profile');
;


/* ======================================================== */
/* ===== pow_server.js ===== */
/* ======================================================== */
/* ONLINE VERSION of pow.js - upload this file to GitHub (online game only).
   The offline app keeps using pow.js. Edit the two files separately on purpose. */
// ============================================================================================================
//  POW  (like DDTank)
//   - A POW meter (assets/pow/pow_btn_empty.png + pow_btn_full.png) sits above the FIRE button.
//   - Every turn the player uses (shot or Fly) it fills a little. Every time one of the player's robots is hit it fills faster, depending on the damage taken.
//   - When it is 100% the button pulses and glows. Tap it: the robot gets the POW icon on top of its head + a flaming aura (tap again to cancel).
//   - Then FIRE: the camera zooms in on the robot, the screen darkens, focus lines + "POW!" play, and the shot leaves with +50% damage (1000 -> 1500)
//     and a power aura around the projectile (assets/pow/pow_aura.png). The meter goes back to 0.
//   Also in this file:  Fly now ENDS the turn when the robot lands,  and the countdown after a shot is gone (RETREAT_TIME = 0 in core.js, number hidden here).
//   Works for the player's teams in Adventure and in normal matches. Enemies / bosses / CPU never use POW.
//   world.js hurt() calls POW.mod (the +50%) and POW.onHit (the meter filling).
// ============================================================================================================
const POW = (function () {
  'use strict';
  // ---------- TUNE HERE ----------
  const PW_FULL = 100;            // meter size
  const PW_PER_TURN = 10;         // % gained every time the player uses a turn (a shot, or a Fly)
  const PW_PASS = 20;             // % gained when the player clicks PASS (more than a shot, because the turn is spent without attacking)
  const PW_HIT_K = 1.6;           // % gained per 1% of the robot's max health lost (a hit for 10% of max health = +16%)
  const PW_HIT_MIN = 3, PW_HIT_MAX = 30;   // a hit always gives at least 3% and at most 30%
  const PW_MYTH_SHOT = 0.6;       // Mythical weapon + POW: each of the 3 projectiles deals 60% of the normal (no-POW) hit
  const PW_DMG_MUL = 1.5;         // +50% damage on the POW shot (applied to the FINAL damage, after crit and defense)
  const PW_ADVENTURE_ONLY = false;   // true = POW only exists in Adventure
  const PW_CINE = 56;             // frames of the camera focus before the POW shot leaves (60 = 1 second)
  const PW_ZOOM = 1.6;            // how much the camera zooms in on the robot during that focus
  // -------------------------------
  const IMG = { aura: 'pow/pow_aura.png', icon: 'pow/pow_icon.png' };
  for (const k in IMG) { try { loadImage(IMG[k]).catch(() => { }); } catch (e) { } }
  // release burst sheet: 8 frames, 4 columns, 256x256 (registered like the other effect sheets, core.js preloads it)
  const BURST = { file: 'pow/pow_burst.png', frames: 8, cols: 4, fw: 256, fh: 256, fps: 22, loop: false };
  if (typeof DIVINE_FX !== 'undefined') DIVINE_FX.pow_burst = BURST;
  if (typeof Assets !== 'undefined' && Assets.fx) Assets.fx.pow_burst = BURST;
  if (typeof ADDITIVE !== 'undefined') ADDITIVE.pow_burst = 1;
  try { loadImage(BURST.file).catch(() => { }); } catch (e) { }

  const ease = u => u * u * (3 - 2 * u), eo = u => 1 - (1 - u) * (1 - u);
  // Online (Arena / co-op Adventure): the POW button must show MY team's meter all the time, not whichever human team is playing right now.
  // arena_fight.js / coop_server.js register window.POW_MY_TEAM = () => my engine team index (or -1 when no online fight is running).
  const myOnlineTeam = () => { try { const f = window.POW_MY_TEAM, i = f ? f() : -1, t = i >= 0 && G.teams ? G.teams[i] : null; return t && !t.cpu ? t : null; } catch (e) { return null; } };
  const humanTeam = () => { const m = myOnlineTeam(); if (m) return m; const c = curTeam(); if (c && !c.cpu) return c; return (G.teams || []).find(t => !t.cpu) || null; };
  const on = () => G.mode === 'play' && (!PW_ADVENTURE_ONLY || G.adv);
  const val = t => Math.max(0, Math.min(PW_FULL, (t && t.pow) || 0));
  const isFull = t => val(t) >= PW_FULL;

  function gain(t, amt) {
    if (!t || t.cpu || !on()) return;
    const was = val(t); t.pow = Math.min(PW_FULL, was + amt);
    if (t.pow >= PW_FULL && was < PW_FULL) {
      const w = G.activeWorm && G.activeWorm.team === t.idx ? G.activeWorm : G.worms.find(x => x.team === t.idx && x.state !== 'dead' && x.state !== 'drown');
      if (w) addPop(w.x, w.y - 118 * (w.sc || 1), 'POW READY!', '#ffd24a', 24);
      Snd.play('powready');
    }
  }

  // ---------- damage hooks (called from world.js hurt) ----------
  function mod(w, dmg, opt) {
    if (!G.powShot || (opt && opt.fall)) return dmg;
    const at = G.activeWorm; if (!at || at.team !== G.powTeam || allies(w, at)) return dmg;   // only the shooter's team deals the bonus, only to the other side
    const _wd = G.teams[at.team] && WEAPONS[G.teams[at.team].sel];
    const out = Math.max(1, Math.round(dmg * (_wd && _wd.mythic ? PW_MYTH_SHOT : PW_DMG_MUL)));   // Mythical weapon: each of the 3 POW shots = 60% of the normal hit (3 x 60% = 180%); all other weapons +50%
    if (w._powPop == null || G.frame - w._powPop > 30) { w._powPop = G.frame; addPop(w.x, w.y - 82 * (w.sc || 1) - 26, 'POW +' + Math.round((PW_DMG_MUL - 1) * 100) + '%', '#ff7a1a', 16); }
    return out;
  }
  function onHit(w, dmg, opt) {
    if (opt && opt.fall) return; const t = G.teams[w.team]; if (!t || t.cpu || !on() || dmg <= 0) return;
    gain(t, Math.max(PW_HIT_MIN, Math.min(PW_HIT_MAX, dmg / (w.maxHp || 100) * 100 * PW_HIT_K)));
  }

  // ---------- sounds ----------
  const _sp = Snd.play.bind(Snd);
  Snd.play = function (n, a) {
    if (n === 'powready') { if (!this.ctx || this.muted) return; [523, 784, 1047, 1568].forEach((f, i) => this.tone('triangle', f, f * 1.02, .22, .2, i * .07)); this.tone('sine', 262, 1047, .4, .12); return; }
    if (n === 'powon') { if (!this.ctx || this.muted) return; this.tone('sawtooth', 220, 880, .25, .16); this.tone('sine', 660, 1320, .3, .14, .05); return; }
    if (n === 'powcharge') { if (!this.ctx || this.muted) return; this.tone('sawtooth', 90, 700, .9, .2); this.tone('sine', 180, 1400, .9, .12); this.noise(.9, .16, 'bandpass', 400, 3200); return; }
    if (n === 'powgo') { if (!this.ctx || this.muted) return; this.noise(.5, .5, 'lowpass', 3000, 120); this.tone('sine', 140, 40, .5, .5); this.tone('square', 900, 200, .25, .18); return; }
    return _sp(n, a);
  };

  // ---------- HUD button ----------
  const css = document.createElement('style'); css.textContent = `
#powbtn{position:absolute;pointer-events:auto;touch-action:none;width:60px;height:60px;padding:0;border:0;background:none;cursor:pointer;
  right:calc(max(14px,env(safe-area-inset-right,0px)) + 16px);bottom:calc(138px + env(safe-area-inset-bottom,0px));-webkit-tap-highlight-color:transparent}
@media (orientation:landscape) and (max-height:520px){#powbtn{bottom:calc(122px + env(safe-area-inset-bottom,0px))}}
#powbtn[hidden]{display:none}
#powbtn .pw{position:absolute;inset:0;transform-origin:50% 55%}
#powbtn img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none}
#powbtn .f{clip-path:inset(calc(100% - var(--p,0%)) 0 0 0);transition:clip-path .35s ease-out}
#powbtn small{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);font:800 11px var(--body,system-ui);letter-spacing:1px;color:#ffe08a;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:nowrap;pointer-events:none}
#powbtn.dis{opacity:.5}
#powbtn.bump .pw{animation:pwbump .35s ease-out}
@keyframes pwbump{0%{transform:scale(1)}40%{transform:scale(1.16)}100%{transform:scale(1)}}
#powbtn.rdy .pw{animation:pwpulse .55s ease-in-out infinite alternate}
@keyframes pwpulse{from{transform:scale(1);filter:drop-shadow(0 0 4px #ffb02e)}to{transform:scale(1.14);filter:drop-shadow(0 0 16px #ffd24a) brightness(1.15)}}
#powbtn.rdy::before,#powbtn.armed::before{content:"";position:absolute;inset:-9px;border-radius:50%;pointer-events:none;
  background:conic-gradient(from 0deg,rgba(255,210,70,0) 0deg,rgba(255,210,70,.95) 70deg,rgba(255,210,70,0) 140deg,rgba(255,120,30,0) 200deg,rgba(255,150,40,.8) 270deg,rgba(255,150,40,0) 340deg);
  -webkit-mask:radial-gradient(circle,transparent 58%,#000 60%,#000 70%,transparent 72%);mask:radial-gradient(circle,transparent 58%,#000 60%,#000 70%,transparent 72%);animation:pwspin .9s linear infinite}
@keyframes pwspin{to{transform:rotate(360deg)}}
#powbtn.armed .pw{animation:pwarm .3s ease-in-out infinite alternate}
@keyframes pwarm{from{transform:scale(1.06);filter:drop-shadow(0 0 10px #ff7a1a) brightness(1.1)}to{transform:scale(1.2);filter:drop-shadow(0 0 22px #ffd24a) brightness(1.3)}}
#powbtn.armed small{color:#fff;font-size:12px}
@media (prefers-reduced-motion:reduce){#powbtn .pw,#powbtn::before{animation:none!important}}
`; document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'powbtn'; btn.type = 'button'; btn.hidden = true; btn.setAttribute('aria-label', 'POW');
  btn.innerHTML = '<div class="pw"><img class="e" src="assets/pow/pow_btn_empty.png" alt="" draggable="false"><img class="f" src="assets/pow/pow_btn_full.png" alt="" draggable="false"></div><small>0%</small>';
  document.getElementById('hud').appendChild(btn);
  const lab = btn.querySelector('small'); let lastV = -1;

  const canArm = () => { const t = curTeam(); return on() && !!t && !t.cpu && !G.swarm && G.phase === 'aim' && !G.charging && !G.flyMode && !UI.paused && isFull(t) && G.activeWorm && G.activeWorm.state === 'ground' && G.activeWorm.frozen <= 0 && !G.powCine; };
  function click(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); } Snd.init();
    if (G.powCine) return;
    if (G.powArmed) { G.powArmed = false; Snd.play('beep'); return; }   // tap again = cancel
    if (canArm()) { G.powArmed = true; Snd.play('powon'); const w = G.activeWorm; addFx('pow_burst', w.x, w.y - 45 * (w.sc || 1), .55 * (w.sc || 1)); } else Snd.play('dud');
  }
  btn.addEventListener('pointerdown', e => { e.stopPropagation(); });
  btn.addEventListener('click', click);
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && (G.mode === 'play')) click(); });

  function hud() {
    const t = on() ? humanTeam() : null; btn.hidden = !t;
    if (!t) return;
    const v = val(t), pct = Math.floor(v);
    if (G.flyMode && G.powArmed) G.powArmed = false;   // Fly selected: POW only works with a shot
    if (v > lastV && lastV >= 0) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    lastV = v;
    btn.style.setProperty('--p', pct + '%');
    const full = v >= PW_FULL, mine = curTeam() === t && !t.cpu, armed = !!G.powArmed && mine;
    btn.classList.toggle('rdy', full && !armed); btn.classList.toggle('armed', armed);
    btn.classList.toggle('dis', !mine || G.phase !== 'aim' && !G.powCine);
    lab.textContent = armed ? 'POW ON' : full ? 'READY!' : pct + '%';
  }

  // ---------- turn flow ----------
  let _sf, _lf, _st, _ug, _rg, _dw, _dp, _spn;
  // new turn: everything POW related is cleared (the meter itself stays)
  _st = startTurn; startTurn = function () { G.powArmed = false; G.powShot = false; G.powTeam = -1; G.powCine = null; G.flyEnd = false; return _st.apply(this, arguments); };

  // a shot: with POW armed + full meter it goes through the camera focus first
  _sf = startFire;
  startFire = function (power) {
    if (G.powCine) return;
    const w = G.activeWorm, t = curTeam();
    if (!w || !t || t.cpu || !canFire()) return _sf.apply(this, arguments);
    const wd = curWeapon();
    if (G.powArmed && isFull(t) && on() && !wd.heal && wd.type !== 'teleport' && ammoOf(t, wd) > 0) { beginCine(power, t, w); return; }
    const ph = G.phase; _sf.apply(this, arguments);
    if (ph === 'aim' && G.phase !== 'aim') gain(t, PW_PER_TURN);   // the shot really left: a little POW
  };
  function beginCine(power, t, w) {
    G.powCine = { t: 0, power, w, team: t.idx, mul0: G.cam.mul };
    G.phase = 'powcine'; G.charging = false; G.charge = 0; G.cam.free = false; G.angT = 0;
    Snd.play('mp3_powering_up');   // your powering up.mp3 (the old synth 'powcharge' plays only if the file is not loaded yet)
  }
  function endCine(fired) { G.powCine = null; }
  function release() {
    const C = G.powCine, t = G.teams[C.team], w = C.w; G.powCine = null; G.phase = 'aim';
    G.powShot = true; G.powTeam = C.team;
    _sf.call(null, C.power);
    if (G.phase === 'aim') { G.powShot = false; G.powTeam = -1; G.cam.mul = C.mul0; return; }   // could not shoot after all: nothing is spent, the player can try again
    t.pow = 0; G.powArmed = false; G.powFlash = 1; G.powZoom = { from: G.cam.mul, to: C.mul0, t: 0 };
    let mx = w.x, my = w.y - 50 * (w.sc || 1); try { [mx, my] = muzzleWorld(w, curWeapon()); } catch (e) { }
    addFx('pow_burst', mx, my, 1.0 * (w.sc || 1)); Snd.play('powgo'); shake(9);
    addPop(w.x, w.y - 118 * (w.sc || 1), 'POW SHOT!', '#ff9a2a', 26);
  }

  // Fly: using it uses the turn. The robot flies, and the turn ends the moment it lands.
  _lf = launchFly;
  launchFly = function (w, power) {
    const t = curTeam(); _lf.apply(this, arguments);
    if (w.state === 'air') { gain(t, PW_PER_TURN); G.flyEnd = true; G.powArmed = false; G.phase = 'retreat'; G.timer = 60 * 20; }   // 'retreat' = no more aiming / shooting; 20 s safety only
  };

  // spawned projectiles of a POW shot get the aura
  _spn = spawnProj;
  spawnProj = function (o) { const p = _spn.apply(this, arguments); if (G.powShot && p.owner && p.owner.team === G.powTeam) p.pow = true; return p; };

  // per-frame: camera focus, fly end, zoom back
  _ug = updateGame;
  updateGame = function () {
    _ug.apply(this, arguments);
    if (G.mode !== 'play') return;
    const C = G.powCine;
    if (C) {
      const w = C.w;
      if (!w || w.state === 'dead' || w.state === 'drown') { G.powCine = null; G.phase = 'aim'; G.cam.mul = C.mul0; }
      else {
        C.t++; const c = G.cam; c.free = false;
        c.mul = C.mul0 + (Math.min(2.6, C.mul0 * PW_ZOOM) - C.mul0) * eo(Math.min(1, C.t / 24));
        c.x += (w.x - c.x) * .2; c.y += ((w.y - 56 * (w.sc || 1)) - c.y) * .2;
        c.shake = Math.max(c.shake, 1 + C.t / PW_CINE * 5);
        if (C.t >= PW_CINE) release();
      }
    }
    if (G.powZoom) { const Z = G.powZoom; Z.t++; G.cam.mul = Z.from + (Z.to - Z.from) * ease(Math.min(1, Z.t / 50)); if (Z.t >= 50) G.powZoom = null; }
    if (G.flyEnd) {
      const w = G.activeWorm;
      if (G.phase !== 'retreat') G.flyEnd = false;
      else if (!w || w.state !== 'air') { G.flyEnd = false; endTurnNow(); }   // landed (or died): the turn is over
    }
    if (G.powFlash > 0) G.powFlash = Math.max(0, G.powFlash - .06);
  };

  // no countdown number after a turn was used (also for CPU / bosses)
  const _uh = UI.hud;
  UI.hud = function () {
    const r = _uh.apply(this, arguments);
    if (G.phase === 'retreat' || G.phase === 'powcine') { const tm = document.getElementById('timer'); if (tm) { tm.textContent = '--'; tm.className = ''; } }
    hud(); return r;
  };

  // ---------- drawing ----------
  const auraImg = () => getImg(IMG.aura), iconImg = () => getImg(IMG.icon);
  function auraAt(ctx, x, y, size, t, a, rot) {   // one frame of the looping aura sheet, additive, centred on x,y (size = drawn width in px)
    const im = auraImg(); if (!im) return; const f = Math.floor(t * .35) % 8;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    ctx.drawImage(im, (f % 4) * 256, Math.floor(f / 4) * 256, 256, 256, -size / 2, -size / 2, size, size); ctx.restore();
  }
  // the armed robot: flaming aura + the POW icon on top of its head
  _dw = drawWorm;
  drawWorm = function (ctx, w, isActive, t) {
    _dw.apply(this, arguments);
    if (!(G.powArmed || G.powCine) || w !== G.activeWorm || w.state === 'dead' || w.state === 'drown') return;
    const sc = w.sc || 1, cx = w.x, cy = w.y - (w.flyOff || 0) - 44 * sc;
    if (!G.powCine) { auraAt(ctx, cx, cy, 215 * sc, t, .75, t * .03); auraAt(ctx, cx, cy, 160 * sc, t + 3, .55, -t * .045); }
    const ic = iconImg(); if (ic) { const bob = Math.sin(t / 7) * 4, pulse = 1 + Math.sin(t / 5) * .07, s = 46 * sc * pulse; ctx.save(); ctx.translate(w.x, w.y - 92 * sc - 70 * sc + bob); ctx.drawImage(ic, -s / 2, -s / 2, s, s); ctx.restore(); }
  };
  // the POW shot: power aura ring + glowing trail around the projectile
  _dp = drawProj;
  drawProj = function (ctx, p, t) {
    if (p.pow && !p.dead) {
      const tr = p._pt || (p._pt = []); if (!tr.length || Math.hypot(tr[tr.length - 1][0] - p.x, tr[tr.length - 1][1] - p.y) > 6) { tr.push([p.x, p.y]); if (tr.length > 16) tr.shift(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < tr.length; i++) { const u = (i + 1) / tr.length, r = 4 + u * 13; const g = ctx.createRadialGradient(tr[i][0], tr[i][1], 0, tr[i][0], tr[i][1], r); g.addColorStop(0, `rgba(255,${150 + u * 80 | 0},60,${.5 * u})`); g.addColorStop(1, 'rgba(255,80,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tr[i][0], tr[i][1], r, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
    _dp.apply(this, arguments);
    if (p.pow && !p.dead) { const k = Math.max(.8, Math.min(2.2, (p.p && p.p.ss) || 1)), s = 86 * Math.sqrt(k); auraAt(ctx, p.x, p.y, s, p.age + t, .95, p.age * .09); auraAt(ctx, p.x, p.y, s * .72, p.age + t + 4, .7, -p.age * .12); }
  };
  // focus screen: dark vignette, speed lines, big aura, POW! text, white flash on release
  _rg = renderGame;
  renderGame = function (ctx, W, H) {
    _rg.apply(this, arguments);
    const C = G.powCine;
    if (C && C.w) cineOverlay(ctx, W, H, C);
    if (G.powFlash > 0) { ctx.save(); ctx.globalAlpha = G.powFlash * .55; ctx.fillStyle = '#fff4cf'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  };
  function cineOverlay(ctx, W, H, C) {
    const u = Math.min(1, C.t / PW_CINE), w = C.w, sc = w.sc || 1;
    const sx = W / 2 + (w.x - VIEW.cx) * VIEW.z, sy = H / 2 + (w.y - (w.flyOff || 0) - 50 * sc - VIEW.cy) * VIEW.z;
    ctx.save();
    // vignette
    const vg = ctx.createRadialGradient(sx, sy, H * .12, sx, sy, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(10,0,20,0)'); vg.addColorStop(1, `rgba(10,0,20,${.78 * eo(Math.min(1, u * 2))})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // speed / focus lines (random every frame = a vibrating anime look)
    ctx.globalCompositeOperation = 'lighter'; const n = 46, r0 = H * .2, a0 = eo(Math.min(1, u * 2.5));
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 6.283 + Math.random() * .12, len = H * (.35 + Math.random() * .6), rs = r0 + Math.random() * H * .08, wd = .014 + Math.random() * .022;
      const x1 = sx + Math.cos(ang) * rs, y1 = sy + Math.sin(ang) * rs, x2 = sx + Math.cos(ang) * (rs + len), y2 = sy + Math.sin(ang) * (rs + len);
      ctx.fillStyle = `rgba(255,${190 + Math.random() * 60 | 0},90,${a0 * (.28 + Math.random() * .3)})`;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 + Math.cos(ang + 1.57) * len * wd, y2 + Math.sin(ang + 1.57) * len * wd); ctx.lineTo(x2 - Math.cos(ang + 1.57) * len * wd, y2 - Math.sin(ang + 1.57) * len * wd); ctx.closePath(); ctx.fill();
    }
    // power aura growing around the robot
    const as = (150 + 120 * eo(u)) * sc * VIEW.z * 1.35, fr = G.frame;
    auraAt(ctx, sx, sy, as, fr, .9, fr * .05); auraAt(ctx, sx, sy, as * .7, fr + 3, .75, -fr * .07);
    const bu = Math.min(1, C.t / 20); if (bu < 1 && C.t > 0) { const im = getImg(BURST.file); if (im) { const f = Math.min(7, Math.floor(bu * 8)), s2 = as * 1.5; ctx.globalAlpha = .9; ctx.drawImage(im, (f % 4) * 256, Math.floor(f / 4) * 256, 256, 256, sx - s2 / 2, sy - s2 / 2, s2, s2); ctx.globalAlpha = 1; } }
    ctx.globalCompositeOperation = 'source-over';
    // POW! text: slams in with an overshoot, shakes, then holds
    if (C.t > 8) {
      const q = Math.min(1, (C.t - 8) / 12), sca = q < 1 ? (1 + (1 - q) * 1.6) : 1 + Math.sin(C.t * .6) * .03, fs = H * .17 * sca, shk = C.t < 22 ? 0 : (Math.random() - .5) * 5;
      ctx.translate(W / 2 + shk, H * .2 + shk); ctx.rotate(-.09); ctx.globalAlpha = Math.min(1, q * 1.6);
      ctx.font = `900 italic ${fs}px 'Russo One','Arial Black',Impact,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = fs * .16; ctx.strokeStyle = '#3a0a00'; ctx.strokeText('POW!', 0, 0);
      const g = ctx.createLinearGradient(0, -fs * .5, 0, fs * .5); g.addColorStop(0, '#fff6b0'); g.addColorStop(.5, '#ffb02e'); g.addColorStop(1, '#ff5a14');
      ctx.fillStyle = g; ctx.fillText('POW!', 0, 0);
    }
    ctx.restore();
    // white flash right before the shot leaves
    if (C.t > PW_CINE - 6) { ctx.save(); ctx.globalAlpha = (C.t - (PW_CINE - 6)) / 6 * .5; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }

  console.log('pow.js loaded - POW meter, Fly ends turn, no countdown after a shot');
  const pass = t => {   // PASS button = a skipped turn: gives PW_PASS (20%) POW, with a yellow +20% POW pop-up over the robot
    if (!t || t.cpu || !on()) return; const was = val(t); gain(t, PW_PASS); const got = Math.round(val(t) - was), w = G.activeWorm;
    if (got > 0 && w && w.team === t.idx) addPop(w.x, w.y - 100 * (w.sc || 1), '+' + got + '% POW', '#ffd24a', 20);
  };
  return { mod, onHit, gain, val, isFull, pass };
})();
;


/* ======================================================== */
/* ===== stamina_server.js ===== */
/* ======================================================== */
// ---- STAMINA: thin green bar under the JUMP button (touch screens) ----
// SHORT RANGE: the whole bar = STAM_RANGE pixels of walking. It does NOT regenerate during a turn; when it is empty the player cannot walk or jump
// until the next turn, where it is full again. JUMP / FLIP also use a part of the bar.
// Only human players use stamina (bots / CPU are untouched). Set STAM_GATE = false to show the bar without blocking moves.
(function () {
  const STAM_MAX = 100, STAM_RANGE = 260 /* px the player can walk with a full bar - lower = shorter range */, STAM_JUMP = 40, STAM_FLIP = 40, STAM_GATE = true;
  const human = w => { try { const t = w && G.teams[w.team]; return !!(t && !t.cpu); } catch (e) { return false; } };
  const full = () => window.STAM_FULL || STAM_MAX;   // the online Arena gives less energy (arena_fight.js)
  const st = w => { if (w.stam == null) w.stam = full(); return w.stam; };

  // --- wrap movement ---
  const _walk = window.walkWorm, _jump = window.jumpWorm;
  if (typeof _walk === 'function') window.walkWorm = function (w, dir) {
    if (!human(w)) return _walk.apply(this, arguments);
    if (STAM_GATE && st(w) <= 0) {                             // empty: cannot move, but can still turn left / right to aim behind
      if (w.state === 'ground' && !(w.frozen > 0) && w.hp > 0 && !(typeof In !== 'undefined' && (In.fire || G.charging))) w.face = dir;
      return;
    }
    if (typeof In !== 'undefined' && (In.fire || G.charging)) return;   // holding FIRE (charging a shot): the player cannot walk
    const x0 = w.x, r = _walk.apply(this, arguments);
    w.stam = Math.max(0, st(w) - Math.abs(w.x - x0) / STAM_RANGE * STAM_MAX);   // cost = real distance walked
    return r;
  };
  if (typeof _jump === 'function') window.jumpWorm = function (w, back) {
    if (human(w)) {
      const c = back ? STAM_FLIP : STAM_JUMP;
      if (w.state === 'ground' && !(w.frozen > 0)) { if (STAM_GATE && st(w) < c) return; w.stam = Math.max(0, st(w) - c); }
    }
    return _jump.apply(this, arguments);
  };
  // new turn = full stamina
  const _start = window.startTurn;
  if (typeof _start === 'function') window.startTurn = function () { const r = _start.apply(this, arguments); try { if (G.activeWorm) G.activeWorm.stam = full(); } catch (e) {} return r; };

  // --- the bar: sits right under the JUMP button, the button itself is not moved ---
  const css = document.createElement('style');
  css.textContent = '#stamBar{position:absolute;pointer-events:none;width:50px;height:6px;border-radius:4px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.45);overflow:hidden;box-sizing:border-box}' +
    '#stamBar i{display:block;height:100%;width:100%;background:repeating-linear-gradient(135deg,#3dff4f 0 4px,#0fa81f 4px 8px);transition:width .08s linear}' +
    '#stamBar.low i{background:repeating-linear-gradient(135deg,#ffb347 0 4px,#c46a00 4px 8px)}' +
    '#stamBar.out i{background:#ff4a3d}';
  document.head.appendChild(css);
  let bar = null, fill = null;
  function build() {
    const t = document.getElementById('touch'); if (!t) return false;
    bar = document.createElement('div'); bar.id = 'stamBar'; bar.innerHTML = '<i></i>';
    // same right offset as JUMP; bottom 31px = just under the button (button bottom is 40px, so nothing moves)
    bar.style.right = 'calc(max(14px,env(safe-area-inset-right,0px)) + 104px)';
    bar.style.bottom = 'calc(31px + env(safe-area-inset-bottom,0px))';
    t.appendChild(bar); fill = bar.firstChild; return true;
  }
  function tick() {
    try {
      if (!bar && !build()) { requestAnimationFrame(tick); return; }
      const w = G && G.activeWorm;
      if (w && human(w)) {
        const v = window.STAM_THEIRS && window.STAM_THEIRS() ? full() : st(w);   // another player's turn: never show his energy
        const p = Math.max(0, Math.min(100, v / STAM_MAX * 100));
        fill.style.width = p + '%'; bar.classList.toggle('low', p < 30 && p > 0); bar.classList.toggle('out', p <= 0);
      }
    } catch (e) {}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
;


/* ======================================================== */
/* ===== quests_server.js ===== */
/* ======================================================== */
/* QUESTS (the scroll icon in the online town). One file, loaded with the other online scripts (see index_server.html).
   Six categories. In each one the quests come in order: finish one, claim it, the next one shows up.
     Deathbound Level Up  - reach level 2, 5, 10 ... 50 (never refreshes)
     Play Arena           - first fight (once), then free-fight quests that refresh every day
     Play Adventure       - first stage + first boss (once), then daily stage / boss / HARD / HEROIC quests
     Become Unstoppable   - upgrade quests, stone rewards only, never refresh
     League Mastery       - join or create a league (once), then daily league quests
     Wealthy              - spend chips in the Shop (once), then daily Shop + Auction spending quests
   A finished quest turns the scroll icon red. Tap the quest -> Claim -> the reward is sent to the ENVELOPE (Mail icon) -> open the envelope and tap Claim there to put it in the Bag.
   The reward of a quest is fixed (the same two items every time you look at it), so the player can tap an item and see its stats BEFORE finishing the quest.
   Progress is saved with the character (store key 'quests', also in the cloud save).
   Other files tell this one what happened with Quests.event(name, data) - see "event" below for the list.
   To add a quest: add one line to QUESTS. To change when the day refreshes: DAY_OFFSET_H here AND in server.js (qDay). */
const Quests = (() => {
  const DAY_OFFSET_H = 8;   // the day changes at midnight of UTC+8 (Philippines). Keep the same number in server.js (qDay)
  const dayKey = () => new Date(Date.now() + DAY_OFFSET_H * 36e5).toISOString().slice(0, 10);
  const msLeft = () => { const n = Date.now() + DAY_OFFSET_H * 36e5; return (Math.floor(n / 864e5) + 1) * 864e5 - n; };

  const CATS = [
    { id: 'level', name: 'Deathbound Level Up', ico: '⭐', daily: false },
    { id: 'arena', name: 'Play Arena', ico: '⚔️', daily: true },
    { id: 'adv', name: 'Play Adventure', ico: '🗺️', daily: true },
    { id: 'unstop', name: 'Become Unstoppable', ico: '🔥', daily: false },
    { id: 'league', name: 'League Mastery', ico: '🛡️', daily: true },
    { id: 'rich', name: 'Wealthy', ico: '💰', daily: true },
  ];

  // reward spec:  chips: N,  items: [ { id, qty } (fixed)  |  { rar, type?, st?, mix?, qty? } (picked ONCE per quest, the same every time) ]
  //   { rar:'rare' } = any Shop gear of that rarity (ring, helmet, armor, shoes, weapon, glove, necklace, wings)   type:'glove' = only that kind
  //   st:true = an upgrade stone of that rarity      mix:true = gear or stone
  // q.daily = comes back every day (progress and claim reset at the day change); otherwise it is done once and for all.
  // q.c = what is counted (see event()), q.n = how many. q.lvl = character level, q.st = "is in a league".
  const Q = [];
  const q = (cat, id, t, d, c, n, r, daily) => Q.push({ cat, id, t, d, c, n, r, daily: !!daily });

  // ---- Deathbound Level Up ----
  [[2, 'common', 300], [5, 'common', 600], [10, 'rare', 1200], [20, 'rare', 2500], [30, 'epic', 4500], [40, 'epic', 7000], [50, 'legendary', 12000]].forEach(([n, rar, chips]) => {
    Q.push({ cat: 'level', id: 'lv' + n, t: 'Reach level ' + n, d: 'Grow your robot to level ' + n + ' with Adventure and Arena fights.', lvl: true, n, daily: false, r: { chips, items: [{ rar }, { rar, mix: true }] } });
  });

  // ---- Play Arena ----
  q('arena', 'ar_first', 'First Blood', 'Play your first fight in the Arena. Win or lose, the reward is yours.', 'arena_total', 1, { chips: 150 });
  q('arena', 'ar_f2', 'Warm Up', 'Play 2 Free Fights in the Arena today.', 'arena_free', 2, { chips: 150 }, 1);
  q('arena', 'ar_f5', 'Regular Fighter', 'Play 5 Free Fights today.', 'arena_free', 5, { chips: 300 }, 1);
  q('arena', 'ar_f8', 'Arena Veteran', 'Play 8 Free Fights today.', 'arena_free', 8, { chips: 500 }, 1);
  q('arena', 'ar_f10', 'Arena Addict', 'Play 10 Free Fights today.', 'arena_free', 10, { chips: 800 }, 1);
  q('arena', 'ar_w1', 'Taste of Victory', 'Win 1 Arena fight today.', 'arena_win', 1, { chips: 250 }, 1);
  q('arena', 'ar_w3', 'Rising Champion', 'Win 3 Arena fights today.', 'arena_win', 3, { chips: 500 }, 1);
  q('arena', 'ar_w5', 'Arena Master', 'Win 5 Arena fights today.', 'arena_win', 5, { chips: 900 }, 1);

  // ---- Play Adventure ----
  q('adv', 'ad_first', 'Into the Wild', 'Play your first Adventure stage.', 'adv_play', 1, { items: [{ rar: 'common', type: 'glove' }] });
  q('adv', 'ad_boss1', 'Rustjaw Colossus', 'Defeat the first boss, Rustjaw Colossus (Scrapheap Canyon).', 'boss_canyon', 1, { chips: 200, items: [{ id: 'mat_stone1', qty: 1 }] });
  q('adv', 'ad_d1', 'Stage Runner', 'Clear 2 Adventure stages today.', 'adv_clear', 2, { chips: 120 }, 1);
  q('adv', 'ad_d2', 'Stage Crusher', 'Clear 4 Adventure stages today.', 'adv_clear', 4, { chips: 250 }, 1);
  q('adv', 'ad_rust', 'Rustjaw Again', 'Defeat Rustjaw Colossus today.', 'boss_canyon', 1, { items: [{ id: 'mat_stone1', qty: 1 }] }, 1);
  q('adv', 'ad_d3', 'Boss Hunter', 'Defeat any boss today.', 'adv_boss', 1, { chips: 200, items: [{ id: 'mat_stone1', qty: 1 }] }, 1);
  q('adv', 'ad_cryo', 'Cold Blooded', 'Defeat Cryo Sovereign (Frostfang Glacier) today.', 'boss_glacier', 1, { chips: 250, items: [{ id: 'mat_stone1', qty: 2 }] }, 1);
  q('adv', 'ad_d4', 'Adventure Addict', 'Clear 6 Adventure stages today.', 'adv_clear', 6, { chips: 400 }, 1);
  q('adv', 'ad_h1', 'Feeling Brave', 'Clear 1 stage on HARD today.', 'adv_hard_clear', 1, { chips: 300, items: [{ id: 'mat_stone1', qty: 2 }] }, 1);
  q('adv', 'ad_volt', 'Storm Breaker', 'Defeat Volt Overlord (Voltspire Citadel) today.', 'boss_citadel', 1, { chips: 350, items: [{ id: 'mat_stone2', qty: 1 }] }, 1);
  q('adv', 'ad_d6', 'Double Trouble', 'Defeat 2 bosses today.', 'adv_boss', 2, { chips: 300, items: [{ id: 'mat_stone2', qty: 1 }] }, 1);
  q('adv', 'ad_ember', 'Forge Fighter', 'Defeat Magma Behemoth (Ember Forge) today.', 'boss_ember', 1, { chips: 400, items: [{ id: 'mat_stone2', qty: 2 }] }, 1);
  q('adv', 'ad_h3', 'Hard Mode Hero', 'Clear 3 stages on HARD today.', 'adv_hard_clear', 3, { items: [{ rar: 'rare' }] }, 1);
  q('adv', 'ad_ruins', 'Overgrown', 'Defeat Verdant Colossus (Overgrown Ruins) today.', 'boss_ruins', 1, { chips: 500, items: [{ id: 'mat_stone2', qty: 2 }] }, 1);
  q('adv', 'ad_d9', 'Marathon', 'Clear 10 Adventure stages today.', 'adv_clear', 10, { chips: 700 }, 1);
  q('adv', 'ad_hb', 'Hard Boss', 'Defeat a boss on HARD today.', 'adv_hard_boss', 1, { chips: 500, items: [{ rar: 'rare', mix: true }] }, 1);
  q('adv', 'ad_d12', 'Boss Slayer', 'Defeat 4 bosses today.', 'adv_boss', 4, { chips: 800, items: [{ id: 'mat_stone2', qty: 2 }] }, 1);
  q('adv', 'ad_he1', 'Heroic Deed', 'Clear 1 stage on HEROIC today.', 'adv_heroic_clear', 1, { items: [{ rar: 'epic' }] }, 1);
  q('adv', 'ad_heb', 'Heroic Boss', 'Defeat a boss on HEROIC today.', 'adv_heroic_boss', 1, { chips: 1500, items: [{ rar: 'epic' }, { rar: 'epic', st: true }] }, 1);

  // ---- Become Unstoppable (stones only, max 4 of a kind, never refreshes) ----
  q('unstop', 'up_1', 'Open the Armory', 'Open the Armory and upgrade any item once (Bag > Forge).', 'up_ok', 1, { items: [{ id: 'mat_stone1', qty: 2 }] });
  q('unstop', 'up_2', 'Getting Stronger', 'Upgrade any item to +2.', 'up_any', 2, { items: [{ id: 'mat_stone1', qty: 2 }] });
  q('unstop', 'up_3', 'Sharpened', 'Upgrade a weapon to +3.', 'up_w', 3, { items: [{ id: 'mat_stone1', qty: 3 }] });
  q('unstop', 'up_4', 'Armored Up', 'Upgrade a helmet, ring, armor, shoes or glove to +3.', 'up_g', 3, { items: [{ id: 'mat_stone1', qty: 3 }] });
  q('unstop', 'up_5', 'Forge Regular', 'Upgrade items successfully 10 times.', 'up_ok', 10, { items: [{ id: 'mat_stone1', qty: 4 }] });
  q('unstop', 'up_6', 'Fortified Weapon', 'Upgrade a weapon to +5.', 'up_w', 5, { items: [{ id: 'mat_stone2', qty: 2 }] });
  q('unstop', 'up_7', 'Fortified Gear', 'Upgrade a helmet, ring, armor, shoes or glove to +5.', 'up_g', 5, { items: [{ id: 'mat_stone2', qty: 2 }] });
  q('unstop', 'up_8', 'Beyond +5', 'Upgrade any item to +6.', 'up_any', 6, { items: [{ id: 'mat_stone2', qty: 3 }] });
  q('unstop', 'up_9', 'Deadly Weapon', 'Upgrade a weapon to +7.', 'up_w', 7, { items: [{ id: 'mat_stone2', qty: 4 }] });
  q('unstop', 'up_10', 'Master Smith', 'Upgrade items successfully 30 times.', 'up_ok', 30, { items: [{ id: 'mat_stone2', qty: 4 }] });
  q('unstop', 'up_11', 'Heavy Metal', 'Upgrade any item to +8.', 'up_any', 8, { items: [{ id: 'mat_stone3', qty: 2 }] });
  q('unstop', 'up_12', 'Legendary Blade', 'Upgrade a weapon to +9.', 'up_w', 9, { items: [{ id: 'mat_stone3', qty: 3 }] });
  q('unstop', 'up_13', 'Almost Perfect', 'Upgrade any item to +10.', 'up_any', 10, { items: [{ id: 'mat_stone3', qty: 4 }] });
  q('unstop', 'up_14', 'UNSTOPPABLE', 'Upgrade any item to the maximum, +12.', 'up_any', 12, { items: [{ id: 'mat_stone4', qty: 2 }] });

  // ---- League Mastery ----
  Q.push({ cat: 'league', id: 'lg_first', t: 'Join the Fight', d: 'Create a league or join one in the League House.', st: true, c: 'league_in', n: 1, daily: false, r: { chips: 500, items: [{ id: 'mat_stone1', qty: 2 }] } });
  q('league', 'lg_a1', 'League Duty', 'Play 1 League Fight in the Arena today.', 'arena_league', 1, { chips: 200 }, 1);
  q('league', 'lg_c1', 'Pay Your Dues', 'Earn league contribution today (win a fight as a league member).', 'league_contrib', 1, { chips: 300 }, 1);
  q('league', 'lg_w1', 'For the League', 'Win 1 Arena fight as a league member today.', 'lg_win', 1, { chips: 250 }, 1);
  q('league', 'lg_a3', 'League Warrior', 'Play 3 League Fights today.', 'arena_league', 3, { chips: 450 }, 1);
  q('league', 'lg_c3', 'Dedicated Member', 'Earn league contribution 3 times today.', 'league_contrib', 3, { items: [{ rar: 'common' }, { rar: 'common', st: true }] }, 1);
  q('league', 'lg_w3', 'League Hero', 'Win 3 Arena fights as a league member today.', 'lg_win', 3, { chips: 400, items: [{ rar: 'rare' }] }, 1);
  q('league', 'lg_sh', 'League Shopper', 'Buy something in the League Shop today.', 'league_shop', 1, { items: [{ rar: 'rare', mix: true }] }, 1);
  q('league', 'lg_a5', 'League Legend', 'Play 5 League Fights today.', 'arena_league', 5, { chips: 700, items: [{ rar: 'rare' }] }, 1);

  // ---- Wealthy ----
  q('rich', 'wl_first', 'Big Spender', 'Open the Shop and spend some chips (any amount).', 'shop_buys', 1, { chips: 250 });
  q('rich', 'wl_s1', 'Window Shopper', 'Spend 500 chips today (Shop + Auction).', 'spent', 500, { chips: 200 }, 1);
  q('rich', 'wl_p1', 'Put It on Sale', 'Post an item in the Auction House today.', 'auc_post', 1, { chips: 250 }, 1);
  q('rich', 'wl_a1', 'Bargain Hunter', 'Buy 1 item in the Auction House today.', 'auc_buys', 1, { chips: 300 }, 1);
  q('rich', 'wl_s2', 'Shopping Spree', 'Spend 1,500 chips today.', 'spent', 1500, { chips: 400 }, 1);
  q('rich', 'wl_s3', 'Big Basket', 'Spend 3,000 chips today.', 'spent', 3000, { items: [{ rar: 'common' }] }, 1);
  q('rich', 'wl_a3', 'Auction Regular', 'Buy 3 items in the Auction House today.', 'auc_buys', 3, { chips: 600 }, 1);
  q('rich', 'wl_s4', 'High Roller', 'Spend 6,000 chips today.', 'spent', 6000, { items: [{ rar: 'rare' }] }, 1);
  q('rich', 'wl_as', 'Auction Tycoon', 'Spend 2,000 chips in the Auction House today.', 'auc_spend', 2000, { items: [{ rar: 'rare', mix: true }] }, 1);
  q('rich', 'wl_s5', 'Moneybags', 'Spend 12,000 chips today.', 'spent', 12000, { items: [{ rar: 'epic' }] }, 1);
  q('rich', 'wl_s6', 'Tycoon', 'Spend 25,000 chips today.', 'spent', 25000, { items: [{ rar: 'epic' }, { rar: 'legendary', st: true }] }, 1);

  let C = null, active = false, patched = false, tm = 0, announced = new Set(), uiClose = null, lastCat = null;

  // ---------- save (per character, also in the cloud save) ----------
  const blank = () => ({ v: 1, day: dayKey(), tot: {}, d: {}, done: {}, dd: {} });
  function load() {
    let s = null; try { s = store.get('quests', null); } catch (e) { }
    if (!s || typeof s !== 'object') s = blank();
    for (const k of ['tot', 'd', 'done', 'dd']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    if (s.day !== dayKey()) { s.day = dayKey(); s.d = {}; s.dd = {}; try { store.set('quests', s); } catch (e) { } }   // a new day: the daily quests start again
    return s;
  }
  const save = s => { try { store.set('quests', s); } catch (e) { } };
  const bump = (name, n) => { const s = load(); s.tot[name] = (s.tot[name] | 0) + n; s.d[name] = (s.d[name] | 0) + n; save(s); };
  const raise = (name, v) => { const s = load(); s.tot[name] = Math.max(s.tot[name] | 0, v | 0); s.d[name] = Math.max(s.d[name] | 0, v | 0); save(s); };

  const valueOf = (qq, s) => qq.lvl ? (() => { try { return Profile.level(); } catch (e) { return 1; } })() : qq.st ? (C && C.inLeague && C.inLeague() ? 1 : 0) : ((qq.daily ? s.d : s.tot)[qq.c] | 0);
  const isDone = (qq, s) => valueOf(qq, s) >= qq.n;
  const isClaimed = (qq, s) => !!(qq.daily ? s.dd : s.done)[qq.id];
  const ofCat = id => Q.filter(x => x.cat === id);
  const ready = (cat, s) => ofCat(cat).filter(x => !isClaimed(x, s) && isDone(x, s));
  function pending() { const s = load(); return CATS.reduce((a, c) => a + ready(c.id, s).length, 0); }

  // ---------- rewards ----------
  const RARS = ['legendary', 'epic', 'rare', 'common'], STONE_QTY = { common: 3, rare: 2, epic: 2, legendary: 1 };
  const strHash = t => { let x = 2166136261; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const itemOf = id => { try { return itemById(id) || null; } catch (e) { return null; } };
  function gearPool(rar) {
    const out = [], seen = new Set();
    const lists = [typeof ITEMS !== 'undefined' ? ITEMS : [], typeof SHOP_GEAR_ITEMS !== 'undefined' ? SHOP_GEAR_ITEMS : [], typeof SHOP_WEAPON_ITEMS !== 'undefined' ? SHOP_WEAPON_ITEMS : [], typeof NECK_ITEMS !== 'undefined' ? NECK_ITEMS : [], typeof GLOVE_ITEMS !== 'undefined' ? GLOVE_ITEMS : [], typeof WING_ITEMS !== 'undefined' ? WING_ITEMS : []];
    for (const L of lists) {
      for (const it of L) { if (!it || it.rar !== rar || it.type === 'mat' || it.potion || it.heal || it.sig || seen.has(it.id)) continue; let p = 0; try { p = itemPrice(it); } catch (e) { } if (p > 0) { seen.add(it.id); out.push(it); } }
    }
    return out.sort((a, b) => a.id < b.id ? -1 : 1);
  }
  function stonePool(rar) { let L = []; try { L = MAT_ITEMS.filter(m => m.kind === 'stone' && m.rar === rar); } catch (e) { } return L.slice().sort((a, b) => a.id < b.id ? -1 : 1); }
  const memo = {};
  function rewardOf(qq) {   // { chips, items: [ { it, id, qty } ] }  (the same every time for a quest)
    const r = qq.r || {}, key = qq.id; if (memo[key]) return memo[key];
    const rng = mulberry(strHash(qq.id)), used = new Set(), items = [];
    for (const sp of r.items || []) {
      if (sp.id) { const it = itemOf(sp.id); if (it) items.push({ it, id: it.id, qty: sp.qty || 1 }); continue; }
      let pick = null, isStone = false;
      for (let k = Math.max(0, RARS.indexOf(sp.rar)); k < RARS.length && !pick; k++) {   // no item of that rarity in the shop? use the next lower one
        const rar = RARS[k], g = sp.st ? [] : gearPool(rar).filter(x => (!sp.type || x.type === sp.type) && !used.has(x.id)), s = (sp.st || sp.mix) ? stonePool(rar).filter(x => !used.has(x.id)) : [];
        const all = sp.st ? s : sp.mix ? g.concat(s) : g;
        if (all.length) { pick = all[Math.floor(rng() * all.length)]; isStone = pick.type === 'mat'; }
      }
      if (pick) { used.add(pick.id); items.push({ it: pick, id: pick.id, qty: sp.qty || (isStone ? STONE_QTY[pick.rar] || 1 : 1) }); }
    }
    return memo[key] = { chips: r.chips | 0, items };
  }
  const fmt = n => (n | 0).toLocaleString();
  const chipsImg = () => 'assets/chip.png';

  // ---------- events from the game ----------
  //  'arena'  { mode:'free'|'league', win }    a finished Arena fight
  //  'adv'    { win, boss, diff, map }         an Adventure stage ended (diff 0 normal, 1 hard, 2 heroic; map = map id like 'canyon')
  //  'up'     { ok, lvl, type }                one Forge upgrade try (lvl = the level after it)
  //  'shop_spend' { amount }   'auction_spend' { amount }   'auction_post'   'league_contrib'   'league_shop'
  function event(name, d) {
    if (!active) return; d = d || {};
    try {
      if (name === 'arena') {
        bump('arena_total', 1); bump(d.mode === 'league' ? 'arena_league' : 'arena_free', 1);
        if (d.win) { bump('arena_win', 1); if (C && C.inLeague && C.inLeague()) bump('lg_win', 1); }
      } else if (name === 'adv') {
        bump('adv_play', 1);
        if (d.win) {
          bump('adv_clear', 1); if (d.boss) { bump('adv_boss', 1); if (d.map) bump('boss_' + d.map, 1); }
          if (d.diff === 1) { bump('adv_hard_clear', 1); if (d.boss) bump('adv_hard_boss', 1); }
          if (d.diff >= 2) { bump('adv_heroic_clear', 1); if (d.boss) bump('adv_heroic_boss', 1); }
        }
      } else if (name === 'up') {
        if (d.ok) { bump('up_ok', 1); raise('up_any', d.lvl); raise(d.type === 'weapon' ? 'up_w' : 'up_g', d.lvl); }
      } else if (name === 'shop_spend') { bump('shop_buys', 1); bump('spent', d.amount | 0); }
      else if (name === 'auction_spend') { bump('auc_buys', 1); bump('auc_spend', d.amount | 0); bump('spent', d.amount | 0); }
      else if (name === 'auction_post') bump('auc_post', 1);
      else if (name === 'league_contrib') bump('league_contrib', 1);
      else if (name === 'league_shop') bump('league_shop', 1);
    } catch (e) { }
    tick();
  }

  // red number on the scroll icon + a toast the first time a quest is finished
  function readyKeys() { const s = load(), out = []; for (const c of CATS) for (const x of ready(c.id, s)) out.push(x.id + '|' + (x.daily ? s.day : 'once')); return out; }
  function paint() {
    const n = pending();
    document.querySelectorAll('.ibar button[aria-label="Quests"],.lgib button[aria-label="Quests"]').forEach(b => {
      let i = b.querySelector('.qbadge');
      if (!n) { if (i) i.remove(); return; }
      if (!i) { i = document.createElement('i'); i.className = 'mbadge qbadge'; b.append(i); }
      i.textContent = n > 9 ? '9+' : String(n);
    });
  }
  function tick(first) {
    if (!active) return;
    try {
      const keys = readyKeys(); let fresh = null;
      for (const k of keys) if (!announced.has(k)) { announced.add(k); if (!first && !fresh) fresh = Q.find(x => x.id === k.split('|')[0]); }
      if (fresh && C) C.toast('Quest complete: ' + fresh.t + '! Tap the scroll to claim it.');
      paint();
    } catch (e) { }
  }

  // ---------- hooks into the game's own code (online only) ----------
  function patch() {
    if (patched) return; patched = true;
    try {
      if (typeof Adventure !== 'undefined' && Adventure.onOver) {
        const o = Adventure.onOver;
        Adventure.onOver = function () {
          let st = null, map = '', diff = 0;
          try { const M = ADV_MAPS[this.mi]; st = this.stagesOf(M)[this.si]; map = M.id; diff = this.diff | 0; } catch (e) { }
          const r = o.apply(this, arguments);
          try { event('adv', { win: !!this.win, boss: !!(st && st.boss), map, diff }); } catch (e) { }
          return r;
        };
      }
    } catch (e) { }
    try {
      if (typeof Forge !== 'undefined' && Forge.go) {
        const o = Forge.go;
        Forge.go = function () {
          let id = null, it = null; const res0 = Forge.res;
          try { id = Forge.item; it = id ? itemById(id) : null; } catch (e) { }
          const r = o.apply(this, arguments);
          try { if (id && Forge.res && Forge.res !== res0) event('up', { ok: !!Forge.res.ok, lvl: Profile.lvl(id), type: it && it.type }); } catch (e) { }
          return r;
        };
      }
    } catch (e) { }
  }
  function start(ctx) {
    C = ctx; active = true; patch(); announced = new Set(); tick(true);
    clearInterval(tm); tm = setInterval(() => tick(), 2500);
  }
  function stop() { active = false; clearInterval(tm); tm = 0; if (uiClose) { try { uiClose(); } catch (e) { } } uiClose = null; }

  // ---------- claim ----------
  let busy = false, quiet = false;
  async function claim(qq, done) {
    if (busy || !C) return done && done(false); const s = load(); if (!isDone(qq, s) || isClaimed(qq, s)) return done && done(false);
    const rw = rewardOf(qq); busy = true;
    try {
      await C.api('quest/claim', { qid: qq.id, daily: qq.daily ? 1 : 0, day: s.day, title: qq.t, chips: rw.chips, items: rw.items.map(x => ({ item: x.id, qty: x.qty })) });
      const s2 = load(); (qq.daily ? s2.dd : s2.done)[qq.id] = 1; save(s2);
      if (!quiet) C.toast('Reward sent to your envelope! Open the Mail icon and tap Claim.'); try { C.nudge(); } catch (e) { }
      busy = false; tick(); done && done(true);
    } catch (e) {
      busy = false;
      if (e && e.status === 401) { done && done(false); return C.expired(); }
      if (e && e.status === 409 && /already claimed/i.test(e.message || '')) { const s2 = load(); (qq.daily ? s2.dd : s2.done)[qq.id] = 1; save(s2); done && done(true); return; }
      C.toast((e && e.message) || 'Could not claim. Try again.'); done && done(false);
    }
  }
  // Claim All: sends the reward of EVERY finished quest (all six categories) to the envelope, one after another (the server wants a short pause between claims)
  async function claimAll(after) {
    if (busy || quiet || !C) return; let n = 0; quiet = true; busy = true;
    try {
      for (let round = 0; round < 40; round++) {   // ONE request sends every finished quest; a claimed quest can unlock the next one, so repeat until nothing is left
        const s = load(), list = CATS.flatMap(c => ready(c.id, s)).slice(0, 40); if (!list.length) break;
        const j = await C.api('quest/claim_all', { quests: list.map(qq => { const rw = rewardOf(qq); return { qid: qq.id, daily: qq.daily ? 1 : 0, day: s.day, title: qq.t, chips: rw.chips, items: rw.items.map(x => ({ item: x.id, qty: x.qty })) }; }) });
        const ok = new Set((j && j.done) || []), s2 = load(); let got = 0;
        for (const qq of list) if (ok.has(qq.id)) { (qq.daily ? s2.dd : s2.done)[qq.id] = 1; got++; }
        save(s2); n += got; try { C.nudge(); } catch (e) { }
        if (!got) break;
        await new Promise(r => setTimeout(r, 350));   // the server wants a short pause between two claim requests
      }
    } catch (e) {
      if (e && e.status === 401) { quiet = false; busy = false; return C.expired(); }
      C.toast((e && e.message) || 'Could not claim. Try again.');
    } finally { quiet = false; busy = false; }
    tick();
    if (n) C.toast(n + (n === 1 ? ' reward' : ' rewards') + ' sent to your envelope! Open the Mail icon and tap Claim All.');
    after && after();
  }

  // ---------- screens ----------
  const CSS = `
#onl .qs-w{width:min(620px,97vw)}
#onl .qs-body{display:flex;gap:8px;height:min(290px,58vh);margin-top:4px}
#onl .qs-cats{flex:none;width:clamp(118px,27%,168px);display:flex;flex-direction:column;gap:4px;overflow-y:auto}
#onl .qs-cat{position:relative;display:flex;align-items:center;gap:6px;padding:6px 7px;border-radius:9px;border:2px solid rgba(255,224,160,.25);background:rgba(20,10,2,.5);cursor:pointer;text-align:left;font:700 12px/1.15 var(--body,sans-serif);color:#f3e4c4}
#onl .qs-cat.on{border-color:#ffd34a;background:rgba(255,211,74,.2);color:#fff}
#onl .qs-cat span{font-size:17px;flex:none}#onl .qs-cat small{display:block;color:#cdb98f;font:600 10px var(--body,sans-serif)}
#onl .qs-cat .mbadge{top:-5px;right:-4px}
#onl .qs-list{flex:1;min-width:0;overflow-y:auto;padding-right:2px}
#onl .qs-head{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin:0 0 4px;color:#ffd34a;font:400 15px var(--disp,sans-serif)}
#onl .qs-head small{font:700 11px var(--body,sans-serif);color:#cdb98f}
#onl .qs-card{position:relative;margin:0 0 6px;padding:6px 8px;border-radius:10px;border:2px solid rgba(255,224,160,.3);background:rgba(20,10,2,.55);cursor:pointer;text-align:left}
#onl .qs-card.rdy{border-color:#7dffa0;background:rgba(60,160,80,.22);box-shadow:0 0 10px rgba(125,255,160,.35)}
#onl .qs-card.lock{opacity:.5;cursor:default}
#onl .qs-card b{display:block;font:400 14px var(--disp,sans-serif);color:#fff2da}
#onl .qs-card p{margin:2px 0 4px;color:#e9dcc0;font:600 11px/1.3 var(--body,sans-serif)}
#onl .qs-bar{position:relative;height:12px;border-radius:7px;background:rgba(0,0,0,.55);border:1px solid rgba(255,224,160,.35);overflow:hidden}
#onl .qs-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ffd34a,#e0801a)}
#onl .qs-bar span{position:absolute;inset:0;text-align:center;font:700 10px/12px var(--body,sans-serif);color:#fff;text-shadow:0 1px 1px #000}
#onl .qs-rw{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin-top:5px}
#onl .qs-rw .qrc{display:flex;align-items:center;gap:3px;padding:1px 6px 1px 2px;border-radius:7px;background:rgba(0,0,0,.4);border:1px solid rgba(255,224,160,.3);font:700 11px var(--body,sans-serif);color:#ffd34a}
#onl .qs-rw img{width:22px;height:22px;object-fit:contain}
#onl .qs-tag{position:absolute;top:5px;right:7px;padding:2px 7px;border-radius:7px;font:700 11px var(--body,sans-serif);background:#1f9d55;border:1px solid #bfffd6;color:#fff}
#onl .qs-done{margin:6px 2px;color:#cdb98f;font:700 12px var(--body,sans-serif);text-align:center}
#onl .qs-det{display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;padding:2px 2px 4px}
#onl .qs-det .qs-bar{width:min(300px,90%)}
#onl .qs-cells{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}
#onl .qs-cells .cslot{width:84px;height:100px}
#onl .qs-cells .cslot u{text-decoration:none;position:absolute;top:2px;right:3px;font:700 11px var(--body,sans-serif);color:#fff;background:#b8360f;border-radius:5px;padding:0 4px}
#onl .qs-cells .cslot img{width:46px;height:46px;object-fit:contain}
#onl .qs-hint{margin:0;color:#cdb98f;font:600 11px var(--body,sans-serif)}
`;
  const cssOnce = () => { if (!document.getElementById('qsCss')) { const s = document.createElement('style'); s.id = 'qsCss'; s.textContent = CSS; document.head.append(s); } };

  function statHtml(it) {
    try {
      if (it.type === 'necklace') return '<span class="pos">+' + ((it.stats && it.stats.nhp) || 0) + '% of total Health</span>';
      if (it.potion || it.type === 'mat') return it.line ? '<span class="pos">' + it.line + '</span>' : '';
      return Profile.statText(statsAt(it, 0));
    } catch (e) { return ''; }
  }
  function open() {
    if (!C) return; const t = C.parent(); if (!t) return; cssOnce();
    const h = C.h; let box = null, cat = lastCat, pop = null, itemPop = null;
    if (!cat) { const s0 = load(); cat = (CATS.find(c => ready(c.id, s0).length) || CATS[0]).id; }
    const left = h('div', { class: 'qs-cats' }), right = h('div', { class: 'qs-list' });
    const close = () => { clearInterval(iv); if (box) box.remove(); box = null; uiClose = null; };
    uiClose = close;
    const bar = (v, n) => h('div', { class: 'qs-bar' }, h('i', { style: 'width:' + Math.min(100, Math.round(Math.min(v, n) / n * 100)) + '%' }), h('span', null, fmt(Math.min(v, n)) + ' / ' + fmt(n)));
    function rewardRow(qq) {
      const rw = rewardOf(qq), kids = [];
      if (rw.chips) kids.push(h('div', { class: 'qrc' }, h('img', { src: chipsImg(), alt: '' }), fmt(rw.chips)));
      for (const x of rw.items) kids.push(h('div', { class: 'qrc' }, x.it.img ? h('img', { src: x.it.img, alt: '' }) : null, x.it.name + (x.qty > 1 ? ' ×' + x.qty : '')));
      return h('div', { class: 'qs-rw' }, kids);
    }
    function showItem(x) {
      if (itemPop) itemPop.remove(); const it = x.it, st = h('div', { class: 'st' }); st.innerHTML = statHtml(it);
      const rc = (RARITY[it.rar] || RARITY.common).color;
      const body = h('div', { class: 'idet', style: '--rc:' + rc }, it.img ? h('img', { src: it.img, alt: '', draggable: 'false' }) : null,
        h('div', { class: 'in' }, it.name + (x.qty > 1 ? ' ×' + fmt(x.qty) : '')), h('small', null, it.type === 'mat' ? 'Upgrade stone' : (RARITY[it.rar] || RARITY.common).name + ' ' + it.type), st, h('p', null, it.desc || ''),
        h('div', { class: 'wbtn', style: 'margin-top:4px', onclick: () => { C.beep(); itemPop.remove(); itemPop = null; } }, 'Close'));
      itemPop = h('div', { class: 'pop wood', style: 'z-index:80', onclick: e => { if (e.target === itemPop) { itemPop.remove(); itemPop = null; } } }, h('div', { class: 'wpnl lgw', style: 'width:min(300px,92vw)' }, body));
      t.append(itemPop);
    }
    function showQuest(qq) {
      if (pop) pop.remove(); const s = load(), v = valueOf(qq, s), done = v >= qq.n, got = isClaimed(qq, s), rw = rewardOf(qq), cells = [];
      if (rw.chips) cells.push(h('div', { class: 'cslot has lgn', style: '--rc:#ffd34a' }, h('img', { src: chipsImg(), alt: '' }), h('b', null, 'Chips'), h('u', null, fmt(rw.chips))));
      for (const x of rw.items) cells.push(h('div', { class: 'cslot has tap lgn', style: '--rc:' + (RARITY[x.it.rar] || RARITY.common).color, onclick: () => { C.beep(); showItem(x); } }, x.it.img ? h('img', { src: x.it.img, alt: '' }) : null, h('b', null, x.it.name), x.qty > 1 ? h('u', null, '×' + x.qty) : null));
      const shut = () => { if (pop) pop.remove(); pop = null; };
      const act = got ? h('div', { class: 'wbtn off' }, 'Claimed') : done ? h('div', { class: 'wbtn', onclick: () => { C.beep(); claim(qq, ok => { if (!ok) return; shut(); if (box) draw(); }); } }, 'Claim') : h('div', { class: 'wbtn off' }, 'Not finished yet');
      const body = h('div', { class: 'qs-det' }, h('div', { class: 'lgtitle' }, h('span', null, qq.t), h('div', { class: 'lgx wbtn', onclick: () => { C.beep(); shut(); } }, 'X')),
        h('p', { class: 'qs-hint' }, qq.d), bar(v, qq.n), h('div', { class: 'qs-hint' }, 'Reward' + (qq.daily ? '  ·  comes back every day' : '')), h('div', { class: 'qs-cells' }, cells),
        h('p', { class: 'qs-hint' }, 'Tap an item to see its stats. The reward goes to your envelope when you claim.'), h('div', { style: 'display:flex;gap:8px' }, act, h('div', { class: 'wbtn red', onclick: () => { C.beep(); shut(); } }, 'Close')));
      pop = h('div', { class: 'pop wood', style: 'z-index:70', onclick: e => { if (e.target === pop) shut(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(420px,96vw)' }, body));
      t.append(pop);
    }
    function draw() {
      if (!box) return; const s = load(); const sc = right.scrollTop;
      { const nr = CATS.reduce((a, c) => a + ready(c.id, s).length, 0); allRow.style.display = nr ? 'flex' : 'none'; allBtn.textContent = 'Claim All (' + nr + ')'; }
      left.replaceChildren(...CATS.map(c => {
        const all = ofCat(c.id), n = all.filter(x => isClaimed(x, s)).length, rd = ready(c.id, s).length;
        const b = h('div', { class: 'qs-cat' + (c.id === cat ? ' on' : ''), onclick: () => { C.beep(); cat = lastCat = c.id; draw(); right.scrollTop = 0; } }, h('span', null, c.ico), h('div', null, c.name, h('small', null, n + ' / ' + all.length + ' done' + (c.daily ? ' · daily' : ''))));
        if (rd) b.append(h('i', { class: 'mbadge' }, String(rd)));
        return b;
      }));
      const c = CATS.find(x => x.id === cat), all = ofCat(cat), open_ = all.filter(x => !isClaimed(x, s)), first = open_.find(x => !isDone(x, s));
      const show = open_.filter(x => isDone(x, s) || x === first), nextUp = open_.filter(x => !show.includes(x)).slice(0, 2), nDone = all.length - open_.length;
      const kids = [h('div', { class: 'qs-head' }, c.name, h('small', null, c.daily ? 'Daily quests refresh in ' + (() => { const m = msLeft(), hh = Math.floor(m / 36e5), mm = Math.floor(m % 36e5 / 6e4); return hh + 'h ' + mm + 'm'; })() : 'These quests never refresh'))];
      for (const x of show) {
        const v = valueOf(x, s), dn = v >= x.n;
        kids.push(h('div', { class: 'qs-card' + (dn ? ' rdy' : ''), onclick: () => { C.beep(); showQuest(x); } }, h('b', null, x.t), dn ? h('div', { class: 'qs-tag' }, 'Claim!') : null, h('p', null, x.d), bar(v, x.n), rewardRow(x)));
      }
      for (const x of nextUp) kids.push(h('div', { class: 'qs-card lock' }, h('b', null, x.t), h('p', null, 'Finish the quest above to unlock this one.')));
      if (!open_.length) kids.push(h('div', { class: 'qs-done' }, c.daily ? 'All done for today! New quests come in ' + (() => { const m = msLeft(); return Math.floor(m / 36e5) + 'h ' + Math.floor(m % 36e5 / 6e4) + 'm'; })() + '.' : 'You finished every quest here. Great job!'));
      else if (nDone) kids.push(h('div', { class: 'qs-done' }, '✓ ' + nDone + ' finished' + (c.daily ? ' (some of them reset every day)' : '')));
      right.replaceChildren(...kids); right.scrollTop = sc;
    }
    const allBtn = h('div', { class: 'wbtn', style: 'min-width:200px;text-align:center', onclick: () => { C.beep(); claimAll(() => { if (box) draw(); }); } }, 'Claim All');
    const allRow = h('div', { style: 'display:none;justify-content:center;margin:3px 0 0' }, allBtn);
    const title = h('div', { class: 'lgtitle' }, h('span', null, 'Quests'), h('div', { class: 'lgx wbtn', onclick: () => { C.beep(); close(); } }, 'X'));
    box = h('div', { class: 'pop wood', style: 'z-index:62', onclick: e => { if (e.target === box) close(); } }, h('div', { class: 'wpnl lgw qs-w' }, title, h('div', { class: 'qs-body' }, left, right), allRow,
      h('p', { class: 'qs-hint', style: 'text-align:center;margin:4px 0 0' }, 'Finish a quest, tap it, press Claim (or Claim All). The reward waits in your envelope (Mail icon).')));
    t.append(box); draw();
    const iv = setInterval(() => { if (!box || !box.isConnected) return clearInterval(iv); if (!busy && !pop && !itemPop) draw(); }, 3000);
  }

  return { start, stop, open, event, pending, paint };
})();
;


/* ======================================================== */
/* ===== daily_server.js ===== */
/* ======================================================== */
/* DAILY REWARDS (the arrow-down button on the very right side of the online town). One file, loaded with the other online scripts (see index_server.html).
   Tap the arrow  ->  a tall panel opens with 3 things:  Daily Reward (calendar)  |  Gold Chest  |  Stone Chest.

   DAILY REWARD  - tap it and the 30-day calendar slides in from the right. One reward per real day, in order (Day 1, Day 2 ...). Claimed days show claimed.png.
                   Days 10, 20 and 30 are ADS days (ads.png). After day 30 the calendar starts again from day 1.
   GOLD CHEST    - chips.   6 rewards a day: 5 min -> 200 | 15 min -> 300 | 30 min -> 500, then the chest gets the ADS badge: 5 min -> 300 | 15 min -> 500 | 30 min -> 700
   STONE CHEST   - stones.  6 rewards a day: 5 min -> Lv1 | 15 min -> Lv2 | 30 min -> Lv3 (1 each), then ADS: 5 min -> Lv1 x2 | 15 min -> Lv2 x2 | 30 min -> Lv3 x3
   When the countdown ends the chest animates (closed <-> open). Tap it, the open chest shows the reward, press Claim.
   Everything is refreshed every day at midnight UTC+8 (same day as the Quests). After the 6th reward the chest is done until tomorrow.

   Rewards are sent to the ENVELOPE (Mail icon) exactly like quest rewards (same server route /api/quest/claim, ids start with "dl_"), so the server needs NO change:
   it only lets each id be claimed once per day. The progress (calendar day, chest step + timer) is saved with the character (store key 'daily', also in the cloud save).

   TO CHANGE THE REWARDS: edit CAL (30 days), GOLD and STONE below. Nothing else.
   ADS: showAd() calls window.DB_SHOW_AD(done) of the app page (core.js, real AdMob rewarded ad). The ads reward is sent ONLY after the player watched the ad to the end; without the app (no ad system) nothing is given. */
const Daily = (() => {
  const DAY_OFFSET_H = 8;   // same as quests_server.js / server.js (qDay): the day changes at midnight of UTC+8
  const dayKey = () => new Date(Date.now() + DAY_OFFSET_H * 36e5).toISOString().slice(0, 10);
  const msLeft = () => { const n = Date.now() + DAY_OFFSET_H * 36e5; return (Math.floor(n / 864e5) + 1) * 864e5 - n; };
  const IMG = 'assets/online/daily/', MIN = 60000;

  // ---------- THE REWARDS (edit here) ----------
  // EVERY MONTH the gear changes: slot 'A' and slot 'B' below are two kinds of gear, taken from SETS (a different pair each month, then it starts over). Chips, stones, amulets, scrolls and the ADS days stay the same every month.
  //   this month: weapon + glove | next month: armor + shoes | then helmet + ring | then armor + weapon | then it starts again.  (the month changes at midnight UTC+8; add or reorder pairs freely)
  // chips: { chips: N }   item by id: { id, qty }   a shop item picked by type + rarity: { pick: 'weapon' | 'glove' | 'wings', rar }   ads: true  (the slot shows ads.png)
  const SETS = [['helmet', 'ring'], ['armor', 'weapon'], ['weapon', 'glove'], ['armor', 'shoes']];   // [A, B]  (kinds: weapon, glove, helmet, armor, shoes, ring)
  const monthKey = () => dayKey().slice(0, 7), monthSet = () => { const y = +dayKey().slice(0, 4), m = +dayKey().slice(5, 7); return SETS[(y * 12 + m - 1) % SETS.length]; };
  const CAL = [null,
    { chips: 100 }, { slot: 'A', rar: 'common' }, { id: 'mat_stone1' }, { id: 'mat_amu1' },                                     // 1-4
    { chips: 200 }, { slot: 'A', rar: 'rare' }, { id: 'mat_stone2' }, { id: 'mat_amu2' },                                       // 5-8
    { chips: 300 }, { pick: 'wings', rar: 'common', ads: true },                                                                     // 9, 10 (ADS)
    { slot: 'B', rar: 'common' }, { id: 'mat_stone3' }, { id: 'mat_sup1' }, { chips: 300 },                                      // 11-14
    { slot: 'B', rar: 'rare' }, { id: 'mat_stone3' }, { id: 'mat_sup1' }, { chips: 400 },                                        // 15-18
    { slot: 'B', rar: 'rare' }, { id: 'mat_amu3', ads: true },                                                                   // 19, 20 (ADS)
    { id: 'mat_stone4' }, { id: 'mat_amu2' }, { chips: 500 }, { slot: 'A', rar: 'epic' },                                       // 21-24  (epic weapon)
    { id: 'mat_stone4' }, { id: 'mat_amu2' }, { chips: 500 }, { slot: 'B', rar: 'epic' },                                        // 25-28  (epic gloves)
    { id: 'mat_stone5' }, { id: 'heal_divine_rare', ads: true },                                                                     // 29, 30 (ADS)  strongest at the end
  ];
  // chests: 6 steps a day. wait = minutes until the reward is ready (it counts from the moment the previous reward was claimed; the first one from the start of the day)
  const GOLD = [{ m: 5, chips: 200 }, { m: 15, chips: 300 }, { m: 30, chips: 500 }, { m: 5, chips: 300, ad: 1 }, { m: 15, chips: 500, ad: 1 }, { m: 30, chips: 700, ad: 1 }];
  const STONE = [{ m: 5, id: 'mat_stone1', qty: 1 }, { m: 15, id: 'mat_stone2', qty: 1 }, { m: 30, id: 'mat_stone3', qty: 1 },
    { m: 5, id: 'mat_stone1', qty: 2, ad: 1 }, { m: 15, id: 'mat_stone2', qty: 2, ad: 1 }, { m: 30, id: 'mat_stone3', qty: 3, ad: 1 }];
  const CHESTS = { g: { name: 'Gold Chest', list: GOLD, img: 'chest_gold' }, s: { name: 'Stone Chest', list: STONE, img: 'chest_stone' } };

  // ---------- state (saved with the character) ----------
  let C = null, tm = 0, panel = null, calBox = null, chestPop = null, btnEl = null, busy = false, lastSig = '';
  const fresh = () => ({ day: dayKey(), cal: { c: 0, last: '' }, g: { st: 0, at: Date.now() + GOLD[0].m * MIN }, s: { st: 0, at: Date.now() + STONE[0].m * MIN } });
  function load() {
    let s = null; try { s = store.get('daily', null); } catch (e) { }
    if (!s || typeof s !== 'object' || !s.cal || !s.g || !s.s) { s = fresh(); save(s); return s; }
    if (s.day !== dayKey()) {   // a new day: the chests start again, the calendar waits for today's claim
      const c = s.cal; if (c.c >= 30) { c.c = 0; }
      s = { day: dayKey(), cal: c, g: { st: 0, at: Date.now() + GOLD[0].m * MIN }, s: { st: 0, at: Date.now() + STONE[0].m * MIN } }; save(s);
    }
    return s;
  }
  const save = s => { try { store.set('daily', s); } catch (e) { } };
  const calReady = s => s.cal.last !== s.day && s.cal.c < 30;
  const chestReady = (s, k) => s[k].st < CHESTS[k].list.length && Date.now() >= s[k].at;
  const anyReady = s => calReady(s) || chestReady(s, 'g') || chestReady(s, 's');

  // ---------- reward resolving ----------
  const strHash = t => { let x = 2166136261; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const itemOf = id => { try { return itemById(id) || null; } catch (e) { return null; } };
  function pool(kind, rar) {   // the same kind of list the Quests use: only items that exist in the game and are sold (price > 0)
    const g = n => typeof window[n] !== 'undefined' ? window[n] : (() => { try { return eval(n); } catch (e) { return []; } })();
    const src = kind === 'weapon' ? g('SHOP_WEAPON_ITEMS') : kind === 'glove' ? g('GLOVE_ITEMS') : kind === 'wings' ? g('WING_ITEMS') : [].concat(g('ITEMS') || [], g('SHOP_GEAR_ITEMS') || []).filter(it => it && it.type === kind);
    const seen = new Set();
    return src.filter(it => it && it.rar === rar && !it.mythic && !it.sig && !it.potion && !it.heal && !seen.has(it.id) && seen.add(it.id) && (() => { try { return itemPrice(it) > 0; } catch (e) { return true; } })()).sort((a, b) => a.id < b.id ? -1 : 1);
  }
  const memo = {};
  function rewardOfDay(d) {   // { chips, items:[{ it, id, qty }], ads }
    const mk = monthKey() + ':' + d; if (memo[mk]) return memo[mk]; const r = Object.assign({}, CAL[d] || {}); if (r.slot) r.pick = monthSet()[r.slot === 'A' ? 0 : 1]; let out = { chips: 0, items: [], ads: !!r.ads };
    if (r.chips) out.chips = r.chips;
    else if (r.id) { const it = itemOf(r.id); if (it) out.items.push({ it, id: it.id, qty: r.qty || 1 }); }
    else if (r.pick) { const L = pool(r.pick, r.rar); if (L.length) { const it = L[strHash('daily' + monthKey() + d) % L.length]; out.items.push({ it, id: it.id, qty: 1 }); } }
    if (!out.chips && !out.items.length) out.chips = 300;   // the item is missing in this build: never give an empty reward
    return memo[mk] = out;
  }
  function rewardOfStep(k, i) {
    const r = CHESTS[k].list[i]; if (k === 'g') return { chips: r.chips, items: [], ads: !!r.ad };
    const it = itemOf(r.id); return { chips: it ? 0 : 300, items: it ? [{ it, id: it.id, qty: r.qty }] : [], ads: !!r.ad };
  }
  const fmt = n => (n | 0).toLocaleString();
  const clock = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const rewardText = rw => [rw.chips ? fmt(rw.chips) + ' Chips' : '', ...rw.items.map(x => x.it.name + (x.qty > 1 ? ' x' + x.qty : ''))].filter(Boolean).join(' + ');

  // ---------- ads hook ----------
  function showAd(done) {   // done(ok, message)
    try { const f = (typeof window.DB_SHOW_AD === 'function' && window.DB_SHOW_AD) || (window.parent && window.parent !== window && typeof window.parent.DB_SHOW_AD === 'function' && window.parent.DB_SHOW_AD); if (f) return f((ok, why, msg) => done(ok === true, msg)); } catch (e) { }
    done(false, 'Ads only work in the installed app.');
  }

  // ---------- claim (sends the reward to the envelope) ----------
  async function send(qid, title, rw) {
    await C.api('quest/claim', { qid, daily: 1, day: load().day, title, chips: rw.chips | 0, items: rw.items.map(x => ({ item: x.id, qty: x.qty })) });
  }
  async function claim(qid, title, rw, onOk) {
    if (busy) return; busy = true;
    const go = async () => {
      try { await send(qid, title, rw); onOk(); C.toast('Reward sent to your envelope! Open the Mail icon and tap Claim.'); try { C.nudge(); } catch (e) { } }
      catch (e) {
        if (e && e.status === 401) { busy = false; return C.expired(); }
        if (e && e.status === 409 && /already claimed/i.test(e.message || '')) { onOk(); } else C.toast((e && e.message) || 'Could not claim. Try again.');
      }
      busy = false; refresh(true);
    };
    if (rw.ads) showAd((ok, msg) => { if (ok) go(); else { busy = false; C.toast(msg || 'Watch the whole ad to get the reward.'); } }); else go();
  }
  function claimCal() {
    const s = load(); if (!calReady(s)) return; const d = s.cal.c + 1, rw = rewardOfDay(d);
    claim('dl_cal', 'Daily Reward Day ' + d, rw, () => { const t = load(); t.cal.c = d; t.cal.last = t.day; save(t); });
  }
  function claimChest(k) {
    const s = load(); if (!chestReady(s, k)) return; const i = s[k].st, r = CHESTS[k].list, rw = rewardOfStep(k, i);
    claim('dl_' + k + (i + 1), CHESTS[k].name + ' ' + (i + 1) + '/6', rw, () => {
      const t = load(); if (t[k].st !== i) return; t[k].st = i + 1; t[k].at = Date.now() + (r[i + 1] ? r[i + 1].m * MIN : 0); save(t);
      if (chestPop) { chestPop.remove(); chestPop = null; }
    });
  }

  // ---------- look ----------
  const CSS = `
#onl{--dlbh:clamp(34px,10vh,52px);--dlbt:50px;--dlph:calc(100vh - var(--dlbt) - var(--dlbh) - 4px - clamp(40px,12vh,74px) - 20px);--dlpw:calc(var(--dlph) * .379);--dlr:max(8px,env(safe-area-inset-right,0px))}
#onl .dl-btn{position:absolute;right:var(--dlr);top:var(--dlbt);height:var(--dlbh);z-index:35;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s,filter .12s}
#onl .dl-btn img{height:100%;display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55));pointer-events:none}
#onl .dl-btn:active{transform:scale(1.07);filter:brightness(1.15)}
#onl .dl-btn.open img{transform:rotate(180deg)}
#onl .dl-dot{position:absolute;top:-3px;right:-3px;width:16px;height:16px;border-radius:50%;background:#e8402f;border:2px solid #fff2da;box-sizing:border-box;pointer-events:none;display:none;animation:dlpulse 1s infinite}
@keyframes dlpulse{50%{transform:scale(1.25)}}
#onl .dl-back{position:absolute;inset:0;z-index:25}
#onl .dl-panel{position:absolute;top:calc(var(--dlbt) + var(--dlbh) + 4px);right:var(--dlr);height:var(--dlph);width:var(--dlpw);z-index:30;background:url(${IMG}panel_tall.png) 0 0/100% 100% no-repeat;animation:dlin .22s ease-out;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))}
@keyframes dlin{from{transform:translateY(-30px);opacity:0}}
#onl .dl-in{position:absolute;left:15%;right:15%;top:13%;bottom:6%;display:flex;flex-direction:column;justify-content:space-evenly;align-items:center}
#onl .dl-it{position:relative;width:82%;cursor:pointer;text-align:center;-webkit-tap-highlight-color:transparent}
#onl .dl-it>img.m{width:100%;display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45));pointer-events:none}
#onl .dl-it:active>img.m{transform:scale(1.05)}
#onl .dl-it .tx{display:block;margin-top:2px;font:400 clamp(9px,2.7vh,14px)/1.1 var(--disp,sans-serif);color:#fff;text-shadow:0 1px 0 #4a1f06,0 0 4px #4a1f06,1px 1px 0 #4a1f06,-1px -1px 0 #4a1f06}
#onl .dl-it .tx.rd{color:#7dff7d}
#onl .dl-it .dot{position:absolute;top:-4px;right:-4px;width:15px;height:15px;border-radius:50%;background:#e8402f;border:2px solid #fff2da;box-sizing:border-box;display:none;animation:dlpulse 1s infinite}
#onl .dl-it .ad{position:absolute;right:-12%;bottom:12%;width:50%;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}
#onl .dl-it.done>img.m{filter:grayscale(1) brightness(.7)}
#onl .dl-it .cc{position:relative}
#onl .dl-it .cc img{width:100%;display:block;pointer-events:none}
#onl .dl-it .cc img.op{position:absolute;left:50%;bottom:0;width:var(--ow,96%);transform:translateX(-50%);opacity:0}
#onl .dl-it.go .cc img.cl{animation:dlcl 1.1s infinite}
#onl .dl-it.go .cc img.op{animation:dlop 1.1s infinite}
#onl .dl-it.go .cc{animation:dlhop 1.1s infinite}
@keyframes dlcl{0%,45%{opacity:1}55%,100%{opacity:0}}
@keyframes dlop{0%,45%{opacity:0}55%,100%{opacity:1}}
@keyframes dlhop{0%,45%,100%{transform:translateY(0)}25%{transform:translateY(-4%)}75%{transform:translateY(-4%)}}
#onl .dl-it.done .cc{filter:grayscale(1) brightness(.7)}
#onl .dl-cal{position:absolute;top:50%;right:calc(var(--dlr) + var(--dlpw) + 10px);transform:translateY(-50%);width:min(calc(100vw - var(--dlpw) - var(--dlr) - 24px),calc((100vh - 16px) * 1.76));aspect-ratio:604/323;z-index:30;background:url(${IMG}panel_cal.png) 0 0/100% 100% no-repeat;animation:dlcalin .28s ease-out;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55));font-size:calc(min(100vw - var(--dlpw) - var(--dlr) - 24px,(100vh - 16px) * 1.76) / 40)}
@keyframes dlcalin{from{transform:translate(60px,-50%);opacity:0}}
#onl .dl-cal .gr{position:absolute;left:5.2%;right:5.2%;top:8%;bottom:25%;overflow-y:auto;display:grid;grid-template-columns:repeat(5,1fr);gap:.5em .4em;align-content:start;scrollbar-width:none}
#onl .dl-cal .gr::-webkit-scrollbar{display:none}
#onl .dl-sl{position:relative;aspect-ratio:210/128;background-size:100% 100%;background-repeat:no-repeat;cursor:pointer}
#onl .dl-sl .ic{position:absolute;left:14%;right:14%;top:37%;bottom:9%;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
#onl .dl-sl .ic img{width:100%;height:100%;object-fit:contain;transform:scale(1.5);transform-origin:50% 55%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
#onl .dl-sl .ic b{position:absolute;right:-6%;bottom:-4%;font:400 1.15em/1 var(--disp,sans-serif);color:#fff;text-shadow:0 0 3px #4a1f06,1px 1px 0 #4a1f06,-1px -1px 0 #4a1f06,1px -1px 0 #4a1f06,-1px 1px 0 #4a1f06;white-space:nowrap}
#onl .dl-sl .ad{position:absolute;right:-3%;bottom:-6%;width:38%;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}
#onl .dl-sl .ok{position:absolute;left:24%;top:34%;width:52%;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
#onl .dl-sl.got .ic{opacity:.45}
#onl .dl-sl.now{filter:drop-shadow(0 0 5px #fff36a) drop-shadow(0 0 9px #ffb400);z-index:2}
#onl .dl-sl.now.can{animation:dlglow 1s infinite}
@keyframes dlglow{50%{filter:drop-shadow(0 0 8px #fff) drop-shadow(0 0 14px #ffd000)}}
#onl .dl-cal .ft{position:absolute;left:5.2%;right:5.2%;bottom:5.5%;height:17%;display:flex;align-items:center;justify-content:center;gap:1em;font:400 1.55em/1.05 var(--disp,sans-serif);color:#6a3407;text-align:center}
#onl .dl-cal .ft img.cb{height:100%;cursor:pointer;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
#onl .dl-cal .ft img.cb.off{filter:grayscale(1) brightness(.75);cursor:default}
#onl .dl-cal .ft small{font-size:.78em;color:#7a4a14}
#onl .dl-cal .xx{position:absolute;right:1.2%;top:-3%;width:7%;aspect-ratio:1;border-radius:50%;background:linear-gradient(#e0583f,#9a1f12);border:.2em solid #ffe3a0;color:#fff;font:400 1.6em/1.35 var(--disp,sans-serif);text-align:center;cursor:pointer}
#onl .dl-ip{position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,6,14,.6)}
#onl .dl-pp{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(4,6,14,.6)}
#onl .dl-pb{position:relative;height:min(92vh,360px);aspect-ratio:604/323;background:url(${IMG}panel_cal.png) 0 0/100% 100% no-repeat;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6% 10%;box-sizing:border-box;text-align:center;font-size:min(3.2vh,15px);color:#6a3407;font-family:var(--disp,sans-serif)}
#onl .dl-pb h3{margin:0;font:400 1.5em/1 var(--disp,sans-serif);color:#6a3407}
#onl .dl-pb .cc{position:relative;height:42%;aspect-ratio:1.2;margin:.2em 0}
#onl .dl-pb .cc img{position:absolute;left:50%;bottom:0;height:100%;transform:translateX(-50%);filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
#onl .dl-pb .cc img.ad{left:auto;right:-30%;transform:none;height:55%;bottom:0}
#onl .dl-pb .rw{display:flex;gap:.6em;align-items:center;justify-content:center;font-size:1.25em;line-height:1.1}
#onl .dl-pb .rw img{height:1.9em;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}
#onl .dl-pb .st{font-size:1.05em;margin:.15em 0;color:#7a4a14}
#onl .dl-pb img.cb{height:2.9em;cursor:pointer;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
#onl .dl-pb img.cb.off{filter:grayscale(1) brightness(.75);cursor:default}
`;
  const cssOnce = () => { if (!document.getElementById('dlCss')) { const s = document.createElement('style'); s.id = 'dlCss'; s.textContent = CSS; document.head.append(s); } };
  const el = (tag, attrs, ...kids) => C.h(tag, attrs, ...kids);
  const rwIcons = rw => { const o = []; if (rw.chips) o.push(el('img', { src: 'assets/chip.png', alt: '' })); for (const x of rw.items) if (x.it.img) o.push(el('img', { src: x.it.img, alt: '' })); return o; };

  // ---------- the arrow button ----------
  function button() {
    cssOnce(); closeAll(); const dot = el('i', { class: 'dl-dot' });
    btnEl = el('button', { class: 'dl-btn', 'aria-label': 'Daily rewards', onclick: () => { C.beep(); panel && panel.isConnected ? closeAll() : openPanel(); } }, el('img', { src: IMG + 'btn_arrow.png', alt: 'Daily rewards' }), dot);
    btnEl._dot = dot; refresh(true); return btnEl;
  }
  function closeAll() {
    if (infoPop) { infoPop.remove(); infoPop = null; }
    if (chestPop) { chestPop.remove(); chestPop = null; } if (calBox) { calBox.remove(); calBox = null; }
    if (panel) { panel.remove(); panel = null; } if (backEl) { backEl.remove(); backEl = null; } if (btnEl) btnEl.classList.remove('open');
  }
  let backEl = null;

  // ---------- the tall panel ----------
  function openPanel() {
    const t = C.parent(); if (!t) return; cssOnce(); closeAll(); load();
    backEl = el('div', { class: 'dl-back', onclick: () => { closeAll(); } });
    panel = el('div', { class: 'dl-panel' }, el('div', { class: 'dl-in' }));
    t.append(backEl, panel); if (btnEl) btnEl.classList.add('open');
    drawPanel();
  }
  function chestItem(k, s) {
    const C_ = CHESTS[k], st = s[k].st, done = st >= C_.list.length, go = !done && Date.now() >= s[k].at, ads = !done && C_.list[st].ad;
    const it = el('div', { class: 'dl-it' + (go ? ' go' : '') + (done ? ' done' : ''), 'data-k': k, onclick: () => { C.beep(); openChest(k); } },
      el('div', { class: 'cc', style: '--ow:' + (k === 'g' ? '95.7%' : '97.4%') }, el('img', { class: 'cl', src: IMG + C_.img + '_closed.png', alt: '' }), el('img', { class: 'op', src: IMG + C_.img + '_open.png', alt: '' })),
      ads ? el('img', { class: 'ad', src: IMG + 'ads.png', alt: 'ADS' }) : null,
      el('span', { class: 'tx' + (go ? ' rd' : '') }, done ? 'Tomorrow' : go ? 'Ready!' : clock(s[k].at - Date.now())), el('i', { class: 'dot', style: go ? 'display:block' : '' }));
    return it;   // the closed picture defines the size, the open one is laid on top of it (it only shows while the chest is ready)
  }
  function drawPanel() {
    if (!panel) return; const s = load(), box = panel.firstChild;
    const cal = el('div', { class: 'dl-it', onclick: () => { C.beep(); openCal(); } }, el('img', { class: 'm', src: IMG + 'daily_reward.png', alt: 'Daily Reward' }),
      el('span', { class: 'tx' + (calReady(s) ? ' rd' : '') }, calReady(s) ? 'Claim!' : 'Day ' + Math.min(30, s.cal.c)), el('i', { class: 'dot', style: calReady(s) ? 'display:block' : '' }));
    box.replaceChildren(cal, chestItem('g', s), chestItem('s', s)); lastSig = sig(s);
  }
  const sig = s => [s.day, s.cal.c, s.cal.last, s.g.st, chestReady(s, 'g') ? 1 : 0, s.s.st, chestReady(s, 's') ? 1 : 0].join('|');
  function tickPanel(s) {   // every second: only the timers (so a tap is never lost by a redraw)
    if (!panel) return; if (sig(s) !== lastSig) return drawPanel();
    for (const k of ['g', 's']) { const n = panel.querySelector('[data-k="' + k + '"] .tx'); if (n && s[k].st < CHESTS[k].list.length && Date.now() < s[k].at) n.textContent = clock(s[k].at - Date.now()); }
  }

  // ---------- chest popup (open chest + reward + Claim) ----------
  function openChest(k) {
    const t = C.parent(); if (!t) return; if (chestPop) chestPop.remove();
    const C_ = CHESTS[k]; chestPop = el('div', { class: 'dl-pp', onclick: e => { if (e.target === chestPop) { chestPop.remove(); chestPop = null; } } });
    t.append(chestPop); drawChest(k);
  }
  function drawChest(k) {
    if (!chestPop) return; const s = load(), C_ = CHESTS[k], st = s[k].st, done = st >= C_.list.length;
    const go = !done && Date.now() >= s[k].at, rw = done ? null : rewardOfStep(k, st), left = done ? 0 : s[k].at - Date.now();
    const body = el('div', { class: 'dl-pb' }, el('div', { class: 'xx dl-x', style: 'position:absolute;right:2%;top:-2%;width:2em;height:2em;border-radius:50%;background:linear-gradient(#e0583f,#9a1f12);border:.15em solid #ffe3a0;color:#fff;font:400 1.2em/1.7 var(--disp,sans-serif);cursor:pointer', onclick: () => { C.beep(); chestPop.remove(); chestPop = null; } }, 'X'),
      el('h3', null, C_.name + (done ? '' : '  ' + (st + 1) + '/' + C_.list.length)),
      el('div', { class: 'cc' }, el('img', { src: IMG + C_.img + (go ? '_open' : '_closed') + '.png', alt: '' }), rw && rw.ads ? el('img', { class: 'ad', src: IMG + 'ads.png', alt: 'ADS' }) : null),
      done ? el('div', { class: 'rw' }, 'All 6 rewards claimed. Come back tomorrow!') : el('div', { class: 'rw', style: 'cursor:pointer', onclick: () => { C.beep(); showInfo(rw, C_.name + ' reward'); } }, ...rwIcons(rw), rewardText(rw)),
      done ? null : el('div', { class: 'st' }, go ? (rw.ads ? 'Watch the ad to claim' : 'Ready to claim!') : 'Ready in ' + clock(left)),
      done ? null : el('img', { class: 'cb' + (go ? '' : ' off'), src: IMG + 'claim_btn.png', alt: 'Claim', onclick: () => { if (!go) return C.toast('Not ready yet: ' + clock(s[k].at - Date.now())); C.beep(); claimChest(k); } }));
    chestPop.replaceChildren(body); chestPop._k = k;
  }

  // ---------- reward info popup (picture, name, stats, description) - tap a reward in the calendar or in a chest ----------
  let infoPop = null;
  const statHtml = it => { try { if (it.type === 'necklace') return '<span class="pos">+' + ((it.stats && it.stats.nhp) || 0) + '% of total Health</span>'; if (it.potion || it.type === 'mat') return it.line ? '<span class="pos">' + it.line + '</span>' : ''; return Profile.statText(statsAt(it, 0)); } catch (e) { return ''; } };
  function showInfo(rw, head) {
    const t = C.parent(); if (!t) return; if (infoPop) infoPop.remove();
    const cards = [];
    if (rw.chips) cards.push(el('div', { class: 'idet', style: '--rc:#ffd34a' }, el('img', { src: 'assets/chip.png', alt: '' }), el('div', { class: 'in' }, fmt(rw.chips) + ' Chips'), el('small', null, 'Currency'), el('p', { style: 'margin:0;font-size:13px;color:#fff2da' }, 'Chips are the money of the game. Spend them in the Shop and the Auction House.')));
    for (const x of rw.items) {
      const it = x.it, st = el('div', { class: 'st' }); st.innerHTML = statHtml(it); let rc = '#aab4cc', rn = '';
      try { const R = RARITY[it.rar] || RARITY.common; rc = R.color; rn = R.name + ' '; } catch (e) { }
      cards.push(el('div', { class: 'idet', style: '--rc:' + rc }, it.img ? el('img', { src: it.img, alt: '', draggable: 'false' }) : null, el('div', { class: 'in' }, it.name + (x.qty > 1 ? ' x' + x.qty : '')),
        el('small', null, it.type === 'mat' ? (it.kind === 'stone' ? 'Upgrade stone' : it.tag || 'Material') : rn + it.type), st, el('p', { style: 'margin:0;font-size:13px;color:#fff2da' }, it.desc || '')));
    }
    const shut = () => { if (infoPop) infoPop.remove(); infoPop = null; };
    infoPop = el('div', { class: 'dl-ip', onclick: e => { if (e.target === infoPop) shut(); } }, el('div', { class: 'wpnl lgw', style: 'width:min(330px,92vw);max-height:94vh;overflow-y:auto' },
      el('div', { style: 'font:400 15px var(--disp,sans-serif);color:#ffd34a;margin-bottom:4px' }, head || 'Reward'), ...cards, el('div', { class: 'wbtn', style: 'margin-top:6px;display:inline-block', onclick: () => { C.beep(); shut(); } }, 'Close')));
    t.append(infoPop);
  }

  // ---------- the calendar (slides in from the right) ----------
  function openCal() {
    const t = C.parent(); if (!t) return; if (calBox) { calBox.remove(); calBox = null; return; } cssOnce();
    calBox = el('div', { class: 'dl-cal' }); t.append(calBox); drawCal(true);
  }
  function drawCal(first) {
    if (!calBox) return; const s = load(), gr = el('div', { class: 'gr' }), keep = calBox.querySelector('.gr'), sc = keep ? keep.scrollTop : 0, next = s.cal.c + 1;
    for (let d = 1; d <= 30; d++) {
      const rw = rewardOfDay(d), got = d <= s.cal.c, now = d === next && calReady(s) , cur = d === next;
      const ic = el('div', { class: 'ic' }, ...rwIcons(rw), el('b', null, rw.chips ? fmt(rw.chips) : rw.items[0].qty > 1 ? 'x' + rw.items[0].qty : ''));
      gr.append(el('div', { class: 'dl-sl' + (got ? ' got' : '') + (cur && !got ? ' now' + (now ? ' can' : '') : ''), style: 'background-image:url(' + IMG + 'slot_' + String(d).padStart(2, '0') + '.png)', onclick: () => { C.beep(); showInfo(rw, 'Day ' + d + (got ? '  -  claimed' : '')); } },
        ic, rw.ads ? el('img', { class: 'ad', src: IMG + 'ads.png', alt: 'ADS' }) : null, got ? el('img', { class: 'ok', src: IMG + 'claimed.png', alt: '' }) : null));
    }
    const can = calReady(s), r = can ? rewardOfDay(next) : null;
    const ft = el('div', { class: 'ft' }, can ? el('img', { class: 'cb', src: IMG + 'claim_btn.png', alt: 'Claim', onclick: () => { C.beep(); claimCal(); } }) : el('img', { class: 'cb off', src: IMG + 'claim_btn.png', alt: 'Claim' }),
      el('div', null, can ? ['Day ' + next + (r.ads ? ' (ADS)' : ''), el('br'), el('small', null, rewardText(r))] : s.cal.c >= 30 ? ['All 30 days claimed!', el('br'), el('small', null, 'New calendar in ' + clock(msLeft()))] : ['Claimed today', el('br'), el('small', null, 'Next reward in ' + clock(msLeft()))]));
    calBox.replaceChildren(gr, ft, el('div', { class: 'xx', onclick: () => { C.beep(); calBox.remove(); calBox = null; } }, 'X'));
    const g = calBox.querySelector('.gr'); if (first) { const n = g.children[Math.min(29, s.cal.c)]; if (n) g.scrollTop = Math.max(0, n.offsetTop - g.clientHeight / 3); } else g.scrollTop = sc;
  }

  // ---------- refresh (every second while online) ----------
  function refresh(force) {
    if (!C) return; const s = load();
    if (btnEl && btnEl.isConnected) { btnEl._dot.style.display = anyReady(s) ? 'block' : 'none'; }
    tickPanel(s);
    if (calBox) { if (!calBox.isConnected) calBox = null; else if (force || !calBox._s || calBox._s !== s.day + s.cal.c + s.cal.last) { calBox._s = s.day + s.cal.c + s.cal.last; drawCal(false); } else { const f = calBox.querySelector('.ft small'); if (f && !calReady(s)) f.textContent = (s.cal.c >= 30 ? 'New calendar in ' : 'Next reward in ') + clock(msLeft()); } }
    if (chestPop) { if (!chestPop.isConnected) chestPop = null; else { const k = chestPop._k, st = s[k].st, go = chestReady(s, k); if (force || chestPop._st !== st + ':' + go || !go) { chestPop._st = st + ':' + go; drawChest(k); } } }
  }
  function start(ctx) { C = ctx; clearInterval(tm); load(); tm = setInterval(() => { try { refresh(false); } catch (e) { } }, 1000); }
  function stop() { clearInterval(tm); tm = 0; closeAll(); C = null; btnEl = null; }
  return { start, stop, button, close: closeAll };
})();
console.log('daily_server.js loaded - daily rewards (calendar + gold chest + stone chest)');
;
