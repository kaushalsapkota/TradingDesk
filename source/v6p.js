/* =====================================================================
   v6 P : smooth playback on real phones, and white charts
   1. sync no longer rebuilds a page that is playing a video
   2. prep(): cached canvas size (no layout read per frame), white chart card
   3. white chart palette for every lesson canvas (classic candles, illustrations, thumbnails,
      view modes, trainer), whatever the app theme
   4. lightweight-charts (Live markets, Real chart examples) on a white chart theme
   5. no backdrop blur on pages with an animating chart
   ===================================================================== */

/* ---------- 1. a synced-state snapshot (this device's own save, or the other device) used to call render(),
   which rebuilt the watch page and threw away the playing video every time a chapter saved progress ---------- */
let pvSync=false;
{const _ss=setSync;setSync=function(t){if(/^Synced/.test(String(t))){pvSync=true;queueMicrotask(()=>{pvSync=false;});}return _ss.apply(this,arguments);};}
function pvBusyPlayer(){for(const v of VV_ALIVE){if(!v.dead&&(v.started||v.playing)&&v.P&&document.body.contains(v.P))return true;}return false;}
{const _r=render;render=function(){
  if(pvSync&&pvBusyPlayer()){const r=parseHash();if(r.page===route.page&&r.sub===route.sub)return;}  /* keep the video; fresh data shows on the next page */
  _r.apply(this,arguments);
  try{document.documentElement.classList.toggle("pvp",!!document.querySelector("#app .player"));}catch(e){}};}

/* ---------- 2. palette + prep ---------- */
const WC={grid:"#EEF1F6",muted:"#6B7480",faint:"#7D8693",up:"#1E9E78",down:"#E0515F",gold:"#B8862F",blue:"#3B78C4",ink:"#1D232B",
  panel:"#FFFFFF",sunk:"#F4F6F9",line:"#E6EAF0",line2:"#DDE2EA",upS:"rgba(30,158,120,.12)",downS:"rgba(224,81,95,.11)",goldS:"rgba(184,134,47,.14)",
  blueS:"rgba(59,120,196,.11)",violet:"#7A5CC4",bg:"#FFFFFF"};
let wcOn=0;
function wcPaint(f){wcOn++;try{return f();}finally{wcOn--;}}
const wcWrap=f=>function(){wcOn++;try{return f.apply(this,arguments);}finally{wcOn--;}};
{const _c=colors;colors=function(){return wcOn?WC:_c();};}
/* the player caches its canvas size from a ResizeObserver (cv._sz); everyone else measures once per call as before */
prep=function(cv){let w,h;const z=cv._sz;if(z&&z[0]>0&&z[1]>0){w=z[0];h=z[1];}else{const r=cv.getBoundingClientRect();w=r.width;h=r.height;}
  const dpr=Math.min(window.devicePixelRatio||1,2);w=Math.max(w,10);h=Math.max(h,10);const W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const g=cv._g||(cv._g=cv.getContext("2d"));g.setTransform(dpr,0,0,dpr,0,0);
  if(wcOn){g.fillStyle=WC.bg;g.fillRect(0,0,w,h);}else g.clearRect(0,0,w,h);
  return [g,w,h];};
/* illustrated scenes write text with TX(): its default colour was a light grey meant for a black screen */
{const _tx=TX;TX=function(g,s,x,y,o){o=o||{};if(wcOn&&!o.c)o=Object.assign({},o,{c:WC.ink});return _tx(g,s,x,y,o);};}
drawChart=wcWrap(drawChart);
if(typeof drawT==="function")drawT=wcWrap(drawT);
/* thumbnails: white card, faint grid, same candles */
drawThumb=function(cv,id){try{const sc=sceneFor(id),r=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),W=Math.max(1,Math.round(r.width*dpr)),H=Math.max(1,Math.round(r.height*dpr));
  if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;const g=cv.getContext("2d");wcOn++;
  try{g.setTransform(1,0,0,1,0,0);g.fillStyle=WC.bg;g.fillRect(0,0,W,H);
    if(sc.draw){const o=document.createElement("canvas");o.width=640;o.height=373;const og=o.getContext("2d");og.fillStyle=WC.bg;og.fillRect(0,0,640,373);
      sc.draw(og,640,373,WC,Math.min(sc.thumb??1,sc.steps.length-1),1,0,{f:1,cc:true});g.drawImage(o,0,0,W,H);return;}
    g.strokeStyle=WC.grid;g.lineWidth=Math.max(1,dpr*.6);for(let k=1;k<4;k++){const y=Math.round(H*k/4)+.5;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    const cs=sc.candles.slice(0,sc.steps[sc.steps.length-1].to+1),lo=Math.min(...cs.map(c=>c[2])),hi=Math.max(...cs.map(c=>c[1])),cw=W/cs.length,pad=Math.max(4,H*.08),Y=v=>pad+(hi-v)/(hi-lo||1)*(H-pad*2);
    cs.forEach((c,i)=>{const[o,h,l,cl]=c,x=i*cw+cw/2;g.strokeStyle=g.fillStyle=cl>=o?WC.up:WC.down;g.lineWidth=Math.max(1,dpr*.8);g.beginPath();g.moveTo(x,Y(h));g.lineTo(x,Y(l));g.stroke();g.fillRect(x-cw*.32,Y(Math.max(o,cl)),cw*.64,Math.max(1,Math.abs(Y(o)-Y(cl))));});
  }finally{wcOn--;}}catch(e){}};

