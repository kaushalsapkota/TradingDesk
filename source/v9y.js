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
    if(ch){bar.after(ch);ch.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(!b||!P._v6)return;e.stopPropagation();P._v6.seekStep(+b.dataset.i);});}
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

/* ---------- v9 Y2: the picture never looks stuck ----------
   Measured: in 40 of 76 lessons a chapter's drawing finished seconds before its narration did,
   so the frame stood still for up to 27 s while the voice carried on. Two things keep it alive:
   1. spoken captions: the words of the caption light up in time with the narration
   2. a slow documentary-style drift (zoom and pan) whenever the drawing has stopped but the
      voice hasn't; it eases back when the picture moves again */
(function(){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const probe=document.createElement("canvas");probe.width=24;probe.height=14;
  const pg=probe.getContext("2d",{willReadFrequently:true});
  const wc=t=>String(t||"").replace(/<[^>]+>/g," ").split(/\s+/).filter(Boolean).length;
  function frameSig(cv){try{pg.drawImage(cv,0,0,24,14);const d=pg.getImageData(0,0,24,14).data;let h=0;for(let i=0;i<d.length;i+=3)h=(h*31+d[i])|0;return h;}catch(e){return Math.random();}}
  function karaoke(P,a,dt){
    const subs=P.querySelector(".subs");if(!subs)return;
    const txt=[...subs.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join("").trim();
    let ov=subs.querySelector(":scope > .v9kar");
    if(!txt){if(ov)ov.textContent="";P.classList.remove("v9kon");return;}
    if(!ov){ov=document.createElement("span");ov.className="v9kar";ov.setAttribute("aria-hidden","true");subs.appendChild(ov);}
    if(ov.dataset.t!==txt){ov.dataset.t=txt;ov.innerHTML=txt.split(/(\s+)/).map(w=>/^\s+$/.test(w)?w:`<i>${w.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c])}</i>`).join("");
      P.__kw=[...ov.querySelectorAll("i")];P.__kel=0;P.__klit=0;}
    P.classList.add("v9kon");
    const words=P.__kw||[];if(!words.length)return;
    /* a seek or replay inside the same caption: line the lit words up with the clock again */
    const jump=P.__kk!==a.k||(P.__kpe!=null&&Math.abs(a.el-P.__kpe-(a.playing?dt:0))>400);
    if(jump){const sc0=P.__sc,full=sc0&&sc0.steps&&sc0.steps[a.k]&&wc(sc0.steps[a.k].cap)===words.length;P.__kel=full?Math.max(0,a.el):(P.__kk!==a.k?0:P.__kel);}
    P.__kk=a.k;P.__kpe=a.el;
    if(a.playing&&!jump)P.__kel=(P.__kel||0)+dt;
    /* the narrator's real pace for this chapter: its words over its recorded length */
    const sc=P.__sc,k=a.k,au=sc&&sc.__audio,ch=au&&au.ch&&au.ch[k],sp=a.speed||1;
    const cw=sc&&sc.steps&&sc.steps[k]?wc(sc.steps[k].cap):0;
    const msPerWord=ch&&cw?ch[1]*1000/cw/sp:1000/2.6/sp;
    const lit=Math.min(words.length,Math.floor((P.__kel||0)/msPerWord)+1);
    if(lit!==P.__klit){words.forEach((w,i)=>w.classList.toggle("on",i<lit));P.__klit=lit;}
  }
  function drift(P,a,cv,dt){
    if(reduce)return;
    const sig=frameSig(cv);
    if(a.playing&&!a.ended&&sig===P.__fsig)P.__still=(P.__still||0)+dt;else P.__still=0;
    P.__fsig=sig;
    if(P.__still>900){
      /* zoom up to 4.5% and pan slightly, slowly, while the voice talks over a still picture */
      const s=Math.min(1,(P.__still-900)/9000),e=s*s*(3-2*s);
      /* after the slow zoom, a gentle sway so a long explanation never sits on a frozen frame */
      const sw=Math.sin((P.__still-900)/5200);
      cv.style.transform=`scale(${(1+0.045*e).toFixed(4)}) translate(${(-0.7*e+0.45*e*sw).toFixed(3)}%,${(-0.5*e+0.25*e*Math.cos((P.__still-900)/6800)).toFixed(3)}%)`;
      P.classList.add("v9hold");
    }else if(P.classList.contains("v9hold")){cv.style.transform="";P.classList.remove("v9hold");}
  }
  let last=performance.now();
  setInterval(()=>{const now=performance.now(),dt=Math.min(400,now-last);last=now;
    document.querySelectorAll(".player.v9y").forEach(P=>{const a=P._v6,cv=P.querySelector(".screen canvas");if(!a||a.dead||!cv)return;
      try{karaoke(P,a,dt);}catch(e){}
      if(a.playing||P.classList.contains("v9hold"))try{drift(P,a,cv,dt);}catch(e){}});},100);
})();
