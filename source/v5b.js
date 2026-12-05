/* =====================================================================
   v5 B — Layout studio: watch each lesson in different ways
   ===================================================================== */
const ST_BORROW={"w-forex":"w-phases","w-buyers":"w-phases","w-bullbear":"w-phases","w-leverage":"w-risk","w-margin":"w-risk","w-riskmath":"w-risk","w-rsi":"w-impulse","w-macd":"w-impulse","w-news":"w-fakeout","w-psych":"w-pullback"};
function stScene(id){let sc=null;try{sc=sceneFor(id);}catch{}if(sc&&!sc.draw&&sc.candles&&sc.candles.length>3)return {sc,id,borrowed:false};
  const alt=ST_BORROW[id]||"w-structure";return {sc:sceneFor(alt),id:alt,borrowed:true};}
const stOvUp=(sc,i)=>{let o=[];for(let j=0;j<=Math.min(i,sc.steps.length-1);j++){if(sc.steps[j].clear)o=[];o=o.concat(sc.steps[j].ov||[]);}return o;};
const stStepOf=(sc,ci)=>{for(let j=0;j<sc.steps.length;j++)if(sc.steps[j].to>=ci)return j;return sc.steps.length-1;};
const stFit=sc=>({...sc,fit:true,view:undefined,dimTo:undefined});
/* bullish <-> bearish mirror of a lesson chart */
const ST_LAB={H:"L",L:"H",HH:"LL",LL:"HH",HL:"LH",LH:"HL"};
const ST_PAIRS=[["higher high","lower low"],["higher low","lower high"],["bullish","bearish"],["support","resistance"],["demand","supply"],["buyers","sellers"],["buyer","seller"],["uptrend","downtrend"],["upside","downside"],["rally","drop"],["long","short"],["buy","sell"],["above","below"],["bull","bear"],["highs","lows"],["high","low"],["up","down"],["green","red"],["rises","falls"],["rising","falling"],["rise","fall"]];
const ST_MAP=(()=>{const m={};ST_PAIRS.forEach(([a,b])=>{m[a]=b;m[b]=a;});return m;})();
const ST_RE=new RegExp("\\b("+Object.keys(ST_MAP).sort((a,b)=>b.length-a.length).map(k=>k.replace(/ /g,"\\s")).join("|")+")\\b","gi");
function stSwap(t){return String(t||"").replace(ST_RE,w=>{const r=ST_MAP[w.toLowerCase().replace(/\s+/g," ")];if(!r)return w;return w===w.toUpperCase()&&w.length>1?r.toUpperCase():w[0]===w[0].toUpperCase()?r[0].toUpperCase()+r.slice(1):r;});}
function stMirror(sc){let hi=-Infinity,lo=Infinity;sc.candles.forEach(c=>{hi=Math.max(hi,c[1]);lo=Math.min(lo,c[2]);});const M=hi+lo,f=v=>Number.isFinite(v)?+(M-v).toFixed(4):v;
  const col=c=>c==="up"?"down":c==="down"?"up":c;
  const ov=o=>{const n={...o};["y","y1","y2","p1","p2","entry","stop","target"].forEach(k=>{if(k in n)n[k]=f(n[k]);});if(n.c)n.c=col(n.c);
    if(n.t==="pt")n.hi=!(o.hi!==false);if(n.t==="mark")n.pos=o.pos==="below"?"above":"below";if(n.label)n.label=ST_LAB[n.label]||stSwap(n.label);if(n.tl)n.tl=stSwap(n.tl);return n;};
  return {...sc,title:stSwap(sc.title),candles:sc.candles.map(([o,h,l,c])=>[f(o),f(l),f(h),f(c)]),steps:sc.steps.map(s=>({...s,label:s.label&&stSwap(s.label),cap:stSwap(s.cap),ov:(s.ov||[]).map(ov)}))};}
