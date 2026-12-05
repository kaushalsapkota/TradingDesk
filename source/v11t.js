/* =====================================================================
   v11 T: trading tools that work on real data or on your own journal
   - Chart replay: a real Yahoo Finance chart, dates hidden; call long, short or stay out, then watch it play
   - Futures sizer: contracts for NQ, MNQ, ES, MES, GC, MGC from your stop and risk
   - Prop rule tracker: your Challenge or Funded journal trades checked against the firm's limits
   - Pre-market checklist + weekly review: saved per day, matched with that day's journal trades
   - Session and price alerts: Sydney-time session opens and price levels, while the Desk is open
   Also tidies the menu: one Sources page, no Market Terminal (a personal Mac app, not part of the site).
   Education only: nothing here tells anyone to buy or sell.
   ===================================================================== */
(function(){
const TT=()=>(S.tools=S.tools||{});
const syd=(ms,o)=>new Date(ms).toLocaleString("en-AU",{timeZone:"Australia/Sydney",...(o||{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})});
const today=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Australia/Sydney"});
const money=(n,d=0)=>Number.isFinite(n)?(n<0?"−":"")+"US$"+fmt(Math.abs(n),d):"–";
const num=id=>{const v=parseFloat(($(id)||{}).value);return Number.isFinite(v)?v:NaN;};

/* ---------------- menu ---------------- */
ICON.replay='<path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M4 3v3h3"/><path d="M9 7.5v5l3.5-2.5z"/>';
ICON.sizer='<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M6 8h8M6 12h3M12 12h2"/>';
ICON.propcheck='<path d="M10 2l6 3v5c0 4-3 6.5-6 8-3-1.5-6-4-6-8V5z"/><path d="M7 10l2 2 4-4"/>';
ICON.premarket='<rect x="4" y="3" width="12" height="15" rx="2"/><path d="M7 8l1.5 1.5L11 7M7 13h6"/>';
ICON.alerts='<path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13z"/><path d="M8.5 18a1.6 1.6 0 0 0 3 0"/>';
{const grp=n=>NAV.find(g=>g[0]===n);const add=(g,after,item)=>{const G=grp(g);if(!G||G[1].some(x=>x[0]===item[0]))return;const i=G[1].findIndex(x=>x[0]===after);G[1].splice(i<0?G[1].length:i+1,0,item);if(!PAGES.includes(item[0]))PAGES.push(item[0]);};
 add("Practise","trainer",["replay","Chart replay"]);
 add("Practise","journal",["premarket","Pre-market & review"]);
 add("Plan","risk",["sizer","Futures sizer"]);
 add("Plan","proplab",["propcheck","Prop rule tracker"]);
 add("Markets","intel",["alerts","Alerts"]);
 // tidy: one Sources entry; the Mac-only terminal page leaves the menu
 const M=grp("Markets");if(M)M[1]=M[1].filter(x=>x[0]!=="terminal");
 const Y=grp("You");if(Y){Y[1]=Y[1].filter(x=>x[0]!=="sources");const r=Y[1].find(x=>x[0]==="refs");if(r)r[1]="Sources";}}
{const _t=VIEWS.terminal;VIEWS.terminal=()=>{setTimeout(()=>{location.hash="#live";},0);return _t?"":"";};}
{const _r=VIEWS.refs;if(_r)VIEWS.refs=(...a)=>{const h=_r(...a),k=h.indexOf("</div>",h.indexOf('class="head"'));const link=`<p class="small" style="margin:-6px 0 14px"><a href="#sources">Live data feeds and official sites the Desk uses</a></p>`;return k>0?h.slice(0,k+6)+link+h.slice(k+6):link+h;};}

/* =================================================================
   1. Chart replay on real candles
   ================================================================= */
const RP_MK={"NQ=F":"Nasdaq-100 futures (NQ)","ES=F":"S&P 500 futures (ES)","GC=F":"Gold futures (GC)","EURUSD=X":"EUR/USD"};
const RP={bars:null,i:0,pos:null,done:false,sym:"NQ=F",tf:"1h",busy:false,timer:null};
VIEWS.replay=()=>{const t=TT().replay||{n:0,w:0,r:0};return `${head("Chart replay","Call it before the next candle","A real chart from Yahoo Finance with the dates hidden. Read it, then go long, short or stay out. Your stop goes one ATR away and the target at 2R, and the chart plays forward until one is hit. The dates show at the end.")}
  <div class="card stack">
    <div class="row between" style="flex-wrap:wrap;gap:10px">
      <div class="chips" id="rpMk">${Object.entries(RP_MK).map(([k,v])=>`<button class="chip" data-mk="${k}" aria-pressed="${k===RP.sym}">${esc(v.replace(/ futures/,""))}</button>`).join("")}</div>
      <div class="chips" id="rpTf">${[["1h","1 hour"],["1d","Daily"]].map(([k,v])=>`<button class="chip" data-tf="${k}" aria-pressed="${k===RP.tf}">${v}</button>`).join("")}</div></div>
    <div class="rp-stage"><svg id="rpSvg" viewBox="0 0 800 340" preserveAspectRatio="none" role="img" aria-label="Replay chart"></svg><div class="rp-msg small muted" id="rpMsg" ${RP.bars?'style="display:none"':""}>Loading a real chart…</div></div>
    <div class="row" style="flex-wrap:wrap;gap:8px" id="rpBtns">
      <button class="btn" id="rpNext" type="button">Next candle</button>
      <button class="btn gold" id="rpLong" type="button">Long here</button>
      <button class="btn gold" id="rpShort" type="button">Short here</button>
      <button class="btn ghost" id="rpNew" type="button">New chart</button></div>
    <p class="small" id="rpOut" role="status" aria-live="polite">${RP.out||""}</p>
  </div>
  <div class="kpis" id="rpScore">${rpKpis(t)}</div>
  <div class="callout small"><b>How to use it:</b> before you press anything, say out loud what you see: trend, the last swing points, where the stops are likely sitting. Staying out is a valid answer: press Next candle and keep reading. Keep at least 30 calls before you judge yourself.</div>`;};
function rpKpis(t){return kpi("Calls",t.n)+kpi("Win rate",t.n?fmt(t.w/t.n*100,0)+"%":"–")+kpi("Total",sgn(t.r)+"R",t.r>0?"up":t.r<0?"down":"")+kpi("Average",t.n?sgn(t.r/t.n,2)+"R":"–");}
function rpDraw(){const svg=$("#rpSvg");if(!svg||!RP.bars)return;const b=RP.bars,end=RP.done&&RP.pos?Math.min(b.length,RP.pos.j+4):RP.i+1,vis=b.slice(Math.max(0,end-70),end),off=Math.max(0,end-70);
  let lo=Math.min(...vis.map(x=>x.low)),hi=Math.max(...vis.map(x=>x.high));if(RP.pos){lo=Math.min(lo,RP.pos.stop,RP.pos.target);hi=Math.max(hi,RP.pos.stop,RP.pos.target);}
  const pad=(hi-lo)*.06||1;lo-=pad;hi+=pad;const W=800,H=340,cw=W/72,y=v=>H-(v-lo)/(hi-lo)*H;
  let s=[.25,.5,.75].map(f=>`<line x1="0" x2="${W}" y1="${H*f}" y2="${H*f}" stroke="var(--line)" stroke-dasharray="3 5"/>`).join("");
  vis.forEach((x,k)=>{const cx=k*cw+cw/2,up=x.close>=x.open,col=up?"var(--up)":"var(--down)";
    s+=`<line x1="${cx}" x2="${cx}" y1="${y(x.high)}" y2="${y(x.low)}" stroke="${col}" stroke-width="1.4"/><rect x="${cx-cw*.32}" y="${y(Math.max(x.open,x.close))}" width="${cw*.64}" height="${Math.max(1.5,Math.abs(y(x.open)-y(x.close)))}" fill="${col}" rx="1"/>`;});
  if(RP.pos){const p=RP.pos,x0=(p.i-off)*cw;[[p.entry,"var(--ink)","Entry"],[p.stop,"var(--down)","Stop"],[p.target,"var(--up)","Target 2R"]].forEach(([v,c,l])=>{s+=`<line x1="${x0}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${c}" stroke-width="1.4" stroke-dasharray="${l==="Entry"?"0":"5 4"}"/><text x="${W-6}" y="${y(v)-5}" text-anchor="end" font-size="11" fill="${c}">${l}</text>`;});}
  svg.innerHTML=s;}
function rpBtns(){const live=!!RP.bars&&!RP.busy;["#rpNext","#rpLong","#rpShort"].forEach(id=>{const b=$(id);if(b)b.disabled=!live||!!RP.pos||RP.done||RP.i>=RP.bars.length-2;});}
async function rpLoad(){if(RP.busy){RP.again=true;return;}RP.busy=true;RP.again=false;RP.pos=null;RP.done=false;clearInterval(RP.timer);const m=$("#rpMsg");if(m){m.textContent="Loading a real chart…";m.style.display="";}RP.out="";$("#rpOut")&&($("#rpOut").innerHTML="");rpBtns();
  try{const all=await rxBars(RP.sym,RP.tf);if(!all||all.length<120)throw {code:"bad_data"};RP.bars=all;RP.atr=rxATR(all);RP.i=60+Math.floor(Math.random()*(all.length-110));if(m)m.style.display="none";}
  catch(e){RP.bars=null;if(m)m.innerHTML=`The chart data didn't load just now. <button class="btn sm ghost" type="button" id="rpRetry">Try again</button>`;const r=$("#rpRetry");if(r)r.onclick=rpLoad;}
  RP.busy=false;if(RP.again){RP.again=false;return rpLoad();}rpDraw();rpBtns();}
function rpEnter(dir){const b=RP.bars,i=RP.i,x=b[i],a=RP.atr[i];if(!(a>0))return;const entry=x.close,stop=entry-dir*a,target=entry+dir*2*a;RP.pos={dir,i,entry,stop,target,j:i};rpBtns();rpDraw();
  $("#rpOut").innerHTML=`${dir>0?"Long":"Short"} at ${fmt(entry,entry<10?4:2)}, stop ${fmt(stop,entry<10?4:2)}, target ${fmt(target,entry<10?4:2)}. Playing forward…`;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const step=()=>{const p=RP.pos;if(!p||!document.getElementById("rpSvg")){clearInterval(RP.timer);if(p&&!RP.done)RP.pos=null;return;}p.j++;RP.i=p.j;const c=b[p.j];
    const hitS=dir>0?c.low<=p.stop:c.high>=p.stop,hitT=dir>0?c.high>=p.target:c.low<=p.target,out=p.j>=b.length-1||p.j-p.i>=60;
    if(hitS||hitT||out){clearInterval(RP.timer);let r=hitS?-1:hitT?2:(c.close-p.entry)*dir/Math.abs(p.entry-p.stop);r=Math.round(r*100)/100;RP.done=true;
      const t=TT().replay=TT().replay||{n:0,w:0,r:0};t.n++;if(r>0)t.w++;t.r=Math.round((t.r+r)*100)/100;save();
      const from=syd(b[p.i].time*1000,RP.tf==="1d"?{day:"numeric",month:"short",year:"numeric"}:undefined);
      RP.out=`<b class="${r>0?"up-t":"down-t"}">${hitS?"Stopped out: −1R":hitT?"Target hit: +2R":`Closed after 60 candles: ${sgn(r,2)}R`}${hitS&&hitT?" (both inside one candle, counted as a loss)":""}.</b> This was ${esc(RP_MK[RP.sym])}, ${RP.tf==="1d"?"daily":"1-hour"} candles, entry ${esc(from)}${RP.tf==="1d"?"":" Sydney time"}. Prices from Yahoo Finance.`;const ro=$("#rpOut");if(ro)ro.innerHTML=RP.out;
      const sc=$("#rpScore");if(sc)sc.innerHTML=rpKpis(t);}
    rpDraw();};
  if(reduce){while(!RP.done)step();}else RP.timer=setInterval(step,220);}
AFTER.replay=()=>{rpDraw();rpBtns();if(!RP.bars)rpLoad();
  $("#rpMk").onclick=e=>{const b=e.target.closest("[data-mk]");if(!b)return;RP.sym=b.dataset.mk;$$("#rpMk .chip").forEach(x=>x.setAttribute("aria-pressed",x===b));rpLoad();};
  $("#rpTf").onclick=e=>{const b=e.target.closest("[data-tf]");if(!b)return;RP.tf=b.dataset.tf;$$("#rpTf .chip").forEach(x=>x.setAttribute("aria-pressed",x===b));rpLoad();};
  $("#rpNext").onclick=()=>{if(RP.i<RP.bars.length-2){RP.i++;rpDraw();rpBtns();}};
  $("#rpLong").onclick=()=>rpEnter(1);$("#rpShort").onclick=()=>rpEnter(-1);$("#rpNew").onclick=()=>{RP.bars=null;rpLoad();};};

/* =================================================================
   2. Futures position sizer
   ================================================================= */
const FX={NQ:["E-mini Nasdaq-100 (NQ)",20,.25],MNQ:["Micro Nasdaq-100 (MNQ)",2,.25],ES:["E-mini S&P 500 (ES)",50,.25],MES:["Micro S&P 500 (MES)",5,.25],GC:["Gold (GC)",100,.1],MGC:["Micro gold (MGC)",10,.1]};
const MICRO={NQ:"MNQ",ES:"MES",GC:"MGC"};
VIEWS.sizer=()=>{const v=TT().sizer||{};const d=(k,x)=>v[k]!=null?v[k]:x;return `${head("Futures sizer","How many contracts for this stop?","Pick the contract, your account and the most you will lose on this idea. The sizer turns the stop distance into ticks and dollars and gives the largest whole number of contracts inside your limit.")}
  <div class="grid g2"><div class="card stack"><h3>Your trade idea</h3><div class="form">
    <label class="f">Contract<select id="szC">${Object.entries(FX).map(([k,x])=>`<option value="${k}" ${d("c","MNQ")===k?"selected":""}>${x[0]}: US$${x[1]} a point, tick ${x[2]}</option>`).join("")}</select></label>
    <label class="f">Account balance (US$)<input id="szA" type="number" inputmode="decimal" value="${esc(d("a",50000))}"></label>
    <label class="f">Risk on this trade<select id="szM"><option value="usd" ${d("m","usd")==="usd"?"selected":""}>US$ amount</option><option value="pct" ${d("m","usd")==="pct"?"selected":""}>% of balance</option></select></label>
    <label class="f">Risk value<input id="szR" type="number" inputmode="decimal" value="${esc(d("r",250))}"></label>
    <label class="f">Entry price<input id="szE" type="number" inputmode="decimal" step="any" value="${esc(d("e",""))}" placeholder="e.g. 21450"></label>
    <label class="f">Stop price<input id="szS" type="number" inputmode="decimal" step="any" value="${esc(d("s",""))}" placeholder="e.g. 21420"></label>
    <label class="f">Target price (optional)<input id="szT" type="number" inputmode="decimal" step="any" value="${esc(d("t",""))}"></label>
    <label class="f">Fees per contract, round trip (US$)<input id="szF" type="number" inputmode="decimal" step="any" value="${esc(d("f",0))}"></label>
    <label class="f">Daily loss limit left today (US$, optional)<input id="szD" type="number" inputmode="decimal" value="${esc(d("d",""))}"></label></div></div>
   <div class="card stack"><h3>Result</h3><div class="kpis" id="szK"></div><div id="szNote" class="stack-s small"></div></div></div>
  <div class="callout small">Contract specs are CME's: NQ US$20 a point (US$5 a tick), MNQ US$2 (US$0.50), ES US$50 (US$12.50), MES US$5 (US$1.25), GC US$100 a point (US$10 a 0.10 tick), MGC US$10 (US$1). Slippage can make a stop cost more than planned, especially around news. Education only: the size is maths, not a reason to take the trade.</div>`;};
function szCalc(){const c=$("#szC").value,[name,pt,tick]=FX[c],A=num("#szA"),m=$("#szM").value,R=num("#szR"),E=num("#szE"),St=num("#szS"),T=num("#szT"),F=num("#szF")||0,D=num("#szD");
  TT().sizer={c,a:$("#szA").value,m,r:$("#szR").value,e:$("#szE").value,s:$("#szS").value,t:$("#szT").value,f:$("#szF").value,d:$("#szD").value};clearTimeout(szCalc.t);szCalc.t=setTimeout(save,500);
  const K=$("#szK"),N=$("#szNote");const budget=m==="pct"?A*R/100:R;
  if(!(Number.isFinite(E)&&Number.isFinite(St)&&E!==St&&budget>0)){K.innerHTML=kpi("Contracts","–")+kpi("Risk budget",money(budget));N.innerHTML=`<p class="muted">Enter the entry and stop to see the size.</p>`;return;}
  const pts=Math.abs(E-St),ticks=Math.round(pts/tick),per=pts*pt+F,n=Math.floor(budget/per),risk=n*per,dir=St<E?1:-1;
  let rr=null,rew=null,bad="";if(Number.isFinite(T)){if((T-E)*dir<=0){bad=`<p class="down-t">The target is on the same side as the stop. For a ${dir>0?"long":"short"}, the target goes ${dir>0?"above":"below"} the entry.</p>`;}else{rew=n*(Math.abs(T-E)*pt-F);rr=(Math.abs(T-E)*pt-F)/per;}}
  K.innerHTML=kpi("Contracts",n,n?"up":"down")+kpi("Stop distance",`${fmt(pts,tick<.25?1:2)} pts · ${ticks} ticks`)+kpi("Risk if stopped",money(risk))+kpi(rr?"Reward at target":"Risk per contract",rr?`${money(rew)} · ${fmt(rr,1)}R`:money(per));
  const notes=[];
  if(!n){const mc=MICRO[c];notes.push(`<p class="down-t">One ${esc(name)} contract risks ${money(per)}, more than your ${money(budget)} limit.${mc?` One ${FX[mc][0]} risks ${money(pts*FX[mc][1]+F)}.`:""} Size down or find a setup with a tighter stop that still makes sense; don't move the stop just to fit.</p>`);}
  else notes.push(`<p>${n} × ${esc(name)} risks ${money(risk)}, ${Number.isFinite(A)&&A>0?fmt(risk/A*100,2)+"% of the account":""}. Each tick is worth ${money(n*tick*pt,2)} on this size.</p>`);
  if(Number.isFinite(D)&&D>0&&risk>D)notes.push(`<p class="down-t">A full stop would take you past today's loss limit (${money(D)} left). On most prop accounts that ends the account or the day.</p>`);
  else if(Number.isFinite(D)&&D>0&&risk>D*.5)notes.push(`<p class="gold-t">A full stop uses ${fmt(risk/D*100,0)}% of what's left of today's loss limit.</p>`);
  if(rr!=null&&rr<1.5)notes.push(`<p class="gold-t">The target is ${fmt(rr,1)}R. Below about 1.5R you need a high win rate just to break even after fees.</p>`);
  N.innerHTML=bad||notes.join("");}
AFTER.sizer=()=>{["#szC","#szA","#szM","#szR","#szE","#szS","#szT","#szF","#szD"].forEach(id=>$(id).addEventListener("input",szCalc));szCalc();};

/* =================================================================
   3. Prop rule tracker, from the journal
   ================================================================= */
const PC_DEF={acct:"Challenge",start:50000,target:3000,dd:2000,type:"eod",lock:"yes",dll:1000,cons:50,from:""};
const pcCfg=()=>({...PC_DEF,...(TT().prop||{})});
VIEWS.propcheck=()=>{const c=pcCfg();const f=(id,l,v,t="number")=>`<label class="f">${l}<input id="${id}" type="${t}" value="${esc(v)}"></label>`;
  return `${head("Prop rule tracker","Are you inside the firm's rules?","Enter your account's limits once. Every trade you log in the Journal under that account, with its profit or loss in dollars, is checked against them: drawdown floor, daily loss limit, profit target and consistency.")}
  <div class="grid g2"><div class="card stack"><h3>Your account's rules</h3><div class="form">
    <label class="f">Journal account<select id="pcA">${["Challenge","Funded","Real","Paper"].map(a=>`<option ${c.acct===a?"selected":""}>${a}</option>`).join("")}</select></label>
    ${f("pcS","Starting balance (US$)",c.start)}${f("pcT","Profit target (US$, 0 if funded)",c.target)}${f("pcD","Maximum drawdown (US$)",c.dd)}
    <label class="f">Drawdown type<select id="pcY"><option value="eod" ${c.type==="eod"?"selected":""}>End-of-day trailing</option><option value="intra" ${c.type==="intra"?"selected":""}>Trailing on closed trades</option><option value="static" ${c.type==="static"?"selected":""}>Static (doesn't trail)</option></select></label>
    <label class="f">Trailing stops at the starting balance<select id="pcL"><option value="yes" ${c.lock==="yes"?"selected":""}>Yes (most firms)</option><option value="no" ${c.lock==="no"?"selected":""}>No</option></select></label>
    ${f("pcDl","Daily loss limit (US$, 0 = none)",c.dll)}${f("pcC","Consistency: best day at most this % of profit (0 = none)",c.cons)}${f("pcF","Count trades from (date)",c.from,"date")}</div></div>
   <div class="card stack"><h3>Where you stand</h3><div id="pcStatus" class="stack-s"></div><div class="kpis" id="pcK"></div></div></div>
  <div class="card stack"><h3>Balance and drawdown floor</h3><svg id="pcSvg" viewBox="0 0 800 240" preserveAspectRatio="none" role="img" aria-label="Balance and drawdown floor by day" style="width:100%;height:240px"></svg><div class="small muted" id="pcFoot"></div></div>
  <div class="callout small">Firms calculate these differently and change their rules. This uses closed trades from your journal, so it can't see open-trade swings that an intraday trailing drawdown counts. Your firm's own dashboard is the final word.</div>`;};
function pcRun(){const c={acct:$("#pcA").value,start:num("#pcS"),target:num("#pcT")||0,dd:num("#pcD"),type:$("#pcY").value,lock:$("#pcL").value,dll:num("#pcDl")||0,cons:num("#pcC")||0,from:$("#pcF").value};
  TT().prop=c;clearTimeout(pcRun.t);pcRun.t=setTimeout(save,500);
  const st=$("#pcStatus"),K=$("#pcK"),svg=$("#pcSvg"),foot=$("#pcFoot");
  if(!(c.start>0&&c.dd>0)){st.innerHTML=`<p class="muted small">Enter the starting balance and the maximum drawdown.</p>`;K.innerHTML="";svg.innerHTML="";return;}
  const tr=J.filter(t=>t.acct===c.acct&&(!c.from||t.date>=c.from)).slice().sort((a,b)=>a.ts-b.ts),withPL=tr.filter(t=>Number.isFinite(t.pl)),miss=tr.length-withPL.length;
  // per day and per trade
  const days=new Map();withPL.forEach(t=>days.set(t.date,(days.get(t.date)||0)+t.pl));const dl=[...days.entries()].sort((a,b)=>a[0]<b[0]?-1:1);
  let bal=c.start,peak=c.start,floor=c.start-c.dd,breach=null;const pts=[{d:"Start",b:bal,f:floor}];
  const lockAt=c.lock==="yes"?c.start:Infinity;
  if(c.type==="intra"){withPL.forEach(t=>{bal+=t.pl;if(bal<=floor&&!breach)breach=t.date;peak=Math.max(peak,bal);floor=Math.max(floor,Math.min(peak-c.dd,lockAt));pts.push({d:t.date,b:bal,f:floor});});}
  else dl.forEach(([d,p])=>{bal+=p;if(bal<=floor&&!breach)breach=d;if(c.type==="eod"){peak=Math.max(peak,bal);floor=Math.max(floor,Math.min(peak-c.dd,lockAt));}pts.push({d,b:bal,f:floor});});
  const profit=bal-c.start,td=days.get(today())||0,best=dl.reduce((m,[,p])=>Math.max(m,p),0),dllHit=c.dll>0&&dl.some(([,p])=>p<=-c.dll),consPct=profit>0?best/profit*100:0;
  const S2=[];
  if(!tr.length)S2.push(`<p class="muted small">No trades logged under <b>${esc(c.acct)}</b>${c.from?` since ${esc(c.from)}`:""} yet. Log them in the <a href="#journal">Journal</a> with the account set to ${esc(c.acct)}.</p>`);
  else{
    S2.push(breach?`<span class="pill down">Drawdown floor hit on ${esc(breach)}</span>`:`<span class="pill up">Above the drawdown floor</span>`);
    if(c.dll>0)S2.push(td<=-c.dll?`<span class="pill down">Daily loss limit hit today</span>`:dllHit?`<span class="pill gold">Daily loss limit was hit on an earlier day</span>`:`<span class="pill up">Today: ${money(c.dll+Math.min(0,td))} left before the daily limit</span>`);
    if(c.target>0)S2.push(profit>=c.target?`<span class="pill up">Profit target reached</span>`:`<span class="pill">${money(c.target-profit)} to the target</span>`);
    if(c.cons>0&&profit>0)S2.push(consPct>c.cons?`<span class="pill gold">Best day is ${fmt(consPct,0)}% of profit (limit ${fmt(c.cons,0)}%)</span>`:`<span class="pill up">Consistency OK: best day ${fmt(consPct,0)}% of profit</span>`);
    if(miss)S2.push(`<p class="small gold-t">${miss} trade${miss>1?"s have":" has"} no dollar profit or loss, so ${miss>1?"they're":"it's"} left out. Add entry, exit and size (or the P/L) in the Journal.</p>`);}
  st.innerHTML=`<div class="row" style="flex-wrap:wrap;gap:6px">${S2.join("")}</div>`;
  K.innerHTML=kpi("Balance",money(bal),profit>0?"up":profit<0?"down":"")+kpi("Floor",money(floor))+kpi("Buffer",money(bal-floor),bal-floor<c.dd*.3?"down":"")+kpi("Today",money(td),td>0?"up":td<0?"down":"")+kpi("Trading days",dl.length)+kpi("Trades",withPL.length);
  // chart
  const lo=Math.min(...pts.map(p=>Math.min(p.b,p.f)))-c.dd*.1,hi=Math.max(...pts.map(p=>p.b),c.target>0?c.start+c.target:c.start)+c.dd*.1,W=800,H=240,x=i=>pts.length<2?W/2:i/(pts.length-1)*W,y=v=>H-(v-lo)/(hi-lo)*H;
  const line=(k,col,dash)=>`<polyline fill="none" stroke="${col}" stroke-width="2" ${dash?`stroke-dasharray="${dash}"`:""} points="${pts.map((p,i)=>x(i).toFixed(1)+","+y(p[k]).toFixed(1)).join(" ")}"/>`;
  svg.innerHTML=(c.target>0?`<line x1="0" x2="${W}" y1="${y(c.start+c.target)}" y2="${y(c.start+c.target)}" stroke="var(--up)" stroke-dasharray="4 5" opacity=".7"/><text x="6" y="${Math.max(14,y(c.start+c.target)-5)}" font-size="11" fill="var(--up)">${y(c.start+c.target)<16?"":"Target"}</text><text x="6" y="${y(c.start+c.target)+14}" font-size="11" fill="var(--up)">${y(c.start+c.target)<16?"Target":""}</text>`:"")+
    `<line x1="0" x2="${W}" y1="${y(c.start)}" y2="${y(c.start)}" stroke="var(--line)"/>`+line("f","var(--down)","5 4")+line("b","var(--gold)")+
    `<text x="6" y="${y(pts[pts.length-1].f)+14}" font-size="11" fill="var(--down)">Drawdown floor</text>`;
  foot.textContent=pts.length>1?`From ${pts[1].d} to ${pts[pts.length-1].d}, ${c.type==="intra"?"after each closed trade":"at each day's close"}. Gold: balance. Red dashed: the floor.`:"";}
AFTER.propcheck=()=>{["#pcA","#pcS","#pcT","#pcD","#pcY","#pcL","#pcDl","#pcC","#pcF"].forEach(id=>$(id).addEventListener("input",pcRun));pcRun();};

/* =================================================================
   4. Pre-market checklist and weekly review
   ================================================================= */
const PM_ITEMS=["Checked the calendar for high-impact news today","Marked yesterday's high and low and the overnight range","Know my bias and what would prove it wrong","Set my maximum loss for today","Set my maximum number of trades","Only taking the setups in my written plan","Rested and in a calm state to trade"];
const pmDay=d=>((TT().pre||{})[d]||{});
const pmScore=d=>{const x=pmDay(d);return (x.c||[]).filter(Boolean).length;};
let pmRange=7;
VIEWS.premarket=()=>{const d=today(),x=pmDay(d);return `${head("Pre-market & review","Plan the day, then check what worked","Fill in the checklist before the session; it's saved for the day and matched with that day's journal trades. The review below shows which setups are paying you, which mistakes cost you, and whether days you prepared went better.")}
  <div class="grid g2"><div class="card stack"><h3>Today, ${esc(syd(Date.now(),{weekday:"long",day:"numeric",month:"long"}))}</h3>
    <div class="stack-s" id="pmList">${PM_ITEMS.map((t,i)=>`<label class="pm-row"><input type="checkbox" data-i="${i}" ${(x.c||[])[i]?"checked":""}> <span>${esc(t)}</span></label>`).join("")}</div>
    <div class="form"><label class="f">Bias<select id="pmB">${["Not decided","Long only","Short only","Both ways","No trading today"].map(o=>`<option ${x.b===o?"selected":""}>${o}</option>`).join("")}</select></label>
      <label class="f">Max loss today (US$)<input id="pmL" type="number" inputmode="decimal" value="${esc(x.l||"")}"></label>
      <label class="f">Max trades<input id="pmN" type="number" inputmode="numeric" value="${esc(x.n||"")}"></label>
      <label class="f">Key levels<input id="pmK" type="text" maxlength="200" value="${esc(x.k||"")}" placeholder="e.g. 21480 overnight high, 21390 yesterday's low"></label>
      <label class="f">If this happens, I will…<textarea id="pmP" rows="3" maxlength="600">${esc(x.p||"")}</textarea></label></div>
    <p class="small muted" id="pmSaved">${pmScore(d)} of ${PM_ITEMS.length} done · saved on this device and synced with your account</p></div>
   <div class="card stack"><div class="row between"><h3>Review</h3><div class="chips" id="pmR">${[[7,"7 days"],[30,"30 days"],[90,"90 days"]].map(([k,v])=>`<button class="chip" data-d="${k}" aria-pressed="${k===pmRange}">${v}</button>`).join("")}</div></div><div id="pmRev"></div></div></div>`;};
function pmSave(){const d=pmSave.d||today(),all=TT().pre=TT().pre||{};all[d]={c:$$("#pmList input").map(i=>i.checked),b:$("#pmB").value,l:$("#pmL").value,n:$("#pmN").value,k:$("#pmK").value.slice(0,200),p:$("#pmP").value.slice(0,600)};
  const keys=Object.keys(all).sort();while(keys.length>120)delete all[keys.shift()];clearTimeout(pmSave.t);pmSave.t=setTimeout(save,400);$("#pmSaved").textContent=`${pmScore(d)} of ${PM_ITEMS.length} done · saved on this device and synced with your account`;}
function pmReview(){const box=$("#pmRev");if(!box)return;const since=Date.now()-pmRange*864e5,tr=J.filter(t=>t.ts>=since&&t.acct!=="Trainer"&&Number.isFinite(t.r));
  if(!tr.length){box.innerHTML=`<p class="muted small">No journal trades in the last ${pmRange} days. Log trades in the <a href="#journal">Journal</a> and the review fills in by itself.</p>`;return;}
  const by=new Map();tr.forEach(t=>{const k=t.setup||"No setup";const o=by.get(k)||{n:0,w:0,r:0};o.n++;if(t.r>0)o.w++;o.r+=t.r;by.set(k,o);});
  const rows=[...by.entries()].sort((a,b)=>b[1].r-a[1].r);
  const mist=new Map();tr.forEach(t=>(t.mist||[]).forEach(m=>{const o=mist.get(m)||{n:0,r:0};o.n++;o.r+=t.r;mist.set(m,o);}));
  const prepped=tr.filter(t=>pmScore(t.date)>=5),rest=tr.filter(t=>pmScore(t.date)<5),avg=a=>a.length?a.reduce((s,t)=>s+t.r,0)/a.length:NaN,tot=tr.reduce((s,t)=>s+t.r,0);
  box.innerHTML=`<div class="kpis">${kpi("Trades",tr.length)}${kpi("Win rate",fmt(tr.filter(t=>t.r>0).length/tr.length*100,0)+"%")}${kpi("Total",sgn(tot)+"R",tot>0?"up":tot<0?"down":"")}${kpi("Plan followed",fmt(tr.filter(t=>t.plan).length/tr.length*100,0)+"%")}</div>
   <table class="pm-tab"><thead><tr><th>Setup</th><th>Trades</th><th>Win</th><th>Avg</th><th>Total</th></tr></thead><tbody>${rows.map(([k,o])=>`<tr><td>${esc(k)}</td><td>${o.n}</td><td>${fmt(o.w/o.n*100,0)}%</td><td>${sgn(o.r/o.n,2)}R</td><td class="${o.r>0?"up-t":o.r<0?"down-t":""}">${sgn(o.r)}R</td></tr>`).join("")}</tbody></table>
   ${mist.size?`<p class="small"><b>Mistakes:</b> ${[...mist.entries()].sort((a,b)=>a[1].r-b[1].r).map(([m,o])=>`${esc(m)} ×${o.n} (${sgn(o.r)}R)`).join(" · ")}</p>`:`<p class="small up-t">No mistakes tagged in this period.</p>`}
   <p class="small">${prepped.length&&rest.length?`Days with the checklist mostly done (5+ of 7): <b>${sgn(avg(prepped),2)}R</b> a trade over ${prepped.length} trades. Other days: <b>${sgn(avg(rest),2)}R</b> over ${rest.length}.`:prepped.length?`All ${prepped.length} trades were on days you prepared.`:`None of these trades were on days with the checklist done. Try it for a week and compare.`}</p>
   ${rows.length>1?`<p class="small muted">Strongest setup in this period: <b>${esc(rows[0][0])}</b>. Weakest: <b>${esc(rows[rows.length-1][0])}</b>. A small sample can mislead; look again after 30 trades.</p>`:""}`;}
AFTER.premarket=()=>{pmSave.d=today();$$("#pmList input").forEach(i=>i.addEventListener("change",pmSave));["#pmB","#pmL","#pmN","#pmK","#pmP"].forEach(id=>$(id).addEventListener("input",pmSave));
  $("#pmR").onclick=e=>{const b=e.target.closest("[data-d]");if(!b)return;pmRange=+b.dataset.d;$$("#pmR .chip").forEach(x=>x.setAttribute("aria-pressed",x===b));pmReview();};pmReview();};

/* =================================================================
   5. Session and price alerts (while the Desk is open)
   ================================================================= */
const AL_SESS=[["us","US stock market opens","America/New_York",9,30,[1,2,3,4,5]],["usc","US stock market closes","America/New_York",16,0,[1,2,3,4,5]],["cme","CME futures reopen after the daily break","America/New_York",18,0,[0,1,2,3,4]],["ldn","London opens","Europe/London",8,0,[1,2,3,4,5]],["tky","Tokyo opens","Asia/Tokyo",9,0,[1,2,3,4,5]]];
const AL_SYM={"NQ=F":"Nasdaq-100 futures","ES=F":"S&P 500 futures","GC=F":"Gold futures","EURUSD=X":"EUR/USD","BTC-USD":"Bitcoin"};
function zoneParts(ms,tz){const p={};new Intl.DateTimeFormat("en-US",{timeZone:tz,year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",weekday:"short",hourCycle:"h23"}).formatToParts(new Date(ms)).forEach(x=>p[x.type]=x.value);
  return {y:+p.year,m:+p.month,d:+p.day,h:+p.hour,mi:+p.minute,wd:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(p.weekday)};}
function zoneTime(y,m,d,h,mi,tz){let t=Date.UTC(y,m-1,d,h,mi);for(let k=0;k<2;k++){const p=zoneParts(t,tz);t-=(Date.UTC(p.y,p.m-1,p.d,p.h,p.mi)-Date.UTC(y,m-1,d,h,mi));}return t;}
function nextSess(s,from){const [, ,tz,h,mi,days]=s;for(let k=0;k<9;k++){const p=zoneParts(from+k*864e5,tz),t=zoneTime(p.y,p.m,p.d,h,mi,tz),w=zoneParts(t,tz).wd;if(t>from&&days.includes(w))return t;}return null;}
const alCfg=()=>{const a=TT().alerts=TT().alerts||{sess:{us:true},lead:5,px:[]};return a;};
const alNote=(title,body)=>{toast(title+(body?" · "+body:""));try{if("Notification" in window&&Notification.permission==="granted")new Notification(title,{body,icon:"icons/icon-192.png",tag:"td-"+title});}catch{}};
// one checker for the whole Desk: sessions every 20 s, prices every 60 s
let alLastPx=0;const alFired=new Set();
async function alTick(){if(window.TD_QUIET&&TD_QUIET())return;const a=alCfg(),now=Date.now();
  AL_SESS.forEach(s=>{if(!a.sess[s[0]])return;const t=nextSess(s,now-60e3);if(!t)return;const lead=(+a.lead||0)*60e3;
    [[t-lead,lead?`${s[1]} in ${a.lead} min`:null],[t,s[1]]].forEach(([at,txt])=>{const id=s[0]+at;if(txt&&now>=at&&now-at<90e3&&!alFired.has(id)){alFired.add(id);alNote(txt,syd(t,{hour:"numeric",minute:"2-digit"})+" Sydney");}});});
  const live=a.px.filter(x=>!x.hit);if(!live.length||now-alLastPx<60e3||typeof zGet!=="function")return;alLastPx=now;
  try{const syms=[...new Set(live.map(x=>x.s))],r=await zGet(Y_SPARK,{symbols:syms.join(","),range:"1d",interval:"5m"},{ttl:50});const q=zSparkRows(r.v);
    let ch=false;live.forEach(x=>{const p=q[x.s]&&q[x.s].price;if(!Number.isFinite(p))return;x.last=p;x.at=Date.now();if(x.dir==="above"?p>=x.lvl:p<=x.lvl){x.hit=Date.now();ch=true;alNote(`${AL_SYM[x.s]||x.s} is ${x.dir} ${fmt(x.lvl,x.lvl<10?4:2)}`,`Now ${fmt(p,p<10?4:2)} (Yahoo Finance)`);}});
    if(ch)save();if(location.hash==="#alerts")alPaintPx();}catch{}}
setInterval(alTick,20e3);setTimeout(alTick,4000);
VIEWS.alerts=()=>{const a=alCfg(),perm="Notification" in window?Notification.permission:"unsupported";return `${head("Alerts","Session opens and price levels","Get a notice when a session is about to open, or when a market reaches your level. Times are shown in Sydney time and follow daylight saving in each city.")}
  <div class="callout small">${perm==="granted"?"Notifications are on for this browser.":perm==="denied"?"Notifications are blocked for this site in your browser settings, so alerts show inside the Desk only.":perm==="unsupported"?"This browser can't show notifications, so alerts show inside the Desk only.":`<button class="btn sm gold" type="button" id="alPerm">Turn on notifications</button> so alerts reach you while the Desk is in another tab.`} Alerts run while the Desk is open in a tab or the app is open on your phone.</div>
  <div class="grid g2"><div class="card stack"><h3>Sessions</h3><div class="stack-s" id="alS">${AL_SESS.map(s=>{const t=nextSess(s,Date.now());return `<label class="pm-row"><input type="checkbox" data-s="${s[0]}" ${a.sess[s[0]]?"checked":""}> <span><b>${esc(s[1])}</b><br><span class="small muted">Next: ${t?esc(syd(t)):"–"} Sydney</span></span></label>`;}).join("")}</div>
    <label class="f">Warn me first<select id="alLead">${[0,5,15,30].map(m=>`<option value="${m}" ${+a.lead===m?"selected":""}>${m?m+" minutes before":"Only at the time"}</option>`).join("")}</select></label></div>
   <div class="card stack"><h3>Price levels</h3><div class="form">
    <label class="f">Market<select id="alSym">${Object.entries(AL_SYM).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
    <label class="f">When price is<select id="alDir"><option value="above">At or above</option><option value="below">At or below</option></select></label>
    <label class="f">Level<input id="alLvl" type="number" inputmode="decimal" step="any"></label></div>
    <button class="btn gold" type="button" id="alAdd">Add alert</button><div id="alPx" class="stack-s"></div>
    <p class="small muted">Prices are checked once a minute from Yahoo Finance. Futures are the front-month contract.</p></div></div>`;};
function alPaintPx(){const box=$("#alPx");if(!box)return;const a=alCfg();box.innerHTML=a.px.length?a.px.map((x,i)=>`<div class="row between al-row"><span><b>${esc(AL_SYM[x.s]||x.s)}</b> ${x.dir} ${fmt(x.lvl,x.lvl<10?4:2)}<br><span class="small muted">${x.hit?`Reached ${esc(syd(x.hit))}`:x.last!=null?`Last ${fmt(x.last,x.last<10?4:2)} at ${esc(syd(x.at,{hour:"numeric",minute:"2-digit"}))} Sydney`:"Waiting for the first price…"}</span></span><button class="btn sm ghost" type="button" data-del="${i}" aria-label="Remove alert">Remove</button></div>`).join(""):`<p class="small muted">No price alerts yet.</p>`;}
AFTER.alerts=()=>{const a=alCfg();alPaintPx();
  const p=$("#alPerm");if(p)p.onclick=async()=>{try{await Notification.requestPermission();}catch{}render();};
  $("#alS").addEventListener("change",e=>{const c=e.target.closest("[data-s]");if(!c)return;a.sess[c.dataset.s]=c.checked;save();});
  $("#alLead").onchange=e=>{a.lead=+e.target.value;save();};
  $("#alAdd").onclick=()=>{const lvl=num("#alLvl");if(!Number.isFinite(lvl)){toast("Enter a price level");return;}if(a.px.length>=20){toast("Up to 20 price alerts");return;}a.px.push({s:$("#alSym").value,dir:$("#alDir").value,lvl});$("#alLvl").value="";save();alLastPx=0;alPaintPx();alTick();};
  $("#alPx").onclick=e=>{const b=e.target.closest("[data-del]");if(!b)return;a.px.splice(+b.dataset.del,1);save();alPaintPx();};};
Object.assign(window,{alCfg,alNote,nextSess,AL_SESS});
})();
