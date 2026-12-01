/* =====================================================================
   v9 Y: YouTube-style lesson player
   - in the page (not full screen) the controls sit over the bottom of the picture on a soft
     gradient, and fade out when the pointer rests or leaves the video; any move or tap brings
     them back (full screen already worked this way, v7v)
   - the chapter list moves below the video so only the controls float
   - the narration starts downloading as soon as a player appears, so pressing play rarely waits
   ===================================================================== */
(function(){
  function place(P){
    if(!P||!document.body.contains(P))return;
    if(P.classList.contains("v7fs")||P.classList.contains("pip")){P.style.removeProperty("--v9b");return;}
    const cv=P.querySelector(".screen canvas");if(!cv)return;
    const pr=P.getBoundingClientRect(),cr=cv.getBoundingClientRect();
    if(!cr.height)return;
    P.style.setProperty("--v9b",Math.max(0,Math.round(pr.bottom-cr.bottom))+"px");
  }
  function wire(P){
    if(!P||P.__v9y)return;P.__v9y=1;P.classList.add("v9y","v9pre");
    /* the start screen ends at the first play */
    const pre=setInterval(()=>{const a=P._v6;if(!document.body.contains(P)||(a&&(a.started||a.playing))){P.classList.remove("v9pre");clearInterval(pre);}},200);
    const bar=P.querySelector(":scope > .bar"),ch=bar&&bar.querySelector(".chaps");
    if(ch)bar.after(ch);
    /* hide the controls straight away when the pointer leaves a playing video */
    P.addEventListener("mouseleave",()=>{if(P.classList.contains("isplaying"))P.classList.remove("act");});
    try{new ResizeObserver(()=>place(P)).observe(P);}catch(e){}
    place(P);setTimeout(()=>place(P),120);setTimeout(()=>place(P),600);
    /* start fetching the recorded narration now */
    const sc=P.__sc;
    if(sc&&sc.__audio&&window.XA&&XA.get)setTimeout(()=>{try{XA.get(sc.__akey,sc.__aid).catch(()=>{});}catch(e){}},50);
  }
  window.addEventListener("resize",()=>document.querySelectorAll(".player.v9y").forEach(place));
  document.addEventListener("fullscreenchange",()=>setTimeout(()=>document.querySelectorAll(".player.v9y").forEach(place),60));
  /* players are created by several pages; catch every one as it appears */
  const scan=()=>document.querySelectorAll(".player").forEach(wire);
  new MutationObserver(()=>scan()).observe(document.documentElement,{childList:true,subtree:true});
  scan();
})();