/* plain-English read of one candle */
function stRead(cs,i){const [o,h,l,c]=cs[i],rng=Math.max(h-l,1e-9),body=Math.abs(c-o),bp=body/rng,uw=(h-Math.max(o,c))/rng,lw=(Math.min(o,c)-l)/rng,dir=c>o?"Bullish":c<o?"Bearish":"Flat";
  const p=cs[i-1],out=[];let rel="First candle";
  if(bp<.1)out.push("<b>Doji</b>: it closed almost where it opened. Buyers and sellers ended level, so this is indecision.");
  else if(lw>.55&&bp<.35)out.push("<b>Long lower wick</b>: sellers pushed price down, then buyers rejected those lows and pulled it back up.");
  else if(uw>.55&&bp<.35)out.push("<b>Long upper wick</b>: buyers pushed price up, then sellers rejected the highs.");
  else if(bp>.7)out.push(`<b>Strong ${dir.toLowerCase()} candle</b>: a big body with small wicks. It closed near its ${c>o?"high, so buyers":"low, so sellers"} were in control the whole time.`);
  else out.push(`<b>${dir} candle</b> with a medium body: ${c>o?"buyers":"sellers"} won the period, but not by much.`);
  if(p){const [po,ph,pl,pc]=p;
    if(h<=ph&&l>=pl){rel="Inside bar";out.push("Its whole range fits inside the previous candle: <b>inside bar</b>, the market is pausing and compressing.");}
    else if(h>ph&&l<pl){rel="Outside bar";out.push("It took out both the previous high and low: <b>outside bar</b>, a volatile change of mind.");}
    else if(h>ph){rel="Higher high";out.push("It made a <b>higher high</b> than the previous candle.");}
    else if(l<pl){rel="Lower low";out.push("It made a <b>lower low</b> than the previous candle.");}
    else rel="Same range";
    if(c>o&&pc<po&&c>=po&&o<=pc)out.push("Its body covers the whole previous red body: a <b>bullish engulfing</b> shape.");
    if(c<o&&pc>po&&c<=po&&o>=pc)out.push("Its body covers the whole previous green body: a <b>bearish engulfing</b> shape.");
    const prev=cs.slice(Math.max(0,i-10),i).map(x=>x[1]-x[2]),avg=prev.reduce((a,b)=>a+b,0)/(prev.length||1);
    if(avg&&rng>avg*1.6)out.push(`It is a <b>big candle</b> for this chart, about ${(rng/avg).toFixed(1)}× the recent average range. Size like this shows momentum.`);
    if(avg&&rng<avg*.5)out.push("It is a <b>small candle</b> compared with recent ones: momentum is fading.");}
  return {dir,bp,uw,lw,rel,text:out.join(" ")};}

const STV={mode:"theatre",raf:0,timer:0,offs:[],sc:null,mir:null,id:null,borrowed:false,io:null};
const ST_MODES=[["theatre","Theatre",'<rect x="2" y="4" width="16" height="11" rx="2"/><path d="m8.5 7.5 4 2-4 2z"/>'],
  ["split","Bull vs bear",'<rect x="2" y="4" width="7" height="12" rx="1.5"/><rect x="11" y="4" width="7" height="12" rx="1.5"/>'],
  ["ba","Before / after",'<rect x="2" y="4" width="16" height="12" rx="2"/><path d="M10 2v16"/><path d="m6 10-2 0M14 10h2"/>'],
  ["notes","Chart + notes",'<rect x="2" y="4" width="10" height="12" rx="1.5"/><path d="M14 6h4M14 10h4M14 14h3"/>'],
  ["replay","Candle replay",'<path d="M6 4v12M14 4v12"/><rect x="4" y="7" width="4" height="6" rx="1"/><rect x="12" y="6" width="4" height="5" rx="1"/>']];
