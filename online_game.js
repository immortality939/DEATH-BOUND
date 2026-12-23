/* ONLINE GAME (client) - this is the former online_v2.js. It now runs INSIDE its own frame together with all the *_server.js files from GitHub
   (see online_v2.js = the launcher), so items, armor, enemies, bots, maps and damage come from your repo and never from the phone's offline files. */
/* ONLINE MODE (client) - lives on GitHub only. The app downloads it when the player taps Online (see online_loader.js in the app) and runs it inside the app page,
   so the images come from the phone and none of this code is stored in the app.
   Flow: Online button -> guest login -> Server 1..5 -> choose one of the 10 robots -> name your character -> TOWN
   TOWN = island picture with 6 buildings (Adventure, Arena, League, Hall of Fame, Shop, Armory) + chat box + icon bar.
   The server (Render + Supabase) owns the account and the character; this file only shows screens and asks the server.
   Server calls used (see SERVER_API.md for the exact JSON and the SQL):
     /api/guest  /api/login  /api/me           (already existed)
     /api/servers   /api/enter   /api/character                                                                    (character + servers)
     /api/arena/*  (poll, chat, create, join, leave, config, ready, start, cancel, back, invite, pm)                   (real players: rooms, chat, private messages, matchmaking)
     /api/friends/*  (list, request, accept, decline, remove)                                                           (friend list; needs supabase_friends.sql)
   ONLINE SAVE: while you are online the game uses a SEPARATE save (profile, chips, stones, adventure...) for the character you created,
   so the Bag / Shop / Armory / Adventure show YOUR ONLINE CHARACTER, never the offline one. Leaving online puts the offline save back. */
'use strict';
const ONLINE_API = 'https://death-bound-server.onrender.com';   // <- address of your Render web service (no slash at the end)
const ONLINE_SERVERS = 5;                                        // Server 1 .. Server 5
const ONLINE_SERVER_CAPACITY = 200;                              // players per server; the list shows Smooth / Busy / Full from this

