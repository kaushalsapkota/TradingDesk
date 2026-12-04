/* =====================================================================
   v5 C — Real chart examples: real Yahoo Finance candles, found by a fixed rule
   ===================================================================== */
const RX_NAMES={"NQ=F":"Nasdaq-100 futures (NQ)","GC=F":"Gold futures (GC)","ES=F":"S&P 500 futures (ES)","EURUSD=X":"EUR/USD"};
const RX_TF={"1d":["Daily","1d","2y"],"1h":["1 hour","1h","3mo"]};
/* lesson → [symbol, rule, what the rule looks for] */
const RX_CFG={
 "w-candle":["GC=F","bigbody","The most recent candle with a body of at least 70% of its range and a range at least 1.3× the average (ATR 14). Entry at its close, stop beyond the other end of the candle, target 2R."],
 "w-structure":["NQ=F","bos","A close beyond the last confirmed swing high (or low) after a higher low (or lower high): a break of structure. Entry at the close, stop at the last swing point, target 2R."],
 "w-sr":["EURUSD=X","retest","A swing level that breaks, then gets retested from the other side within 15 candles and rejected. Entry at the retest close, stop just beyond the retest candle, target 2R."],
 "w-retest":["NQ=F","retest","A breakout through a swing high (or low), then a pullback that touches the broken level and closes back on the breakout side. Entry at that close, stop beyond the retest candle, target 2R."],
 "w-pullback":["GC=F","pullback","20 EMA above the 50 EMA (or below for shorts), price pulls back to touch the 20 EMA and closes back in the trend direction. Entry at the close, stop beyond the last 5 candles, target 2R."],
 "w-stop":["ES=F","pullback","The same trend-pullback rule, used here to show stop placement: the stop goes beyond the pullback's extreme, where the idea is proven wrong, not at a round number."],
 "w-risk":["NQ=F","pullback","A trend-pullback trade, shown so you can see 1R (entry to stop) and 2R (entry to target) on a real chart."],
 "w-sweep":["GC=F","sweep","A wick through a swing low (or high) from the last 40 candles that closes back inside: a liquidity sweep. Entry at the close, stop beyond the wick, target 2R."],
 "w-fakeout":["EURUSD=X","fakeout","A close beyond a swing high (or low) that fails: within 3 candles price closes back inside the level. Entry at that close, stop beyond the fakeout's extreme, target 2R."],
 "w-impulse":["NQ=F","impulse","An impulse candle (range at least 1.8× ATR, body at least 65%) followed by a correction to its halfway point within 6 candles. Entry at the 50% level, stop beyond the impulse candle, target 2R."],
 "w-ob":["GC=F","ob","The last opposite-colour candle before a strong move that breaks a swing point (an order block), then the first return to it. Entry at the block's edge, stop beyond the block, target 2R."],
 "w-fvg":["NQ=F","fvg","A three-candle fair value gap at least 0.3× ATR wide, then the first return into the gap. Entry at the gap edge, stop 0.3 ATR beyond the gap, target 2R."],
 "w-phases":["GC=F","range","A 20-candle range no taller than 3.5× ATR, then a close outside it. Entry at the close, stop at the middle of the range, target the range height projected from the breakout."],
 "w-bc-sd":["EURUSD=X","ob","A base candle before a strong departure (a supply or demand zone), then the first return to the zone. Entry at the zone edge, stop beyond the zone, target 2R."],
 "w-bc-eq":["NQ=F","eqsweep","Two swing highs (or lows) within 0.15 ATR of each other, then a wick through both that closes back inside. Entry at the close, stop beyond the wick, target 2R."],
 "w-bc-bos":["ES=F","bos","A close beyond the last confirmed swing point: a real break of structure, not just a wick. Entry at the close, stop at the last swing point, target 2R."]};
const RX_ALT=["NQ=F","GC=F","ES=F","EURUSD=X"];
const RX={data:{},snaps:{},busy:{}};
/* ---------- maths ---------- */
function rxEMA(b,n){const k=2/(n+1),o=[];b.forEach((x,i)=>o.push(i?x.close*k+o[i-1]*(1-k):x.close));return o;}
function rxATR(b,n=14){const tr=b.map((x,i)=>i?Math.max(x.high-x.low,Math.abs(x.high-b[i-1].close),Math.abs(x.low-b[i-1].close)):x.high-x.low),o=[];
  tr.forEach((t,i)=>o.push(i<n?tr.slice(0,i+1).reduce((a,c)=>a+c,0)/(i+1):(o[i-1]*(n-1)+t)/n));return o;}