const stIcon=p=>`<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const pipOn=()=>{try{return localStorage.getItem("td_pip")!=="0";}catch{return true;}};
function stBarHTML(){return `<div class="vbar" id="vbar" role="toolbar" aria-label="How to watch this lesson">${ST_MODES.map(([k,l,ic])=>`<button data-vm="${k}" aria-pressed="false">${stIcon(ic)}${l}</button>`).join("")}
  <span class="sp"></span><button data-pip="1" aria-pressed="${pipOn()}" title="Keep the video playing in a small window when you scroll down">${stIcon('<rect x="2" y="4" width="16" height="12" rx="2"/><rect x="10" y="10" width="6" height="4" rx="1" fill="currentColor"/>')}Mini player</button></div>
  <div class="studio" id="studio" hidden></div>`;}
function stStop(){cancelAnimationFrame(STV.raf);clearInterval(STV.timer);STV.offs.forEach(f=>{try{f();}catch{}});STV.offs=[];}
function stPauseMain(){const P=$("#mainPlayer .player");if(P&&P.classList.contains("isplaying")){const b=P.querySelector('[data-a="play"]');b&&b.click();}}
function stSetMode(m,keep){const allow=STV.allow||ST_MODES.map(x=>x[0]);if(!allow.includes(m))m="theatre";STV.mode=m;if(!keep)try{localStorage.setItem("td_view",m);}catch{}stStop();
  $$("#vbar [data-vm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.vm===m?"true":"false"));
  const mp=$("#mainPlayer"),st=$("#studio");if(!mp||!st)return;
  if(m==="theatre"){mp.hidden=false;st.hidden=true;st.innerHTML="";return;}
  stPauseMain();mp.hidden=true;st.hidden=false;
  const note=STV.borrowed?`<p class="tiny muted" style="margin:0">This lesson is an illustration without a price chart, so this view uses the chart from “${esc((LESSONS.find(l=>l.id===STV.id)||{}).t||"Structure in motion")}”.</p>`:"";
  ({split:stSplit,ba:stBA,notes:stNotes,replay:stReplay})[m](st,note);}
function stCapOf(sc,ci){const j=stStepOf(sc,ci),s=sc.steps[j];return `<span class="tiny mono muted">Chapter ${j+1}/${sc.steps.length} · ${esc(s.label||"")}</span><p class="small" style="margin:4px 0 0">${s.cap||""}</p>`;}
/* --- 1. split screen: the lesson and its mirror image --- */
function stSplit(st,note){const sc=stFit(STV.sc),mi=stFit(STV.mir),n=sc.candles.length,cs=sc.candles,bull=cs[cs.length-1][3]>=cs[0][0];
  const A=bull?sc:mi,B=bull?mi:sc;
  st.innerHTML=`<div class="st-split"><div class="st-box"><span class="st-tag up">Bullish version</span><canvas id="stA" aria-label="Bullish version of the chart"></canvas></div>
    <div class="st-box"><span class="st-tag down">Bearish version</span><canvas id="stB" aria-label="Bearish mirror of the chart"></canvas></div></div>
   <div class="st-ctl"><button class="btn sm gold" data-st="play"><i class=ix-play></i> Play both</button><input type="range" id="stR" min="0" max="${n-1}" value="${n-1}" aria-label="Candle"><span class="mono small muted" id="stN"></span></div>
   <div class="st-cap"><div class="card" id="stCA"></div><div class="card" id="stCB"></div></div>
   <p class="tiny muted" style="margin:0">The bearish side is the same chart flipped upside down, so every rule reads the other way: support becomes resistance, a higher low becomes a lower high. Text on that side is mirrored automatically.</p>${note}`;
  let i=n-1,playing=false,last=0;
  const draw=()=>{drawChart($("#stA"),A,i,null,stOvUp(A,stStepOf(A,i)));drawChart($("#stB"),B,i,null,stOvUp(B,stStepOf(B,i)));
    $("#stR").value=i;$("#stN").textContent=`Candle ${i+1} / ${n}`;$("#stCA").innerHTML=`<b class="up-t">Bullish</b> `+stCapOf(A,i);$("#stCB").innerHTML=`<b class="down-t">Bearish</b> `+stCapOf(B,i);};
  const loop=t=>{if(playing&&t-last>420){last=t;if(i<n-1){i++;draw();}else{playing=false;$('[data-st="play"]').innerHTML="<i class=ix-play></i> Play both";}}STV.raf=requestAnimationFrame(loop);};
  st.querySelector('[data-st="play"]').onclick=e=>{if(!playing&&i>=n-1)i=0;playing=!playing;e.currentTarget.innerHTML=playing?"<i class=ix-pause></i> Pause":"<i class=ix-play></i> Play both";draw();};
  $("#stR").oninput=e=>{i=+e.target.value;playing=false;st.querySelector('[data-st="play"]').innerHTML="<i class=ix-play></i> Play both";draw();};
  draw();STV.raf=requestAnimationFrame(loop);const rs=()=>draw();window.addEventListener("resize",rs);STV.offs.push(()=>window.removeEventListener("resize",rs));}
/* --- 2. before / after slider --- */
function stBA(st,note){const sc=stFit(STV.sc),N=sc.steps.length;let kd=sc.steps.findIndex(s=>(s.ov||[]).some(o=>o.t==="pos"));kd=kd>0?kd-1:Math.max(0,Math.floor((N-1)/2));if(kd>=N-1)kd=Math.max(0,N-2);
  const bTo=sc.steps[kd].to,aTo=sc.candles.length-1;
  st.innerHTML=`<div class="st-box ba" id="stBA"><span class="st-tag gold">Before · decision point</span><canvas id="stA" aria-label="Chart before the move"></canvas>
    <div class="after" id="stAW"><span class="st-tag up" style="left:auto;right:10px">After · what happened</span><canvas id="stB" aria-label="Chart after the move"></canvas></div>
    <div class="handle" id="stH"></div><div class="grab" id="stG" role="slider" aria-label="Drag to compare before and after" tabindex="0" aria-valuemin="0" aria-valuemax="100"></div></div>
   <div class="st-ctl"><span class="small muted">Drag the gold handle, or</span><button class="btn sm" data-p="100">Show before</button><button class="btn sm" data-p="50">Half and half</button><button class="btn sm" data-p="0">Show after</button></div>
   <div class="st-cap"><div class="card"><b class="gold-t">Before</b> ${stCapOf(sc,bTo)}<p class="tiny muted" style="margin:6px 0 0">Cover the right side and decide: what would you do here, and where would your stop go?</p></div>
     <div class="card"><b class="up-t">After</b> ${stCapOf(sc,aTo)}</div></div>${note}`;
  let pct=50;const set=v=>{pct=Math.max(0,Math.min(100,v));$("#stAW").style.clipPath=`inset(0 0 0 ${pct}%)`;$("#stH").style.left=pct+"%";$("#stG").setAttribute("aria-valuenow",Math.round(pct));};
  const draw=()=>{drawChart($("#stA"),sc,bTo,null,stOvUp(sc,kd));drawChart($("#stB"),sc,aTo,null,stOvUp(sc,N-1));};
  const g=$("#stG");let drag=false;const at=e=>{const r=g.getBoundingClientRect();set((e.clientX-r.left)/r.width*100);};
  g.addEventListener("pointerdown",e=>{drag=true;try{g.setPointerCapture(e.pointerId);}catch{}at(e);});g.addEventListener("pointermove",e=>{if(drag)at(e);});g.addEventListener("pointerup",()=>drag=false);g.addEventListener("pointercancel",()=>drag=false);
  g.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){set(pct-5);e.preventDefault();}if(e.key==="ArrowRight"){set(pct+5);e.preventDefault();}});
  st.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>set(+b.dataset.p));
  set(50);draw();const rs=()=>draw();window.addEventListener("resize",rs);STV.offs.push(()=>window.removeEventListener("resize",rs));}
/* --- 3. chart + explanation panel, synced --- */
function stNotes(st){const sc=sceneFor(STV.lesson);
  st.innerHTML=`<div class="cn"><div id="stPlayer"></div><div class="cn-notes" id="stNotes" aria-label="Lesson notes">${sc.steps.map((s,i)=>`<button data-n="${i}"><b>${i+1}</b><span><em>${esc(s.label||"Part "+(i+1))}</em>${s.cap||""}</span></button>`).join("")}</div></div>
   <p class="tiny muted" style="margin:0">The notes follow the video. Tap any note to jump to that part.</p>`;
  const hl=k=>{$$("#stNotes button").forEach((b,i)=>b.className=i<k?"done":i===k?"now":"");const c=$(`#stNotes [data-n="${k}"]`);const box=$("#stNotes");
    if(c&&box&&box.scrollHeight>box.clientHeight)box.scrollTo({top:c.offsetTop-box.offsetTop-8,behavior:"smooth"});};
  const off=Player($("#stPlayer"),sc,{titleCard:false,onStep:hl,title:(LESSONS.find(l=>l.id===STV.lesson)||{}).t});STV.offs.push(off);hl(0);
  $("#stNotes").onclick=e=>{const b=e.target.closest("[data-n]");if(!b)return;const c=$(`#stPlayer .chaps [data-i="${b.dataset.n}"]`);if(c)c.click();};}
