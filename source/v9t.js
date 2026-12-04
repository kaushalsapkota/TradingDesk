/* =====================================================================
   v9 T: Trainer auto-play
   - candles stream in on their own (Slow / Normal / Fast) instead of pressing Next candle each time
   - smart pause: when a setup forms (a pattern right at the 20 average in a clear trend) it stops,
     lights up Go long / Go short and says why, so the decision is yours, on the live edge
   - after a trade plays out, auto-play carries on; Space plays or pauses, L goes long, S goes short
   ===================================================================== */
const V9T={on:false,speed:"norm",timer:0,paused:"",msg:""};
const V9T_SPEED={slow:1300,norm:650,fast:260};
try{const sp=localStorage.getItem("td_tspeed");if(V9T_SPEED[sp])V9T.speed=sp;}catch(e){}
function v9tStop(why){V9T.on=false;clearTimeout(V9T.timer);V9T.timer=0;V9T.paused=why||"";v9tPaint();}
function v9tTick(){
  clearTimeout(V9T.timer);V9T.timer=0;
  if(!V9T.on||!document.getElementById("tCv"))return v9tStop();
  if(T.done){v9tStop("done");return;}
  if(!T.pos){
    tStep();
    if(T.done){v9tStop("done");return;}
    /* smart pause on a setup worth deciding on */
    try{const i=T.cur,s=spotT(i);if(/right at the 20 average/.test(s)&&!/no clear trend/.test(s)){v9tStop("setup");
      V9T.msg=`<b>Setup forming.</b> ${s}<br>Decide: <b>Go long</b>, <b>Go short</b>, or press <b>Play</b> to let it pass.`;coachT(V9T.msg);return;}}catch(e){}
  }
  V9T.timer=setTimeout(v9tTick,T.pos?200:V9T_SPEED[V9T.speed]);}
function v9tStart(){if(T.done)return;V9T.on=true;V9T.paused="";v9tPaint();v9tTick();}
function v9tPaint(){
  const b=document.getElementById("v9tPlay");if(!b)return;
  b.innerHTML=V9T.on?'<svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z"/></svg> Pause':'<svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3.5 1.5v11l9-5.5z"/></svg> '+(T.done?"Finished":"Play");
  b.setAttribute("aria-pressed",String(V9T.on));b.disabled=!!T.done;
  document.querySelectorAll("[data-v9sp]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.v9sp===V9T.speed)));
  const P=document.getElementById("tCv")&&document.getElementById("tCv").closest(".player");
  if(P){P.classList.toggle("v9t-live",V9T.on);P.classList.toggle("v9t-setup",V9T.paused==="setup");}}
{const _a=AFTER.trainer;AFTER.trainer=(...a)=>{const r=_a(...a);
  const ctl=document.querySelector("#tCv")&&document.querySelector("#tCv").closest(".player").querySelector(".ctl");
  if(ctl&&!document.getElementById("v9tPlay")){
    const w=document.createElement("span");w.className="v9t-auto";
    w.innerHTML=`<button class="btn sm gold" id="v9tPlay" type="button" aria-pressed="false" title="Play or pause (Space)"></button><span class="v9t-sp" role="group" aria-label="Speed">${[["slow","Slow"],["norm","Normal"],["fast","Fast"]].map(([k,l])=>`<button type="button" data-v9sp="${k}" aria-pressed="false">${l}</button>`).join("")}</span>`;
    ctl.prepend(w);
    document.getElementById("v9tPlay").onclick=()=>V9T.on?v9tStop():v9tStart();
    w.querySelectorAll("[data-v9sp]").forEach(x=>x.onclick=()=>{V9T.speed=x.dataset.v9sp;try{localStorage.setItem("td_tspeed",V9T.speed);}catch(e){}v9tPaint();});
    /* manual buttons pause auto-play; a new chart resets it */
    ["tNext","tNext5"].forEach(id=>{const b=document.getElementById(id);if(b)b.addEventListener("click",()=>{if(V9T.on)v9tStop();},true);});
    const nb=document.getElementById("tNew");if(nb)nb.addEventListener("click",()=>{v9tStop();setTimeout(v9tPaint,0);});
    ["tLong","tShort"].forEach(id=>{const b=document.getElementById(id);if(b)b.addEventListener("click",()=>{if(V9T.paused==="setup"){V9T.paused="";V9T.on=true;v9tPaint();clearTimeout(V9T.timer);V9T.timer=setTimeout(v9tTick,300);}});});
    /* the Desk redraws pages now and then: stop only when you actually leave the Trainer */
    cleanup.push(()=>setTimeout(()=>{if(route.page!=="trainer")v9tStop();},0));}
  /* after a redraw: keep streaming, and keep a paused setup on screen */
  if(V9T.paused==="setup"&&V9T.msg)coachT(V9T.msg);
  if(V9T.on&&!V9T.timer)V9T.timer=setTimeout(v9tTick,V9T_SPEED[V9T.speed]);
  v9tPaint();return r;};}
document.addEventListener("keydown",e=>{
  if(route.page!=="trainer"||e.metaKey||e.ctrlKey||e.altKey||(e.target.closest&&e.target.closest("input,textarea,select,[contenteditable]")))return;
  if(e.key===" "){e.preventDefault();V9T.on?v9tStop():v9tStart();}
  else if(e.key==="l"||e.key==="L"){const b=document.getElementById("tLong");if(b&&!b.disabled)b.click();}
  else if(e.key==="s"||e.key==="S"){const b=document.getElementById("tShort");if(b&&!b.disabled)b.click();}});