function rxSwings(b,k=2){const hi=[],lo=[];for(let i=k;i<b.length-k;i++){let H=true,L=true;for(let j=i-k;j<=i+k;j++){if(j===i)continue;if(b[j].high>b[i].high||(j>i&&b[j].high===b[i].high))H=false;if(b[j].low<b[i].low||(j>i&&b[j].low===b[i].low))L=false;}if(H)hi.push(i);if(L)lo.push(i);}return {hi,lo};}
const rxLast=(arr,before)=>{for(let x=arr.length-1;x>=0;x--)if(arr[x]<before)return arr[x];return -1;};
function rxT(dir,i,entry,stop,R=2){const r=Math.abs(entry-stop);if(!(r>0))return null;return {dir,i,entry,stop,target:dir>0?entry+R*r:entry-R*r};}
/* each rule scans backwards and returns the most recent setup */
const RX_RULES={
 bigbody(b,A){for(let i=b.length-2;i>20;i--){const x=b[i],r=x.high-x.low,bd=Math.abs(x.close-x.open);if(r>=1.3*A[i-1]&&bd>=.7*r){const d=x.close>x.open?1:-1;const t=rxT(d,i,x.close,d>0?x.low:x.high);if(t)return {...t,marks:[{i,text:d>0?"Strong bull candle":"Strong bear candle"}],levels:[]};}}return null;},
 bos(b,A,S){for(let i=b.length-2;i>30;i--){const x=b[i],p=b[i-1];
   const h=rxLast(S.hi,i-2),hp=h>=0?rxLast(S.hi,h):-1,l=rxLast(S.lo,i-2),lp=l>=0?rxLast(S.lo,l):-1;
   if(h>=0&&l>=0&&lp>=0&&x.close>b[h].high&&p.close<=b[h].high&&b[l].low>b[lp].low&&l>h-30){const t=rxT(1,i,x.close,b[l].low);if(t)return {...t,marks:[{i:h,text:"Swing high"},{i:l,text:"Higher low",below:true},{i,text:"Break of structure"}],levels:[{p:b[h].high,label:"Swing high broken"}]};}
   if(l>=0&&h>=0&&hp>=0&&x.close<b[l].low&&p.close>=b[l].low&&b[h].high<b[hp].high&&h>l-30){const t=rxT(-1,i,x.close,b[h].high);if(t)return {...t,marks:[{i:l,text:"Swing low",below:true},{i:h,text:"Lower high"},{i,text:"Break of structure",below:true}],levels:[{p:b[l].low,label:"Swing low broken"}]};}}return null;},
 retest(b,A,S){for(let r=b.length-2;r>30;r--){const x=b[r];
   for(const [list,up] of [[S.hi,true],[S.lo,false]]){for(let q=list.length-1;q>=0;q--){const s=list[q];if(s>=r-3||s<r-60)continue;const L=up?b[s].high:b[s].low;
     let k=-1;for(let j=s+3;j<r;j++){if(up?b[j].close>L:b[j].close<L){k=j;break;}}if(k<0||r-k>15||r-k<2)continue;
     let clean=true;for(let j=k+1;j<r;j++){if(up?b[j].close<L:b[j].close>L){clean=false;break;}}if(!clean)continue;
     const tol=.25*A[r];if(up&&x.low<=L+tol&&x.close>L&&x.close>x.open){const t=rxT(1,r,x.close,Math.min(x.low,L)-.1*A[r]);if(t)return {...t,marks:[{i:s,text:"Old high"},{i:k,text:"Break"},{i:r,text:"Retest",below:true}],levels:[{p:L,label:"Broken resistance becomes support"}]};}
     if(!up&&x.high>=L-tol&&x.close<L&&x.close<x.open){const t=rxT(-1,r,x.close,Math.max(x.high,L)+.1*A[r]);if(t)return {...t,marks:[{i:s,text:"Old low",below:true},{i:k,text:"Break",below:true},{i:r,text:"Retest"}],levels:[{p:L,label:"Broken support becomes resistance"}]};}}}}return null;},
 pullback(b,A){const e20=rxEMA(b,20),e50=rxEMA(b,50);for(let i=b.length-2;i>55;i--){const x=b[i],lo5=Math.min(...b.slice(i-4,i+1).map(z=>z.low)),hi5=Math.max(...b.slice(i-4,i+1).map(z=>z.high));
   if(e20[i]>e50[i]&&x.close>e50[i]&&x.low<=e20[i]&&x.close>e20[i]&&x.close>x.open){const t=rxT(1,i,x.close,lo5);if(t)return {...t,marks:[{i,text:"Pullback to 20 EMA",below:true}],levels:[],ema:true};}
   if(e20[i]<e50[i]&&x.close<e50[i]&&x.high>=e20[i]&&x.close<e20[i]&&x.close<x.open){const t=rxT(-1,i,x.close,hi5);if(t)return {...t,marks:[{i,text:"Pullback to 20 EMA"}],levels:[],ema:true};}}return null;},
 sweep(b,A,S){for(let i=b.length-2;i>30;i--){const x=b[i];
   const l=rxLast(S.lo,i-2);if(l>=0&&i-l<=40){const L=b[l].low;let fresh=true;for(let j=l+1;j<i;j++)if(b[j].low<L){fresh=false;break;}if(fresh&&x.low<L&&x.close>L){const t=rxT(1,i,x.close,x.low-.1*A[i]);if(t)return {...t,marks:[{i:l,text:"Swing low",below:true},{i,text:"Sweep",below:true}],levels:[{p:L,label:"Stops below this low"}]};}}
   const h=rxLast(S.hi,i-2);if(h>=0&&i-h<=40){const H=b[h].high;let fresh=true;for(let j=h+1;j<i;j++)if(b[j].high>H){fresh=false;break;}if(fresh&&x.high>H&&x.close<H){const t=rxT(-1,i,x.close,x.high+.1*A[i]);if(t)return {...t,marks:[{i:h,text:"Swing high"},{i,text:"Sweep"}],levels:[{p:H,label:"Stops above this high"}]};}}}return null;},
 eqsweep(b,A,S){for(let i=b.length-2;i>40;i--){const x=b[i];
   for(const [list,up] of [[S.hi,true],[S.lo,false]]){const c=list.filter(s=>s<i-1&&s>i-60);for(let a=c.length-1;a>0;a--){const s2=c[a],s1=c[a-1],p1=up?b[s1].high:b[s1].low,p2=up?b[s2].high:b[s2].low;
     if(Math.abs(p1-p2)>.15*A[s2]||s2-s1<3)continue;const lvl=up?Math.max(p1,p2):Math.min(p1,p2);let fresh=true;for(let j=s2+1;j<i;j++)if(up?b[j].high>lvl:b[j].low<lvl){fresh=false;break;}if(!fresh)continue;
     if(up&&x.high>lvl&&x.close<lvl){const t=rxT(-1,i,x.close,x.high+.1*A[i]);if(t)return {...t,marks:[{i:s1,text:"Equal high"},{i:s2,text:"Equal high"},{i,text:"Sweep"}],levels:[{p:lvl,label:"Equal highs: stops above"}]};}
     if(!up&&x.low<lvl&&x.close>lvl){const t=rxT(1,i,x.close,x.low-.1*A[i]);if(t)return {...t,marks:[{i:s1,text:"Equal low",below:true},{i:s2,text:"Equal low",below:true},{i,text:"Sweep",below:true}],levels:[{p:lvl,label:"Equal lows: stops below"}]};}}}}
   return RX_RULES.sweep(b,A,S);},
 fakeout(b,A,S){for(let j=b.length-2;j>30;j--){for(let k=j-1;k>=j-3;k--){const h=rxLast(S.hi,k-2),l=rxLast(S.lo,k-2);
   if(h>=0&&b[k].close>b[h].high&&b[k-1].close<=b[h].high&&b[j].close<b[h].high){const ext=Math.max(...b.slice(k,j+1).map(z=>z.high));const t=rxT(-1,j,b[j].close,ext+.1*A[j]);if(t)return {...t,marks:[{i:h,text:"Swing high"},{i:k,text:"Breakout"},{i:j,text:"Back inside: fakeout"}],levels:[{p:b[h].high,label:"Level that failed"}]};}
   if(l>=0&&b[k].close<b[l].low&&b[k-1].close>=b[l].low&&b[j].close>b[l].low){const ext=Math.min(...b.slice(k,j+1).map(z=>z.low));const t=rxT(1,j,b[j].close,ext-.1*A[j]);if(t)return {...t,marks:[{i:l,text:"Swing low",below:true},{i:k,text:"Breakdown",below:true},{i:j,text:"Back inside: fakeout",below:true}],levels:[{p:b[l].low,label:"Level that failed"}]};}}}return null;},
 impulse(b,A){for(let k=b.length-3;k>20;k--){const x=b[k],r=x.high-x.low,bd=Math.abs(x.close-x.open);if(r<1.8*A[k-1]||bd<.65*r)continue;const up=x.close>x.open,mid=(x.high+x.low)/2;
   for(let j=k+1;j<=Math.min(k+6,b.length-2);j++){if(up?b[j].low<=mid:b[j].high>=mid){const t=rxT(up?1:-1,j,mid,up?x.low-.1*A[k]:x.high+.1*A[k]);if(t)return {...t,marks:[{i:k,text:"Impulse",below:!up},{i:j,text:"50% correction",below:up}],levels:[{p:mid,label:"Halfway point of the impulse"}]};break;}}}return null;},
 ob(b,A,S){for(let k=b.length-3;k>25;k--){const x=b[k],r=x.high-x.low;if(r<1.5*A[k-1])continue;const up=x.close>x.open;
   const sw=up?rxLast(S.hi,k-2):rxLast(S.lo,k-2);if(sw<0||(up?x.close<=b[sw].high:x.close>=b[sw].low))continue;
   let o=-1;for(let q=k-1;q>=k-5;q--){if(up?b[q].close<b[q].open:b[q].close>b[q].open){o=q;break;}}if(o<0)continue;const ob=b[o];
   for(let j=k+2;j<=Math.min(k+30,b.length-2);j++){if(up?b[j].low<=ob.high:b[j].high>=ob.low){const t=rxT(up?1:-1,j,up?ob.high:ob.low,up?ob.low-.1*A[k]:ob.high+.1*A[k]);if(t)return {...t,zone:[ob.low,ob.high],marks:[{i:o,text:up?"Order block (last red)":"Order block (last green)",below:up},{i:k,text:"Strong move",below:!up},{i:j,text:"Back to the block",below:up}],levels:[]};break;}}}return null;},
 fvg(b,A){for(let k=b.length-3;k>20;k--){const a=b[k-1],c=b[k+1];
   if(a.high<c.low&&c.low-a.high>=.3*A[k]){for(let j=k+2;j<=Math.min(k+20,b.length-2);j++){if(b[j].low<=c.low){const t=rxT(1,j,c.low,a.high-.3*A[k]);if(t)return {...t,zone:[a.high,c.low],marks:[{i:k,text:"Gap candle",below:true},{i:j,text:"Fills the gap",below:true}],levels:[]};break;}}}
   if(a.low>c.high&&a.low-c.high>=.3*A[k]){for(let j=k+2;j<=Math.min(k+20,b.length-2);j++){if(b[j].high>=c.high){const t=rxT(-1,j,c.high,a.low+.3*A[k]);if(t)return {...t,zone:[c.high,a.low],marks:[{i:k,text:"Gap candle"},{i:j,text:"Fills the gap"}],levels:[]};break;}}}}return null;},
 range(b,A){for(let i=b.length-2;i>40;i--){const w=b.slice(i-20,i),H=Math.max(...w.map(z=>z.high)),L=Math.min(...w.map(z=>z.low)),x=b[i];if(H-L>3.5*A[i-1])continue;const mid=(H+L)/2;
   if(x.close>H&&b[i-1].close<=H){const t=rxT(1,i,x.close,mid);if(t)return {...t,target:H+(H-L),zone:[L,H],marks:[{i:i-20,text:"Range starts",below:true},{i,text:"Breakout"}],levels:[]};}
   if(x.close<L&&b[i-1].close>=L){const t=rxT(-1,i,x.close,mid);if(t)return {...t,target:L-(H-L),zone:[L,H],marks:[{i:i-20,text:"Range starts"},{i,text:"Breakdown",below:true}],levels:[]};}}return null;}};