/* --- 4. candle-by-candle replay --- */
function stReplay(st,note){const sc=stFit(STV.sc),cs=sc.candles,n=cs.length;
  st.innerHTML=`<div class="st-box"><span class="st-tag gold" id="stTag"></span><canvas id="stA" aria-label="Candle replay"></canvas></div>
   <div class="st-ctl"><button class="btn sm" data-st="first" aria-label="First candle"><i class=ix-first></i></button><button class="btn sm" data-st="prev"><i class=ix-chevl></i> Back</button><button class="btn sm gold" data-st="play"><i class=ix-play></i> Auto</button><button class="btn sm" data-st="next">Next <i class=ix-chev></i></button>
     <input type="range" id="stR" min="0" max="${n-1}" value="0" aria-label="Candle"><select id="stSp" aria-label="Speed" style="width:auto"><option value="1600">Slow</option><option value="900" selected>Normal</option><option value="450">Fast</option></select></div>
   <div class="rp-read" id="stK"></div><div class="callout" id="stSay"></div><div class="card" id="stCh" style="padding:12px 14px"></div>
   <p class="tiny muted" style="margin:0">Step one candle at a time. Before you press Next, guess: will the next candle go up or down, and why? Arrow keys work too.</p>${note}`;
  let i=0,playing=false;
  const draw=()=>{const r=stRead(cs,i),j=stStepOf(sc,i);drawChart($("#stA"),sc,i,null,stOvUp(sc,j));$("#stR").value=i;$("#stTag").textContent=`Candle ${i+1} of ${n}`;
    $("#stK").innerHTML=kpi("Direction",r.dir,r.dir==="Bullish"?"up":r.dir==="Bearish"?"down":"")+kpi("Body",Math.round(r.bp*100)+"% of range")+kpi("Upper wick",Math.round(r.uw*100)+"%")+kpi("Lower wick",Math.round(r.lw*100)+"%")+kpi("Vs last candle",r.rel);
    $("#stSay").innerHTML=r.text;
    /* a chapter's note shows only once the replay has reached its end, so it never gives away the next candles */
    let dn=-1;sc.steps.forEach((s,q)=>{if(s.to<=i)dn=q;});
    $("#stCh").innerHTML=dn<0?`<span class="tiny mono muted">Chapter notes</span><p class="small" style="margin:4px 0 0">Each chapter's summary appears here once the replay reaches the end of that chapter.</p>`:stCapOf(sc,sc.steps[dn].to);};
  const go=d=>{i=Math.max(0,Math.min(n-1,i+d));draw();};
  const tog=()=>{playing=!playing;st.querySelector('[data-st="play"]').innerHTML=playing?"<i class=ix-pause></i> Pause":"<i class=ix-play></i> Auto";clearInterval(STV.timer);if(playing){if(i>=n-1)i=0;STV.timer=setInterval(()=>{if(i>=n-1){tog();return;}go(1);},+$("#stSp").value);}};
  st.querySelector(".st-ctl").onclick=e=>{const b=e.target.closest("[data-st]");if(!b)return;const a=b.dataset.st;if(a==="play")return tog();if(playing)tog();if(a==="first"){i=0;draw();}if(a==="prev")go(-1);if(a==="next")go(1);};
  $("#stR").oninput=e=>{if(playing)tog();i=+e.target.value;draw();};$("#stSp").onchange=()=>{if(playing){tog();tog();}};
  const key=e=>{if(STV.mode!=="replay"||e.target.closest("input,textarea,select"))return;if(e.key==="ArrowRight"){go(1);e.preventDefault();e.stopPropagation();}if(e.key==="ArrowLeft"){go(-1);e.preventDefault();e.stopPropagation();}};
  document.addEventListener("keydown",key,true);STV.offs.push(()=>document.removeEventListener("keydown",key,true));
  draw();const rs=()=>draw();window.addEventListener("resize",rs);STV.offs.push(()=>window.removeEventListener("resize",rs));}