const OnlineUI = (() => {
  // ---------- tiny helpers ----------
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) { const v = attrs[k]; if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (v != null) e.setAttribute(k, v); }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  };
  let root = null, view = null, session = null;   // session = { token, player }  (player.server / player.name / player.robot = the character you are playing)
  let curServer = 0, pickedRobot = 0;

  const css = `
#onl{position:fixed;inset:0;z-index:50;background:#0b1020;color:#eef3ff;font-family:var(--body,sans-serif);display:flex;align-items:center;justify-content:center;overflow:hidden}
#onl[hidden]{display:none}
#onl .center{display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;padding:16px;box-sizing:border-box;width:100%;height:100%;overflow:auto;background:radial-gradient(ellipse at 50% 30%,#18264a,#080c18)}
#onl .center.ldscr{background-image:var(--ldbg),radial-gradient(ellipse at 50% 30%,#18264a,#080c18);background-position:center;background-size:100% 100%;background-repeat:no-repeat}   /* 'Please wait' / connecting screens: the loading picture */
#onl .box{background:rgba(12,18,34,.92);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:18px 20px;max-width:min(94vw,520px);width:100%;box-sizing:border-box;text-align:center}
#onl h2{font-family:var(--disp,sans-serif);font-weight:400;font-size:24px;margin:0 0 8px;color:#ffc15a}
#onl p{margin:6px 0;color:#c9d4ee;font-size:16px;line-height:1.35}
#onl .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px}
#onl .code{font:700 clamp(15px,4.4vw,24px) 'Courier New',monospace;letter-spacing:1px;background:#050813;border:2px dashed #ffc15a;border-radius:10px;padding:12px 8px;margin:10px 0;color:#fff;user-select:all;-webkit-user-select:all;word-break:break-all}
#onl input.in{width:100%;box-sizing:border-box;font:700 18px 'Courier New',monospace;letter-spacing:1px;text-transform:uppercase;padding:12px;border-radius:10px;border:2px solid #34456e;background:#050813;color:#fff;text-align:center;user-select:text;-webkit-user-select:text}
#onl input.in.nm{font:700 22px var(--body,sans-serif);text-transform:none;letter-spacing:.5px}
#onl .err{color:#ff7a6d;min-height:20px;font-weight:700}
#onl .warn{color:#ffd27a;font-weight:700}
#onl .sub{margin:0;color:#9eacc9;font-size:15px}
/* server list */
#onl .servers{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;width:min(96vw,760px)}
#onl .sv{background:rgba(22,31,56,.92);border:2px solid rgba(255,255,255,.16);border-radius:14px;padding:12px 8px;cursor:pointer;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:92px;justify-content:center}
#onl .sv:hover,#onl .sv:active{border-color:#ffc15a;background:rgba(80,56,14,.9);box-shadow:0 0 18px rgba(255,193,90,.45)}
#onl .sv b{font:400 clamp(18px,3.4vh,26px) var(--disp,sans-serif);color:#ffd27a}
#onl .sv small{color:#9eacc9;font-size:13px}
#onl .sv .st{font-weight:700;font-size:13px;display:flex;align-items:center;gap:6px}
#onl .sv .st i{width:10px;height:10px;border-radius:50%;display:inline-block}
#onl .sv.full{opacity:.65}
#onl .sv .on{color:#dfe7ff;font-size:clamp(14px,2.6vh,18px)}
#onl .sv .on b{display:inline;font:700 1em var(--body,sans-serif);color:#fff}
#onl .sv .mine{display:flex;align-items:center;gap:6px;color:#fff;font-size:14px;max-width:100%}
#onl .sv .mine img{width:30px;height:30px;object-fit:contain}
#onl .sv .mine span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* server list = landscape scene: row of server cards on top of an animated chase (werewolf chasing robots on flat ground) */
#onl .svscene{position:relative;width:100%;height:100%;overflow:hidden;background:#0a0814}
#onl .svscene canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#onl .svui{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:clamp(6px,1.8vh,14px);padding:max(2.2vh,env(safe-area-inset-top,0px)) 12px 8px;box-sizing:border-box;pointer-events:none}
#onl .svui > *{pointer-events:auto}
#onl .svui h2{text-shadow:0 3px 0 #5a2a00,0 0 22px rgba(255,170,60,.55);font-size:clamp(22px,5.4vh,38px)}
#onl .svui .sub{text-shadow:0 2px 6px #000;font-size:clamp(12px,2.8vh,17px)}
#onl .svui .servers{grid-template-columns:repeat(5,1fr);width:min(96vw,1100px);gap:clamp(6px,1.4vw,14px)}
#onl .svui .sv{background:rgba(14,12,34,.78);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);min-height:0;padding:clamp(8px,2.2vh,16px) 6px;box-shadow:0 6px 18px rgba(0,0,0,.5)}
#onl .svui .row{margin-top:0}
@media (orientation:portrait){#onl .svui .servers{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}}
/* robot picker */
#onl .robots{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:min(96vw,900px)}
#onl .rb{background:rgba(22,31,56,.92);border:2px solid rgba(255,255,255,.14);border-radius:12px;padding:6px 4px;cursor:pointer;text-align:center;color:#fff}
#onl .rb img{width:100%;aspect-ratio:1;object-fit:contain;display:block}
#onl .rb b{display:block;font-size:clamp(11px,1.7vw,16px);letter-spacing:.5px}
#onl .rb.sel{border-color:#ffc15a;background:rgba(80,56,14,.9);box-shadow:0 0 18px rgba(255,193,90,.5)}
#onl .big{width:min(40vw,34vh,220px);aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.6))}
/* town */
#onl .town{position:relative;width:100%;height:100%;overflow:hidden;background:radial-gradient(ellipse at 50% 42%,#2aa3f0,#1568c6 58%,#0a3a86)}
#onl .stage{--sw:min(100vw,177.78vh);position:absolute;inset:0;background:url(assets/online/town.webp) 0 0/100% 100% no-repeat}
#onl .bd{position:absolute;transform:translateX(-50%);cursor:pointer;-webkit-tap-highlight-color:transparent}
#onl .bd img{width:100%;display:block;filter:drop-shadow(0 .7vw .7vw rgba(0,0,0,.35));transition:transform .15s,filter .15s;transform-origin:50% 90%;-webkit-user-drag:none;pointer-events:none}
#onl .bd:hover img,#onl .bd:active img{transform:scale(1.06);filter:drop-shadow(0 .7vw .7vw rgba(0,0,0,.35)) brightness(1.15)}
#onl .sign{position:absolute;left:50%;transform:translate(-50%,-50%);font:400 calc(var(--sw)*.0165)/1 var(--disp,sans-serif);color:#ffd34a;-webkit-text-stroke:calc(var(--sw)*.0025) #4a1f06;paint-order:stroke fill;text-shadow:0 .1em 0 #4a1f06;white-space:nowrap;pointer-events:none;letter-spacing:.5px}
#onl .sign.plank{padding:.35em .9em .4em;background:linear-gradient(#8a4a1c,#5c2a0c);border:calc(var(--sw)*.0025) solid #e0a53a;border-radius:.5em;box-shadow:0 .2em .4em rgba(0,0,0,.45)}
#onl .hero{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:none;z-index:30}
#onl .hero img{width:calc(var(--sw)*.095);filter:drop-shadow(0 .5vw .4vw rgba(0,0,0,.5))}
#onl .hero span{font:700 calc(var(--sw)*.0095) var(--body,sans-serif);background:rgba(12,18,34,.82);border:1px solid rgba(255,255,255,.3);border-radius:99px;padding:.1em .8em .15em;margin-bottom:.2em;white-space:nowrap}
#onl .top{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:6px 8px;background:linear-gradient(rgba(6,10,22,.85),rgba(6,10,22,0));z-index:5}
#onl .me{display:flex;align-items:center;gap:8px;background:rgba(12,18,34,.85);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:3px 12px 3px 4px}
#onl .me img{width:clamp(30px,6vh,48px);height:clamp(30px,6vh,48px);object-fit:contain;border-radius:8px;background:#1a2440}
#onl .me b{display:block;font-size:clamp(12px,2.4vh,17px);line-height:1.05}
#onl .me small{color:#ffc15a;font-size:clamp(10px,2vh,14px)}
#onl .sp{flex:1}
#onl .btn.sm{font-size:clamp(11px,2.3vh,15px);padding:6px 12px}
#onl .pop{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(4,6,14,.6)}
#onl .pop.wood{background:rgba(10,5,0,.62)}
#onl .wpnl{width:min(440px,86vw);background:url(assets/online/ui/wood_tile.png) padding-box;border:16px solid transparent;border-image:url(assets/online/ui/panel.png) 30 / 16px stretch;background-clip:padding-box;box-sizing:border-box;padding:6px 10px 10px;text-align:center;color:#fff2da;font-family:var(--body,sans-serif)}
#onl .watabs{display:flex;gap:8px;justify-content:center;margin:2px 0 8px}
#onl .watb{padding:7px 14px;border-radius:10px;font:400 15px/1 var(--disp,sans-serif);cursor:pointer;background:rgba(36,18,4,.55);border:2px solid rgba(255,224,160,.3)}#onl .watb.on{border-color:#ffd34a;color:#ffd34a}
#onl .wlst{height:min(240px,48vh);overflow-y:auto}#onl .wlst p{margin:14px 0;font-size:14px}
#onl .wiv{display:flex;align-items:center;gap:8px;padding:4px 6px;border-bottom:1px solid rgba(255,220,160,.12);text-align:left;font-size:14px}
#onl .wiv img{width:30px;height:30px;object-fit:contain;flex:none}#onl .wiv b{flex:1}#onl .wiv i{color:#ffd34a;font-style:normal;font-weight:700}
#onl .wiv{cursor:pointer}#onl .wiv.sel{background:rgba(255,211,74,.16);border-radius:8px 8px 0 0}
#onl .wact{display:flex;gap:8px;justify-content:flex-end;align-items:center;padding:6px;background:rgba(255,211,74,.1);border-bottom:1px solid rgba(255,220,160,.12);border-radius:0 0 8px 8px}
#onl .wact small{color:#cdb98f;font-size:13px;margin-right:auto}
#onl .wbtn{padding:6px 12px;border-radius:9px;font:400 14px/1 var(--disp,sans-serif);cursor:pointer;color:#fff;background:linear-gradient(#e0a53a,#9a5a14);border:2px solid #ffe3a0;text-shadow:0 1px 0 #4a1f06}
#onl .wbtn.red{background:linear-gradient(#d9503f,#8c2418);border-color:#ffb3a8}#onl .wbtn.off{background:#555;border-color:#888;color:#ccc;cursor:default;text-shadow:none}
#onl .wlst.big{height:min(300px,56vh)}
#onl .wpnl.hofp{width:min(600px,94vw)}
#onl .wlst.big.hof{width:100%;aspect-ratio:auto;object-fit:fill;filter:none;height:min(320px,56vh)}   /* FIX: the generic ".big" picture rule (square, ~34vh wide) used to squeeze the Hall list into a narrow strip */
#onl .hof .wiv{padding:6px 10px;font-size:15px;gap:10px}
#onl .hof .wiv b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#onl .hof .wiv i{flex:none;font-size:15px}
#onl .hof .wiv img,#onl .hof .wiv .lg{width:36px;height:36px}
#onl .hof .wiv .rk{min-width:40px}
@media (orientation:landscape) and (max-height:520px){#onl .wpnl.hofp{border-width:11px;border-image:url(assets/online/ui/panel.png) 30 / 11px stretch;padding:2px 10px 6px}#onl .hofp .hoft{font-size:17px !important;margin:0 0 3px !important}#onl .hofp .watabs{margin:0 0 5px}#onl .hofp .watb{padding:5px 14px;font-size:14px}#onl .wlst.big.hof{height:calc(100vh - 112px)}}
#onl .wiv .rk{font-style:normal;font-weight:700;min-width:34px;color:#cdb98f}#onl .wiv .rk.r1{color:#ffd34a}#onl .wiv .rk.r2{color:#dfe6f3}#onl .wiv .rk.r3{color:#e8955a}
#onl .wiv.me{background:rgba(127,208,255,.14);border-radius:8px}#onl .wiv small{display:block;color:#cdb98f;font-size:11px;font-weight:400}
#onl .wiv .lg{width:30px;height:30px;flex:none;border-radius:8px;background:rgba(255,211,74,.18);border:1px solid #e0a53a;display:flex;align-items:center;justify-content:center;font-size:14px}
#onl .pcard{display:flex;gap:12px;align-items:stretch;justify-content:center;--cs:min(62px,15vh);text-align:center}
#onl .pgrid{display:grid;grid-template-columns:repeat(4,var(--cs));grid-template-rows:repeat(4,var(--cs));gap:4px;flex:none}
#onl .cslot{position:relative;border:2px solid rgba(255,224,160,.28);border-radius:9px;background:rgba(20,10,2,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;padding:9px 1px 1px;min-width:0}
#onl .wpnl.lgw{border-width:11px;border-image:url(assets/online/ui/panel.png) 30 / 11px stretch;padding:2px 8px 6px}
#onl .lgp{width:min(900px,98vw);height:min(97vh,500px);display:flex;flex-direction:column;gap:4px}
#onl .lgtitle{flex:none;position:relative;height:clamp(28px,9vh,40px);background:url(assets/online/ui/banner.png) center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;font:400 clamp(15px,4.6vh,22px) var(--disp,sans-serif);color:#ffd34a;text-shadow:0 2px 0 #4a1f06}
#onl .lgx{position:absolute;right:5%;top:50%;transform:translateY(-50%);padding:3px 10px;font-size:13px}
#onl .lgstats{flex:none;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#onl .lgs{display:flex;gap:6px;align-items:center;padding:2px 9px;border-radius:8px;background:rgba(20,10,2,.55);border:1px solid rgba(255,224,160,.3);font:700 12px var(--body,sans-serif)}
#onl .lgs span{color:#cdb98f}#onl .lgs b{color:#fff}#onl .lgs.gold{border-color:#ffd34a}#onl .lgs.gold b{color:#ffd34a}
#onl .lgdark{background:rgba(22,11,3,.86) padding-box;border:8px solid transparent;border-image:url(assets/online/ui/panel_dark.png) 30 / 8px stretch;box-sizing:border-box;min-height:0}
#onl .lgmid{flex:1;min-height:0;display:flex;gap:6px}
#onl .lgleft{flex:1.35;display:flex;flex-direction:column;min-width:0;padding:0 2px}
#onl .lgleft p{margin:12px;font-size:13px}
#onl .lglist{flex:1;overflow-y:auto;min-height:0}
#onl .lgr{display:grid;grid-template-columns:minmax(0,1fr) 34px 72px 60px;align-items:center;gap:4px;padding:3px 6px;border-bottom:1px solid rgba(255,220,160,.12);text-align:left;font-size:13px;cursor:pointer}
#onl .lgr.n{grid-template-columns:minmax(0,1fr) 58px 72px}
#onl .lgr span{text-align:center;color:#ffd34a;font-weight:700}
#onl .lgr .nm{display:flex;align-items:center;gap:6px;text-align:left;min-width:0;color:#fff2da}
#onl .lgr .nm b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#onl .lgr .nm small{display:block;color:#cdb98f;font-size:10px;font-weight:400}
#onl .lgr .nm img{width:26px;height:26px;object-fit:contain;flex:none}
#onl .lgr .lgi{width:26px;height:26px;flex:none;border-radius:7px;background:rgba(255,211,74,.18);border:1px solid #e0a53a;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px}
#onl .lgr .st.on{color:#7dff9a}#onl .lgr .st.off{color:#9a8f7a}
#onl .lgr.me{background:rgba(127,208,255,.14)}#onl .lgr.sel{background:rgba(255,211,74,.18)}
#onl .lgr.lgh2{cursor:default;font:700 10px var(--body,sans-serif);text-transform:uppercase;letter-spacing:1px;color:#cdb98f;background:rgba(255,211,74,.08);border-radius:6px}
#onl .lgr.lgh2 span{color:#cdb98f;font-weight:700}
#onl .lgr.ap{grid-template-columns:minmax(0,1fr) auto auto;cursor:default}#onl .lgr.ap .wbtn{padding:5px 8px;font-size:12px}
#onl .lgapps{max-height:min(220px,40vh);overflow-y:auto;width:100%}
#onl .lgright{flex:1.25;display:flex;flex-direction:column;gap:5px;min-width:0}
#onl .lgboard{flex:1;display:flex;flex-direction:column;gap:4px;padding:0 2px;overflow:hidden;min-height:0}
#onl .lgbh{font:400 15px var(--disp,sans-serif);color:#ffd34a;flex:none}
#onl .lgnote{flex:1;min-height:0;margin:0;text-align:left;font-size:clamp(13px,3.6vh,16px);line-height:1.4;overflow-y:auto;white-space:pre-wrap;word-break:break-word;color:#e9dcc0}
#onl .lgta{flex:1;min-height:0;resize:none;background:#17171d;color:#fff;border:0;border-radius:6px;padding:5px;font:600 13px var(--body,sans-serif);outline:0;user-select:text;-webkit-user-select:text}
#onl .lgbtns{flex:none;display:flex;flex-wrap:wrap;gap:5px;justify-content:center}#onl .lgbtns .wbtn{padding:5px 9px;font-size:13px}
#onl .lgcl{flex:1.05;display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0}
#onl .lgcl .lgleft{flex:1;min-height:0}
#onl .lgcl .lgib{justify-content:center}
#onl .lgfoot{flex:none;display:flex;gap:6px}
#onl .lgfoot.n{flex-direction:row;align-items:center;justify-content:space-between}
#onl .lgfoot.m{flex-direction:column;align-items:stretch}
#onl .lgfoot.m .lgbtns{display:grid;grid-template-columns:auto auto;justify-content:center;gap:5px 8px}#onl .lgfoot.m .lgbtns.own{grid-template-columns:auto auto auto}
#onl .lgfoot .lgbtns .wbtn{text-align:center;white-space:nowrap;padding:6px 12px;font-size:clamp(13px,3.8vh,17px)}
#onl .lgfoot.n .lgbtns .wbtn{padding:8px 16px;font-size:clamp(14px,4.4vh,20px)}
#onl .lgfoot .lgib{justify-content:flex-start}
#onl .lgcr{flex:1.2;display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0}
#onl .lgcr .lgright{flex:1;min-height:52px}
#onl .lgbot{flex:none;display:flex;gap:6px;align-items:flex-end;justify-content:space-between}
#onl .lgib{display:flex;gap:6px;align-items:flex-end}
#onl .lgib button{border:0;background:none;padding:0;cursor:pointer;height:clamp(34px,10vh,48px);transition:transform .1s,filter .1s}
#onl .lgib button img{height:100%;display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55));pointer-events:none}
#onl .lgib button:active{transform:translateY(-3px) scale(1.07);filter:brightness(1.15)}
#onl .pop.lgtop{align-items:flex-start;padding-top:1.5vh}#onl .lgta.big{flex:none;width:100%;box-sizing:border-box;height:min(32vh,220px);font-size:15px;line-height:1.35}
#onl .lgin{width:90%;box-sizing:border-box;background:#17171d;color:#fff;border:0;border-radius:6px;padding:8px;font:600 15px var(--body,sans-serif);outline:0;text-align:center;user-select:text;-webkit-user-select:text}
#onl .lgmsg{margin:0;min-height:16px;color:#ff8a7a;font:700 12px var(--body,sans-serif)}
#onl .lgc{font:700 13px var(--body,sans-serif);color:#cdb98f;display:flex;gap:5px;align-items:center;justify-content:center;flex-wrap:wrap}#onl .lgc b{color:#ffd34a}
#onl .lgchip{width:18px;height:18px;object-fit:contain}
#onl .lgshop{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#onl .lgsec{display:block;width:100%;margin:6px 0 2px;color:#ffd34a;font:700 11px var(--body,sans-serif);text-transform:uppercase;letter-spacing:1px;text-align:center}
#onl .lgstats.m .lglv{margin-right:auto}#onl .lgstats.m::after{content:'';margin-left:auto}#onl .cslot.lgn.lock img{filter:grayscale(1) brightness(.6)}
#onl .lgfit{width:min(430px,96vw);max-height:97vh;overflow-y:auto}#onl .lgfit .idet{width:100%;gap:4px}
#onl .lgblist{width:100%;display:flex;flex-direction:column;gap:3px}#onl .lgbr{display:grid;grid-template-columns:70px 52px minmax(0,1fr) 104px;align-items:center;gap:6px;padding:2px 8px;min-height:30px;border-radius:7px;background:rgba(22,11,3,.82);font:700 13px var(--body,sans-serif);color:#fff2da;text-align:left}
#onl .lgbr em{font-style:normal;color:#7dff9a;font-size:15px}#onl .lgbr small{color:#cdb98f;font-size:11px;text-align:right}#onl .lgbr.on{border:1px solid #ffd34a}#onl .lgbr .wbtn{padding:4px 6px;font-size:12px;text-align:center}#onl .lgbr .lgon{color:#7dff9a;text-align:center}#onl .lgbr .lgoff{color:#8d8270;text-align:center}#onl .lgbr .wbtn.poor{filter:grayscale(1) brightness(.75)}
#onl .lgprog{position:relative;width:100%;height:18px;border-radius:9px;background:#17171d;overflow:hidden;border:1px solid #e0a53a}#onl .lgprog i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#5be37a,#2a8f45)}#onl .lgprog span{position:relative;display:block;text-align:center;font:700 12px/18px var(--body,sans-serif);color:#fff;text-shadow:0 1px 2px #000}
#onl .lgqk{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#onl .lgqk .wbtn{padding:4px 10px;font-size:12px}
#onl .hof .wiv .hlv{flex:none;font:700 13px var(--body,sans-serif);font-style:normal;min-width:0;padding:2px 8px;border-radius:7px;color:#4a1f06;background:linear-gradient(#ffe27a,#e0a53a)}
#onl .cslot.lgn{width:78px;height:92px;padding:8px 2px 2px}#onl .lgn b{font-size:10px;white-space:normal;text-align:center;line-height:1.1}#onl .lgn .cost{font:700 10px var(--body,sans-serif);color:#ffd34a}
#onl .cslot.tap{cursor:pointer}#onl .cslot.tap:active{filter:brightness(1.3)}
#onl .idet{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
#onl .idet img{width:84px;height:84px;object-fit:contain;border:2px solid var(--rc,#aab4cc);border-radius:12px;background:rgba(20,10,2,.55);padding:6px;box-sizing:content-box}
#onl .idet .in{font:400 19px/1.1 var(--disp,sans-serif);color:#ffd34a}
#onl .idet .in u{text-decoration:none;margin-left:6px;font:700 12px var(--body,sans-serif);padding:2px 5px;border-radius:5px;background:#b8360f;color:#fff;vertical-align:middle}
#onl .idet small{color:var(--rc,#cdb98f);font:700 11px var(--body,sans-serif);text-transform:uppercase;letter-spacing:1px}
#onl .idet .st{display:flex;flex-direction:column;gap:2px;font:700 13px var(--body,sans-serif)}
#onl .idet .pos{color:#8dff9a}#onl .idet .neg{color:#ff8a7a}#onl .idet .dim{color:#cdb98f}
#onl .idet p{margin:0;color:#e9dcc0;font:400 12px/1.35 var(--body,sans-serif)}
#onl .cslot.myth{background:url(assets/ui/mythical_background.png) center/cover}#onl .cslot.has{border-color:var(--rc,#aab4cc);box-shadow:inset 0 0 8px rgba(0,0,0,.5)}
#onl .cslot small{position:absolute;top:0;left:0;right:0;font:700 7px var(--body,sans-serif);color:#cdb98f;text-transform:uppercase;text-align:center;white-space:nowrap;overflow:hidden}
#onl .cslot img{width:58%;height:auto;max-height:58%;object-fit:contain;pointer-events:none}
#onl .cslot b{font-size:7.5px;line-height:1.1;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff2da}
#onl .cslot u{position:absolute;top:8px;left:2px;text-decoration:none;font:700 9px/12px var(--body,sans-serif);padding:0 3px;border-radius:4px;background:#b8360f;color:#fff}
#onl .cslot span{color:rgba(255,255,255,.22);font-size:10px}
#onl .cport{grid-area:1/2/4/4;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,224,160,.2);display:flex;align-items:center;justify-content:center;overflow:hidden}
#onl .cport img{width:94%;height:94%;object-fit:contain;filter:drop-shadow(0 4px 4px rgba(0,0,0,.5))}
#onl .pinfo{display:flex;flex-direction:column;justify-content:center;gap:7px;min-width:112px;max-width:150px}
#onl .pinfo .nm{font:400 19px/1.1 var(--disp,sans-serif);color:#ffd34a;word-break:break-word}#onl .pinfo small{color:#cdb98f;font-size:12px}
#onl .pinfo .pw{font:700 12px var(--body,sans-serif);color:#cdb98f;text-transform:uppercase;letter-spacing:1px}#onl .pinfo .pw b{display:block;font:400 24px/1.1 var(--disp,sans-serif);color:#fff;letter-spacing:0}
#olNotif{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;max-width:94vw}
#olNotif .nb{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;background:rgba(36,18,4,.95);border:3px solid #ffd34a;box-shadow:0 6px 18px rgba(0,0,0,.6);font:600 15px var(--body,sans-serif);color:#fff2da}
#olNotif .nb button{flex:none;min-width:72px;height:34px;padding:0 12px;border-radius:9px;cursor:pointer;color:#fff;font:400 15px var(--disp,sans-serif);background:linear-gradient(#e0a53a,#9a5a14);border:2px solid #ffe3a0;text-shadow:0 1px 0 #4a1f06}
#olNotif .nb button.off{background:linear-gradient(#6b6b6b,#3a3a3a);border-color:#aaa}
/* chat box (bottom left) + icon bar (bottom right) */
#onl .chat{--cw:clamp(250px,37vw,500px);position:absolute;left:max(6px,env(safe-area-inset-left,0px));bottom:max(6px,env(safe-area-inset-bottom,0px));width:var(--cw);aspect-ratio:697/350;background:url(assets/online/chat.webp) 0 0/100% 100% no-repeat;z-index:10;font-size:calc(var(--cw)/40)}
#onl.nochat .town .chat{display:none !important}   /* Settings: Chat box OFF */
#onl .chat .t{position:absolute;top:4%;height:14%;cursor:pointer}
#onl .chat .ti{position:absolute;top:3.4%;height:16%;pointer-events:none;-webkit-user-drag:none}
#onl .chat .pdot{position:absolute;left:65.5%;top:1.5%;width:3.4%;aspect-ratio:1;border-radius:50%;background:#ff3b30;border:.15em solid #fff;display:none;pointer-events:none}
#onl .chat .log .pm{cursor:pointer}#onl .chat .log .pm b{color:#7fd0ff}
#onl .chat .log{position:absolute;left:13.3%;right:9%;top:21%;bottom:18.5%;overflow-y:auto;line-height:1.28;color:#e6ecff;text-shadow:0 1px 2px #000;user-select:text;-webkit-user-select:text;scrollbar-width:none;word-break:break-word}
#onl .chat .log::-webkit-scrollbar{display:none}
#onl .chat .log div{margin:0 0 .15em}
#onl .chat .log b{color:#ffc15a}
#onl .chat .log b.nm{cursor:pointer;text-decoration:underline}
#onl .chat .log i{color:#8fe0a0;font-style:normal}
#onl .chat .up,#onl .chat .dn{position:absolute;left:91.6%;width:4.6%;height:8.5%;cursor:pointer}
#onl .chat .up{top:22.5%}#onl .chat .dn{top:72%}
#onl .chat input{position:absolute;left:13.5%;width:56%;top:85%;height:11%;background:#17171d;border-radius:.4em;border:0;outline:0;color:#fff;font:600 1em var(--body,sans-serif);padding:0 .4em;user-select:text;-webkit-user-select:text}
#onl .chat input::placeholder{color:#8c95a8}
#onl .chat .em{position:absolute;left:72%;top:84.5%;width:6.4%;height:12%;cursor:pointer}
#onl .chat .send{position:absolute;left:80.6%;top:84.5%;width:16.2%;height:12.5%;cursor:pointer;border-radius:.6em}
#onl .chat .send:active{background:rgba(255,255,255,.25)}
#onl .ibar{position:absolute;right:max(8px,env(safe-area-inset-right,0px));bottom:max(8px,env(safe-area-inset-bottom,0px));display:flex;gap:clamp(4px,.8vw,10px);align-items:flex-end;z-index:10}
#onl .ibar button{border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;height:clamp(40px,12vh,74px);transition:transform .12s,filter .12s}
#onl .ibar button img{height:100%;display:block;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55));pointer-events:none}
#onl .ibar button:hover,#onl .ibar button:active{transform:translateY(-3px) scale(1.07);filter:brightness(1.15)}
#onl .ibar button,#onl .lgib button{position:relative}
#onl .mbadge{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#e8402f;border:2px solid #fff2da;color:#fff;font:700 11px/14px var(--body,sans-serif);font-style:normal;text-align:center;pointer-events:none}
@media (orientation:landscape) and (max-height:520px){#onl .box{padding:12px 14px}#onl h2{font-size:20px}#onl .center{gap:8px;padding:8px}}
`;

  function ensure() {
    if (root) return;
    document.head.append(h('style', null, css));
    root = h('div', { id: 'onl', hidden: '' }); document.body.append(root);
    if (!document.getElementById('toast')) document.body.append(h('div', { id: 'toast' }));
  }
  const set = (...kids) => { root.replaceChildren(...kids); };
  const toastMsg = m => { const t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toastMsg.k); toastMsg.k = setTimeout(() => t.classList.remove('on'), 2200); };
  const beep = () => { try { Snd.init(); Snd.play('beep'); } catch (e) { } };
  const btn = (txt, fn, cls) => h('button', { class: 'btn' + (cls ? ' ' + cls : ''), onclick: () => { beep(); fn(); } }, txt);
  const robots = () => Assets.robots.robots;
  const robotOf = i => robots()[i] || robots()[0];
  const robotImg = (r, cls) => h('img', { src: 'assets/robots/front/' + r.id + '.webp', alt: '', class: cls || null });

  // ---------- separate ONLINE save (keys are prefixed while you are online) ----------
  const GAME_KEYS = ['profile', 'chips', 'coins', 'stones', 'amu', 'adv', 'wins', 'sup1', 'setup', 'quests', 'daily'];
  let ns = null, setupBackup = null, storePatched = false, legacyGet = () => null;   // legacyGet: reads the OLD shared 'coins' value (before coins had their own per-character key)

  // ---------- CLOUD SAVE: a copy of this character's progress lives on the server, tied to your code ----------
  // Items, chips, stones, level / XP and Adventure progress are uploaded while you play and loaded again when you log in on a new phone / after a re-install.
  const CLOUD_KEYS = ['profile', 'chips', 'coins', 'stones', 'sup1', 'adv', 'wins', 'stones2', 'stones3', 'stones4', 'stones5', 'amu1', 'amu2', 'amu3', 'quests', 'daily'];
  const Cloud = (() => {
    let ready = false, dirty = false, timer = 0, gen = 0, retry = 0, waiting = null;
    const tKey = () => 'rwo_cloudt_' + ns;
    const lastT = () => { try { return +localStorage.getItem(tKey()) || 0; } catch (e) { return 0; } };
    const setT = (k, t) => { try { localStorage.setItem(k, String(t)); } catch (e) { } };
    const collect = () => { const o = {}; for (const k of CLOUD_KEYS) { const v = store.get(k, null); if (v !== null && v !== undefined) o[k] = v; } return o; };
    const svOf = () => (session && session.player && session.player.server) || curServer;
    function restore(obj, t) {
      for (const k of CLOUD_KEYS) if (obj[k] !== undefined && obj[k] !== null) store.set(k, obj[k]);
      Profile.data = null; Profile.load();
      try { const idx = Math.max(0, Math.min(session.player.robot | 0, robots().length - 1)); if (Profile.data.char !== idx) { Profile.data.char = idx; Profile.ensureWeapon(); Profile.save(); } } catch (e) { }
      try { Wallet.refresh(); Stones.refresh(); } catch (e) { }
      try { Coins.refresh(); } catch (e) { }
      setT(tKey(), t);
    }
    async function sync(had, g) {   // returns true when the cloud copy was checked
      let r; const sess = session, sv = svOf(), key = tKey();
      try { r = await api('/api/save/get', { server: sv }, sess.token); }
      catch (e) { if (e.status === 401) return false; if (g === gen && ns && retry++ < 6) setTimeout(() => { if (g === gen && ns) sync(had, g); }, 10000); return false; }
      if (g !== gen || !ns || key !== tKey()) return false;
      const lt = had ? lastT() : 0; let take = false;
      if (r.save && r.t > lt) {
        take = !had || lt > 0;   // fresh install, or the server copy is newer than what this phone last synced
        if (had && lt === 0) { try { const o = JSON.parse(r.save), sl = (o.profile && o.profile.lvl) | 0; take = sl > Profile.level(); } catch (e) { take = false; } }   // two phones that never synced: keep the stronger character
      }
      if (take) { try { restore(JSON.parse(r.save), r.t); toast0('Your saved progress is back!'); } catch (e) { } ready = true; dirty = false; settleOldCoins(); if (dirty) flush(false); return true; }
      ready = true;
      if (had && (!r.save || lt > r.t || r.t === 0)) { dirty = true; }   // the server has nothing (or an older copy): back up this phone's progress now
      settleOldCoins();
      if (dirty) flush(false);
      return true;
    }
    const toast0 = m => { try { toastMsg(m); } catch (e) { } };
    // Coins used to live in one shared key that was never uploaded, so a re-install / new phone started at 0.
    // The first time this phone logs in after the fix, the coins from that old key are ADDED to this character's coins (once only).
    function settleOldCoins() {
      try {
        const fk = 'rwo_coins_moved'; if (localStorage.getItem(fk)) return;
        const x = legacyGet('coins') | 0;
        if (x > 0) { store.set('coins', Math.max(0, (store.get('coins', 0) | 0) + x)); try { Coins.refresh(); } catch (e) { } toast0('Your old coins were added: +' + x.toLocaleString()); }
        localStorage.setItem(fk, '1'); dirty = true;
      } catch (e) { }
    }
    async function flush(unload) {
      if (!ready || !dirty || !ns || !session) return; clearTimeout(timer);
      const snap = JSON.stringify(collect()), t = Date.now(), key = tKey(), sess = session, sv = svOf(); dirty = false;
      try {
        if (unload && snap.length < 55000) { fetch(ONLINE_API + '/api/save/put', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.token }, body: JSON.stringify({ server: sv, t, save: snap }) }).catch(() => { }); setT(key, t); }
        else { await api('/api/save/put', { server: sv, t, save: snap }, sess.token); setT(key, t); }
      } catch (e) {
        if (e && e.status === 409) { ready = false; toast0('This character was saved on another phone. Leave online mode and come back to load it.'); return; }
        if (e && e.status === 401) return;
        dirty = true; if (!unload) timer = setTimeout(() => flush(false), 15000);
      }
    }
    return {
      begin(had) { ready = false; dirty = false; retry = 0; clearTimeout(timer); const g = ++gen; waiting = sync(had, g).then(ok => ({ ok, had })); },
      wait() { return waiting || Promise.resolve({ ok: true, had: true }); },
      mark() { if (!ready || !ns) return; dirty = true; clearTimeout(timer); timer = setTimeout(() => flush(false), 5000); },
      flush,
    };
  })();
  document.addEventListener('visibilitychange', () => { if (document.hidden) Cloud.flush(true); });
  window.addEventListener('pagehide', () => Cloud.flush(true));
  function patchStore() {
    if (storePatched) return; storePatched = true;
    const g = store.get.bind(store), st = store.set.bind(store); legacyGet = k => g(k, null);
    store.get = (k, d) => g(ns && GAME_KEYS.includes(k) ? ns + k : k, d);
    store.set = (k, v) => { st(ns && GAME_KEYS.includes(k) ? ns + k : k, v); if (ns && CLOUD_KEYS.includes(k)) Cloud.mark(); };
    const R = Profile.render;   // the Bag shows the NAME you gave your online character
    Profile.render = function () {
      const r = R.apply(this, arguments);
      if (ns && session) try { const e = document.querySelector('.pf-name'); if (e && e.firstChild && e.firstChild.nodeType === 3) e.firstChild.nodeValue = session.player.name; } catch (e) { }
      return r;
    };
  }
  function activateChar() {
    try {
      patchStore(); patchShop(); if (!ns) setupBackup = JSON.stringify(UI.setup);
      const wasNs = ns; ns = 'on_' + String(session.player.id || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 10) + '_s' + (session.player.server || curServer) + '_';
      const had = store.get('profile', null) !== null; if (!wasNs) Cloud.begin(had);   // check the cloud copy BEFORE the empty profile of a new install gets saved
      Profile.data = null; Profile.load();
      const idx = Math.max(0, Math.min(session.player.robot | 0, robots().length - 1));
      if (Profile.data.char !== idx || !Profile.data.picked) { Profile.data.char = idx; Profile.data.picked = true; Profile.ensureWeapon(); Profile.save(); }
      UI.setup = store.get('setup', null) || JSON.parse(setupBackup); UI.setup.teams[0].robot = idx; store.set('setup', UI.setup);
    } catch (e) { }
  }
  function deactivateChar() {   // back to the OFFLINE save
    if (!ns) return; Cloud.flush(true); try { Quests.stop(); } catch (e) { } try { Daily.stop(); } catch (e) { } ns = null; unpatchShop();
    try { Profile.data = null; Profile.load(); if (setupBackup) UI.setup = JSON.parse(setupBackup); } catch (e) { } setupBackup = null;
  }
  function myInfo() {   // level + weapon + equipment, shown to other players
    try {
      if (!Profile.data) Profile.load(); const r = robotOf(session.player.robot), worn = Profile.eqOf(r.id);
      const w = (worn.weapon && itemById(worn.weapon)) || weaponItemFor(r.id);
      let power; try { power = Adventure.myPower(); } catch (e2) { }
      let eq; try {   // what I wear: { slot: [itemId, upgradeLevel] } (the Hall of Fame shows it to other players)
        eq = {}; for (const k of ['weapon', 'helmet', 'ring1', 'ring2', 'armor', 'shoes', 'heal', 'wings', 'neck', 'glove']) { const id = worn[k] || (k === 'weapon' && w && w.id); if (id) eq[k] = [baseId(id), Profile.lvl(id)]; }
      } catch (e2) { eq = undefined; }
      return { lv: Profile.level(), power, weapon: w ? { name: w.name, img: Profile.imgOf(w), lv: Math.min(12, Profile.lvl(worn.weapon || w.id) | 0) } : undefined, eq };
    } catch (e) { return {}; }
  }

  // ---------- LIVE: one poll every ~1.5 s while you are in the town / arena (heartbeat + online list + rooms + chat) ----------
  const chatLog = [], chatDraws = [], pmLog = [];
  const leagueLog = []; let myLg = null;   // my league chat + which league I am in ({ id, name } or null), both come with the live poll
  let pmSince = 0, chatTab = 'all', pmPeer = null, pmUnread = false, friendList = [];   // chat tab: 'all' | 'league' | 'private'; pmPeer = who your Private messages go to
  window.OnlineLeague = { pct: () => (myLg ? Math.max(0, Math.min(5, myLg.bonus | 0)) * 10 : 0) };   // my League Bonus in %, used by the Forge (forge_server.js) and the Profile upgrade button
  const redrawChats = () => { for (let i = chatDraws.length - 1; i >= 0; i--) { if (!chatDraws[i].ok()) chatDraws.splice(i, 1); else chatDraws[i].draw(); } };
  const Live = (() => {
    let on = false, srv = 0, since = 0, lsince = 0, last = null, timer = null, inflight = false, eqSent = '', eqAt = 0;
    const subs = new Set();
    const apply = j => {
      last = j; if (j.seq < since) since = 0; else since = j.seq;
      try { if (window.tagPlayers) tagPlayers(j); } catch (e) { }   // level + league of every player, for the name tag in fights (render_server.js)
      if (j.chat && j.chat.length) { for (const m of j.chat) chatLog.push({ who: m.who, id: m.id, text: m.text }); while (chatLog.length > 80) chatLog.shift(); redrawChats(); }
      if (j.lg !== undefined) { const id = j.lg ? j.lg.id : null; if ((myLg && myLg.id) !== id) { leagueLog.length = 0; lsince = 0; if (!id && chatTab === 'league') chatTab = 'all'; redrawChats(); } myLg = j.lg || null; try { session.player.league = id; } catch (e) { } }
      if (j.lchat && j.lchat.length) { for (const m of j.lchat) leagueLog.push({ who: m.who, id: m.id, text: m.text }); while (leagueLog.length > 80) leagueLog.shift(); redrawChats(); }
      if (j.lseq != null) lsince = j.lseq;
      if (j.pmSeq != null && j.pmSeq < pmSince) pmSince = 0;   // the server was restarted
      if (j.pm && j.pm.length) {   // private messages (sent to me, or sent by me: the server echoes both)
        const myId = session && session.player && session.player.id; let got = false;
        for (const m of j.pm) { if (m.id <= pmSince) continue; pmSince = m.id; got = true; const mine = m.from.id === myId;
          pmLog.push({ mine, peer: mine ? m.to : m.from, text: m.text });
          if (!mine) { if (!pmPeer) pmPeer = m.from; if (chatTab !== 'private') { pmUnread = true; toastMsg('PM from ' + m.from.name + ': ' + String(m.text).slice(0, 40)); } } }
        while (pmLog.length > 80) pmLog.shift(); if (got) redrawChats();
      }
      if (j.notes && j.notes.length) { for (const n of j.notes) { toastMsg(n); if (/^League contribution \+/.test(n)) questEv('league_contrib'); } refreshFriends(); }
      try { globalAlerts(j); } catch (e) { }
      subs.forEach(f => { try { f(j); } catch (e) { } });
    };
    const call = async (path, body) => {
      const inf = myInfo(), es = inf.eq ? JSON.stringify(inf.eq) : '', now = Date.now();
      if (es && es === eqSent && now - eqAt < 30000) delete inf.eq; else if (es) { eqSent = es; eqAt = now; }
      const j = await api((/^(adv|league)\//.test(path) ? '/api/' : '/api/arena/') + path, Object.assign({ server: srv, since, pmSince, lsince }, inf, body || {}), session.token); apply(j); return j;
    };
    const tick = async () => {
      if (!on) return; if (!inflight) { inflight = true; try { await call('poll'); } catch (e) { if (e.status === 401) { stop(); return expired(); } } inflight = false; }
      if (on) timer = setTimeout(tick, root && root.hidden ? 2500 : 1500);   // slower while the Bag / Shop is open, but still fast enough to get invitations
    };
    const start = server => { stop(); on = true; srv = server; since = 0; lsince = 0; leagueLog.length = 0; myLg = null; last = null; eqSent = ''; chatLog.length = 0; pmLog.length = 0; pmSince = 0; pmPeer = null; pmUnread = false; chatTab = 'all'; friendList = []; timer = setTimeout(tick, 0); };
    const stop = () => { on = false; clearTimeout(timer); inflight = false; subs.clear(); Notif.clear(); };
    return { start, stop, call, subscribe: f => { subs.add(f); if (last) f(last); return () => subs.delete(f); }, get last() { return last; }, get running() { return on; }, nudge: () => { if (on) { clearTimeout(timer); timer = setTimeout(tick, 0); } } };
  })();

  // ---------- server calls ----------
  // ---------- PLAY INTEGRITY: proves to the server that this is the real game installed from Google Play ----------
  // The app (MainActivity) gives the page AndroidApp.requestIntegrity(nonce, id) and answers with window.__dbIntegrityResult(id, token, error).
  // Once per login: nonce from the server -> token from Google (through the app) -> back to the server. If the server answers 403 INTEGRITY, api() runs it again and retries.
  const integ = { p: {}, fail: {}, id: 0 };
  const appBridge = () => { try { return window.AndroidApp || (window.parent && window.parent.AndroidApp) || null; } catch (e) { return null; } };
  async function integrityRun(token) {
    const A = appBridge(); if (!A || typeof A.requestIntegrity !== 'function') throw new Error('integrity not available');
    const n = await api('/api/integrity/nonce', {}, token); if (n.verified) return;
    const tok = await new Promise((res, rej) => {
      const id = ++integ.id, P = window.parent || window, to = setTimeout(() => rej(new Error('integrity timeout')), 12000);
      P.__dbIntegrityResult = (rid, t, err) => { if (rid !== id) return; clearTimeout(to); t ? res(t) : rej(new Error(err || 'integrity failed')); };
      try { A.requestIntegrity(n.nonce, id); } catch (e) { clearTimeout(to); rej(e); }
    });
    await api('/api/integrity/verify', { token: tok }, token);
  }
  function integrityGate(token, force) {   // errors are swallowed on purpose: the SERVER decides (in 'log' mode it never blocks)
    if (!force) { if (integ.p[token]) return integ.p[token]; if (Date.now() - (integ.fail[token] || 0) < 60000) return Promise.resolve(); }
    return integ.p[token] = integrityRun(token).catch(() => { integ.fail[token] = Date.now(); delete integ.p[token]; });
  }
  async function api(path, body, token, retried) {
    if (/YOUR-SERVER/.test(ONLINE_API)) throw new Error('The online server address is not set yet.');
    if (token && !retried && !/\/integrity\//.test(path)) await integrityGate(token);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), /\/(poll|report|fight|board)$/.test(path) ? 10000 : 75000);   // a free Render server can need ~1 minute to wake up (login etc.) - but the polls / fight / report calls of a running game give up after 10 s, so a lost signal is noticed fast instead of hanging for over a minute
    try {
      const r = await fetch(ONLINE_API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}), signal: ctl.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 403 && j.code === 'INTEGRITY' && token && !retried && !/\/integrity\//.test(path)) { delete integ.p[token]; await integrityGate(token, true); return api(path, body, token, true); }   // not verified (server restarted / first call): verify now, then try again once
        const e = new Error(j.error || 'Server error'); e.status = r.status; throw e;
      }
      return j;
    } catch (e) { if (e.name === 'AbortError') throw new Error('The server did not answer. Try again.'); if (e instanceof TypeError) throw new Error('Cannot reach the online server. Check your internet and try again.'); throw e; }
    finally { clearTimeout(t); }
  }
  // ---------- friends: calls + list ----------
  const fapi = (p, b) => api('/api/friends/' + p, Object.assign({ server: session.player.server || curServer }, myInfo(), b || {}), session.token);
  async function refreshFriends() {
    try { const j = await fapi('list'); friendList = j.friends || []; } catch (e) { if (e.status === 401) expired(); }
    return friendList;
  }

  // ---------- banners that show ON ANY SCREEN (invitations + friend requests): they live on the page body, not inside the arena / adventure screens ----------
  const Notif = (() => {
    const seen = new Set(); let box = null;
    const el = () => { if (!box || !box.isConnected) { box = h('div', { id: 'olNotif' }); document.body.append(box); } return box; };
    const show = (key, text, acts) => {
      if (seen.has(key)) return; seen.add(key); if (seen.size > 300) seen.delete(seen.values().next().value);
      const b = h('div', { class: 'nb' }, h('span', null, text), acts.map(a => h('button', { class: a.off ? 'off' : null, onclick: () => { beep(); b.remove(); if (a.fn) a.fn(); } }, a.t)));
      el().append(b); setTimeout(() => b.remove(), 22000);
    };
    return { show, clear: () => { if (box) box.replaceChildren(); } };
  })();
  let advRejoinAt = 0, arenaRejoinAt = 0;
  function globalAlerts(j) {   // called for every answer of the live poll, wherever the player is (town, Bag, Shop, Armory, other lobby)
    if (!session || !root) return;
    if (j.mail != null) { if (j.mail > mailN) toastMsg(j.mail === 1 ? 'You have new mail in your envelope!' : 'You have ' + j.mail + ' items in your envelope!'); mailN = j.mail | 0; }
    paintMailBadge();
    try {   // RECONNECT: I closed the game / lost signal while my party was still playing a stage: take me back into it
      const adv = typeof AdvLobbyUI !== 'undefined' ? AdvLobbyUI : null;
      if (j.myAdv && j.myAdv.state === 'running' && j.myAdv.run && Date.now() - advRejoinAt > 15000 && (!adv || !adv.canRejoin || adv.canRejoin(j)) && !(!root.hidden && root.querySelector('.av'))) {
        advRejoinAt = Date.now(); toastMsg('Your party is still playing! Rejoining...');
        try { if (typeof ArenaUI !== 'undefined' && ArenaUI.close) ArenaUI.close(); } catch (e) { }
        if (fromTown) { retFn = openAdventure; try { UI.show('title'); } catch (e) { backToTown(); } } else { root.hidden = false; openAdventure(); }
        return;
      }
    } catch (e) { }
    try {   // RECONNECT (Arena): I closed the game / lost the signal while my fight was still going: take me back into it (the battle is rebuilt from the server's log)
      const mr = j.myRoom, ongoing = false /* Arena: a player who left a fight, closed the game or lost the connection is OUT for good: no way back (see markOut in server.js) */ && !!((mr && mr.state === 'vs' && mr.fight && mr.match) || j.myFight), inFight = typeof ArenaFight !== 'undefined' && ArenaFight.active && ArenaFight.active(), onArena = !root.hidden && !!root.querySelector('.ar');
      if (ongoing && !inFight && !onArena && Date.now() - arenaRejoinAt > 15000) {
        arenaRejoinAt = Date.now(); toastMsg('Your fight is still going! Rejoining...');
        try { if (typeof AdvLobbyUI !== 'undefined' && AdvLobbyUI.close) AdvLobbyUI.close(); } catch (e) { }
        if (fromTown) { retFn = openArena; try { UI.show('title'); } catch (e) { backToTown(); } } else { root.hidden = false; openArena(); }
        return;
      }
    } catch (e) { }
    const fighting = (j.myRoom && (j.myRoom.state === 'vs' || j.myRoom.state === 'searching')) || (j.myAdv && (j.myAdv.state === 'starting' || j.myAdv.state === 'running'));
    if (fighting) return;   // not in the middle of a fight / run: it shows after (the invitation lives 60 s)
    for (const iv of j.lgInvites || []) Notif.show('l:' + iv.league.id + ':' + iv.at, iv.from.name + ' invites you to the league ' + iv.league.name, [{ t: 'Join', fn: async () => {
      try { await lapi('join', { id: iv.league.id }); toastMsg('You joined the league ' + iv.league.name + '!'); Live.nudge(); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not join.'); } } }, { t: 'No', off: 1 }]);
    const onScreen = c => !root.hidden && !!root.querySelector('.' + c);   // the Arena / Adventure screens show their own banner
    for (const iv of j.fReq || []) Notif.show('f:' + iv.from.id + ':' + iv.at, iv.from.name + ' wants to be your friend', [{ t: 'Accept', fn: () => friendAct('accept', iv.from.id) }, { t: 'No', off: 1, fn: () => friendAct('decline', iv.from.id, true) }]);
    if (!onScreen('ar')) for (const iv of j.invites || []) Notif.show('a:' + iv.from.id + ':' + iv.at, iv.from.name + ' invites you to Arena Room ' + iv.room, [{ t: 'Join', fn: () => joinInvite('arena', iv.room) }, { t: 'No', off: 1 }]);
    if (!onScreen('av')) for (const iv of j.advInvites || []) Notif.show('v:' + iv.from.id + ':' + iv.at, iv.from.name + ' invites you to Adventure Room ' + iv.room, [{ t: 'Join', fn: () => joinInvite('adv', iv.room) }, { t: 'No', off: 1 }]);
  }
  async function friendAct(op, from, quiet) {
    try { await fapi(op, { from }); if (op === 'accept') { refreshFriends(); Live.nudge(); } }
    catch (e) { if (e.status === 401) return expired(); if (!quiet) toastMsg(e.message || 'Could not do that.'); }
  }
  async function joinInvite(kind, room) {   // accept an invitation from any screen: join the room on the server, then open the Arena / Adventure room
    try { await Live.call(kind === 'arena' ? 'join' : 'adv/join', { room }); }
    catch (e) { if (e.status === 401) return expired(); return toastMsg(e.message || 'Could not join that room.'); }
    try { if (typeof ArenaUI !== 'undefined' && ArenaUI.close) ArenaUI.close(); } catch (e) { }
    try { if (typeof AdvLobbyUI !== 'undefined' && AdvLobbyUI.close) AdvLobbyUI.close(); } catch (e) { }
    const go = kind === 'arena' ? openArena : openAdventure;
    if (fromTown) { retFn = go; try { UI.show('title'); } catch (e) { backToTown(); } }   // the Bag / Shop / Armory is open: leave it first, it brings us back to `go`
    else { root.hidden = false; go(); }
  }

  const busy = msg => set(h('div', { class: 'center ldscr' }, h('div', { class: 'box' }, h('h2', null, 'Please wait'), h('p', null, msg))));

  // ---------- 1. guest login ----------
  function welcome(err) {
    const inp = h('input', { class: 'in', placeholder: 'RW-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', maxlength: '40', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
    const un = h('input', { class: 'in nm', placeholder: 'Username', maxlength: '16', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
    const pw = h('input', { class: 'in nm', type: 'password', placeholder: 'Password', maxlength: '64', autocomplete: 'current-password' });
    pw.addEventListener('keydown', ev => { if (ev.key === 'Enter') loginUser(un.value, pw.value); });
    const er = h('div', { class: 'err' }, err || '');
    set(h('div', { class: 'center' },
      h('div', { class: 'box' }, h('h2', null, 'Play online'), h('p', null, 'Log in with your username and password, or create an account. You can also play as a guest.'), h('p', { class: 'sub' }, 'Online v2'),
        un, pw, er,
        h('div', { class: 'row' }, btn('Log in', () => loginUser(un.value, pw.value)), btn('Create account', () => registerScreen())),
        h('div', { class: 'row' }, btn('Play as guest', createGuest, 'alt'), btn('Back', leave, 'alt'))),
      h('div', { class: 'box' }, h('h2', { style: 'font-size:19px' }, 'I already have a code'), inp,
        h('div', { class: 'row' }, btn('Log in with code', () => login(inp.value), 'alt')))));
  }
  async function loginUser(u, p) {
    u = String(u || '').trim(); if (!u || !p) return welcome('Type your username and password.');
    busy('Logging in...');
    try { const j = await api('/api/login/user', { username: u, password: p }); session = { token: j.token, player: j.player }; store.set('otoken', j.token); store.set('ocode', ''); serverList(); }
    catch (e) { welcome(e.message); }
  }
  function registerScreen(err) {
    const un = h('input', { class: 'in nm', placeholder: 'Username (3-16 letters, numbers, _)', maxlength: '16', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
    const p1 = h('input', { class: 'in nm', type: 'password', placeholder: 'Password (min 6 characters)', maxlength: '64', autocomplete: 'new-password' });
    const p2 = h('input', { class: 'in nm', type: 'password', placeholder: 'Repeat password', maxlength: '64', autocomplete: 'new-password' });
    const er = h('div', { class: 'err' }, err || '');
    const go = async () => {
      if (p1.value !== p2.value) { er.textContent = 'The two passwords are not the same.'; return; }
      const keep = un.value.trim(); busy('Creating your account... (the first time the server may need up to a minute to wake up)');
      try { const j = await api('/api/register', { username: keep, password: p1.value }); session = { token: j.token, player: j.player }; store.set('otoken', j.token); store.set('ocode', ''); serverList(); }
      catch (e) { registerScreen(e.message); }
    };
    set(h('div', { class: 'center' }, h('div', { class: 'box' }, h('h2', null, 'Create account'),
      h('p', null, 'Pick a username and a password. There is no e-mail, so write your password down: it cannot be reset.'),
      un, p1, p2, er, h('div', { class: 'row' }, btn('Create account', go), btn('Back', () => welcome(), 'alt')))));
  }
  async function accountScreen() {
    const back = view; const close = () => (back === 'town' ? town : serverList)();
    let uname = null; try { uname = (await api('/api/me', {}, session.token)).username || null; } catch (e) { if (e.status === 401) return expired(); }
    const er = h('div', { class: 'err' }, ''), ok = h('div', { class: 'sub' }, '');
    const mk = (ph, ac) => h('input', { class: 'in nm', type: 'password', placeholder: ph, maxlength: '64', autocomplete: ac });
    const showCodeBtn = btn('Show my recovery code', () => showCode(store.get('ocode', '') || 'Not saved on this phone - use your written copy', false), 'alt');
    if (uname) {
      const o = mk('Current password', 'current-password'), n1 = mk('New password (min 6)', 'new-password'), n2 = mk('Repeat new password', 'new-password');
      const go = async () => {
        er.textContent = ok.textContent = ''; if (n1.value !== n2.value) { er.textContent = 'The two new passwords are not the same.'; return; }
        try { await api('/api/account/password', { old: o.value, password: n1.value }, session.token); o.value = n1.value = n2.value = ''; ok.textContent = 'Password changed.'; }
        catch (e) { if (e.status === 401 && /log in again/i.test(e.message)) return expired(); er.textContent = e.message; }
      };
      set(h('div', { class: 'center' }, h('div', { class: 'box' }, h('h2', null, 'My account'), h('p', null, 'Username: ', h('b', null, uname)),
        h('p', null, 'Change password'), o, n1, n2, er, ok, h('div', { class: 'row' }, btn('Change password', go), btn('Close', close, 'alt')))));
    } else {
      const un = h('input', { class: 'in nm', placeholder: 'Username (3-16 letters, numbers, _)', maxlength: '16', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
      const p1 = mk('Password (min 6 characters)', 'new-password'), p2 = mk('Repeat password', 'new-password');
      const go = async () => {
        er.textContent = ''; if (p1.value !== p2.value) { er.textContent = 'The two passwords are not the same.'; return; }
        try { await api('/api/account/link', { username: un.value.trim(), password: p1.value }, session.token); store.set('ocode', ''); toastMsg('Saved. You can now log in with your username.'); accountScreen(); }
        catch (e) { if (e.status === 401 && /log in again/i.test(e.message)) return expired(); er.textContent = e.message; }
      };
      set(h('div', { class: 'center' }, h('div', { class: 'box' }, h('h2', null, 'My account (guest)'),
        h('p', null, 'Add a username and password to this account, so you can log in without the long code. Your progress stays.'),
        un, p1, p2, er, h('div', { class: 'row' }, btn('Save username', go), btn('Close', close, 'alt')), h('div', { class: 'row' }, showCodeBtn))));
    }
  }
  async function createGuest() {
    busy('Creating your guest account... (the first time the server may need up to a minute to wake up)');
    try { const j = await api('/api/guest'); session = { token: j.token, player: j.player }; store.set('otoken', j.token); store.set('ocode', j.code); showCode(j.code, true); }
    catch (e) { welcome(e.message); }
  }
  async function login(code) {
    if (!String(code).trim()) return welcome('Type your recovery code first.');
    busy('Logging in...');
    try { const j = await api('/api/login', { code }); session = { token: j.token, player: j.player }; store.set('otoken', j.token); store.set('ocode', String(code).trim().toUpperCase()); serverList(); }
    catch (e) { welcome(e.message); }
  }
  function showCode(code, first) {
    const back = view;   // where "Close" returns to
    const cp = () => { try { navigator.clipboard.writeText(code).then(() => toastMsg('Code copied'), () => toastMsg('Press and hold the code to copy it')); } catch (e) { toastMsg('Press and hold the code to copy it'); } };
    set(h('div', { class: 'center' }, h('div', { class: 'box' },
      h('h2', null, first ? 'Your recovery code' : 'My recovery code'),
      h('p', { class: 'warn' }, 'Save this code now (screenshot or write it down).'),
      h('div', { class: 'code' }, code),
      h('p', null, 'It is the ONLY way to get your account back on a new phone or after reinstalling. Never share it: anyone with the code can play as you.'),
      h('div', { class: 'row' }, btn('Copy code', cp, 'alt'), btn(first ? 'I saved it - continue' : 'Close', first ? serverList : (back === 'town' ? town : serverList))))));
  }


  // ---------- server-list background: Shadow Werewolf chasing robots on a flat floor (canvas, uses the app's own pictures, stops by itself when the screen is left) ----------
  const ChaseScene = (() => {
    const WW = { CW: 320, CH: 240, AX: 150, FY: 226, COLS: 5, RUN: 4, DBL: 10 }, RB = { CELL: 192, COLS: 4, N: 8 };
    const imgs = {}, load = src => imgs[src] || (imgs[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
    const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const feetOf = (img, cell, cols) => { try { const c = document.createElement('canvas'); c.width = c.height = cell; const x = c.getContext('2d'); x.drawImage(img, 0, 0, cell, cell, 0, 0, cell, cell); const d = x.getImageData(0, 0, cell, cell).data; for (let y = cell - 1; y >= 0; y--) for (let xx = 0; xx < cell; xx++) if (d[(y * cell + xx) * 4 + 3] > 40) return y; } catch (e) { } return cell * .85; };
    let token = 0;
    async function start(cv, robots) {
      const my = ++token, ctx = cv.getContext('2d');
      const pick = robots.map((r, i) => i).sort(() => Math.random() - .5).slice(0, 6);
      const [wwI, sky, far, ...rbI] = await Promise.all([load('assets/adventure/boss_werewolf_act.webp'), load('assets/adventure/thumb_arena_werewolf.png'), Promise.resolve(null), ...pick.map(i => load('assets/' + robots[i].sheet))]);
      if (my !== token || !cv.isConnected) return;
      const feet = rbI.map(im => im ? feetOf(im, RB.CELL) : 160);
      let W = 0, H = 0, dpr = 1, u = 1, groundY = 0;
      const fit = () => { dpr = Math.min(window.devicePixelRatio || 1, 1.5); const r = cv.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); u = H / 886; groundY = H * .70; };
      fit(); window.addEventListener('resize', fit);
      // actors: x = ground position, ln = depth lane 0 (back) .. 1 (front)
      const L = n => groundY + (H - groundY) * (.30 + .62 * n);
      const bots = pick.map((ri, k) => ({ img: rbI[k], feet: feet[k], x: rnd(.35, .75) * W, dir: 1, sp: rnd(150, 200), ln: Math.random(), ln2: Math.random(), ph: rnd(0, 8), hop: 0, hopT: 0 }));
      const wolf = { x: .15 * W, dir: 1, ph: 0, ln: .55, sp: 215, claw: -1, cool: 0, turnCd: 0, v: 0 };
      const dust = []; const fogs = [{ x: .2, y: .55, s: 1 }, { x: .7, y: .62, s: 1.3 }];
      let last = performance.now(), t0 = last;
      function drawBg(t) {
        const g = ctx.createLinearGradient(0, 0, 0, groundY); g.addColorStop(0, '#0d0a1e'); g.addColorStop(1, '#2a1740'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, groundY + 2);
        if (sky) { ctx.globalAlpha = .85; ctx.drawImage(sky, 0, 0, sky.width, sky.height, 0, 0, W, groundY); ctx.globalAlpha = 1; }
        const mg = ctx.createRadialGradient(W * .78, groundY * .32, 0, W * .78, groundY * .32, H * .5); mg.addColorStop(0, 'rgba(190,150,255,.55)'); mg.addColorStop(.25, 'rgba(120,80,210,.22)'); mg.addColorStop(1, 'rgba(80,40,160,0)'); ctx.fillStyle = mg; ctx.fillRect(0, 0, W, groundY);
        ctx.fillStyle = '#e9ddff'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(W * .78, groundY * .32, H * .045, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        if (far) { const fh = groundY * .5, fw = fh * far.width / far.height, off = (t * 4) % fw; ctx.globalAlpha = .9; for (let x = -off; x < W; x += fw) ctx.drawImage(far, x, groundY - fh + 3, fw, fh); ctx.globalAlpha = 1; }
        // far rocky hills (drawn, so it works even if the picture is missing)
        ctx.fillStyle = '#1a1030'; ctx.beginPath(); ctx.moveTo(0, groundY); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, groundY - H * (.05 + .035 * Math.sin(x * .011) + .02 * Math.sin(x * .031 + 1))); ctx.lineTo(W, groundY); ctx.fill();
        fogs.forEach((f, i) => { const fx = ((f.x + t * .004 * (i + 1)) % 1.4 - .2) * W, fy = groundY - H * .02, r = H * .35 * f.s, fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, r); fg.addColorStop(0, 'rgba(150,100,230,.16)'); fg.addColorStop(1, 'rgba(150,100,230,0)'); ctx.fillStyle = fg; ctx.fillRect(fx - r, fy - r, r * 2, r * 2); });
        // flat floor
        const fl = ctx.createLinearGradient(0, groundY, 0, H); fl.addColorStop(0, '#3a2a52'); fl.addColorStop(.08, '#241936'); fl.addColorStop(1, '#0d0816'); ctx.fillStyle = fl; ctx.fillRect(0, groundY, W, H - groundY);
        ctx.fillStyle = 'rgba(190,150,255,.55)'; ctx.fillRect(0, groundY, W, Math.max(2, 3 * u));   // lit edge
        ctx.save(); ctx.beginPath(); ctx.rect(0, groundY, W, H - groundY); ctx.clip();
        ctx.lineCap = 'round'; for (let i = 0; i < 26; i++) { const sx = ((i * 197.3) % 1) * 0 + (i * 0.0382 % 1) * W, sy = groundY + ((i * 0.6180339) % 1) * (H - groundY), len = 40 * u + (i % 5) * 18 * u, pul = .5 + .5 * Math.sin(t * 1.4 + i); ctx.strokeStyle = 'rgba(255,' + (110 + (i % 3) * 25) + ',40,' + (.18 + .22 * pul).toFixed(3) + ')'; ctx.lineWidth = (1.5 + (i % 3)) * u; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len * .5, sy + 5 * u); ctx.lineTo(sx + len, sy - 3 * u); ctx.stroke(); }
        ctx.restore();
      }
      function shadow(x, y, w) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * .16, 0, 0, 7); ctx.fill(); }
      function puff(x, y, d) { if (Math.random() < .5) dust.push({ x: x - d * 14 * u, y: y - 3 * u, vx: -d * rnd(10, 40), vy: -rnd(10, 30), a: .35, r: rnd(4, 9) * u }); }
      function drawBot(b, y, sc) {
        if (!b.img) return; const f = Math.floor(b.ph) % RB.N, cx = (f % RB.COLS) * RB.CELL, cy = Math.floor(f / RB.COLS) * RB.CELL, s = sc * u * 1.05, d = RB.CELL * s;
        ctx.save(); ctx.translate(b.x, y - b.hop); if (b.dir < 0) ctx.scale(-1, 1); ctx.drawImage(b.img, cx, cy, RB.CELL, RB.CELL, -d / 2, -b.feet * s, d, d); ctx.restore();
      }
      function drawWolf(y) {
        if (!wwI) return; const f = wolf.claw >= 0 ? WW.DBL + Math.min(5, Math.floor(wolf.claw * 6)) : WW.RUN + Math.floor(wolf.ph) % 6, cx = (f % WW.COLS) * WW.CW, cy = Math.floor(f / WW.COLS) * WW.CH, s = 1.12 * u;
        ctx.save(); ctx.translate(wolf.x, y); if (wolf.dir < 0) ctx.scale(-1, 1); ctx.drawImage(wwI, cx, cy, WW.CW, WW.CH, -WW.AX * s, -WW.FY * s, WW.CW * s, WW.CH * s); ctx.restore();
      }
      function frame(now) {
        if (my !== token || !cv.isConnected) { window.removeEventListener('resize', fit); return; }
        requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
        const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000, k = u * 1;
        const m = W * .06;
        // robots flee from the wolf; at the edge they turn around, change lane and run back past him
        let near = null, nd = 1e9;
        bots.forEach(b => {
          const away = Math.sign(b.x - wolf.x) || 1, edgeL = b.x < m, edgeR = b.x > W - m;
          b.turnCd = (b.turnCd || 0) - dt;
          if (b.turnCd <= 0) {
            if ((edgeR && b.dir > 0) || (edgeL && b.dir < 0)) { b.dir = -b.dir; b.turnCd = 1.2; b.ln2 = Math.random(); }
            else if (Math.abs(b.x - wolf.x) < W * .3 && b.dir !== away && !(edgeL || edgeR)) { b.dir = away; b.turnCd = 1.0; }
          }
          b.ln += (b.ln2 - b.ln) * dt * 1.2;
          const sprint = 1 + .25 * Math.max(0, 1 - Math.abs(b.x - wolf.x) / (W * .25));
          const v = b.sp * k * sprint; b.x += b.dir * v * dt; b.ph += v * dt / (34 * k) * 1; b.ph = b.ph % 8;
          if (b.hopT > 0) { b.hopT -= dt; b.hop = Math.sin(clamp(1 - b.hopT / .5, 0, 1) * Math.PI) * 60 * k; } else b.hop = 0;
          const d = Math.abs(b.x - wolf.x); if (d < nd) { nd = d; near = b; }
          if (d < 140 * k && b.hopT <= 0 && wolf.claw >= 0) b.hopT = .5;
          if (Math.random() < dt * 14) puff(b.x, L(b.ln), b.dir);
        });
        // wolf: always runs at the closest robot, turns with a short delay, claws when close
        wolf.turnCd -= dt; wolf.cool -= dt;
        if (near) {
          const dx = near.x - wolf.x, want = Math.sign(dx) || wolf.dir;
          if (want !== wolf.dir && wolf.turnCd <= 0 && Math.abs(dx) > 60 * k) { wolf.dir = want; wolf.turnCd = .7; }
          wolf.ln += (near.ln - wolf.ln) * dt * 2;
          if (wolf.claw >= 0) { wolf.claw += dt / .5; if (wolf.claw >= 1) wolf.claw = -1; }
          else if (Math.abs(dx) < 170 * k && wolf.cool <= 0 && want === wolf.dir) { wolf.claw = 0; wolf.cool = 2.2; }
          const surge = .5 + .5 * Math.sin(t * .8), tv = wolf.claw >= 0 ? wolf.sp * .45 : wolf.sp * (.9 + .35 * surge);
          wolf.v += (tv - wolf.v) * Math.min(1, dt * 4);
          if (!(Math.abs(dx) < 50 * k && wolf.claw < 0)) wolf.x += wolf.dir * wolf.v * k * dt;
          wolf.ph = (wolf.ph + wolf.v * k * dt / (450 * k) * 6) % 6;
        }
        wolf.x = clamp(wolf.x, -W * .05, W * 1.05);
        for (let i = dust.length - 1; i >= 0; i--) { const p = dust[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * .6; p.r += dt * 8 * k; if (p.a <= 0) dust.splice(i, 1); }
        if (Math.random() < dt * 20 && wolf.claw < 0) puff(wolf.x, L(wolf.ln), wolf.dir);
        // draw
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); drawBg(t);
        const list = bots.map(b => ({ y: L(b.ln), z: b.ln, b })); list.push({ y: L(wolf.ln), z: wolf.ln, w: 1 }); list.sort((a, b) => a.y - b.y);
        list.forEach(o => { if (o.w) { shadow(wolf.x, o.y, 90 * k); drawDustBefore(); drawWolf(o.y); } else { shadow(o.b.x, o.y, 42 * k * (.85 + .15 * o.z)); drawBot(o.b, o.y, .85 + .15 * o.z); } });
        function drawDustBefore() { }
        dust.forEach(p => { ctx.fillStyle = 'rgba(190,160,230,' + clamp(p.a, 0, 1).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
        // vignette so the cards and title stay readable
        const vg = ctx.createLinearGradient(0, 0, 0, H * .55); vg.addColorStop(0, 'rgba(5,3,14,.55)'); vg.addColorStop(1, 'rgba(5,3,14,0)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H * .55);
      }
      requestAnimationFrame(frame);
    }
    return { start };
  })();

  // ---------- 2. Server 1 .. 5 ----------
  // The server answers {servers:[{id,players,mine:{name,robot}|null}]}. If the server does not have /api/servers yet, 5 plain servers are shown.
  const localChars = () => store.get('ochars', {});
  async function serverList(err) {
    view = 'servers'; Live.stop(); deactivateChar(); busy('Loading servers...');
    let list = null;
    try { const j = await api('/api/servers', {}, session.token); list = j.servers; }
    catch (e) { if (e.status === 401) return expired(); }
    if (!Array.isArray(list)) { const lc = localChars(); list = Array.from({ length: ONLINE_SERVERS }, (_, i) => ({ id: i + 1, players: null, mine: lc[i + 1] || null })); }
    const stat = s => { if (s.players == null) return null; const r = s.players / ONLINE_SERVER_CAPACITY; return r < .5 ? ['Smooth', '#4ade80'] : r < .85 ? ['Busy', '#fbbf24'] : ['Full', '#f87171']; };
    const cells = list.map(s => { const st = stat(s), full = st && st[0] === 'Full';
      return h('div', { class: 'sv' + (full ? ' full' : ''), onclick: () => { beep(); if (full && !s.mine) return toastMsg('Server ' + s.id + ' is full. Choose another server.'); pickServer(s); } },
        h('b', null, 'Server ' + s.id),
        h('div', { class: 'on' }, 'Online: ', h('b', null, s.players != null ? s.players : '--')),
        st ? h('div', { class: 'st', style: 'color:' + st[1] }, h('i', { style: 'background:' + st[1] }), st[0]) : null);
    });
    const cv = h('canvas');
    set(h('div', { class: 'svscene' }, cv, h('div', { class: 'svui' }, h('h2', { style: 'margin:0' }, 'Choose a server'), h('p', { class: 'sub' }, 'Each server has its own players. A new server means a new character.  (v2)'),
      h('div', { class: 'servers' }, cells), h('div', { class: 'err' }, err || ''),
      h('div', { class: 'row' }, btn('Account', accountScreen, 'alt'), btn('Back', leave, 'alt')))));
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
    ChaseScene.start(cv, robots());
  }
  async function pickServer(s) {
    curServer = s.id;
    if (s.mine) {   // you already made a character on this server: go straight in
      busy('Entering Server ' + s.id + '...');
      try { const j = await api('/api/enter', { server: s.id }, session.token); return play(j.player); }
      catch (e) { if (e.status === 401) return expired(); if (e.status === 404) { return play(Object.assign({}, session.player, { server: s.id, name: s.mine.name, robot: s.mine.robot, power: (session.player && session.player.power) || 0 })); } return serverList(e.message); }
    }
    pickedRobot = 0; chooseRobot();
  }

  // ---------- 3. choose one of the 10 robots, 4. name your character ----------
  function chooseRobot() {
    view = 'robot'; const R = robots();
    const cells = R.map((r, i) => h('div', { class: 'rb' + (i === pickedRobot ? ' sel' : ''), onclick: () => { beep(); pickedRobot = i; cells.forEach((c, j) => c.classList.toggle('sel', j === i)); } }, robotImg(r), h('b', null, r.name)));
    set(h('div', { class: 'center' }, h('h2', { style: 'margin:0' }, 'Server ' + curServer + ' - choose your robot'), h('div', { class: 'robots' }, cells),
      h('div', { class: 'row' }, btn('Next', nameStep), btn('Back', serverList, 'alt'))));
  }
  const NAME_OK = /^[\p{L}\p{N} _-]{3,14}$/u;
  function nameStep(err, keep) {
    view = 'name'; const r = robotOf(pickedRobot);
    const inp = h('input', { class: 'in nm', maxlength: '14', autocomplete: 'off', spellcheck: 'false', placeholder: 'Your name', value: typeof keep === 'string' ? keep : r.name });
    const er = h('div', { class: 'err' }, typeof err === 'string' ? err : '');
    const go = async () => {
      const name = inp.value.replace(/\s+/g, ' ').trim();
      if (!NAME_OK.test(name)) { er.textContent = 'Name must be 3 to 14 letters or numbers.'; return; }
      busy('Creating your character...');
      try {
        let j;
        try { j = await api('/api/character', { server: curServer, robot: pickedRobot, name }, session.token); }
        catch (e) {
          if (e.status !== 404) throw e;   // the server has no /api/character yet: keep the character on this phone so the screens can be tested
          const lc = localChars(); lc[curServer] = { name, robot: pickedRobot }; store.set('ochars', lc);
          j = { player: Object.assign({}, session.player, { server: curServer, name, robot: pickedRobot }) };
        }
        play(j.player);
      } catch (e) { if (e.status === 401) return expired(); nameStep(e.message, name); }
    };
    inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    set(h('div', { class: 'center' }, h('div', { class: 'box' },
      h('h2', null, 'Name your character'), robotImg(r, 'big'), h('p', { class: 'sub' }, r.name + '  |  Server ' + curServer),
      h('p', null, 'Other players will see this name.'), inp, er,
      h('div', { class: 'row' }, btn('Enter world', go), btn('Back', chooseRobot, 'alt')))));
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { } }, 50);
  }

  // the character is chosen: switch to its own save, start the live connection, show the town
  async function play(player) {
    session.player = Object.assign({}, session.player, player, { id: player.id || (session.player && session.player.id) });
    curServer = session.player.server || curServer; session.player.server = curServer;
    activateChar();
    busy('Loading your saved progress...');
    const c = await Cloud.wait();   // a new phone / re-install gets its items, chips and level back from the server here
    if (!c.ok && !c.had) { toastMsg('Could not load your saved progress. Check your internet and try again.'); return serverList(); }   // never start a fresh empty save over a real one
    mailN = 0; Live.start(curServer); refreshFriends(); try { Quests.start(questCtx()); } catch (e) { } try { Daily.start(questCtx()); } catch (e) { } town();
  }

  // ---------- 5. TOWN ----------
  // x / by = centre and ground line of the building on the 1672x941 land picture, w = its width on that picture
  const BUILDINGS = [
    { id: 'hall',      name: 'Hall of Fame', img: 'b_hall',      x: 450,  by: 350, w: 280, text: 'See the top leagues and the strongest players by power.' },
    { id: 'gate',      name: 'Adventure',    img: 'b_adventure', x: 836,  by: 315, w: 255 },
    { id: 'armory',    name: 'Armory',       img: 'b_armory',    x: 1290, by: 360, w: 250 },
    { id: 'arena',     name: 'Arena',        img: 'b_arena',     x: 836,  by: 610, w: 305, text: 'Fights against other players: 1 vs 1 up to 4 vs 4.', plank: true },   // Arena in the middle of the town
    { id: 'auction',   name: 'Auction House', img: 'b_auction',  x: 245,  by: 545, w: 300, text: 'Buy and sell items with other players.' },
    { id: 'league',    name: 'League',       img: 'b_league',    x: 836,  by: 860, w: 255, text: 'Join a league, or create your own. League vs league fights.', plaque: [50.5, 35.8] },
    { id: 'shop',      name: 'Shop',         img: 'b_shop',      x: 1385, by: 665, w: 240 },
  ];
  const ICONS = [
    { id: 'bag', name: 'Bag' }, { id: 'scroll', name: 'Quests' }, { id: 'trophy', name: 'Rankings' },
    { id: 'friends', name: 'Friends' }, { id: 'mail', name: 'Mail' }, { id: 'gear', name: 'Settings' },
  ];
  function town() {
    view = 'town';
    const p = session.player, r = robotOf(p.robot);
    const stage = h('div', { class: 'stage' });
    for (const b of BUILDINGS.slice().sort((a, c) => a.by - c.by)) {
      const hw = b.w / 1672 * 100;
      const el = h('div', { class: 'bd', style: `left:${b.x / 16.72}%;bottom:${(941 - b.by) / 9.41}%;width:calc(var(--sw)*${(hw / 100).toFixed(5)})`, onclick: () => { beep(); building(b); } }, h('img', { src: 'assets/online/' + b.img + '.webp', alt: b.name }));
      if (b.plaque) el.append(h('div', { class: 'sign', style: `left:${b.plaque[0]}%;top:${b.plaque[1]}%` }, b.name));
      if (b.plank) el.append(h('div', { class: 'sign plank', style: 'top:88%' }, b.name));
      stage.append(el);
    }
    const top = h('div', { class: 'top' },
      h('div', { class: 'me' }, robotImg(r), h('div', null, h('b', null, p.name), h('small', null, 'Server ' + (p.server || curServer) + '  |  ' + r.name + '  |  Power ' + (p.power || 0)))),
      h('div', { class: 'sp' }),
      btn('Account', accountScreen, 'alt sm'),
      btn('Servers', serverList, 'alt sm'),
      btn('Exit', leave, 'alt sm'));
    const bar = h('div', { class: 'ibar' }, ICONS.map(ic => h('button', { 'aria-label': ic.name, onclick: () => { beep(); iconPop(ic); } }, h('img', { src: 'assets/online/i_' + ic.id + '.webp', alt: ic.name }))));
    applyPrefs(true);   // Settings: volume, vibration, chat box, keep screen on
    let dly = null; try { dly = Daily.button(); } catch (e) { }   // the arrow-down button on the very right side (daily_server.js)
    set(h('div', { class: 'town' }, stage, top, chatBox(p), bar, dly));
    try { Quests.paint(); } catch (e) { }   // red number on the scroll icon when a quest is finished
  }

  // ---- chat box (design = assets/online/chat.webp). Tabs: All | League | Private. The tab pictures are small PNGs drawn on top of the chat picture (inside this file, so the app needs no new images) ----
  const CHAT_TABS = {
    all_off: 'data:image/png;base64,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',
    all_on: 'data:image/png;base64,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',
    league_off: 'data:image/png;base64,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',
    league_on: 'data:image/png;base64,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',
    private_off: 'data:image/png;base64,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',
    private_on: 'data:image/png;base64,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'
  };
  const TAB_POS = { all: [5.88, 17.93], league: [24.53, 20.8], private: [45.77, 21.52] };   // [left %, width %] on the 697x350 chat picture
  function chatBox(p) {
    const log = h('div', { class: 'log' });
    const inp = h('input', { maxlength: '120', placeholder: 'Type message...', autocomplete: 'off', spellcheck: 'false' });
    const imgs = {}, dot = h('div', { class: 'pdot' });
    for (const k in TAB_POS) imgs[k] = h('img', { class: 'ti', style: 'left:' + TAB_POS[k][0] + '%;width:' + TAB_POS[k][1] + '%', alt: '', draggable: 'false' });
    const peerLine = () => h('div', null, h('i', null, pmPeer ? 'Private chat with ' + pmPeer.name + '.  Tap a name to answer someone else.' : 'Private messages. Open the Friends icon, tap a player and press PM.'));
    const who = (m, o, label) => !o.id || (session.player && o.id === session.player.id) ? h('b', null, label) : h('b', { class: 'nm', onclick: e => { e.stopPropagation(); beep(); playerMenu(o); } }, label);   // tap a name: PM / Add Friend / Invite to League
    const draw = () => {
      for (const k in imgs) imgs[k].src = CHAT_TABS[k + (chatTab === k ? '_on' : '_off')];
      dot.style.display = pmUnread && chatTab !== 'private' ? 'block' : 'none';
      inp.placeholder = chatTab === 'private' ? (pmPeer ? 'PM to ' + pmPeer.name + '...' : 'Choose a player first...') : 'Type message...';
      let rows;
      if (chatTab === 'private') rows = [peerLine(), ...pmLog.map(m => h('div', { class: 'pm', onclick: () => { pmPeer = m.peer; draw(); inp.focus(); } }, m.mine ? [who(m, m.peer, 'To ' + m.peer.name + ': '), m.text] : [who(m, m.peer, m.peer.name + ': '), m.text]))];
      else if (chatTab === 'league') rows = myLg ? leagueLog.map(m => h('div', null, [who(m, { id: m.id, name: m.who }, m.who + ': '), m.text])) : [h('div', null, h('i', null, 'League chat opens when you join a league.'))];
      else rows = chatLog.map(m => h('div', null, m.sys ? h('i', null, m.text) : [who(m, { id: m.id, name: m.who }, m.who + ': '), m.text]));
      log.replaceChildren(...rows); log.scrollTop = log.scrollHeight;
    };
    chatDraws.push({ ok: () => log.isConnected, draw });
    if (!chatLog.length) chatLog.push({ sys: 1, text: 'Welcome to Server ' + (p.server || curServer) + ', ' + p.name + '!' });
    const send = async () => {
      const t = inp.value.trim(); if (!t) return;
      if (chatTab === 'league') {
        if (!myLg) return toastMsg('League chat opens when you join a league.');
        inp.value = ''; try { await Live.call('league/chat', { text: t }); Live.nudge(); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.status === 429 ? 'Slow down a little.' : 'Message not sent.'); }
        return;
      }
      if (chatTab === 'private') {
        if (!pmPeer) return toastMsg('Open Friends, tap a player and press PM.');
        inp.value = '';
        try { await Live.call('pm', { to: pmPeer.id, text: t }); Live.nudge(); }
        catch (e) { if (e.status === 401) return expired(); toastMsg(e.status === 429 ? 'Slow down a little.' : e.status === 404 ? pmPeer.name + ' is not online.' : 'Message not sent.'); }
        return;
      }
      inp.value = '';
      if (!Live.running) { chatLog.push({ who: p.name, text: t }); return draw(); }
      try { await Live.call('chat', { text: t }); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.status === 429 ? 'Slow down a little.' : 'Message not sent.'); }
    };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') send(); };
    inp.onkeyup = inp.onkeypress = e => e.stopPropagation();
    const tab = k => () => { beep(); chatTab = k; if (k === 'private') pmUnread = false; redrawChats(); };
    const hit = (k, l, w) => h('div', { class: 't', style: 'left:' + l + '%;width:' + w + '%', onclick: tab(k) });
    const box = h('div', { class: 'chat' }, imgs.all, imgs.league, imgs.private, dot,
      hit('all', 6.4, 17.6), hit('league', 24.8, 20.6), hit('private', 46, 21),
      log, h('div', { class: 'up', onclick: () => { log.scrollTop -= 40; } }), h('div', { class: 'dn', onclick: () => { log.scrollTop += 40; } }),
      inp, h('div', { class: 'em', onclick: () => { inp.value += '\u{1F642}'; inp.focus(); } }), h('div', { class: 'send', onclick: () => { beep(); send(); } }));
    draw(); return box;
  }

  // ---- small popup used for buildings / icons that are not connected yet ----
  function pop(title, text, extra) {
    const town_ = root.firstChild; if (!town_) return;
    const p = h('div', { class: 'pop', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'box' }, h('h2', null, title), text ? h('p', null, text) : null, extra || null, h('p', { class: 'warn' }, 'Coming next.'), h('div', { class: 'row' }, btn('OK', () => p.remove()))));
    town_.append(p);
  }
  function friendsPop() {   // Friend List | World (same wood panel as the Arena and the Adventure room). Tap a player: World = Add Friend + PM, Friend List = PM + Remove
    const t = root; if (!t) return; let tab = friendList.length ? 'friends' : 'world', box = null, sel = null; const sent = new Set();
    const startPm = o => { pmPeer = { id: o.id, name: o.name }; chatTab = 'private'; pmUnread = false; box.remove(); redrawChats(); const i = root.querySelector('.chat input'); if (i) i.focus(); };
    const abtn = (txt, fn, cls) => h('div', { class: 'wbtn' + (cls ? ' ' + cls : ''), onclick: e => { e.stopPropagation(); if (cls === 'off') return; beep(); fn(); } }, txt);
    const draw = () => {
      let sc = 0; if (box) { const old = box.querySelector('.wlst'); if (old) sc = old.scrollTop; box.remove(); }
      const me_ = session.player, live = ((Live.last && Live.last.online) || []).filter(o => o.id !== me_.id), fs = new Set(friendList.map(f => f.id));
      const list = tab === 'friends' ? friendList.map(f => { const lv = live.find(o => o.id === f.id); return lv ? Object.assign({}, f, lv, { online: true }) : Object.assign({}, f, { online: false }); }) : live.map(o => Object.assign({}, o, { online: true }));
      const rows = list.map(o => {
        const open = sel === o.id;
        const row = h('div', { class: 'wiv' + (open ? ' sel' : ''), onclick: () => { beep(); sel = open ? null : o.id; draw(); } },
          h('img', { src: 'assets/robots/front/' + robotOf(o.robot).id + '.webp', alt: '' }), h('b', null, (tab === 'world' && fs.has(o.id) ? '\u2605 ' : '') + o.name), h('i', null, o.online ? 'Lv ' + o.lv : 'Offline'));
        if (!open) return row;
        const acts = [];
        if (tab === 'world') acts.push(fs.has(o.id) ? h('small', null, 'Already your friend') : sent.has(o.id) ? abtn('Request sent', null, 'off') : abtn('Add Friend', async () => {
          try { const j = await fapi('request', { to: o.id }); if (j.friends) { refreshFriends().then(() => box.isConnected && draw()); toastMsg('You and ' + o.name + ' are now friends.'); } else { sent.add(o.id); toastMsg('Friend request sent to ' + o.name); } draw(); }
          catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not send the request.'); } }));
        const lv_ = Live.last || {}, rm = lv_.myRoom && lv_.myRoom.state === 'room' ? { r: lv_.myRoom, cap: lv_.myRoom.slots, path: 'invite' } : lv_.myAdv && lv_.myAdv.state === 'room' ? { r: lv_.myAdv, cap: 4, path: 'adv/invite' } : null;   // inside a room: also Invite
        if (rm && o.online && !rm.r.members.some(m => m.id === o.id) && rm.r.members.length < rm.cap) acts.push(abtn('Invite', async () => {
          try { await Live.call(rm.path, { to: o.id }); toastMsg('Invitation sent to ' + o.name); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not invite.'); } }));
        if (o.online) acts.push(abtn('PM', () => startPm(o))); else acts.push(h('small', null, 'Offline: no private message'));
        if (tab === 'friends') acts.push(abtn('Send Items', () => openTrade(o)));   // drag items from the Bag into an envelope, set a price (chips / coins / 0), send
        if (tab === 'friends') acts.push(abtn('Remove', async () => {
          try { await fapi('remove', { id: o.id }); friendList = friendList.filter(f => f.id !== o.id); sel = null; toastMsg(o.name + ' was removed from your friends.'); draw(); }
          catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not remove.'); } }, 'red'));
        return h('div', null, row, h('div', { class: 'wact' }, acts));
      });
      const lst = h('div', { class: 'wlst' }, rows.length ? rows : h('p', null, tab === 'friends' ? 'No friends yet. Open World, tap a player and press Add Friend.' : 'Nobody else is online on this server.'));
      const tabs = h('div', { class: 'watabs' }, h('div', { class: 'watb' + (tab === 'friends' ? ' on' : ''), onclick: () => { beep(); tab = 'friends'; sel = null; draw(); } }, 'Friend List (' + friendList.length + ')'),
        h('div', { class: 'watb' + (tab === 'world' ? ' on' : ''), onclick: () => { beep(); tab = 'world'; sel = null; draw(); } }, 'World (' + live.length + ')'), h('div', { class: 'watb', onclick: () => { beep(); box.remove(); } }, 'X'));
      box = h('div', { class: 'pop wood', onclick: e => { if (e.target === box) box.remove(); } }, h('div', { class: 'wpnl' }, tabs, lst));
      t.append(box); lst.scrollTop = sc;
    };
    draw();
    const tm = setInterval(async () => { if (!box || !box.isConnected) return clearInterval(tm); await refreshFriends(); if (box && box.isConnected) draw(); }, 3000);   // online / offline + new players stay fresh while the panel is open
    refreshFriends().then(() => { if (box && box.isConnected) draw(); });
  }
  // ---------- HALL OF FAME: Top Player (up to 100, highest power first) | Top League (up to 100, combined power of all members) ----------
  const hapi = (p, b) => api('/api/hall/' + p, Object.assign({ server: session.player.server || curServer }, myInfo(), b || {}), session.token);
  const SLOT_LABEL = { helmet: 'Helmet', armor: 'Armor', shoes: 'Shoes', ring1: 'Ring 1', ring2: 'Ring 2', wings: 'Wings', glove: 'Gloves', weapon: 'Weapon', heal: 'Angelic Arm', neck: 'Necklace' };
  const SLOT_AREA = { helmet: '1/1', armor: '2/1', shoes: '3/1', ring1: '1/4', ring2: '2/4', wings: '3/4', glove: '4/1', weapon: '4/2', heal: '4/3', neck: '4/4' };   // same places as in the Profile
  function slotBox(k, v) {
    let it = null; try { it = v && itemById(v[0]); } catch (e) { }
    const L = v ? v[1] | 0 : 0; let img = it && it.img;
    if (img && it.type === 'weapon' && L && typeof wtier === 'function') { try { const tt = wtier(L); if (tt) img = img.replace('.png', '_t' + tt + '.png'); } catch (e) { } }   // weapon picture changes at +10, +11, +12 (like in the Profile)
    let col = null; try { col = it && RARITY[it.rar] && RARITY[it.rar].color; } catch (e) { }
    return h('div', { class: 'cslot' + (it ? ' has tap' : '') + (it && it.rar === 'mythical' ? ' myth' : ''), style: 'grid-area:' + SLOT_AREA[k] + (col ? ';--rc:' + col : ''), onclick: it ? () => { beep(); itemPop(it, L, img); } : null }, h('small', null, SLOT_LABEL[k]),
      it ? [img ? h('img', { src: img, alt: '', draggable: 'false' }) : null, h('b', null, it.name), L ? h('u', null, '+' + L) : null] : h('span', null, 'empty'));
  }
  function itemPop(it, L, img) {   // popup: picture, name, +level, rarity, stats (with the upgrade bonus) and description of ONE item another player wears
    const t = root;
    let st = {}; try { st = statsAt(it, L); } catch (e) { st = it.stats || {}; }
    let rc = '#aab4cc', rn = ''; try { rc = RARITY[it.rar].color; rn = RARITY[it.rar].name; } catch (e) { }
    const lines = [];
    if (it.type === 'necklace') { lines.push(h('span', { class: 'pos' }, '+' + ((it.stats && it.stats.nhp) || 0) + '% of total Health'), h('span', { class: 'neg' }, 'Cannot be upgraded')); }
    else {
      for (const k in st) { const lb = STAT_LABEL[k]; if (!lb) continue; const v = st[k]; lines.push(h('span', { class: v < 0 ? 'neg' : 'pos' }, (v > 0 ? '+' : '') + fmtN(v) + lb[1] + ' ' + lb[0])); }
      if (it.type === 'heal') { try { lines.push(h('span', { class: 'pos' }, healThrows(L) + ' throws per match')); } catch (e) { } }
      if (!lines.length) lines.push(h('span', { class: 'dim' }, 'No stat bonus'));
    }
    let pop = null;
    pop = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === pop) pop.remove(); } },
      h('div', { class: 'wpnl', style: 'width:min(330px,92vw)' }, h('div', { class: 'idet', style: '--rc:' + rc },
        img ? h('img', { src: img, alt: '', draggable: 'false', style: it.rar === 'mythical' ? 'background:url(assets/ui/mythical_background.png) center/cover' : '' }) : null,
        h('div', { class: 'in' }, it.name, L ? h('u', null, '+' + L) : null),
        h('small', null, rn + ' ' + String(it.type || '').replace(/^./, c => c.toUpperCase())),
        h('div', { class: 'st' }, lines),
        h('p', null, it.desc || ''),
        h('div', { class: 'wbtn', onclick: () => { beep(); pop.remove(); } }, 'Close'))));
    t.append(pop);
  }
  async function playerCard(id) {   // popup: front picture, everything he wears (same slots as the Profile), power, Add Friend, PM
    const t = root; let d, card = null;
    try { d = (await hapi('profile', { id })).player; } catch (e) { if (e.status === 401) return expired(); return toastMsg(e.message || 'Could not open this player.'); }
    let sent = false;
    const draw = () => {
      if (card) card.remove();
      const r = robotOf(d.robot), eq = d.eq || {};
      const grid = h('div', { class: 'pgrid' }, h('div', { class: 'cport', style: 'position:relative' }, (() => { let L = 0; try { L = eq.weapon ? eq.weapon[1] | 0 : 0; } catch (e) { } const d = document.createElement('div'); try { d.innerHTML = typeof auraHTML === 'function' ? auraHTML(L) : ''; } catch (e) { } return d.firstChild; })(), h('img', { src: 'assets/robots/front/' + r.id + '.webp', alt: '' })), Object.keys(SLOT_AREA).map(k => slotBox(k, eq[k])));
      const fbtn = d.me ? h('small', null, 'This is you') : d.friend ? h('div', { class: 'wbtn off' }, 'Friends') : (d.pending || sent) ? h('div', { class: 'wbtn off' }, 'Request sent') : h('div', { class: 'wbtn', onclick: async () => {
        beep(); try { const j = await fapi('request', { to: d.id }); if (j.friends) { d.friend = true; refreshFriends(); toastMsg('You and ' + d.name + ' are now friends.'); } else { sent = true; toastMsg('Friend request sent to ' + d.name); } draw(); }
        catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not send the request.'); } } }, 'Add Friend');
      const info = h('div', { class: 'pinfo' }, h('div', { class: 'nm' }, d.name), h('small', null, r.name + '  |  Lv ' + d.lv), h('div', { class: 'pw' }, 'Power', h('b', null, (d.power | 0).toLocaleString())), h('small', null, d.online ? '● Online' : 'Offline'), fbtn, h('div', { class: 'wbtn', onclick: () => { beep(); card.remove(); } }, 'Close'));
      if (!d.me) info.insertBefore(d.online ? h('div', { class: 'wbtn', onclick: () => { beep(); startPm(d); } }, 'PM') : h('div', { class: 'wbtn off' }, 'PM (offline)'), info.lastChild);
      card = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === card) card.remove(); } }, h('div', { class: 'wpnl', style: 'width:min(540px,96vw)' }, h('div', { class: 'pcard' }, grid, info)));
      t.append(card);
    };
    draw();
  }
  function startPm(o) {   // open the Private tab for this player (closes the popups that cover the chat)
    pmPeer = { id: o.id, name: o.name }; chatTab = 'private'; pmUnread = false;
    root.querySelectorAll('.pop').forEach(p => { if (!p.querySelector('.chat')) p.remove(); });
    redrawChats(); const all = root.querySelectorAll('.chat input'); if (all.length) all[all.length - 1].focus();
  }
  async function playerMenu(o) {   // small popup for a tapped NAME (chat, online players): PM, Add Friend, Invite to League
    if (!o || !o.id || o.id === session.player.id) return;
    let d = null, sent = false, invited = false, box = null, fail = '';
    const act = async fn => { beep(); try { await fn(); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Could not do that.'); } draw(); };
    const b = (txt, fn) => h('div', { class: fn ? 'wbtn' : 'wbtn off', onclick: fn ? () => act(fn) : null }, txt);
    const draw = () => {
      if (!box || !box.isConnected) return;
      const acts = !d ? [h('p', null, fail || 'Loading...')] : [
        d.online ? b('PM (private message)', () => startPm(o)) : b('PM (offline)'),
        d.friend ? b('Friends') : (d.pending || sent) ? b('Request sent') : b('Add as Friend', async () => { const j = await fapi('request', { to: o.id }); if (j.friends) { d.friend = true; refreshFriends(); toastMsg('You and ' + o.name + ' are now friends.'); } else { sent = true; toastMsg('Friend request sent to ' + o.name); } }),
        d.canInvite ? (invited ? b('League invite sent') : b('Invite to League', async () => { await lapi('invite', { to: o.id }); invited = true; toastMsg('League invitation sent to ' + o.name); })) : null];
      box.firstChild.firstChild.replaceChildren(h('div', { class: 'in' }, d ? d.name : o.name), d ? h('small', null, 'Lv ' + d.lv + (d.league ? '  |  ' + d.league : '  |  No league')) : '', ...acts.filter(Boolean), h('div', { class: 'wbtn red', onclick: () => { beep(); box.remove(); } }, 'Close'));
    };
    box = h('div', { class: 'pop wood', style: 'z-index:75', onclick: e => { if (e.target === box) box.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(300px,90vw);max-height:96vh;overflow-y:auto' }, h('div', { class: 'idet' })));
    root.append(box); draw();
    try { d = (await hapi('profile', { id: o.id })).player; } catch (e) { if (e.status === 401) return expired(); fail = e.message || 'Could not open this player.'; }
    draw();
  }
  async function leagueView(id) {   // Hall of Fame > Top League > tap a league: its members + Apply (only if you have no league)
    let d = null, box = null, busy = false, fail = '';
    const load = async () => { try { d = await hapi('league', { id }); fail = ''; } catch (e) { if (e.status === 401) return expired(); fail = e.message || 'Could not open this league.'; } draw(); };
    const act = async (path, msg) => { beep(); if (busy) return; busy = true; try { await lapi(path, { id }); toastMsg(msg); } catch (e) { if (e.status === 401) return expired(); toastMsg(e.message || 'Something went wrong.'); } await load(); busy = false; };
    const draw = () => {
      if (!box || !box.isConnected) return;
      const body = box.firstChild, old = body.querySelector('.wlst'), sc = old ? old.scrollTop : 0, close = h('div', { class: 'wbtn red', onclick: () => { beep(); box.remove(); } }, 'Close');
      if (!d) return body.replaceChildren(h('div', { class: 'idet' }, h('p', null, fail || 'Loading...'), close));
      const L = d.league;
      const lst = h('div', { class: 'wlst big hof', style: 'height:min(260px,52vh)' }, L.members.map(o => h('div', { class: 'wiv' + (o.id === session.player.id ? ' me' : ''), onclick: () => { beep(); playerCard(o.id); } },
        h('img', { src: 'assets/robots/front/' + robotOf(o.robot).id + '.webp', alt: '' }), h('b', null, (o.owner ? '👑 ' : '') + o.name, h('small', null, 'Lv ' + o.lv + (o.online ? '  |  Online' : '  |  Offline'))), h('i', null, (o.power | 0).toLocaleString()))));
      const apply = d.mine ? h('small', null, 'This is your league') : d.inLeague ? h('small', null, 'You already have a league') : L.applied ? h('div', { class: 'wbtn red', onclick: () => act('unapply', 'Application cancelled.') }, 'Cancel Application') : L.full ? h('div', { class: 'wbtn off' }, 'Full') : h('div', { class: 'wbtn', onclick: () => act('apply', 'Applied to ' + L.name + '. Wait for the owner.') }, 'Apply League');
      body.replaceChildren(h('div', { style: 'text-align:center;font:400 19px var(--disp,sans-serif);color:#ffd34a' }, L.name), h('div', { class: 'lgc' }, 'Level ' + L.level + '  |  ' + L.members.length + '/' + L.max + ' members'), lst, h('div', { class: 'wact', style: 'justify-content:center' }, apply, close));
      lst.scrollTop = sc;
    };
    box = h('div', { class: 'pop wood', style: 'z-index:55', onclick: e => { if (e.target === box) box.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(480px,96vw)' }));
    root.append(box); draw(); load();
  }
  function hallPop() {
    const t = root; if (!t) return; let tab = 'players', box = null; const data = { players: null, leagues: null }; let err = '';
    const load = async which => {
      try { const j = await hapi(which); data[which] = which === 'players' ? j.players || [] : j.leagues || []; err = ''; }
      catch (e) { if (e.status === 401) return expired(); err = e.message || 'Could not load the list.'; data[which] = []; }
      if (box && box.isConnected) draw();
    };
    const draw = () => {
      let sc = 0; if (box) { const old = box.querySelector('.wlst'); if (old) sc = old.scrollTop; box.remove(); }
      const meId = session.player.id, list = data[tab === 'players' ? 'players' : 'leagues'];
      let rows;
      if (list == null) rows = h('p', null, 'Loading...');
      else if (err) rows = h('p', null, err);
      else if (!list.length) rows = h('p', null, tab === 'players' ? 'No players yet.' : 'No leagues yet.');
      else if (tab === 'players') rows = list.map(o => h('div', { class: 'wiv' + (o.id === meId ? ' me' : ''), onclick: () => { beep(); playerCard(o.id); } },
        h('em', { class: 'rk' + (o.rank <= 3 ? ' r' + o.rank : '') }, '#' + o.rank), h('img', { src: 'assets/robots/front/' + robotOf(o.robot).id + '.webp', alt: '' }), h('b', null, o.name, h('small', null, 'Lv ' + o.lv)), h('i', null, (o.power | 0).toLocaleString())));
      else rows = list.map((o, i) => { const lv = o.level | 0; return h('div', { class: 'wiv', onclick: () => { beep(); leagueView(o.id); } }, h('em', { class: 'rk' + (i < 3 ? ' r' + (i + 1) : '') }, '#' + (i + 1)), h('div', { class: 'lg' }, '⚔'),
        h('b', null, o.name, h('small', null, (o.members | 0) + ' members · ' + (lv ? '+' + lv * 10 + '% bonus, necklace 1' + (lv > 1 ? '-' + lv : '') : 'no benefits yet'))), h('em', { class: 'hlv' }, 'Lv ' + lv), h('i', null, (o.power | 0).toLocaleString())); });   // sorted by the server: highest league level first
      const lst = h('div', { class: 'wlst big hof' }, rows);
      const tabs = h('div', { class: 'watabs' }, h('div', { class: 'watb' + (tab === 'players' ? ' on' : ''), onclick: () => { beep(); tab = 'players'; if (!data.players) load('players'); draw(); } }, 'Top Player'),
        h('div', { class: 'watb' + (tab === 'leagues' ? ' on' : ''), onclick: () => { beep(); tab = 'leagues'; load('leagues'); draw(); } }, 'Top League'), h('div', { class: 'watb', onclick: () => { beep(); box.remove(); } }, 'X'));
      box = h('div', { class: 'pop wood', onclick: e => { if (e.target === box) box.remove(); } }, h('div', { class: 'wpnl hofp' }, h('div', { class: 'hoft', style: 'font:400 20px var(--disp,sans-serif);color:#ffd34a;margin:0 0 6px' }, 'Hall of Fame'), tabs, lst));
      t.append(box); lst.scrollTop = sc;
    };
    draw(); load('players');
  }

  // ---------- LEAGUE HOUSE: no league = list of leagues (tap one -> Apply) + Create League (100 chips) | in a league = members, message board, chat, League Shop (necklaces, Guardian Scroll and wings for contribution) ----------
  const lapi = (p, b) => api('/api/league/' + p, Object.assign({ server: session.player.server || curServer }, myInfo(), b || {}), session.token);
  const LG_MAX = 30, LG_COST = 100, LG_SHOP = [['neck_1', 300, 1], ['neck_2', 500, 2], ['neck_3', 900, 3], ['neck_4', 1400, 4], ['neck_5', 2000, 5], ['mat_sup1', 1000, 1], ['wings_common', 250, 2], ['wings_rare', 500, 3], ['wings_epic', 750, 4], ['wings_legend', 1000, 5]];   // [item, contribution price, League Level needed] - same as server.js (the server decides)
  const LG_LV_MAX = 5, LG_COIN = 10, LG_NEED = [2000, 4000, 6000, 8000, 10000], LG_BONUS_COST = [500, 1000, 1500, 2000, 2500];   // same numbers as server.js (the server decides): 1 coin = 10 donation, contribution price of bonus level 1..5
  const coinsNow = () => { try { return Coins.get(); } catch (e) { return 0; } };
  const chipsNow = () => { try { return Wallet.get(); } catch (e) { return 0; } };
  const fmtL = n => (n | 0).toLocaleString();
  function confirmPop(title, text, yes, fn) {
    const t = root.firstChild; if (!t) return; let p = null;
    p = h('div', { class: 'pop wood', style: 'z-index:70', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(340px,92vw)' }, h('div', { class: 'idet' },
      h('div', { class: 'in' }, title), h('p', null, text), h('div', { style: 'display:flex;gap:8px' }, h('div', { class: 'wbtn', onclick: () => { beep(); p.remove(); fn(); } }, yes), h('div', { class: 'wbtn red', onclick: () => { beep(); p.remove(); } }, 'Cancel')))));
    t.append(p);
  }
  function leaguePop() {
    const t = root.firstChild; if (!t) return;
    let data = null, err = '', sel = null, draft = null, box = null, tm = null, busy = false;
    const meId = session.player.id;
    const pill = (l, v, gold) => h('div', { class: 'lgs' + (gold ? ' gold' : '') }, h('span', null, l), h('b', null, v));
    const noKeys = el => { el.onkeydown = el.onkeyup = el.onkeypress = e => e.stopPropagation(); return el; };
    const title = h('div', { class: 'lgtitle' }), stats = h('div', { class: 'lgstats' }), left = h('div', { class: 'lgleft lgdark' }), right = h('div', { class: 'lgright' }), btnRow = h('div', { class: 'lgbtns' });
    const chat = chatBox(session.player); chat.style.cssText = '--cw:min(calc(min(98vw,900px)*.44),calc((min(97vh,500px) - 236px)*1.99));position:relative;left:auto;bottom:auto;flex:none;align-self:flex-start;font-size:calc(var(--cw)/33)';
    const foot = h('div', { class: 'lgfoot n' });   // under the message board: the buttons + the icon row (like the picture)
    const ibar = h('div', { class: 'lgib' }, ICONS.filter(ic => ic.id !== 'gear').map(ic => h('button', { 'aria-label': ic.name, onclick: () => { beep(); iconGo(ic); } }, h('img', { src: 'assets/online/i_' + ic.id + '.webp', alt: ic.name }))));
    function iconGo(ic) {
      if (ic.id === 'bag') { clearInterval(tm); box.remove(); retFn = () => { town(); leaguePop(); }; return launch('profile'); }   // the Bag = Profile of your online character, then back here
      if (ic.id === 'friends') return friendsPop();
      iconPop(ic);
    }
    const close = () => { clearInterval(tm); if (box) box.remove(); };
    const load = async () => {
      try { data = await lapi('info'); err = ''; } catch (e) { if (e.status === 401) return expired(); err = e.message || 'Could not load the league.'; }
      if (data && data.mine && (!myLg || myLg.id !== data.mine.id)) { myLg = { id: data.mine.id, name: data.mine.name, bonus: data.mine.bonus | 0 }; leagueLog.length = 0; Live.nudge(); }
      else if (data && data.mine && myLg) myLg.bonus = data.mine.bonus | 0;
      if (data && !data.mine && myLg) { myLg = null; leagueLog.length = 0; }
      try { session.player.league = myLg ? myLg.id : null; } catch (e) { }
      if (box && box.isConnected) draw();
    };
    const act = async (fn, okMsg) => {   // one server action at a time, then refresh
      if (busy) return; busy = true;
      try { await fn(); if (okMsg) toastMsg(okMsg); } catch (e) { if (e.status === 401) { busy = false; return expired(); } toastMsg(e.message || 'Something went wrong.'); }
      busy = false; await load();
    };
    function draw() {
      const mine = data && data.mine, oldL = left.querySelector('.lglist'), sc = oldL ? oldL.scrollTop : 0;
      title.firstChild.textContent = mine ? mine.name : 'League House';
      const lvPill = mine ? pill('League Level', (mine.level | 0) + '/' + LG_LV_MAX, 1) : null; if (lvPill) lvPill.classList.add('lglv');
      stats.className = 'lgstats' + (mine ? ' m' : '');
      stats.replaceChildren(...(mine ? [lvPill, pill('Members', mine.members.length + '/' + mine.max), pill('Power', fmtL(mine.power)), pill('My Contribution', fmtL(mine.contrib), 1), pill('Donation', (mine.level | 0) >= LG_LV_MAX ? 'MAX' : fmtL(mine.donated) + '/' + fmtL(mine.need))] : [pill('My Chips', fmtL(chipsNow())), pill('Create a league', LG_COST + ' chips')]));
      let lst, bar = null, btns = [];
      if (!data) lst = h('p', null, err || 'Loading...');
      else if (mine) {
        lst = h('div', { class: 'lglist' }, mine.members.map(o => h('div', { class: 'lgr' + (o.id === meId ? ' me' : '') + (sel === o.id ? ' sel' : ''), onclick: () => { beep(); sel = sel === o.id ? null : o.id; draw(); } },
          h('span', { class: 'nm' }, h('img', { src: 'assets/robots/front/' + robotOf(o.robot).id + '.webp', alt: '' }), h('b', null, o.name, o.owner ? h('small', null, '👑 Owner') : null)), h('span', null, o.lv), h('span', null, fmtL(o.power)), h('span', { class: 'st ' + (o.online ? 'on' : 'off') }, o.online ? 'Online' : 'Offline'))));
        const so = sel && mine.members.find(o => o.id === sel);
        if (so) bar = h('div', { class: 'wact' }, h('small', null, so.name), h('div', { class: 'wbtn', onclick: () => { beep(); playerCard(so.id); } }, 'View'),
          mine.owner && so.id !== meId ? h('div', { class: 'wbtn red', onclick: () => { beep(); confirmPop('Remove ' + so.name + '?', 'He will leave your league.', 'Remove', () => { sel = null; act(() => lapi('kick', { id: so.id }), so.name + ' was removed.'); }); } }, 'Kick') : null);
      } else if (!data.leagues.length) lst = h('p', null, 'No leagues yet. Be the first: press Create League!');
      else {
        lst = h('div', { class: 'lglist' }, data.leagues.map(L => h('div', { class: 'lgr n' + (sel === L.id ? ' sel' : ''), onclick: () => { beep(); sel = sel === L.id ? null : L.id; draw(); } },
          h('span', { class: 'nm' }, h('em', { class: 'lgi' }, '⚔'), h('b', null, L.name, L.applied ? h('small', null, 'Applied') : null)), h('span', null, L.members + '/' + LG_MAX), h('span', null, fmtL(L.power)))));
        const L = sel && data.leagues.find(x => x.id === sel);
        if (L) bar = h('div', { class: 'wact' }, h('small', null, L.name), L.applied ? h('div', { class: 'wbtn red', onclick: () => { beep(); act(() => lapi('unapply', { id: L.id }), 'Application cancelled.'); } }, 'Cancel Application')
          : L.full ? h('div', { class: 'wbtn off' }, 'Full') : h('div', { class: 'wbtn', onclick: () => { beep(); act(() => lapi('apply', { id: L.id }), 'Applied to ' + L.name + '. Wait for the owner.'); } }, 'Apply League'));
      }
      const head = h('div', { class: 'lgr lgh2' + (mine ? '' : ' n') }, mine ? [h('span', null, 'Name'), h('span', null, 'Lv'), h('span', null, 'Power'), h('span', null, 'Status')] : [h('span', null, 'League'), h('span', null, 'Members'), h('span', null, 'Power')]);
      left.replaceChildren(...[head, lst, bar].filter(Boolean)); const nl = left.querySelector('.lglist'); if (nl) nl.scrollTop = sc;
      // right side: message board + buttons
      const LB = mine ? mine : (sel && data && data.leagues && data.leagues.find(x => x.id === sel));
      const board = h('div', { class: 'lgboard lgdark' }, h('div', { class: 'lgbh' }, 'Message Board'), h('div', { class: 'lgnote' }, LB ? (LB.notice || 'No message yet.') : 'Tap a league to read its message.'));
      if (mine) {
        const shopB = h('div', { class: 'wbtn', onclick: () => { beep(); shopPop(); } }, 'League Shop'), bonusB = h('div', { class: 'wbtn', onclick: () => { beep(); bonusPop(); } }, 'League Bonus');
        const appB = mine.owner ? h('div', { class: 'wbtn', onclick: () => { beep(); appsPop(); } }, 'Applications' + (mine.applicants && mine.applicants.length ? ' (' + mine.applicants.length + ')' : '')) : null;
        const editB = mine.owner ? h('div', { class: 'wbtn', onclick: () => { beep(); editPop(); } }, 'Edit Message') : null;
        const quitB = h('div', { class: 'wbtn red', onclick: () => { beep(); confirmPop('Quit League?', 'You leave ' + mine.name + ' and lose your contribution AND your League Bonus. Joining again starts from zero.' + (mine.owner ? ' The member who joined first becomes the owner.' : ''), 'Quit', () => { sel = null; act(async () => { await lapi('leave'); if (myLg) myLg.bonus = 0; }, 'You left the league.'); }); } }, 'Quit League');
        const upB = h('div', { class: 'wbtn', onclick: () => { beep(); levelPop(); } }, 'LVL UP League');
        btns.push(...[shopB, bonusB, appB, quitB, upB, editB].filter(Boolean));   // 2 rows: Shop | Bonus (| Applications)  and  Quit | LVL UP (| Edit)
      } else btns.push(h('div', { class: 'wbtn', onclick: () => { beep(); createPop(); } }, 'Create League'));
      right.replaceChildren(board); btnRow.replaceChildren(...btns); btnRow.classList.toggle('own', !!(mine && mine.owner)); foot.className = 'lgfoot ' + (mine ? 'm' : 'n');
    }
    function editPop() {   // the owner writes the message here: the popup sits at the TOP, buttons above the text, so the phone keyboard never covers them
      if (!data || !data.mine) return; let p = null;
      const ta = noKeys(h('textarea', { class: 'lgta big', maxlength: '600', placeholder: 'Write a message for your members...' })); ta.value = data.mine.notice || '';
      const cnt = h('small', null, ta.value.length + '/600'); ta.oninput = () => { cnt.textContent = ta.value.length + '/600'; };
      p = h('div', { class: 'pop wood lgtop', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(600px,96vw)' }, h('div', { class: 'idet', style: 'width:100%' },
        h('div', { style: 'display:flex;gap:8px;align-items:center;justify-content:center;width:100%' }, h('div', { class: 'in' }, 'Message Board'), h('div', { class: 'wbtn', onclick: () => { beep(); const v = ta.value; p.remove(); act(() => lapi('notice', { text: v }), 'Message posted.'); } }, 'Post'), h('div', { class: 'wbtn red', onclick: () => { beep(); p.remove(); } }, 'Cancel')),
        ta, cnt)));
      t.append(p); setTimeout(() => { try { ta.focus(); } catch (e) { } }, 60);
    }
    function createPop() {
      let p = null; const inp = noKeys(h('input', { class: 'lgin', maxlength: '16', placeholder: 'League name', autocomplete: 'off', spellcheck: 'false' })), msg = h('p', { class: 'lgmsg' });
      const pay = h('div', { class: 'wbtn', onclick: async () => {
        beep(); const name = inp.value.replace(/\s+/g, ' ').trim();
        if (!/^[\p{L}\p{N} _-]{3,16}$/u.test(name)) return void (msg.textContent = 'The name must be 3 to 16 letters or numbers.');
        if (chipsNow() < LG_COST) return void (msg.textContent = 'You need ' + LG_COST + ' chips. You have ' + fmtL(chipsNow()) + '.');
        if (busy) return; busy = true;
        try { await lapi('create', { name }); try { Wallet.spend(LG_COST); } catch (e) { } p.remove(); toastMsg('League ' + name + ' created!'); sel = null; draft = null; Live.nudge(); }
        catch (e) { busy = false; if (e.status === 401) return expired(); return void (msg.textContent = e.message || 'Could not create the league.'); }
        busy = false; load();
      } }, 'Pay ' + LG_COST + ' chips & Create');
      p = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(360px,94vw)' }, h('div', { class: 'idet' },
        h('div', { class: 'in' }, 'Create League'), h('p', null, 'Pick a name nobody uses yet.'), inp,
        h('div', { class: 'lgc' }, 'Cost: ', h('img', { class: 'lgchip', src: 'assets/chip.png', alt: '' }), h('b', null, LG_COST + ' chips'), '  (you have ' + fmtL(chipsNow()) + ')'), msg,
        h('div', { style: 'display:flex;gap:8px' }, pay, h('div', { class: 'wbtn red', onclick: () => { beep(); p.remove(); } }, 'Cancel')))));
      t.append(p); setTimeout(() => { try { inp.focus(); } catch (e) { } }, 50);
    }
    function appsPop() {
      let p = null; const body = h('div', { class: 'idet' });
      const render = () => {
        const L = data && data.mine, ap = (L && L.applicants) || [];
        body.replaceChildren(h('div', { class: 'in' }, 'Applications'), h('small', null, (L ? L.members.length : 0) + '/' + LG_MAX + ' members'),
          h('div', { class: 'lgapps' }, ap.length ? ap.map(o => h('div', { class: 'lgr ap' }, h('span', { class: 'nm', onclick: () => { beep(); playerCard(o.id); } }, h('img', { src: 'assets/robots/front/' + robotOf(o.robot).id + '.webp', alt: '' }), h('b', null, o.name, h('small', null, 'Lv ' + o.lv + ' · ' + fmtL(o.power)))),
            h('div', { class: 'wbtn', onclick: async () => { beep(); await act(() => lapi('accept', { id: o.id }), o.name + ' joined your league.'); render(); } }, 'Accept'), h('div', { class: 'wbtn red', onclick: async () => { beep(); await act(() => lapi('decline', { id: o.id })); render(); } }, 'Decline'))) : h('p', null, 'No applications right now.')),
          h('div', { class: 'wbtn', onclick: () => { beep(); p.remove(); } }, 'Close'));
      };
      p = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(420px,96vw)' }, body)); render(); t.append(p);
    }
    function shopPop() {
      syncRobot(); let p = null, pick = null; const body = h('div', { class: 'idet' });
      const have = () => (data && data.mine ? data.mine.contrib : 0), isMat = it => it && it.type === 'mat';
      const owned = id => { try { const it = itemById(id); return isMat(it) ? false : Profile.copies(id) > 0; } catch (e) { return false; } };   // gear: one is enough; the Guardian Scroll can be bought again and again
      const lgLv = () => (data && data.mine ? data.mine.level | 0 : 0), rowOf = id => LG_SHOP.find(x => x[0] === id) || [id, 0, 99], needLv = id => rowOf(id)[2];   // League Level needed (Necklaces 1-5, Guardian Scroll 1, Wings 2-5)
      const tile = ([id, cost]) => { const it = itemById(id); return h('div', { class: 'cslot has tap lgn' + (lgLv() < needLv(id) ? ' lock' : ''), style: '--rc:' + RARITY[it.rar].color, onclick: () => { beep(); pick = id; render(); } },
        it.img ? h('img', { src: it.img, alt: '', draggable: 'false' }) : null, h('b', null, it.name), h('span', { class: 'cost' }, lgLv() < needLv(id) ? '🔒 Lv ' + needLv(id) : fmtL(cost) + (owned(id) ? ' ✓' : ''))); };
      const section = (label, pre) => [h('small', { class: 'lgsec' }, label), h('div', { class: 'lgshop' }, LG_SHOP.filter(x => x[0].indexOf(pre) === 0).map(tile))];
      const render = () => {
        if (!pick) {
          return body.replaceChildren(h('div', { class: 'in' }, 'League Shop'), h('small', null, 'League Level ' + lgLv()), h('div', { class: 'lgc' }, 'Your contribution: ', h('b', null, fmtL(have()))),
            ...section('Necklaces', 'neck_'), ...section('Scroll', 'mat_'), ...section('Wings (League Level 2 to 5)', 'wings_'),
            h('p', null, 'Win Free Fights and League Fights to earn contribution.'), h('div', { class: 'wbtn', onclick: () => { beep(); p.remove(); } }, 'Close'));
        }
        const it = itemById(pick), cost = rowOf(pick)[1], own = owned(pick), can = have() >= cost, mat = isMat(it);
        const st = h('div', { class: 'st' });
        if (it.type === 'necklace') st.append(h('span', { class: 'pos' }, '+' + ((it.stats && it.stats.nhp) || 0) + '% of total Health'), h('span', { class: 'neg' }, 'Cannot be upgraded'));
        else if (mat) st.append(h('span', { class: 'pos' }, it.line || ''));
        else { try { st.innerHTML = Profile.statText(it.stats); } catch (e) { } }
        let have_ = 0; if (mat) { try { have_ = Mats.get(it); } catch (e) { } }
        body.replaceChildren(it.img ? h('img', { src: it.img, alt: '', draggable: 'false', style: '--rc:' + RARITY[it.rar].color }) : null, h('div', { class: 'in' }, it.name), h('small', null, mat ? (it.tag || 'Material') : RARITY[it.rar].name + ' ' + (it.type === 'wings' ? 'Wings' : 'Necklace')),
          st, h('p', null, it.desc || ''), mat ? h('p', null, 'You have ×' + fmtL(have_) + '. You can buy it again and again.') : null,
          h('div', { class: 'lgc' }, 'Cost: ', h('b', null, fmtL(cost) + ' contribution'), '  (you have ' + fmtL(have()) + ')'),
          h('div', { style: 'display:flex;gap:8px' },
            own ? h('div', { class: 'wbtn off' }, 'Already in your Bag') : lgLv() < needLv(pick) ? h('div', { class: 'wbtn off' }, 'Needs League Level ' + needLv(pick)) : can ? h('div', { class: 'wbtn', onclick: async () => {
              beep(); if (busy) return; busy = true;
              try { if (!mat && await waitingInMail(pick)) throw new Error(it.name + ' is already waiting in your envelope.'); const j = await lapi('buy', { item: pick, envelope: true }); if (j.mailed) Live.nudge(); else if (mat) { Mats.add(it, 1); } else { Profile.data || Profile.load(); Profile.addCopy(pick); Profile.save(); } if (data && data.mine) data.mine.contrib = j.contrib; toastMsg(it.name + (j.mailed ? ' is in your envelope. Claim it there.' : mat ? ' x1 is yours!' : ' is in your Bag!')); questEv('league_shop'); pick = null; busy = false; render(); draw(); load(); }
              catch (e) { busy = false; if (e.status === 401) return expired(); toastMsg(e.message || 'Could not buy.'); }
            } }, 'Pay for contribution') : h('div', { class: 'wbtn off' }, 'Need ' + fmtL(cost - have()) + ' more'),
            h('div', { class: 'wbtn red', onclick: () => { beep(); pick = null; render(); } }, 'Cancel')));
      };
      p = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw', style: 'width:min(400px,96vw);max-height:94vh;overflow-y:auto' }, body)); render(); t.append(p);
    }
    function bonusPop() {   // ARMORY BONUS: level N = +10N% Forge success, bought with contribution one level at a time; the league must be level N
      if (!data || !data.mine) return; let p = null, ask = 0; const body = h('div', { class: 'idet' });
      const render = () => {
        const m = data && data.mine; if (!m) return p.remove();
        const mineLv = m.bonus | 0, lgLv = m.level | 0, have = m.contrib | 0;
        const rows = LG_BONUS_COST.map((cost, i) => {
          const lv = i + 1; let act_;
          if (mineLv >= lv) act_ = h('span', { class: 'lgon' }, '✓ Active');
          else if (lgLv < lv) act_ = h('span', { class: 'lgoff' }, '🔒 ' + fmtL(cost));
          else if (lv !== mineLv + 1) act_ = h('span', { class: 'lgoff' }, fmtL(cost));
          else if (ask === lv && have >= cost) act_ = h('div', { class: 'wbtn', onclick: async () => {
            beep(); if (busy) return; busy = true;
            try { const j = await lapi('bonus', { level: lv }); m.bonus = j.bonus; m.contrib = j.contrib; if (data && data.mine) { data.mine.bonus = j.bonus; data.mine.contrib = j.contrib; } if (myLg) myLg.bonus = j.bonus; ask = 0; toastMsg('Armory Bonus +' + j.bonus * 10 + '% is active! -' + fmtL(cost) + ' contribution'); }
            catch (e) { busy = false; if (e.status === 401) return expired(); return void toastMsg(e.message || 'Could not contribute.'); }
            busy = false; render(); draw(); load();
          } }, 'Contribute');
          else act_ = h('div', { class: 'wbtn amt' + (have < cost ? ' poor' : ''), onclick: () => {
            beep(); if (have < cost) return void toastMsg('Not enough contribution. You have ' + fmtL(have) + ', you need ' + fmtL(cost) + '.');   // not allowed: no Contribute button
            ask = lv; render(); } }, fmtL(cost));
          return h('div', { class: 'lgbr' + (mineLv >= lv ? ' on' : '') }, h('b', null, 'LEVEL ' + lv), h('em', null, '+' + lv * 10 + '%'), h('small', null, 'Contribution'), act_);
        });
        body.replaceChildren(h('div', { class: 'in' }, 'Armory Bonus'), h('p', null, 'Extra success chance when you upgrade items in the Armory (Forge).'),
          h('div', { class: 'lgc' }, 'League Level: ', h('b', null, lgLv), ' · Your bonus: ', h('b', null, '+' + mineLv * 10 + '%'), ' · Contribution: ', h('b', null, fmtL(have))),
          h('div', { class: 'lgblist' }, rows), h('p', null, 'League Level N unlocks bonus level N. Leaving the league removes your bonus.'),
          h('div', { class: 'wbtn red', onclick: () => { beep(); p.remove(); } }, 'Close'));
      };
      p = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw lgfit' }, body)); render(); t.append(p);
    }
    function levelPop() {   // LVL UP LEAGUE: any member donates coins (1 coin = 10 donation). At the TOP of the screen so the phone keyboard never covers the buttons.
      if (!data || !data.mine) return; let p = null; const body = h('div', { class: 'idet' });
      const inp = noKeys(h('input', { class: 'lgin', type: 'number', inputmode: 'numeric', min: '1', placeholder: 'How many coins?' })), msg = h('p', { class: 'lgmsg' }), prev = h('div', { class: 'lgc' });
      const next_ = () => { const m = data.mine; return (m.level | 0) >= LG_LV_MAX ? 0 : Math.ceil((m.need - m.donated) / LG_COIN); };   // coins still needed for the next level
      const left_ = () => { const m = data.mine; return (m.level | 0) >= LG_LV_MAX ? 0 : Math.ceil((LG_NEED.slice(m.level | 0).reduce((a, n) => a + n, 0) - m.donated) / LG_COIN); };   // coins still needed for the MAX level (extra donation carries over)
      const after = coins => { const m = data.mine; let lv = m.level | 0, d = (m.donated | 0) + coins * LG_COIN; while (lv < LG_LV_MAX && d >= LG_NEED[lv]) d -= LG_NEED[lv++]; return lv >= LG_LV_MAX ? 'Level ' + lv + ' (MAX)' : 'Level ' + lv + ', ' + fmtL(d) + '/' + fmtL(LG_NEED[lv]); };
      const show = () => { const n = Math.max(0, Math.floor(+inp.value || 0)), use = Math.min(n, left_()); msg.textContent = ''; prev.replaceChildren(...(n ? [h('b', null, fmtL(use) + ' coins'), ' = ', h('b', null, fmtL(use * LG_COIN) + ' donation'), ' → ' + after(use), n > use ? ' (only this much is needed)' : ''] : ['1 coin = ' + LG_COIN + ' donation'])); };
      inp.oninput = show;
      const give = async () => {
        beep(); const n = Math.floor(+inp.value || 0); if (n < 1) return void (msg.textContent = 'Type how many coins to donate.');
        const use = Math.min(n, left_()); if (coinsNow() < use) return void (msg.textContent = 'You need ' + fmtL(use) + ' coins. You have ' + fmtL(coinsNow()) + '.');
        if (busy) return; busy = true;
        if (!Coins.spend(use)) { busy = false; return; }
        try {
          const j = await lapi('donate', { coins: use }); if (j.coins < use) Coins.add(use - j.coins);   // someone else donated first: the extra coins come back
          if (data && data.mine) { data.mine.level = j.level; data.mine.donated = j.donated; data.mine.need = j.need; }
          toastMsg(j.up ? 'League Level ' + j.level + '!' : 'You donated ' + fmtL(j.coins) + ' coins.'); inp.value = '';
        } catch (e) { Coins.add(use); busy = false; if (e.status === 401) return expired(); return void (msg.textContent = e.message || 'Could not donate. Your coins are back.'); }
        busy = false; render(); draw(); load();
      };
      const render = () => {
        const m = data && data.mine; if (!m) return p.remove(); const lv = m.level | 0, max = lv >= LG_LV_MAX;
        const quick = (label, v) => h('div', { class: 'wbtn', onclick: () => { beep(); inp.value = Math.min(v(), left_()); show(); } }, label);
        body.replaceChildren(...[h('div', { class: 'in' }, max ? 'League Level ' + lv + ' (MAX)' : 'League Level ' + lv + ' → ' + (lv + 1)),
          h('div', { class: 'lgprog' }, h('i', { style: 'width:' + (max ? 100 : Math.min(100, m.donated * 100 / m.need)) + '%' }), h('span', null, max ? 'MAX LEVEL' : fmtL(m.donated) + ' / ' + fmtL(m.need) + ' donation')),
          h('div', { class: 'lgc' }, 'Your coins: ', h('b', null, fmtL(coinsNow())), max ? '' : ' · Next level: ' + fmtL(next_()) + ' coins'),
          max ? null : h('div', { class: 'lgqk' }, quick('10', () => 10), quick('50', () => 50), quick('100', () => 100), quick('Next level', () => Math.min(next_(), coinsNow())), quick('All my coins', () => coinsNow())),
          max ? null : inp, max ? null : prev, msg,
          h('div', { style: 'display:flex;gap:8px' }, max ? null : h('div', { class: 'wbtn', onclick: give }, 'Donate'), h('div', { class: 'wbtn red', onclick: () => { beep(); p.remove(); } }, 'Close'))].filter(Boolean));
        if (!max) show();
      };
      p = h('div', { class: 'pop wood lgtop', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw lgfit' }, body)); render(); t.append(p);
    }
    foot.append(btnRow, ibar);
    title.append(h('span', null, 'League House'), h('div', { class: 'lgx wbtn', onclick: () => { beep(); close(); } }, 'X'));
    box = h('div', { class: 'pop wood', onclick: e => { if (e.target === box) close(); } }, h('div', { class: 'wpnl lgw lgp' }, title, stats, h('div', { class: 'lgmid' }, h('div', { class: 'lgcl' }, left, chat), h('div', { class: 'lgcr' }, right, foot))));
    t.append(box); draw(); load();
    if (myLg) { chatTab = 'league'; redrawChats(); }
    tm = setInterval(() => { if (!box || !box.isConnected) return clearInterval(tm); const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return; if (!busy) load(); }, 5000);
  }
  function iconPop(ic) {
    if (ic.id === 'bag') { try { return launch('profile'); } catch (e) { fromTown = false; root.hidden = false; toastMsg('Could not open the Bag.'); return; } }   // the Bag = Profile of YOUR online character, same as in the Arena and the Adventure
    if (ic.id === 'friends') return friendsPop();
    if (ic.id === 'mail') return openMail();   // the envelope: bought items / sale money wait here until you tap Claim
    if (ic.id === 'trophy') return hallPop();   // the trophy is the Hall of Fame (town, arena, adventure, league house)
    if (ic.id === 'gear') return openSettings();   // Settings (settings.js)
    if (ic.id === 'scroll') return openQuests();   // the scroll = Quests (quests_server.js)
    pop(ic.name, '');
  }

  // ---- Arena: its code (arena_v2.js + arena_maps.js) is downloaded from GitHub the first time you tap the building ----
  const extraDone = {};
  function loadExtra(file) {
    if (extraDone[file]) return extraDone[file];
    const base = (typeof ONLINE_CODE_URL === 'string' ? ONLINE_CODE_URL : '').replace(/[^/]*$/, '');
    return extraDone[file] = fetch(base + file + '?t=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(file + ' ' + r.status); return r.text(); })
      .then(code => { const s = document.createElement('script'); s.textContent = code + '\n//# sourceURL=' + file; document.head.appendChild(s); }).catch(e => { delete extraDone[file]; throw e; });
  }
  function arenaCtx() {
    return { root, get player() { return session.player; }, h, beep, toast: toastMsg, robots, robotImg, chatBox: () => chatBox(session.player), back: town, launch: (kind, ret) => { retFn = ret; launch(kind); }, reopenArena: openArena, openIcon: id => iconPop({ id, name: id }), live: Live, info: myInfo, fight: startFight, friends: () => friendList, friendsPop, hall: hallPop, quest: questEv, playerMenu, buyPotion };
  }
  async function startFight(match, cb) {   // ARENA FIGHT: the real battle between the players of a match (arena_fight.js, downloaded from GitHub like the arena itself)
    if (typeof ArenaFight === 'undefined') await loadExtra('arena_fight.js');
    if (typeof ArenaFight === 'undefined') throw new Error('arena_fight.js did not load');
    const fc = { get player() { return session.player; }, toast: toastMsg, expired,
      post: (path, body) => api('/api/arena/' + path, Object.assign({ server: session.player.server || curServer }, body || {}), session.token), loadExtra,
      hideOnline: () => { root.hidden = true; }, showOnline: () => { root.hidden = false; },
      wsUrl: () => String(ONLINE_API).replace(/^http/, 'ws') + '/ws?t=' + session.token + '&sv=' + ((session.player && session.player.server) || curServer) };   // the fight sends its inputs over a WebSocket (fast); the normal HTTP calls stay as a safety net
    return ArenaFight.run(fc, match, cb);
  }
  function advCtx() { const c = arenaCtx(); c.reopenAdv = openAdventure; c.loadExtra = loadExtra; c.session = () => session; return c; }   // (not Object.assign: it would freeze the live `player` getter)
  async function openAdventure() {   // ADVENTURE LOBBY (adventure_lobby.js, downloaded from GitHub the first time, like the Arena)
    refreshFriends(); try {
      if (typeof AdvLobbyUI === 'undefined') { toastMsg('Loading Adventure...'); await loadExtra('adventure_lobby.js'); }
      if (typeof AdvLobbyUI === 'undefined') throw new Error('adventure did not start');
      installReturn(); root.hidden = false; AdvLobbyUI.open(advCtx());
    } catch (e) { toastMsg('Cannot load Adventure. Check your internet.'); }
  }
  const isNew = () => { try { if (localStorage.getItem('rwo_tutArena')) return false; Profile.load(); return !(Profile.data.lvl > 1); } catch (e) { return false; } };
  async function openArena() {
    refreshFriends(); try {
      if (typeof ArenaUI === 'undefined') { toastMsg('Loading Arena...'); await loadExtra('arena_maps.js'); await loadExtra('arena_v2.js'); }
      if (typeof ArenaUI === 'undefined') throw new Error('arena did not start');
      installReturn(); root.hidden = false;
      const c = arenaCtx(); if (isNew() && window.olArenaTutorial) { c.practice = true; c.practiceFight = practiceFight; }
      ArenaUI.open(c); if (c.practice) window.olArenaTutorial();
    } catch (e) { toastMsg('Cannot load the Arena. Check your internet.'); }
  }

  async function practiceFight(botRobot) {   // first Arena visit: the fight against the Training Bot, then back to the real Arena
    syncRobot(); retFn = openArena; fromTown = true; root.hidden = true; view = null;
    const keep = UI.setup;
    UI.setup = { teams: [{ cpu: false, robot: 0 }, { cpu: true, robot: botRobot }], nT: 2, per: 1, diff: 0, theme: 'auto', map: 'random' };
    try { await UI.start(); } catch (e) { toastMsg('Could not start the practice fight.'); backToTown(); } finally { UI.setup = keep; }
  }

  // ---- Auction House + Envelope (auction.js is downloaded from GitHub the first time, like the Arena) ----
  let mailN = 0, shopBuyOrig = null;   // mailN = items waiting in the envelope (the server sends it with every live poll)
  function paintMailBadge() {   // the red number on the envelope icon (town + league house icon bars)
    if (!root) return;
    root.querySelectorAll('.ibar button[aria-label="Mail"],.lgib button[aria-label="Mail"],.ibar2 button[aria-label="Mail"]').forEach(b => {
      let i = b.querySelector('.mbadge');
      if (!mailN) { if (i) i.remove(); return; }
      if (!i) { i = h('i', { class: 'mbadge' }); b.append(i); }
      i.textContent = mailN > 99 ? '99+' : String(mailN);
    });
  }
  // ---- Quests (quests_server.js): the scroll icon. The Quests file watches the game (arena, adventure, forge, shop, auction, league) and sends the rewards to the envelope ----
  function questCtx() {
    return { h, beep, toast: toastMsg, expired, parent: () => root && root.firstChild, inLeague: () => !!myLg, nudge: () => { try { Live.nudge(); } catch (e) { } },
      api: (p, b) => api('/api/' + p, Object.assign({ server: session.player.server || curServer }, b || {}), session.token) };
  }
  const questEv = (n, d) => { try { Quests.event(n, d); } catch (e) { } };
  function openQuests() { try { Quests.open(); } catch (e) { toastMsg('Could not open the Quests.'); } }
  // Real-money payments (PayMongo): the Coin Shop's Pay buttons use this. The server sets the price and delivers to the envelope.
  const payBody = b => Object.assign({ server: session.player.server || curServer }, myInfo(), b);
  window.OnlinePay = {
    ready: () => !!(ns && session),
    create: (item, provider) => { if (!session) throw new Error('Log in online first.'); return api('/api/pay/create', payBody({ item, provider: provider || 'paymongo' }), session.token); },
    check: order => { if (!session) throw new Error('Log in online first.'); return api('/api/pay/check', payBody({ order }), session.token); },
    nudge: () => { try { Live.nudge(); } catch (e) { } }
  };
  document.addEventListener('visibilitychange', () => {   // coming back from the payment page: check the payment by itself
    try {
      if (document.visibilityState !== 'visible' || !window.OnlinePay.ready() || typeof Pay === 'undefined' || !Pay.pend()) return;
      Pay.check(m => { try { toastMsg(m); } catch (e) { } if (typeof Shop !== 'undefined') { Shop.csMsg = m; if (Shop.view === 'coin') Shop.renderCoin(); } }, true);
    } catch (e) { }
  });
  function auctionCtx() {
    return { h, beep, toast: toastMsg, expired, parent: () => root, player: () => session.player,
      badge: n => { mailN = n | 0; paintMailBadge(); }, quest: questEv, nudge: () => { try { Live.nudge(); } catch (e) { } },
      api: (p, b) => api('/api/' + p, Object.assign({ server: session.player.server || curServer }, myInfo(), b || {}), session.token) };
  }
  function loadFail(e, what) {   // say the REAL reason instead of always blaming the internet
    const m = String((e && e.message) || e || '');
    if (/\b(404|403)\b/.test(m)) return 'Cannot open the ' + what + ': ' + m + ' - upload the new .js files (auction.js, settings.js) to GitHub next to online_v2.js.';
    if (/failed to fetch|networkerror|load failed|aborted/i.test(m)) return 'Cannot open the ' + what + '. Check your internet.';
    return 'Cannot open the ' + what + ': ' + m.slice(0, 80);
  }
  // ---- Settings (settings.js, the gear icon). Saved on this phone; applied every time you enter online (town) and undone when you leave ----
  const PREF_DEF = { vol: 50, vib: true, chat: true, awake: false };
  const prefs = () => Object.assign({}, PREF_DEF, store.get('oprefs', {}) || {});
  let volK = 1, vibOrig = null, sndWrapped = false, wake = null, wakeOn = false;
  const setGain = () => { try { if (Snd.master) Snd.master.gain.value = Snd.muted ? 0 : 0.5 * volK; } catch (e) { } };
  function applyPrefs(on) {   // on=false: back to the normal offline values
    const p = on ? prefs() : PREF_DEF;
    try {
      if (!sndWrapped && typeof Snd !== 'undefined') { sndWrapped = true; const i0 = Snd.init.bind(Snd), m0 = Snd.setMute.bind(Snd); Snd.init = () => { i0(); setGain(); }; Snd.setMute = m => { m0(m); setGain(); }; }
      volK = on ? Math.max(0, Math.min(100, +p.vol)) / 50 : 1; setGain();
    } catch (e) { }
    try { if (!vibOrig && navigator.vibrate) vibOrig = navigator.vibrate.bind(navigator); if (vibOrig) navigator.vibrate = p.vib ? vibOrig : () => false; } catch (e) { }
    try { if (root) root.classList.toggle('nochat', on && !p.chat); } catch (e) { }
    wakeOn = !!(on && p.awake);
    try {
      if (wakeOn && 'wakeLock' in navigator) { if (!wake) navigator.wakeLock.request('screen').then(l => { wake = l; l.addEventListener('release', () => { if (wake === l) wake = null; }); if (!wakeOn) { l.release(); } }).catch(() => { }); }
      else if (wake) { wake.release(); wake = null; }
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wakeOn && !wake) applyPrefs(true); });
  function settingsCtx() {
    const c = auctionCtx(), p = session && session.player, r = p ? robotOf(p.robot) : null;
    c.prefs = { get: prefs, set: (k, v) => { const o = prefs(); o[k] = v; store.set('oprefs', o); applyPrefs(true); } };
    c.inTown = view === 'town'; c.actions = { code: accountScreen, servers: serverList, exit: leave };
    c.me = p ? { name: p.name, server: p.server || curServer, img: r ? 'assets/robots/front/' + r.id + '.webp' : '', line: (r ? r.name + '  |  ' : '') + 'Power ' + (p.power || 0) } : null;
    return c;
  }
  async function openSettings() {
    try {
      if (typeof SettingsUI === 'undefined') { toastMsg('Opening settings...'); await loadExtra('settings.js'); }
      if (typeof SettingsUI === 'undefined') throw new Error('settings did not start');
      SettingsUI.open(settingsCtx());
    } catch (e) { toastMsg(loadFail(e, 'Settings')); }
  }
  async function openAuction() {
    try {
      if (typeof AuctionUI === 'undefined') { toastMsg('Loading Auction House...'); await loadExtra('auction.js'); }
      if (typeof AuctionUI === 'undefined') throw new Error('auction did not start');
      syncRobot(); try { goLandscape(); } catch (e) { } AuctionUI.open(auctionCtx());
    } catch (e) { toastMsg(loadFail(e, 'Auction House')); }
  }
  async function openMail() {
    try {
      if (typeof MailUI === 'undefined') { toastMsg('Opening envelope...'); await loadExtra('auction.js'); }
      if (typeof MailUI === 'undefined') throw new Error('mail did not start');
      syncRobot(); try { goLandscape(); } catch (e) { } MailUI.open(auctionCtx());
    } catch (e) { toastMsg(loadFail(e, 'envelope')); }
  }
  async function openTrade(o) {   // Friend List > tap a friend > Send Items (TradeUI is in auction.js, downloaded the first time like the envelope)
    try {
      if (typeof TradeUI === 'undefined') { toastMsg('Opening envelope...'); await loadExtra('auction.js'); }
      if (typeof TradeUI === 'undefined') throw new Error('send items did not start');
      syncRobot(); TradeUI.open(auctionCtx(), { id: o.id, name: o.name });
    } catch (e) { toastMsg(loadFail(e, 'envelope')); }
  }
  // While you are ONLINE, what you buy in the Shop goes to the envelope (not straight into the Bag). Offline the Shop is untouched: this is removed when you leave online.
  function patchShop() {
    if (shopBuyOrig || typeof Shop === 'undefined') return; shopBuyOrig = Shop.buy;
    Shop.buy = function (n = 1) {
      if (!ns || !session) return shopBuyOrig.apply(this, arguments);
      const it = itemById(this.sel); if (!it) return;
      const qty = it.type === 'mat' ? Math.max(1, n | 0) : 1, price = itemPrice(it) * qty, self = this;
      if (Wallet.get() < price) { Snd.play('dud'); return; }
      if (it.potion) {   // Heal / Team Heal go STRAIGHT into your Bag (Profile > Items), no envelope
        try { buyPotionNow(it); Snd.play('win'); this.msg = 'Bought ' + it.name + '! It is in your Bag (Profile > Items).'; }
        catch (e) { Snd.play('dud'); this.msg = (e && e.message) || 'Could not buy.'; }
        this.render(); return;
      }
      this.msg = 'Sending ' + it.name + ' to your envelope...'; this.render();
      sendToEnvelope(it, qty, price)
        .then(() => { Snd.play('win'); self.msg = 'Bought ' + it.name + (qty > 1 ? ' ×' + qty : '') + '! It is waiting in your envelope (Mail icon in the town).'; self.render(); })
        .catch(e => { Snd.play('dud'); self.msg = (e && e.message) || 'Could not send it. Your chips are back.'; self.render(); });
    };
  }
  async function waitingInMail(id) {   // how many of this item are in the envelope and not claimed yet
    const j = await api('/api/mail/list', { server: session.player.server || curServer }, session.token);
    return (j.mail || []).reduce((a, m) => a + (m.kind === 'item' && m.item === id ? m.qty : 0), 0);
  }
  let buying = false;
  async function sendToEnvelope(it, qty, price) {   // chips are taken, the item waits in the envelope; chips come back if it cannot be sent
    if (buying) throw new Error('Please wait...');
    buying = true;
    try {
      if (it.potion && Profile.stockOf(it.id) + await waitingInMail(it.id) + qty > POTION_MAX) throw new Error('Maximum ' + POTION_MAX + ' ' + it.name + ' (Bag + envelope). Check your envelope.');
      if (!Wallet.spend(price)) throw new Error('Not enough chips.');
      try { await api('/api/mail/shop', { server: session.player.server || curServer, item: it.id, qty }, session.token); }
      catch (e) { Wallet.add(price); throw e; }
      Live.nudge(); questEv('shop_spend', { amount: price });
    } finally { buying = false; }
  }
  function buyPotionNow(it) {   // Heal / Team Heal: chips are taken and the item goes DIRECTLY into the Bag (max POTION_MAX of each), no envelope
    if (Profile.stockOf(it.id) >= POTION_MAX) throw new Error('You already carry ' + POTION_MAX + ' ' + it.name + '.');
    const price = itemPrice(it);
    if (!Wallet.spend(price)) throw new Error('Not enough chips.');
    Profile.addStock(it.id, 1); questEv('shop_spend', { amount: price });
  }
  async function buyPotion(it) {   // the ITEM SHOP inside the Arena / Adventure rooms: the item goes straight into your Bag
    try { buyPotionNow(it); try { Snd.play('win'); } catch (e) { } toastMsg(it.name + ' added to your Bag.'); }
    catch (e) { try { Snd.play('dud'); } catch (x) { } toastMsg((e && e.message) || 'Could not buy.'); }
  }
  function unpatchShop() { if (shopBuyOrig) { Shop.buy = shopBuyOrig; shopBuyOrig = null; } }
  // The COIN SHOP (profile.js) never puts anything straight into the Bag: after it took the coins it sends the goods here, to the envelope. ready() = you are logged in online.
  window.OnlineShopMail = { ready: () => !!(ns && session), send: items => api('/api/mail/coinshop', { server: session.player.server || curServer, items }, session.token).then(r => { try { Live.nudge(); } catch (e) { } return r; }) };

  // ---- Adventure / Shop / Armory open the game's own screens (same as the offline game) ----
  let fromTown = false, retFn = null;   // retFn = where to come back to (the arena sets it; empty = the town)
  function backToTown() { fromTown = false; const f = retFn; retFn = null; if (session) { root.hidden = false; if (f) f(); else town(); } else open(); }
  function installReturn() {   // when the game goes back to its title screen, come back to the town instead
    if (installReturn.done || typeof UI === 'undefined') return; installReturn.done = true;
    const orig = UI.show.bind(UI);
    UI.show = function (name) { const r = orig(name); if (name === 'title' && fromTown) setTimeout(backToTown, 0); return r; };
  }
  // While you are online, Profile / Shop / Armory / Adventure use YOUR ONLINE character (the robot you picked on this server).
  // Your offline character is saved first and put back when you leave online mode.
  function syncRobot() { if (!ns) activateChar(); }   // safety: Profile / Shop / Armory / Adventure always run on the ONLINE save
  function restoreOfflineChar() {
    try {
      const b = store.get('offchar_backup', -1); if (b < 0) return;
      Profile.load(); Profile.data.char = Math.max(0, Math.min(b | 0, Assets.robots.robots.length - 1)); Profile.ensureWeapon(); Profile.save();
      UI.setup.teams[0].robot = Profile.data.char; store.set('setup', UI.setup); store.set('offchar_backup', -1);
    } catch (e) { }
  }
  function launch(kind) {
    if (kind === 'shop' && isNew()) return toastMsg('Finish the Arena tutorial first: tap the Arena.');
    installReturn(); syncRobot(); fromTown = true; root.hidden = true; view = null;
    try { goLandscape(); } catch (e) { } beep();
    if (kind === 'gate') Adventure.open(); else if (kind === 'armory') Forge.open(null); else if (kind === 'shop') Shop.open(); else if (kind === 'profile') Profile.open();
  }
  function building(b) {
    if (b.id === 'hall') return hallPop();
    if (b.id === 'league') return leaguePop();
    if (b.id === 'arena') return openArena();
    if (b.id === 'auction') return openAuction();
    if (b.id === 'gate') return openAdventure();
    if (b.id === 'gate' || b.id === 'armory' || b.id === 'shop') { try { return launch(b.id); } catch (e) { fromTown = false; root.hidden = false; toastMsg('Could not open ' + b.name + '.'); return; } }
    pop(b.name, b.text);
  }
  function expired() { Live.stop(); deactivateChar(); session = null; store.set('otoken', ''); welcome('Your session ended. Please log in again.'); }
  function close() { applyPrefs(false); root.hidden = true; view = null; Live.stop(); deactivateChar(); restoreOfflineChar(); }
  function leave() { close(); try { if (window.parent && window.parent !== window) window.parent.postMessage({ deathboundOnline: 'close' }, '*'); } catch (e) { } }   // this code runs inside its own frame (opened by online_v2.js): tell the app to remove the frame and show its menu again

  async function open() {
    ensure(); root.hidden = false; try { goLandscape(); } catch (e) { }
    const tok = store.get('otoken', '');
    if (tok) {   // returning player on this phone
      busy('Connecting...');
      try { const j = await api('/api/me', {}, tok); session = { token: tok, player: j.player }; return serverList(); }
      catch (e) { if (e.status !== 401) return welcome(e.message); }
    }
    welcome();
  }
  return { open, close };
})();