function rxOutcome(b,t){for(let j=t.i+1;j<b.length;j++){const x=b[j],hitS=t.dir>0?x.low<=t.stop:x.high>=t.stop,hitT=t.dir>0?x.high>=t.target:x.low<=t.target;
  if(hitS)return {res:"loss",j,R:-1,txt:`Stop hit after ${j-t.i} candle${j-t.i>1?"s":""}: −1R`+(hitT?" (both levels inside one candle, so counted as a loss)":"")};
  if(hitT){const R=Math.abs(t.target-t.entry)/Math.abs(t.entry-t.stop);return {res:"win",j,R,txt:`Target hit after ${j-t.i} candle${j-t.i>1?"s":""}: +${R.toFixed(1)}R`};}}
  return {res:"open",j:b.length-1,R:0,txt:"Still open: neither the stop nor the target has been reached in the data loaded"};}
/* ---------- data ---------- */
async function rxBars(sym,tf){const key=sym+"|"+tf;if(RX.data[key])return RX.data[key];const [,iv,rg]=RX_TF[tf];
  const j=(await zGet(zChartUrl(sym),{range:rg,interval:iv},{ttl:3600})).v;const r=j&&j.chart&&j.chart.result&&j.chart.result[0];
  if(!r)throw {code:"bad_data"};const q=r.indicators.quote[0];
  let bars=[];(r.timestamp||[]).forEach((t,i)=>{const o=q.open[i],h=q.high[i],l=q.low[i],c=q.close[i];if([o,h,l,c].every(v=>v!=null&&isFinite(v)))bars.push({time:t,open:o,high:h,low:l,close:c});});
  if(bars.length>20){const rg2=bars.map(x=>x.high-x.low).sort((a,c)=>a-c),med=rg2[Math.floor(rg2.length/2)]||0;if(med>0)bars=bars.filter((x,i)=>{const p=bars[i-1]||x;return x.high-x.low<=med*25&&Math.abs(x.open-p.close)<=med*40;});}
  bars.tz=(r.meta&&r.meta.exchangeTimezoneName)||"UTC";RX.data[key]=bars;return bars;}