/* --- picture-in-picture: the video follows you down the page --- */
function pipSetup(){const host=$("#mainPlayer"),P=host&&host.querySelector(".player");if(!P||!("IntersectionObserver" in window))return;
  const scr=P.querySelector(".screen");if(scr&&!scr.querySelector(".pipx"))scr.insertAdjacentHTML("beforeend",`<button class="pipback" title="Back to the full player"><i class=ix-up></i> Back to video</button><button class="pipx" aria-label="Close mini player"><i class=ix-x></i></button>`);
  let closed=false,vis=true;
  const upd=()=>{const want=pipOn()&&!closed&&!vis&&STV.mode==="theatre"&&P.classList.contains("isplaying")&&!P.classList.contains("pfull");
    if(want&&!P.classList.contains("pip")){host.style.minHeight=host.offsetHeight+"px";P.classList.add("pip");}
    if(!want&&P.classList.contains("pip")){P.classList.remove("pip");host.style.minHeight="";}};
  const io=new IntersectionObserver(es=>{es.forEach(e=>{vis=e.intersectionRatio>.3;if(vis)closed=false;});upd();},{threshold:[0,.3,.6]});io.observe(host);
  const mo=new MutationObserver(upd);mo.observe(P,{attributes:true,attributeFilter:["class"]});
  P.querySelector(".pipx").onclick=e=>{e.stopPropagation();closed=true;if(P.classList.contains("isplaying")){const b=P.querySelector('[data-a="play"]');b&&b.click();}upd();};
  P.querySelector(".pipback").onclick=e=>{e.stopPropagation();host.scrollIntoView({behavior:"smooth",block:"center"});};
  STV.pipUpd=upd;cleanup.push(()=>{io.disconnect();mo.disconnect();P.classList.remove("pip");});}
