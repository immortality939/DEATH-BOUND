"use strict";
/* runs inside the online frame: first-time Quests tip */
document.addEventListener("click",e=>{
  if(!(e.target.closest&&e.target.closest('button[aria-label="Quests"]')))return;
  try{if(localStorage.getItem("rwo_tutQuest"))return;localStorage.setItem("rwo_tutQuest","1");}catch(_){}
  const d=document.createElement("div");d.style.cssText="position:fixed;inset:0;z-index:10000;background:#000b;display:grid;place-content:center;justify-items:center;gap:12px;padding:24px;color:#fff;text-align:center";
  const p=document.createElement("p");p.textContent="Quests: check each quest's goal and reward. Finish the goal, then come back to claim it.";
  const b=document.createElement("button");b.className="btn sm";b.textContent="Got it";b.onclick=()=>d.remove();
  d.append(p,b);document.body.append(d);
},true);
/* first Arena visit: locked, guided fight against a bot */
(()=>{
let steps=null,i=0,box,timer;
const q=s=>document.querySelector(s);
let picked=false;
addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#wgrid .wc"))picked=true;},true);
const human=()=>G.mode==="play"&&G.phase==="aim"&&curTeam()&&!curTeam().cpu;
const baz=()=>{const c=[...document.querySelectorAll("#wgrid .wc:not(.no)")];const w=c.find(x=>/bazooka/i.test(x.textContent))||c[0]||null;if(w&&!w.dataset.seen){w.dataset.seen=1;w.scrollIntoView({block:"center"});}return w;};
const target=s=>typeof s.el==="function"?s.el():s.el&&q(s.el);
function stop(){clearInterval(timer);box.remove();document.querySelectorAll(".tHi").forEach(e=>e.classList.remove("tHi"));steps=null;}
function tick(){
  const s=steps[i];
  if(s.free&&G.mode!=="play"&&q("#over").hidden){stop();return;}
  if(s.in&&!s.ran){if(!human())return;s.ran=1;s.in();}
  box.textContent=s.t;
  const el=target(s);
  document.querySelectorAll(".tHi").forEach(e=>{if(e!==el)e.classList.remove("tHi");});
  if(el)el.classList.add("tHi");
  if(s.ok()&&++i>=steps.length){
    try{localStorage.setItem("rwo_tutArena","1");}catch(_){}   /* shown once: win or lose, next visit is the real Arena */
    stop();
    const again=q("#bAgain");again.hidden=true;q("#bMenu").addEventListener("click",()=>{again.hidden=false;},{once:true});
  }
}
window.olArenaTutorial=()=>{
  if(steps)return;
  steps=[
   {t:"Welcome to the Arena! This is the lobby. Tap START.",el:'#onl [data-tut="lstart"]',ok:()=>!!q('[data-tut="rstart"]')},
   {t:"This is your room. Free Fight is selected. Tap START to find an opponent.",el:'#onl [data-tut="rstart"]',ok:()=>!!q("#arSec")},
   {t:"Waiting for opponent… (in this practice it is a bot)",ok:()=>G.mode==="play"},
   {t:"Get ready for your turn…",ok:human},
   {t:"Pick your weapon: tap the Bazooka.",in:()=>UI.openWeapons(),el:baz,ok:()=>{if(picked)return q("#wmenu").hidden;if(q("#wmenu").hidden&&human())UI.openWeapons();return false;}},
   {t:"Hold FIRE to charge, then release at about half power.",el:'[data-k="fire"]',ok:()=>{if(!q("#wmenu").hidden)UI.closeWeapons();return G.phase!=="aim";}},
   {t:"Now finish the fight!",free:1,ok:()=>!q("#over").hidden}
  ];
  i=0;box=document.createElement("div");box.style.cssText="position:fixed;left:50%;top:8px;transform:translateX(-50%);width:min(430px,70vw);z-index:9999;background:#1b1230;color:#fff;border:2px solid #ffd34a;border-radius:12px;padding:10px;text-align:center;pointer-events:none";
  document.body.append(box);timer=setInterval(tick,150);tick();
};
const css=document.createElement("style");css.textContent=".tHi{outline:4px solid #ffd34a!important;outline-offset:3px}";document.head.append(css);
["pointerdown","mousedown","touchstart","click","keydown"].forEach(n=>addEventListener(n,e=>{
  if(!steps||steps[i].free)return;
  const el=target(steps[i]);
  if(el&&el.contains(e.target))return;
  if(e.isTrusted){e.stopImmediatePropagation();e.preventDefault();}
},{capture:true,passive:false}));
})();