/* most recent setup that has already played out; if none has, the most recent open one */
function rxFind(bars,rule){let first=null,end=bars.length;for(let k=0;k<10&&end>60;k++){const sub=bars.slice(0,end),A=rxATR(sub),S=rxSwings(sub,2),t=RX_RULES[rule](sub,A,S);if(!t)break;const out=rxOutcome(bars,t),r={...t,out};if(out.res!=="open")return r;if(!first)first=r;end=t.i;}return first;}
async function rxBuild(lesson,tf){const [sym0,rule]=RX_CFG[lesson];for(const sym of [sym0,...RX_ALT.filter(s=>s!==sym0)]){const bars=await rxBars(sym,tf);const t=rxFind(bars,rule);if(!t)continue;
  const a=Math.max(0,t.i-45),z=Math.min(bars.length,Math.max(t.out.j,t.i)+16),win=bars.slice(a,z),sh=x=>x-a;const rd=v=>+(+v).toPrecision(7);
  const snap={lesson,tf,sym,rule,tz:bars.tz||"UTC",at:Math.floor(Date.now()/1000),bars:win.map(x=>[x.time,rd(x.open),rd(x.high),rd(x.low),rd(x.close)]),
    t:{dir:t.dir,i:sh(t.i),entry:rd(t.entry),stop:rd(t.stop),target:rd(t.target),zone:t.zone&&t.zone.map(rd),levels:(t.levels||[]).map(l=>({p:rd(l.p),label:l.label})),marks:(t.marks||[]).filter(m=>m.i>=a).map(m=>({...m,i:sh(m.i)})),ema:!!t.ema,
      ema20:t.ema?rxEMA(bars,20).slice(a,z).map(rd):null,ema50:t.ema?rxEMA(bars,50).slice(a,z).map(rd):null},out:{...t.out,j:sh(t.out.j)}};
  RX.snaps[lesson+"|"+tf]=snap;rxSaveSnap(snap);return snap;}
  return {lesson,tf,none:true,at:Math.floor(Date.now()/1000)};}