/* Studio-series lessons are drawn scenes with their own layout: they offer Theatre and Chart + notes only */
function stAllowed(id){let sc=null;try{sc=sceneFor(id);}catch{}return sc&&sc.studio?["theatre","notes"]:ST_MODES.map(x=>x[0]);}
function studioInit(lessonId){const r=stScene(lessonId);STV.allow=stAllowed(lessonId);STV.sc=r.sc;STV.mir=stMirror(r.sc);STV.id=r.id;STV.borrowed=r.borrowed;STV.lesson=lessonId;
  const bar=$("#vbar");if(!bar)return;
  bar.onclick=e=>{const b=e.target.closest("[data-vm],[data-pip]");if(!b)return;if(b.dataset.pip){const on=!pipOn();try{localStorage.setItem("td_pip",on?"1":"0");}catch{}b.setAttribute("aria-pressed",on);if(STV.pipUpd)STV.pipUpd();return;}stSetMode(b.dataset.vm);};
  $$("#vbar [data-vm]").forEach(b=>{b.hidden=!STV.allow.includes(b.dataset.vm);});
  let m="theatre";try{m=localStorage.getItem("td_view")||"theatre";}catch{}stSetMode(m,true);pipSetup();cleanup.push(stStop);}
{const _wv=VIEWS.watch;VIEWS.watch=sub=>_wv(sub).replace('<div id="mainPlayer"></div>','<div id="mainPlayer"></div>'+stBarHTML());
 const _wa=AFTER.watch;AFTER.watch=sub=>{const r=_wa(sub);const cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0];try{studioInit(cur.id);}catch(e){console.error(e);}return r;};}