/* ---------- 4. lightweight-charts: white chart theme (page chrome around it keeps the app theme) ---------- */
const WC_LW={layout:{background:{type:"solid",color:"#FFFFFF"},textColor:"#6B7480"},grid:{vertLines:{color:"#EEF1F6"},horzLines:{color:"#EEF1F6"}},
  rightPriceScale:{borderColor:"#E1E5EC"},leftPriceScale:{borderColor:"#E1E5EC"},timeScale:{borderColor:"#E1E5EC"},
  crosshair:{vertLine:{color:"#9AA3AF",labelBackgroundColor:"#1D232B"},horzLine:{color:"#9AA3AF",labelBackgroundColor:"#1D232B"}}};
/* colours that were picked for a dark chart (or the page's own theme) mapped onto the white chart palette */
const WC_MAP={"#36c995":WC.up,"#13945f":WC.up,"#26a69a":WC.up,"#ef6875":WC.down,"#d24b59":WC.down,"#ef5350":WC.down,"#c6a66a":WC.gold,"#9c7b3c":WC.gold,"#e2b04a":WC.gold,
  "#70a9e8":WC.blue,"#29b6f6":WC.blue,"#2962ff":WC.blue,"#f0ede5":WC.ink,"#e9edf3":WC.ink,"#f4f5f7":WC.ink,"#a7afba":WC.muted,"#8d97a8":WC.muted,"#6b7480":WC.muted,"#5e6672":WC.muted,
  "#b6a4e0":WC.violet,"#b39ddb":WC.violet,"#7e66c2":WC.violet,"#11151b":"#FFFFFF","#0b0e13":"#FFFFFF","#1e252e":"#EEF1F6","#141a22":"#EEF1F6","#1d2530":"#E1E5EC","#2a3545":"#DDE2EA"};
const wcCol=v=>typeof v==="string"?(WC_MAP[v.trim().toLowerCase()]||v):v;
function wcMapOpts(o){if(!o||typeof o!=="object")return o;if(Array.isArray(o))return o.map(wcMapOpts);const out={};
  for(const k in o){const v=o[k];out[k]=/colou?r$/i.test(k)?wcCol(v):(v&&typeof v==="object"&&!(typeof v==="function"))?wcMapOpts(v):v;}return out;}
function wcMerge(a,b){const out=Object.assign({},a||{});for(const k in b){const v=b[k];out[k]=v&&typeof v==="object"&&!Array.isArray(v)?wcMerge(out[k],v):v;}return out;}
function wcSeries(s){if(!s||s.__wc)return s;s.__wc=1;
  const ao=s.applyOptions&&s.applyOptions.bind(s);if(ao)s.applyOptions=o=>ao(wcMapOpts(o));
  const cp=s.createPriceLine&&s.createPriceLine.bind(s);if(cp)s.createPriceLine=o=>cp(wcMapOpts(o));
  const sm=s.setMarkers&&s.setMarkers.bind(s);if(sm)s.setMarkers=m=>sm((m||[]).map(x=>x&&x.color?{...x,color:wcCol(x.color)}:x));
  return s;}
function wcChart(ch){if(!ch||ch.__wc)return ch;ch.__wc=1;
  const ao=ch.applyOptions.bind(ch);ch.applyOptions=o=>ao(wcMerge(wcMapOpts(o||{}),WC_LW));
  ["addCandlestickSeries","addBarSeries","addLineSeries","addAreaSeries","addHistogramSeries","addBaselineSeries"].forEach(n=>{const f=ch[n];if(typeof f!=="function")return;
    ch[n]=function(o,...rest){return wcSeries(f.call(ch,wcMapOpts(o||{}),...rest));};});
  if(typeof ch.addSeries==="function"){const f=ch.addSeries;ch.addSeries=function(t,o,...rest){return wcSeries(f.call(ch,t,wcMapOpts(o||{}),...rest));};}
  return ch;}
function wcPatchLW(L){if(!L||L.__wc||typeof L.createChart!=="function")return L;const cc=L.createChart;
  const createChart=function(host,o){return wcChart(cc.call(this,host,wcMerge(wcMapOpts(o||{}),WC_LW)));};
  try{L.createChart=createChart;}catch(e){}
  if(L.createChart!==createChart){const N=Object.assign({},L,{createChart,__wc:1});return N;}
  try{L.__wc=1;}catch(e){}return L;}
{let cur=window.LightweightCharts;const patched=cur?wcPatchLW(cur):cur;
  try{Object.defineProperty(window,"LightweightCharts",{configurable:true,enumerable:true,get(){return cur;},set(v){cur=wcPatchLW(v);}});cur=patched;}
  catch(e){if(patched!==cur)try{window.LightweightCharts=patched;}catch(e2){}}}