async function rxDB(){if(!window.claude||!window.claude.use)return null;try{const db=await claude.use("db"),u=await claude.use("user");if(!db||!u)return null;const id=await u.id();return id?{db,id}:null;}catch{return null;}}
async function rxSaveSnap(s){try{const c=await rxDB();if(c)await c.db.doc(`data/users/${c.id}/rx_${s.lesson.replace(/[^a-z0-9-]/gi,"")}_${s.tf}`).set(s);}catch{}}
async function rxLoadSnap(lesson,tf){const k=lesson+"|"+tf;if(RX.snaps[k])return RX.snaps[k];try{const c=await rxDB();if(!c)return null;const d=await c.db.doc(`data/users/${c.id}/rx_${lesson.replace(/[^a-z0-9-]/gi,"")}_${tf}`).get();
  const v=d&&(d.data?d.data():d);if(v&&(v.bars||v.none)){RX.snaps[k]=v;return v;}}catch{}return null;}
/* ---------- drawing ---------- */
const rxSyd=(ts,tf,tz)=>new Date(ts*1000).toLocaleString("en-AU",tf==="1d"?{timeZone:tz||"UTC",weekday:"short",day:"numeric",month:"short",year:"numeric"}:{timeZone:"Australia/Sydney",weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})+(tf==="1d"?"":" Sydney");
function rxChart(host,s){if(!window.LightweightCharts){host.innerHTML=`<div class="callout bad small" style="margin:12px">The chart library didn't load (unpkg.com), so the chart can't be drawn. The numbers below are still real.</div>`;return null;}
  host.innerHTML="";const dark=document.documentElement.dataset.theme==="dark"||(!document.documentElement.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches)||getComputedStyle(document.documentElement).colorScheme==="dark";
  const C={bg:css("--panel")||"#11151B",tx:css("--muted")||"#8d97a8",gr:css("--line")||"#1e252e",up:css("--up")||"#36C995",dn:css("--down")||"#EF6875",ink:css("--ink")||"#F0EDE5",gold:css("--gold")||"#C6A66A",blue:css("--blue")||"#70A9E8"};
  const ch=LightweightCharts.createChart(host,{autoSize:true,layout:{background:{type:"solid",color:C.bg},textColor:C.tx,fontFamily:"IBM Plex Mono, monospace",fontSize:11},grid:{vertLines:{color:C.gr},horzLines:{color:C.gr}},
    rightPriceScale:{borderColor:C.gr},timeScale:{borderColor:C.gr,timeVisible:s.tf!=="1d",secondsVisible:false},crosshair:{mode:0},handleScroll:{vertTouchDrag:false},
    localization:{timeFormatter:t=>rxSyd(t,s.tf,s.tz)}});
  const cs=ch.addCandlestickSeries({upColor:C.up,downColor:C.dn,wickUpColor:C.up,wickDownColor:C.dn,borderVisible:false,priceLineVisible:false,lastValueVisible:false});
  cs.setData(s.bars.map(([time,open,high,low,close])=>({time,open,high,low,close})));
  if(s.t.ema&&s.t.ema20){[[s.t.ema20,C.blue,"20 EMA"],[s.t.ema50,C.gold,"50 EMA"]].forEach(([v,c,t])=>{const l=ch.addLineSeries({color:c,lineWidth:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,title:t});l.setData(v.map((x,k)=>({time:s.bars[k][0],value:x})));});}
  if(s.t.zone){const [lo,hi]=s.t.zone;[[hi,"Zone top"],[lo,"Zone bottom"]].forEach(([p,t])=>cs.createPriceLine({price:p,color:C.blue,lineWidth:1,lineStyle:2,axisLabelVisible:false,title:t}));}
  (s.t.levels||[]).forEach(l=>cs.createPriceLine({price:l.p,color:C.tx,lineWidth:1,lineStyle:2,axisLabelVisible:false,title:l.label}));
  [[s.t.target,C.up,"Target"],[s.t.entry,C.ink,"Entry"],[s.t.stop,C.dn,"Stop"]].forEach(([p,c,t])=>cs.createPriceLine({price:p,color:c,lineWidth:2,lineStyle:t==="Entry"?0:1,axisLabelVisible:true,title:t}));
  const narrow=(host.clientWidth||innerWidth)<520;const mk=(s.t.marks||[]).map(m=>({time:s.bars[m.i][0],position:m.below?"belowBar":"aboveBar",color:C.gold,shape:m.below?"arrowUp":"arrowDown",text:narrow?"":m.text}));
  mk.push({time:s.bars[s.t.i][0],position:s.t.dir>0?"belowBar":"aboveBar",color:s.t.dir>0?C.up:C.dn,shape:s.t.dir>0?"arrowUp":"arrowDown",text:(s.t.dir>0?"Long":"Short")+" entry"});
  if(s.out&&s.out.res!=="open"&&s.bars[s.out.j])mk.push({time:s.bars[s.out.j][0],position:s.out.res==="win"?(s.t.dir>0?"aboveBar":"belowBar"):(s.t.dir>0?"belowBar":"aboveBar"),color:s.out.res==="win"?C.up:C.dn,shape:"circle",text:s.out.res==="win"?"Target hit":"Stop hit"});
  const seen={};cs.setMarkers(mk.sort((a,b)=>a.time-b.time).filter(m=>{const k=m.time+m.position+m.text;if(seen[k])return false;return seen[k]=1;}));
  ch.timeScale().fitContent();return ch;}
