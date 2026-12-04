/* =====================================================================
   v10 M: the Desk shares the landing page's look and motion
   - page titles in the landing's serif (Instrument Serif), words rising in on each page
   - cards rise in one after another when a page opens; gold pill buttons with a light sweep
   - prices move: when a quote changes, its tile or ticker flashes green or red and the number
     counts to the new value; the NQ radar, gauges and sparklines animate as they redraw
   Everything respects "reduce motion".
   ===================================================================== */
(function(){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* the landing's display serif */
  if(!document.getElementById("v10-serif")){const l=document.createElement("link");l.id="v10-serif";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap";document.head.appendChild(l);}

  /* ---------- page entrance ---------- */
  const app=()=>document.getElementById("app");
  function enter(){
    const a=app();if(!a)return;
    a.classList.remove("v10fresh");void a.offsetWidth;a.classList.add("v10fresh");
    clearTimeout(enter.t);enter.t=setTimeout(()=>a.classList.remove("v10fresh"),1800);
    // stagger the cards
    let i=0;a.querySelectorAll(".card, .mk-tile, .kpi, .tdl-acct").forEach(c=>{if(i<24)c.style.setProperty("--v10i",i++);});
    // cards below the fold rise in as they scroll into view
    if(!reduce&&"IntersectionObserver" in window){
      const vh=innerHeight;
      if(!enter.io)enter.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");enter.io.unobserve(e.target);}}),{threshold:.08});
      a.querySelectorAll(".card").forEach(c=>{if(c.getBoundingClientRect().top>vh*0.95&&!c.classList.contains("v10rv")){c.classList.add("v10rv");enter.io.observe(c);}});
    }
    // headline words rise in
    const h=a.querySelector(".head h1");
    if(h&&!h.querySelector(".v10w")&&h.children.length===0&&!reduce){
      const words=h.textContent.trim().split(/\s+/);
      h.innerHTML=words.map((w,k)=>`<span class="v10w" style="--k:${k}">${w.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c])}</span>`).join(" ");
    }
  }
  let lastKey="";
  const pageKey=()=>{const a=app(),h=a&&a.querySelector(".head h1");return location.hash.split("/")[0]+"|"+(h?h.textContent:"");};
  window.addEventListener("hashchange",()=>setTimeout(()=>{lastKey=pageKey();enter();},30));

  /* ---------- prices that move ---------- */
  const LAST=new Map();
  const numOf=t=>{const n=parseFloat(String(t||"").replace(/[^\d.\-−]/g,"").replace("−","-"));return Number.isFinite(n)?n:null;};
  function fmtLike(sample,v){
    const dec=(String(sample).split(".")[1]||"").replace(/[^\d]/g,"").length,comma=/\d,\d/.test(sample);
    let s=Math.abs(v).toFixed(dec);if(comma){const [i,f]=s.split(".");s=i.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(f!=null?"."+f:"");}
    const pre=(String(sample).match(/^[^\d−\-]*/)||[""])[0];return pre+(v<0?"−":"")+s;
  }
  function countTo(el,from,to){
    if(reduce)return;const finalText=el.textContent,t0=performance.now(),dur=650;el.dataset.v10a="1";
    const step=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);if(!el.isConnected)return;
      if(!el.isConnected){delete el.dataset.v10a;return;}el.textContent=p<1?fmtLike(finalText,from+(to-from)*e):finalText;if(p<1)requestAnimationFrame(step);else delete el.dataset.v10a;};
    requestAnimationFrame(step);
  }
  function check(key,el,box){
    if(!el||el.dataset.v10a)return;const v=numOf(el.textContent);if(v==null)return;
    const old=LAST.get(key);LAST.set(key,v);if(old==null||old===v)return;
    box.classList.remove("v10up","v10dn");void box.offsetWidth;box.classList.add(v>old?"v10up":"v10dn");
    countTo(el,old,v);
  }
  function scan(){
    document.querySelectorAll(".mk-tkg").forEach((g,gi)=>g.querySelectorAll(".mk-tki").forEach(a=>{const b=a.querySelector("b");check("tk"+gi+":"+(b?b.textContent:""),a.querySelector("span"),a);}));
    document.querySelectorAll(".mk-tile[data-sym]").forEach(t=>check("tile:"+t.dataset.sym,t.querySelector(".mk-tp b"),t));
  }
  let pend=0;
  new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;scan();const k=pageKey();if(k!==lastKey){lastKey=k;enter();}});})
    .observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState!=="loading")setTimeout(()=>{lastKey=pageKey();enter();scan();},50);
  else document.addEventListener("DOMContentLoaded",()=>setTimeout(()=>{lastKey=pageKey();enter();scan();},50),{once:true});
})();