function rxMini(s){if(!s||!s.bars)return "";const b=s.bars,W=300,H=120,lo=Math.min(...b.map(x=>x[3]),s.t.stop,s.t.target),hi=Math.max(...b.map(x=>x[2]),s.t.stop,s.t.target),Y=v=>6+(hi-v)/(hi-lo||1)*(H-12),cw=W/b.length;
  const c=b.map((x,i)=>{const up=x[4]>=x[1],X=i*cw+cw/2;return `<line x1="${X}" x2="${X}" y1="${Y(x[2])}" y2="${Y(x[3])}" stroke="var(--${up?"up":"down"})" stroke-width="1"/><rect x="${X-cw*.32}" y="${Y(Math.max(x[1],x[4]))}" width="${cw*.64}" height="${Math.max(1,Math.abs(Y(x[1])-Y(x[4])))}" fill="var(--${up?"up":"down"})"/>`;}).join("");
  const x0=s.t.i*cw;const ln=(v,col)=>`<line x1="${x0}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${col})" stroke-width="1.4" stroke-dasharray="${col==="ink"?"":"4 3"}"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${c}${ln(s.t.target,"up")}${ln(s.t.entry,"ink")}${ln(s.t.stop,"down")}</svg>`;}
function rxFacts(s){const L=LESSONS.find(l=>l.id===s.lesson)||{t:s.lesson},risk=Math.abs(s.t.entry-s.t.stop),dp=Math.abs(s.t.entry)<20?5:2,lmPx=v=>Number(v).toLocaleString("en-US",{minimumFractionDigits:dp,maximumFractionDigits:dp}),cl=s.out.res==="win"?"up-t":s.out.res==="loss"?"down-t":"gold-t";
  return `<div class="kpis">${kpi("Market",esc(RX_NAMES[s.sym]||s.sym))}${kpi("Timeframe",RX_TF[s.tf][0])}${kpi("Signal candle",esc(rxSyd(s.bars[s.t.i][0],s.tf,s.tz)))}${kpi("Direction",s.t.dir>0?"Long":"Short",s.t.dir>0?"up":"down")}</div>
   <div class="kpis">${kpi("Entry",lmPx(s.t.entry))}${kpi("Stop",lmPx(s.t.stop),"down")}${kpi("Target",lmPx(s.t.target),"up")}${kpi("Risk (1R)",lmPx(risk))}</div>
   <div class="callout ${s.out.res==="win"?"good":s.out.res==="loss"?"bad":"info"}"><b class="${cl}">${s.out.res==="win"?"Worked":s.out.res==="loss"?"Failed":"Not finished"}:</b> ${esc(s.out.txt)}.</div>`;}
/* ---------- card on each lesson page ---------- */
function rxCardHTML(lesson){if(!RX_CFG[lesson])return "";const tf=(()=>{try{return localStorage.getItem("td_rxtf")||"1d";}catch{return "1d";}})();
  return `<div class="card rx" id="rxCard" data-lesson="${lesson}" data-tf="${tf}"><div class="row between"><h3 style="margin:0">Real chart example</h3>
   <div class="chips">${Object.entries(RX_TF).map(([k,v])=>`<button class="chip" data-rxtf="${k}" aria-pressed="${k===tf}">${v[0]}</button>`).join("")}</div></div>
   <div id="rxBody"><p class="small muted" style="margin:0">Loading…</p></div></div>`;}
async function rxMount(lesson,force){const card=$("#rxCard");if(!card)return;const tf=card.dataset.tf,body=$("#rxBody"),L=LESSONS.find(l=>l.id===lesson)||{},cfg=RX_CFG[lesson];
  const live=!!(await zMcp())&&!zBlocking();let s=RX.snaps[lesson+"|"+tf]||null;if(!s&&!force)s=await rxLoadSnap(lesson,tf);if(!document.body.contains(body)||card.dataset.tf!==tf)return;
  const rule=`<details class="acc"><summary>The rule that found this example</summary><div class="in small">${esc(cfg[2])} The Desk scans real candles from newest to oldest and shows the most recent match. Prices from Yahoo Finance via your Zapier connector; futures prices are the front-month contract.</div></details>`;
  const honest=`<p class="tiny muted" style="margin:0">One past example picked by a fixed rule so you can see the idea on a real chart. It is not a signal, and one example proves nothing either way: some of these fail, and that's normal.</p>`;
  const paint=(s,from)=>{if(!s){return;}if(s.none){body.innerHTML=`<div class="callout info small">The rule found no clean example in the ${RX_TF[tf][0].toLowerCase()} data for any of NQ, gold, ES or EUR/USD. Try the other timeframe.</div>${rule}`;return;}
    body.innerHTML=`<div class="rx-chart" id="rxChart"></div>${rxFacts(s)}<p class="tiny muted" style="margin:0">${from}</p>${rule}${honest}`;const ch=rxChart($("#rxChart"),s);if(ch)cleanup.push(()=>{try{ch.remove();}catch{}});};
  if((!s||force)&&live){body.innerHTML=`<p class="small muted" style="margin:0">Finding a real ${esc((L.t||"").toLowerCase())} example in ${RX_TF[tf][0].toLowerCase()} ${esc(RX_NAMES[cfg[0]])} candles from Yahoo Finance via Zapier…</p>`;
    try{s=await rxBuild(lesson,tf);}catch(e){if(!document.body.contains(body)||card.dataset.tf!==tf)return;body.innerHTML=(zBlocking()?zCard(0):`<div class="callout bad small">${zMsg(e)} Nothing is drawn rather than inventing prices.</div><button class="btn sm" data-rxload="1">Try again</button>`)+rule;return;}}
  if(!document.body.contains(body)||card.dataset.tf!==tf)return;
  if(s){paint(s,`Loaded ${zAgo(s.at)} · Yahoo Finance via Zapier · saved to your account, so your other devices show it too.${live?` <button class="btn sm ghost" data-rxload="1" style="margin-left:4px"><i class=ix-refresh></i> Reload</button>`:""}`);return;}
  body.innerHTML=zCard(0)+rule;}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-rxtf],[data-rxload]");if(!t)return;const card=$("#rxCard");if(!card)return;
  if(t.dataset.rxtf){card.dataset.tf=t.dataset.rxtf;try{localStorage.setItem("td_rxtf",t.dataset.rxtf);}catch{}card.querySelectorAll("[data-rxtf]").forEach(b=>b.setAttribute("aria-pressed",b===t));rxMount(card.dataset.lesson);}
  else rxMount(card.dataset.lesson,true);});
{const _wv=VIEWS.watch;VIEWS.watch=sub=>{const h=_wv(sub),cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0],card=rxCardHTML(cur.id);if(!card)return h;
  const k=h.indexOf('<div class="card quizbox" id="quiz">');return k>0?h.slice(0,k)+card+h.slice(k):h;};
 const _wa=AFTER.watch;AFTER.watch=sub=>{const r=_wa(sub);const cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0];if(RX_CFG[cur.id])rxMount(cur.id);return r;};}
/* ---------- the "Real examples" page: all of them in one place ---------- */
ICON.real='<path d="M3 16V4M3 16h14"/><path d="M6 12l3-4 3 2 4-6"/><circle cx="16" cy="4" r="1.3"/>';
{const L=NAV.find(g=>g[0]==="Learn")[1];L.splice(L.findIndex(x=>x[0]==="watch")+1,0,["real","Real chart examples"]);PAGES.push("real");}
VIEWS.real=()=>`${head("Real chart examples","Every core lesson on a real chart","Each card is a real Yahoo Finance chart where a fixed rule found the setup from that lesson, with the entry, stop and target marked and what happened next. "+(window.TDL?"They load on their own when you open this page.":"Load them on any device through your Zapier connector; they are saved to your account so phone and laptop both show them."))}
  <div class="row between"><div class="chips" id="rxTFs">${Object.entries(RX_TF).map(([k,v])=>`<button class="chip" data-rtf="${k}" aria-pressed="${k==="1d"}">${v[0]}</button>`).join("")}</div><button class="btn gold" id="rxAll">Load all examples</button></div>
  <div id="rxTop"></div><div class="small muted" id="rxSt"></div><div class="rx-grid" id="rxGrid"></div>
  <div class="callout small"><b>How to use these:</b> open one, cover the right half of the chart with your hand, and decide what you would do at the signal candle. Then look. Keep a tally of how many worked across all of them: that's a far better lesson than any single example.</div>`;
AFTER.real=async()=>{let tf="1d";const grid=$("#rxGrid"),st=$("#rxSt");const live=!!(await zMcp())&&!zBlocking();
  const paint=async()=>{const ids=Object.keys(RX_CFG);const snaps=await Promise.all(ids.map(id=>rxLoadSnap(id,tf)));if(!document.body.contains(grid))return;let w=0,l=0,o=0;
    grid.innerHTML=ids.map((id,k)=>{const s=snaps[k],L=LESSONS.find(x=>x.id===id)||{t:id};if(s&&s.bars){s.out.res==="win"?w++:s.out.res==="loss"?l++:o++;}
      return `<a class="rx-card" href="#${id}"><div class="mini">${s&&s.bars?rxMini(s):`<div style="display:grid;place-items:center;height:100%" class="small muted">${s&&s.none?"No clean example found":"Not loaded yet"}</div>`}</div>
       <b>${esc(L.t)}</b><span class="small muted">${s&&s.bars?`${esc(RX_NAMES[s.sym]||s.sym)} · ${RX_TF[tf][0]} · ${esc(rxSyd(s.bars[s.t.i][0],tf,s.tz))}`:esc(RX_NAMES[RX_CFG[id][0]])}</span>
       ${s&&s.bars?`<span class="rx-res ${s.out.res==="win"?"up-t":s.out.res==="loss"?"down-t":"gold-t"}">${s.t.dir>0?"Long":"Short"} · ${s.out.res==="win"?"target hit":s.out.res==="loss"?"stop hit":"still open"}</span>`:""}</a>`;}).join("");
    st.innerHTML=w+l+o?`Loaded: ${w+l+o} of ${ids.length}. Worked ${w}, failed ${l}, still open ${o}. Saved to your account.`:(live?(window.TDL?"Loading real charts…":"Press <b>Load all examples</b> to fetch real charts (about 4 Zapier tasks, one per market)."):"");
    const top=$("#rxTop");if(top)top.innerHTML=live?"":zCard(0);};
  $("#rxTFs").onclick=e=>{const b=e.target.closest("[data-rtf]");if(!b)return;tf=b.dataset.rtf;$$("#rxTFs [data-rtf]").forEach(x=>x.setAttribute("aria-pressed",x===b));paint();};
  const all=$("#rxAll");if(!live){all.disabled=true;all.title="Needs your Zapier connector";}
  const loadAll=async(onlyMissing)=>{if(RX.busy.all)return;RX.busy.all=true;all.disabled=true;const ids=Object.keys(RX_CFG);let n=0,bad=null,ok=0;
    for(const id of ids){if(onlyMissing&&RX.snaps[id+"|"+tf]){n++;continue;}if(!document.body.contains(grid))break;
      st.textContent=`Loading ${++n} of ${ids.length}: ${(LESSONS.find(x=>x.id===id)||{}).t||id}…`;try{await rxBuild(id,tf);ok++;}catch(e){bad=e;}
      if(ok&&n%4===0)await paint();}
    RX.busy.all=false;all.disabled=false;await paint();if(bad&&!ok)st.innerHTML=`<span class="down-t">${window.TDL?"The chart data didn't load just now. Press Load all examples to try again.":zMsg(bad)}</span>`;};
  all.onclick=()=>loadAll(false);
  const auto=()=>{if(live&&window.TDL&&Object.keys(RX_CFG).some(id=>!RX.snaps[id+"|"+tf]))loadAll(true);};
  const _tfc=$("#rxTFs").onclick;$("#rxTFs").onclick=async e=>{_tfc(e);setTimeout(auto,50);};
  await paint();auto();};
