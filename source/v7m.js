"use strict";
/* =====================================================================
   v7 M — Market Intelligence hub (US markets, US$), ticker strip on every page,
   Today hero carousel, and USD-only watchlists.
   Every number comes through the user's Zapier connector (see v6d.js), is saved to
   data/users/<id>/mk_<section> so phone and laptop share it, and shows its source and age.
   Nothing polls: a tab fetches only its own data when it's stale, or on Refresh.
   ===================================================================== */

/* ---------- 0. USD-only watchlist: no AUD/USD; add US 10Y yield, Russell futures, Solana ---------- */
{const fx=WL.find(g=>g[0]==="Forex");if(fx){const i=fx[1].findIndex(x=>x[0]==="AUDUSD=X");if(i>=0)fx[1].splice(i,1);}
 const add=(g,row,after)=>{const G=WL.find(x=>x[0]===g);if(!G||G[1].some(x=>x[0]===row[0]))return;const k=G[1].findIndex(x=>x[0]===after);G[1].splice(k<0?G[1].length:k+1,0,row);};
 add("Indices",["^TNX","US10Y","US 10-year yield","10Y",30],"DX-Y.NYB");add("Futures",["RTY=F","RTY1!","Russell 2000 E-mini","RTY",280],"YM=F");add("Crypto",["SOL-USD","SOLUSD","Solana","S",280],"ETH-USD");
 WLALL.length=0;WL.flatMap(g=>g[1]).forEach(x=>WLALL.push(x));
 if(LM.quotes)delete LM.quotes["AUDUSD=X"];}
/* news: the Australia/ASX feed is replaced by US bonds and yields; forex search without AUD */
{const i=ZNEWS.findIndex(c=>c[0]==="Australia/ASX");if(i>=0)ZNEWS[i]=["Bonds & yields","Treasury yields OR \"10-year yield\" OR bond market","US"];
 const f=ZNEWS.find(c=>c[0]==="Forex");if(f)f[1]="forex OR \"US dollar\" OR EURUSD OR USDJPY OR \"dollar index\"";}
{const _ap=zApplySnap;zApplySnap=function(s){if(s&&s.quotes)delete s.quotes["AUDUSD=X"];if(s&&Array.isArray(s.news))s.news=s.news.filter(n=>n.cat!=="Australia/ASX");const r=_ap(s);try{mkTickPaint();}catch(e){}return r;};}

/* ---------- 1. helpers ---------- */
const MK_MINUS="−";
const mkN=v=>v!=null&&isFinite(v);
const mkSgn=(v,d=2,suf="%")=>mkN(v)?(v>0?"+":v<0?MK_MINUS:"")+Math.abs(v).toFixed(d)+suf:"–";
const mkCls=v=>mkN(v)?(v>0?"up-t":v<0?"down-t":""):"";
const mkNum=s=>{if(s==null)return null;if(typeof s==="number")return isFinite(s)?s:null;const t=String(s).replace(/[$,%\s]/g,"");if(!t||t==="--"||t==="N/A")return null;const v=parseFloat(t);return isFinite(v)?v:null;};
const mkUSD=(v,d=0)=>mkN(v)?(v<0?MK_MINUS:"")+"US$"+Math.abs(v).toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d}):"–";
const mkBig=v=>{if(!mkN(v))return "–";const a=Math.abs(v),s=v<0?MK_MINUS:"";return s+(a>=1e9?(a/1e9).toFixed(2)+"B":a>=1e6?(a/1e6).toFixed(1)+"M":a>=1e3?(a/1e3).toFixed(1)+"K":a.toFixed(0));};
const mkE=s=>lmEsc(s);
const mkWL=s=>WLALL.find(x=>x[0]===s);
const mkName=s=>{const w=mkWL(s);return w?w[1]:MK_NAMES[s]||s.replace(/=F$|-USD$/,"").replace(/^\^/,"");};
const MK_NAMES={"^TNX":"US10Y","DX-Y.NYB":"DXY","^GSPC":"SPX","^NDX":"NDX","^VIX":"VIX","NQ=F":"NQ","ES=F":"ES","YM=F":"YM","RTY=F":"RTY","GC=F":"Gold","SI=F":"Silver","CL=F":"Crude","BTC-USD":"BTC","ETH-USD":"ETH","SOL-USD":"SOL"};
const mkShort=s=>MK_NAMES[s]||s;
function mkRSI(c,n=14){if(!c||c.length<n+1)return null;let g=0,l=0;for(let i=1;i<=n;i++){const d=c[i]-c[i-1];if(d>0)g+=d;else l-=d;}g/=n;l/=n;
  for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+(d>0?d:0))/n;l=(l*(n-1)+(d<0?-d:0))/n;}return l===0?100:100-100/(1+g/l);}
const mkSMA=(c,n)=>c.length>=n?c.slice(-n).reduce((a,b)=>a+b,0)/n:null;
function mkRV(c,n=20){if(!c||c.length<n+1)return null;const r=[];for(let i=c.length-n;i<c.length;i++)r.push(Math.log(c[i]/c[i-1]));const m=r.reduce((a,b)=>a+b,0)/r.length;return Math.sqrt(r.reduce((a,b)=>a+(b-m)*(b-m),0)/(r.length-1))*Math.sqrt(252)*100;}
function mkSpark(arr,w=96,h=28){const a=(arr||[]).filter(mkN);if(a.length<2)return `<svg class="mk-sp" viewBox="0 0 ${w} ${h}" aria-hidden="true"></svg>`;
  const lo=Math.min(...a),hi=Math.max(...a),r=hi-lo||1,pts=a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-2-(v-lo)/r*(h-4)).toFixed(1)}`).join(" "),up=a[a.length-1]>=a[0];
  return `<svg class="mk-sp ${up?"up":"dn"}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;}
const mkSyd=ts=>zSyd(ts);
const mkVW=def=>{const b=document.getElementById("mkBody")||document.getElementById("app");const w=b?b.clientWidth-44:def;return Math.round(Math.max(300,Math.min(def,w||def)));};
const mkPx=(s,v)=>!mkN(v)?"–":/=X$/.test(s)?Number(v).toFixed(4):Number(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});

/* ---------- 2. data layer: per-section snapshot in the db + Zapier fetchers ---------- */
const MK={tab:"pulse",d:{},err:{},busy:{},failAt:{},dbT:{},optSym:"QQQ",liqSym:"NQ=F",radarSym:"NQ=F",lc:null};
const MK_TTL={ix:600,sec5:1800,vol:3600,nq:900,opt:3600,cot:43200,okx:1800,s15:900,s1h:1800,s1d:3600,liq:600,rad:1800};
const mkTTL=k=>{const g=k.split("_")[0],C=tdCadence();if(C.standalone)return g==="cot"?C.cot:g==="q"?C.px:C.bars;const base=MK_TTL[g]||900;return ["nq","liq","s15","ix"].includes(g)?Math.max(base,C.px):base;};
function tdCadence(){const P=window.TD_PREFS||{};if(window.TD_STANDALONE===true)return {standalone:true,px:30,bars:60,news:180,cot:21600};
  const px=Math.max(600,(+P.px||10)*60),news=Math.max(1800,(+P.news||30)*60);return {standalone:false,px,bars:Math.max(900,px),news,cot:43200};}
window.tdCadence=tdCadence;
const mkDocKey=k=>"mk_"+k.replace(/[^A-Za-z0-9]/g,"_");
async function mkLoad(k){const c=await zDB();if(!c)return null;try{const d=await c.db.doc("data/users/"+c.id+"/"+mkDocKey(k)).get();const s=d&&d.exists!==false?(d.data?d.data():d):null;return s&&s.at?s:null;}catch{return null;}}
async function mkSave(k,v){const c=await zDB();if(!c)return;try{await c.db.doc("data/users/"+c.id+"/"+mkDocKey(k)).set(v);}catch{}}
/* get a section: saved snapshot first, then Zapier when stale (or forced) */
async function mkNeed(k,fetcher,force){
  if(!MK.dbT[k]||Date.now()-MK.dbT[k]>60000){MK.dbT[k]=Date.now();const s=await mkLoad(k);if(s&&(s.at||0)>((MK.d[k]||{}).at||0))MK.d[k]=s;}
  const cur=MK.d[k],now=zNow(),age=cur?now-cur.at:1e9;
  if(Z.retryForce){force=true;}
  if(force?age<Z_MIN_FORCE:(age<mkTTL(k)||now-(MK.failAt[k]||0)<300))return cur;
  if(MK.busy[k])return MK.busy[k];
  const mcp=await zMcp();if(!mcp||(zBlocking()&&!force)){if(!mcp)MK.err[k]=zMsg({code:"no_mcp"});return cur;}
  const p=(async()=>{try{const v=await fetcher(force);v.at=v.at||zNow();
      /* options: keep the previous trading day's open interest for the OI-change view */
      if(k.startsWith("opt_")&&cur&&cur.asOf&&v.asOf&&cur.asOf!==v.asOf&&cur.exp===v.exp){const pv={at:cur.at,asOf:cur.asOf,exp:cur.exp,rows:cur.rows};MK.d["optprev_"+k.slice(4)]=pv;mkSave("optprev_"+k.slice(4),pv);}
      MK.d[k]=v;MK.err[k]=null;mkSave(k,v);return v;}
    catch(e){MK.err[k]=e&&e.code?zMsg(e):(e&&e.msg)||"The source returned something unexpected, so nothing is shown rather than guessing.";MK.failAt[k]=zNow();return cur;}
    finally{MK.busy[k]=null;}})();
  MK.busy[k]=p;mkBusyPaint();const r=await p;mkBusyPaint();return r;}
async function mkPrev(k){if(MK.d[k])return MK.d[k];if(MK.dbT[k])return null;MK.dbT[k]=Date.now();const s=await mkLoad(k);if(s)MK.d[k]=s;return s;}

/* Nasdaq public quote API: price, change and volume for up to 20 US stocks/ETFs per call */
const MK_SECT=[["XLK","Technology"],["XLF","Financials"],["XLE","Energy"],["XLV","Health care"],["XLY","Consumer discretionary"],["XLP","Consumer staples"],["XLI","Industrials"],["XLB","Materials"],["XLU","Utilities"],["XLRE","Real estate"],["XLC","Communication"],["SMH","Semiconductors"]];
const MK_MEGA=["AAPL","MSFT","NVDA","AMZN","META","GOOGL","TSLA","AVGO","NFLX","AMD","JPM","LLY"];
const MK_XTRA=["COST","WMT","XOM","UNH","V","MA","HD","BAC","ORCL","CRM","PLTR"];
const MK_IDX=["SPY","QQQ","IWM","DIA"];
const MK_ETF=new Set([...MK_SECT.map(x=>x[0]),...MK_IDX]);
const MK_NQ_LIST=[...MK_SECT.map(x=>x[0]),...MK_MEGA,...MK_IDX,...MK_XTRA];
const MK_BREADTH=[...MK_SECT.map(x=>x[0]),...MK_MEGA,...MK_XTRA];
const NQ_WATCH="https://api.nasdaq.com/api/quote/watchlist";
async function mkFetchNQ(force){const ch=[];for(let i=0;i<MK_NQ_LIST.length;i+=20)ch.push(MK_NQ_LIST.slice(i,i+20));
  const rows={};let st="",asOf="",ok=0,err=null;
  const rs=await Promise.allSettled(ch.map(c=>zGet(NQ_WATCH+"?"+c.map(s=>"symbol="+s.toLowerCase()+"%7C"+(MK_ETF.has(s)?"etf":"stocks")).join("&"),{},{ttl:mkTTL("nq"),force})));
  rs.forEach(r=>{if(r.status!=="fulfilled"){err=r.reason;return;}const d=r.value.v&&r.value.v.data;(Array.isArray(d)?d:[]).forEach(x=>{if(!x||!x.symbol)return;const p=mkNum(x.lastSalePrice),pr=mkNum(x.previousClosePrice);
    if(!mkN(p))return;rows[x.symbol]={p,ch:mkNum(x.netChange),pct:mkNum(x.percentageChange),v:mkNum(x.volume)||0,prev:pr,o:mkNum(x.openingPrice)};ok++;st=x.marketStatus||st;asOf=x.lastTradeTimestamp||asOf;});});
  if(!ok)throw err||{code:"bad_data"};return {rows,st,asOf};}

/* Nasdaq option chain for one ETF, nearest monthly expiry (third Friday) */
function mkMonthly(){const now=new Date(),ny=parts(now,"America/New_York");
  const third=(y,m)=>{const d=new Date(Date.UTC(y,m-1,1));const wd=d.getUTCDay();const f=1+((5-wd+7)%7);return new Date(Date.UTC(y,m-1,f+14));};
  let y=ny.y,m=ny.m,t=third(y,m);const today=Date.UTC(ny.y,ny.m-1,ny.d);if((t.getTime()-today)/864e5<2){m++;if(m>12){m=1;y++;}t=third(y,m);}
  return t.toISOString().slice(0,10);}
async function mkFetchOpt(sym,force){const exp=mkMonthly();
  const r=await zGet("https://api.nasdaq.com/api/quote/"+sym+"/option-chain",{assetclass:"etf",limit:"400",fromdate:exp,todate:exp,money:"all",type:"all",callput:"callput",excode:"oprac"},{ttl:mkTTL("opt"),force});
  const d=r.v&&r.v.data,rows0=d&&d.table&&Array.isArray(d.table.rows)?d.table.rows:null;if(!rows0)throw {msg:"Nasdaq returned no option chain for "+sym+"."};
  const lt=String(d.lastTrade||""),pm=lt.match(/\$([\d,.]+)/),am=lt.match(/AS OF ([A-Z]{3} \d{1,2}, \d{4})/i),px=pm?mkNum(pm[1]):null;
  const rows=[];rows0.forEach(x=>{const k=mkNum(x.strike);if(!mkN(k))return;rows.push([k,mkNum(x.c_Openinterest)||0,mkNum(x.p_Openinterest)||0,mkNum(x.c_Volume)||0,mkNum(x.p_Volume)||0]);});
  if(!rows.length||!mkN(px))throw {msg:"Nasdaq's option chain for "+sym+" came back empty for the "+exp+" expiry."};
  const keep=rows.filter(x=>Math.abs(x[0]/px-1)<=.25).sort((a,b)=>a[0]-b[0]);
  return {sym,exp,px,asOf:am?am[1]:lt.slice(0,40),rows:keep,at:r.at};}

/* CFTC Commitments of Traders (weekly, Tuesday positions released Friday) */
const CFTC_TFF="https://publicreporting.cftc.gov/resource/gpe5-46if.json",CFTC_DIS="https://publicreporting.cftc.gov/resource/72hh-3qpy.json";
async function mkFetchCOT(force){const [a,b]=await Promise.allSettled([
   zGet(CFTC_TFF,{"$select":"report_date_as_yyyy_mm_dd,cftc_contract_market_code,contract_market_name,open_interest_all,lev_money_positions_long,lev_money_positions_short,change_in_lev_money_long,change_in_lev_money_short,asset_mgr_positions_long,asset_mgr_positions_short,change_in_asset_mgr_long,change_in_asset_mgr_short","$where":"cftc_contract_market_code='13874A' OR cftc_contract_market_code='209742'","$order":"report_date_as_yyyy_mm_dd DESC","$limit":"32"},{ttl:mkTTL("cot"),force}),
   zGet(CFTC_DIS,{"$select":"report_date_as_yyyy_mm_dd,cftc_contract_market_code,contract_market_name,open_interest_all,m_money_positions_long_all,m_money_positions_short_all,change_in_m_money_long_all,change_in_m_money_short_all","$where":"cftc_contract_market_code='088691' OR cftc_contract_market_code='067651'","$order":"report_date_as_yyyy_mm_dd DESC","$limit":"32"},{ttl:mkTTL("cot"),force})]);
  const arr=r=>r.status==="fulfilled"?(Array.isArray(r.value.v)?r.value.v:r.value.v&&typeof r.value.v==="object"&&r.value.v.report_date_as_yyyy_mm_dd?[r.value.v]:[]):[];
  const out={};const put=(code,name,grp,date,L,Sh,dL,dS,oi)=>{(out[code]=out[code]||{code,name,grp,w:[]}).w.push({d:String(date).slice(0,10),net:L-Sh,L,S:Sh,dNet:dL-dS,oi});};
  arr(a).forEach(x=>{const n=mkNum,code=x.cftc_contract_market_code;put(code,code==="13874A"?"E-mini S&P 500":"E-mini Nasdaq-100","Leveraged funds",x.report_date_as_yyyy_mm_dd,n(x.lev_money_positions_long),n(x.lev_money_positions_short),n(x.change_in_lev_money_long),n(x.change_in_lev_money_short),n(x.open_interest_all));
    put(code+"am",code==="13874A"?"E-mini S&P 500":"E-mini Nasdaq-100","Asset managers",x.report_date_as_yyyy_mm_dd,n(x.asset_mgr_positions_long),n(x.asset_mgr_positions_short),n(x.change_in_asset_mgr_long),n(x.change_in_asset_mgr_short),n(x.open_interest_all));});
  arr(b).forEach(x=>{const n=mkNum,code=x.cftc_contract_market_code;put(code,code==="088691"?"Gold (COMEX)":"WTI crude oil","Managed money",x.report_date_as_yyyy_mm_dd,n(x.m_money_positions_long_all),n(x.m_money_positions_short_all),n(x.change_in_m_money_long_all),n(x.change_in_m_money_short_all),n(x.open_interest_all));});
  const ord=["209742","209742am","13874A","13874Aam","088691","067651"],list=Object.values(out).sort((p,q)=>ord.indexOf(p.code)-ord.indexOf(q.code));if(!list.length)throw (a.reason||b.reason||{code:"bad_data"});list.forEach(m=>m.w.sort((p,q)=>p.d<q.d?1:-1));
  return {m:list,part:a.status!==b.status};}

/* OKX public futures data (perpetual swaps): open interest history + funding */
async function mkFetchOKX(force){const coins=["BTC","ETH"],calls=[];
  coins.forEach(c=>{calls.push(zGet("https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-history",{instId:c+"-USDT-SWAP",period:"1D",limit:"8"},{ttl:mkTTL("okx"),force}));
    calls.push(zGet("https://www.okx.com/api/v5/public/funding-rate",{instId:c+"-USDT-SWAP"},{ttl:mkTTL("okx"),force}));});
  const rs=await Promise.allSettled(calls),o={c:{}};let err=null;
  coins.forEach((c,i)=>{const oi=rs[i*2],fr=rs[i*2+1],e={};
    if(oi.status==="fulfilled"){const d=oi.value.v&&oi.value.v.data;if(Array.isArray(d)&&d.length)e.oi=d.map(x=>[+x[0],mkNum(x[3])]).filter(x=>mkN(x[1])).sort((a,b)=>a[0]-b[0]);}else err=oi.reason;
    if(fr.status==="fulfilled"){const d=fr.value.v&&fr.value.v.data&&fr.value.v.data[0];if(d){e.fr=mkNum(d.fundingRate);e.next=mkNum(d.nextFundingTime);}}else err=fr.reason;
    if(e.oi||mkN(e.fr))o.c[c]=e;});
  const fh=await Promise.allSettled(coins.map(c=>zGet("https://www.okx.com/api/v5/public/funding-rate-history",{instId:c+"-USDT-SWAP",limit:"30"},{ttl:mkTTL("okx"),force})));
  fh.forEach((r,i)=>{if(r.status!=="fulfilled")return;const d=r.value.v&&r.value.v.data;if(!Array.isArray(d))return;const h=d.map(x=>[mkNum(x.fundingTime),mkNum(x.realizedRate??x.fundingRate)]).filter(x=>mkN(x[0])&&mkN(x[1])).sort((a,b)=>a[0]-b[0]);if(h.length&&o.c[coins[i]])o.c[coins[i]].fh=h;});
  if(!Object.keys(o.c).length)throw err||{code:"bad_data"};return o;}

/* Yahoo spark: closes for up to 20 symbols in one call */
const MK_SCR=["NQ=F","ES=F","YM=F","RTY=F","GC=F","SI=F","CL=F","^GSPC","^NDX","^TNX","DX-Y.NYB","BTC-USD","ETH-USD","AAPL","MSFT","NVDA","AMZN","META","TSLA","GOOGL"];
function mkSparkSeries(j){const out={};if(!j||typeof j!=="object")return out;
  const one=(s,r)=>{if(!s||!r)return;const c0=Array.isArray(r.close)?r.close:[],t0=Array.isArray(r.timestamp)?r.timestamp:[],c=[],t=[];
    c0.forEach((v,i)=>{if(mkN(v)){c.push(+v);t.push(t0[i]);}else if(i===c0.length-1&&mkN(r.fulldayPrice)){c.push(+r.fulldayPrice);t.push(t0[i]);}});
    if(c.length)out[s]={c,t,p:mkN(r.fulldayPrice)?+r.fulldayPrice:c[c.length-1]};};
  if(j.spark&&Array.isArray(j.spark.result)){j.spark.result.forEach(x=>{const rr=x&&x.response&&x.response[0];if(!rr)return;const q=rr.indicators&&rr.indicators.quote&&rr.indicators.quote[0];one(x.symbol,{close:q&&q.close,timestamp:rr.timestamp});});return out;}
  Object.entries(j).forEach(([s,r])=>one((r&&r.symbol)||s,r));return out;}
const MK_SPK={s15:["15m","5d"],s1h:["1h","1mo"],s1d:["1d","6mo"]};
async function mkFetchSpark(k,force){const [iv,rg]=MK_SPK[k];const r=await zGet(Y_SPARK,{symbols:MK_SCR.join(","),range:rg,interval:iv},{ttl:mkTTL(k),force});const S=mkSparkSeries(r.v);
  const syms=Object.keys(S);if(!syms.length)throw {code:"bad_data"};const o={rsi:{},p:{}};
  syms.forEach(s=>{o.p[s]=S[s].p;o.rsi[s]=mkRSI(S[s].c);});
  if(k==="s1h"){o.rsi4={};syms.forEach(s=>{const b=new Map();S[s].t.forEach((t,i)=>b.set(Math.floor(t/14400),S[s].c[i]));o.rsi4[s]=mkRSI([...b.values()]);});}
  if(k==="s1d"){o.c={};o.t={};syms.forEach(s=>{o.c[s]=S[s].c.slice(-130).map(v=>+v.toPrecision(7));o.t[s]=S[s].t.slice(-130);});}
  return o;}

/* Yahoo chart candles for one symbol */
async function mkFetchBars(sym,iv,rg,force,ttl){const r=await zGet(zChartUrl(sym),{range:rg,interval:iv},{ttl,force});const c=r.v&&r.v.chart&&r.v.chart.result&&r.v.chart.result[0];if(!c)throw {msg:"Yahoo Finance has no candles for "+mkShort(sym)+" right now."};
  const q=(c.indicators&&c.indicators.quote&&c.indicators.quote[0])||{},b=[];(c.timestamp||[]).forEach((t,i)=>{const o=q.open&&q.open[i],h=q.high&&q.high[i],l=q.low&&q.low[i],cl=q.close&&q.close[i];if([o,h,l,cl].every(mkN))b.push([t,+o.toPrecision(8),+h.toPrecision(8),+l.toPrecision(8),+cl.toPrecision(8),q.volume&&q.volume[i]||0]);});
  if(b.length<10)throw {msg:"Not enough candles came back for "+mkShort(sym)+"."};const m=c.meta||{};return {sym,b:b.slice(-400),px:mkN(m.regularMarketPrice)?m.regularMarketPrice:b[b.length-1][4],at:r.at};}

/* what each tab needs */
const MK_NEED={pulse:["q","nq"],chart:["ix"],vol:["vol","s1d"],flow:["nq","sec5"],opt:["opt"],oi:["opt","cot"],radar:["rad"],calm:["s1d"],cx:["q","okx","s1d"],liq:["liq"],scr:["s15","s1h","s1d"]};
function mkFetchFor(n,force){
  if(n==="q")return zEnsure({quotes:1},force);
  if(n==="nq")return mkNeed("nq",mkFetchNQ,force);
  if(n==="opt")return mkNeed("opt_"+MK.optSym,f=>mkFetchOpt(MK.optSym,f),force).then(()=>mkPrev("optprev_"+MK.optSym));
  if(n==="cot")return mkNeed("cot",mkFetchCOT,force);
  if(n==="okx")return mkNeed("okx",mkFetchOKX,force);
  if(n==="liq")return mkNeed("liq_"+MK.liqSym,f=>mkFetchBars(MK.liqSym,"1h","1mo",f,mkTTL("liq")),force).then(()=>mkPrev("opt_"+(MK.liqSym==="GC=F"?"GLD":"QQQ")));
  if(n==="rad")return mkNeed("rad_"+MK.radarSym,f=>mkFetchBars(MK.radarSym,"1d","6mo",f,mkTTL("rad")),force);
  if(n==="ix"){const s=MK.ixSym,tf=MK.ixTf,[iv,rg]=MK_IXTF[tf];return mkNeed("ix_"+s+"_"+tf,f=>mkFetchBars(s,iv,rg,f,mkTTL("ix")),force);}
  if(n==="sec5")return mkNeed("sec5",mkFetchSec5,force);
  if(n==="vol")return mkNeed("vol",mkFetchVol,force);
  if(MK_SPK[n])return mkNeed(n,f=>mkFetchSpark(n,f),force);}
async function mkLoadTab(t,force){const ns=MK_NEED[t]||[];await Promise.allSettled(ns.map(n=>mkFetchFor(n,force)));if(Z.retryForce)Z.retryForce=false;if(route.page==="intel"&&MK.tab===t)mkPaintIf();}

/* ---------- 3. the hub page ---------- */
const MK_TABS=[["pulse","Market Pulse"],["chart","Live Chart"],["flow","Money Flow"],["opt","Option Pulse"],["oi","OI Flow"],["radar","Stock Radar"],["calm","Calm Zone"],["vol","Volatility"],["cx","Crypto & Gold"],["liq","Liquidity Map"],["scr","Screeners"]];
ICON.intel='<circle cx="10" cy="10" r="7"/><circle cx="10" cy="10" r="3.4"/><path d="M10 10l4.6-4.6"/>';
{const g=NAV.find(x=>x[0]==="Markets");if(g&&!g[1].some(x=>x[0]==="intel"))g[1].unshift(["intel","Market Intelligence"]);if(!PAGES.includes("intel"))PAGES.push("intel");
 if(typeof NAV_SHORT==="object")NAV_SHORT.intel="Market Intelligence";}
{const _ph=parseHash;parseHash=function(){const h=(location.hash||"").slice(1);if(h.startsWith("mi-")){const k=h.slice(3);return {page:"intel",sub:MK_TABS.some(t=>t[0]===k)?k:"pulse"};}return _ph();};}
try{renderNav();}catch(e){}

const mkSrc=(src,keys,extra)=>{const ats=keys.map(k=>k==="q"?LM.qAt:(MK.d[k]||{}).at).filter(Boolean),at=ats.length?Math.min(...ats):0,busy=keys.some(k=>k==="q"?Z.busy>0:MK.busy[k]);
  return `<div class="mk-src"><span>Source <b>${src}</b></span><span>${busy?"Fetching via Zapier…":at?`<span class="mk-live"><i class="mk-dot${mkFreshK(keys)?" on":""}"></i>Updated <span data-ago="${at}">${mkAgo(at)}</span></span> · ${mkSyd(at)} Syd`:"Not loaded yet"}</span>${extra?`<span>${extra}</span>`:""}<button class="btn sm" data-mkref="1"${busy?" disabled":""}><i class=ix-refresh></i> ${busy?"Refreshing…":"Refresh"}</button></div>`;};
const MK_SRCN={ix:"Yahoo Finance candles",sec5:"Yahoo Finance sector closes",vol:"Yahoo Finance VIX series",q:"Yahoo Finance prices",nq:"Nasdaq.com quotes",opt:"Nasdaq.com option chain",cot:"CFTC positioning",okx:"OKX futures data",s15:"Yahoo Finance 15-minute closes",s1h:"Yahoo Finance hourly closes",s1d:"Yahoo Finance daily closes",liq:"Yahoo Finance candles",rad:"Yahoo Finance daily candles"};
const mkErrOf=k=>k==="q"?LM.err.quotes:MK.err[k];
const mkErr=keys=>{const e=keys.map(k=>[k,mkErrOf(k)]).filter(x=>x[1]);if(!e.length)return "";const by=new Map();e.forEach(([k,m])=>{const n=MK_SRCN[k.split("_")[0]]||"Source";by.set(m,[...(by.get(m)||[]),n]);});
  return [...by].map(([m,ns])=>`<div class="callout bad small mk-err" role="status"><b>${mkE(ns.join(", "))}:</b> ${mkE(m)} Saved data shows where there is any; nothing is invented.</div>`).join("");};
const mkTabKeys=()=>(MK_NEED[MK.tab]||[]).map(n=>n==="opt"?"opt_"+MK.optSym:n==="liq"?"liq_"+MK.liqSym:n==="rad"?"rad_"+MK.radarSym:n==="ix"?"ix_"+MK.ixSym+"_"+MK.ixTf:n);
const mkEmpty=(t,b)=>`<div class="mk-empty"><b>${t}</b><span>${b}</span></div>`;
const mkLoading=()=>zBlocking()?mkEmpty("Live data is off","Allow your Zapier connector (above) to load this panel."):mkTabKeys().some(k=>mkErrOf(k)&&!(k==="q"?LM.qAt:MK.d[k])&&!(k==="q"?Z.busy:MK.busy[k]))?mkEmpty("Nothing to show yet","The source didn't answer, so nothing is drawn rather than guessing. Press Refresh to try again."):zBlocking()?mkEmpty("Live data is off","Allow your Zapier connector (above) to load this panel."):mkEmpty("Loading…","Fetching through your Zapier connector. Each fetch uses one Zapier task.");
const mkCard=(title,sub,body,src,cls="")=>`<section class="card mk-card ${cls}"><div class="mk-ch"><div><h3>${title}</h3>${sub?`<p class="small muted">${sub}</p>`:""}</div></div>${body}${src||""}</section>`;

VIEWS.intel=sub=>{const t=MK_TABS.some(x=>x[0]===sub)?sub:(MK.tab||"pulse");MK.tab=t;
  return `${head("Markets · US$ · Sydney time","Market Intelligence","US futures, indices, sectors, options and crypto in one place, read from real data through your Zapier connector. Yahoo, Nasdaq and exchange data can be delayed (futures about 10 minutes), so treat this as near-live context, not a trading signal.")}
  <div id="mkTop"></div>
  <div class="mk-tabs" role="tablist" aria-label="Market Intelligence sections" id="mkTabs">${MK_TABS.map(([k,l])=>`<button role="tab" id="mkt-${k}" data-mk="${k}" aria-selected="${k===t}" aria-controls="mkBody" tabindex="${k===t?0:-1}">${l}</button>`).join("")}</div>
  <div class="mk-body" id="mkBody" role="tabpanel" aria-labelledby="mkt-${t}"></div>`;};

function mkSetTab(k,fromSwipe){if(!MK_TABS.some(x=>x[0]===k)||k===MK.tab&&!fromSwipe)return;MK.tab=k;mkChartStop();
  try{history.replaceState(null,"","#mi-"+k);}catch{}
  $$("#mkTabs [data-mk]").forEach(b=>{const on=b.dataset.mk===k;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;if(on)try{b.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"});}catch{}});
  const body=$("#mkBody");if(body){body.setAttribute("aria-labelledby","mkt-"+k);body.classList.remove("mk-in");void body.offsetWidth;body.classList.add("mk-in");}
  mkPaint();mkLoadTab(k);}
function mkBusyPaint(){if(route.page!=="intel")return;$$("#mkBody [data-mkref]").forEach(b=>{const busy=(MK_NEED[MK.tab]||[]).some(n=>n==="q"?Z.busy>0:Object.keys(MK.busy).some(k=>MK.busy[k]&&k.split("_")[0]===n));b.disabled=busy;b.lastChild.textContent=busy?" Refreshing…":" Refresh";});}
function mkPaint(){const b=$("#mkBody");if(!b)return;MK.sig=mkSig();const top=$("#mkTop");if(top)top.innerHTML=zBlocking()?zCard(Z.snapAt||LM.qAt):"";
  mkChartStop();try{b.innerHTML=(MK_VIEW[MK.tab]||MK_VIEW.pulse)();}catch(e){b.innerHTML=`<div class="callout bad small">This panel couldn't be drawn (${mkE(e&&e.message||e)}).</div>`;}
  try{(MK_AFTER[MK.tab]||(()=>{}))();}catch(e){}}
function mkChartStop(){if(MK.lc){try{MK.lc.remove();}catch{}MK.lc=null;}}
AFTER.intel=sub=>{cleanup.push(mkChartStop);
  const T=$("#mkTabs");T.onclick=e=>{const b=e.target.closest("[data-mk]");if(b)mkSetTab(b.dataset.mk);};
  T.onkeydown=e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const i=MK_TABS.findIndex(x=>x[0]===MK.tab),n=MK_TABS.length;
    const j=e.key==="Home"?0:e.key==="End"?n-1:(i+(e.key==="ArrowRight"?1:-1)+n)%n;mkSetTab(MK_TABS[j][0]);const nb=$("#mkt-"+MK_TABS[j][0]);nb&&nb.focus();};
  const body=$("#mkBody");let sx=0,sy=0,ok=false;
  body.addEventListener("touchstart",e=>{const t=e.touches[0];ok=!e.target.closest(".mk-lc,.mk-hscroll,select,input");sx=t.clientX;sy=t.clientY;},{passive:true});
  body.addEventListener("touchend",e=>{if(!ok)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<45){const i=MK_TABS.findIndex(x=>x[0]===MK.tab),j=i+(dx<0?1:-1);if(j>=0&&j<MK_TABS.length)mkSetTab(MK_TABS[j][0],true);}},{passive:true});
  body.addEventListener("click",e=>{const r=e.target.closest("[data-mkref]");if(r){if(zBlocking()){zRetry();return;}mkLoadTab(MK.tab,true);return;}
    const o=e.target.closest("[data-mkopt]");if(o){MK.optSym=o.dataset.mkopt;mkPaint();mkLoadTab(MK.tab);return;}
    const l=e.target.closest("[data-mkliq]");if(l){MK.liqSym=l.dataset.mkliq;mkPaint();mkLoadTab("liq");return;}});
  body.addEventListener("change",e=>{if(e.target.id==="mkRadSel"){MK.radarSym=e.target.value;mkPaint();mkLoadTab("radar");}});
  mkPaint();(async()=>{await zSnapLoad();if(route.page!=="intel")return;mkPaint();await mkLoadTab(MK.tab);})();};

/* ----- Market Pulse ----- */
const MK_PULSE=["NQ=F","ES=F","YM=F","RTY=F","^GSPC","^NDX","^VIX","DX-Y.NYB","^TNX","GC=F","SI=F","CL=F","BTC-USD","ETH-USD"];
const mkQ=s=>LM.quotes&&LM.quotes[s];
function mkNarrative(){const q=s=>{const v=mkQ(s);return v&&mkN(v.pct)?v.pct:null;};const nd=q("^NDX")??q("NQ=F"),vx=q("^VIX"),dx=q("DX-Y.NYB"),gd=q("GC=F"),bt=q("BTC-USD"),tn=mkQ("^TNX");
  if(nd==null&&gd==null)return null;
  let s=0;if(nd!=null)s+=nd;if(vx!=null)s-=vx/8;if(bt!=null)s+=bt/4;
  const tone=s>.35?"Risk-on":s<-.35?"Risk-off":"Mixed";const out=[];
  if(nd!=null)out.push("Nasdaq "+mkSgn(nd,1));
  if(vx!=null)out.push(Math.abs(vx)<.5?"VIX flat":"VIX "+(vx>=0?"up ":"down ")+Math.abs(vx).toFixed(Math.abs(vx)<10?1:0)+"%");
  if(dx!=null)out.push("dollar "+(dx>.15?"firm":dx<-.15?"soft":"flat"));
  if(tn&&mkN(tn.chg))out.push("10Y yield "+(tn.chg>=0?"+":MK_MINUS)+Math.abs(tn.chg*100).toFixed(0)+" bp");
  if(gd!=null)out.push("gold "+mkSgn(gd,1));if(bt!=null)out.push("bitcoin "+mkSgn(bt,1));
  return {tone,txt:out.join(", ")};}
function mkTile(s){const v=mkQ(s),w=mkWL(s);const name=mkShort(s),long=w?w[2]:s;
  return `<a class="mk-tile" href="#live" data-sym="${mkE(s)}" title="${mkE(long)}"><div class="mk-tt"><b>${mkE(name)}</b><span>${mkE(long)}</span></div>
   <div class="mk-tp"><b>${v?mkPx(s,v.price):"–"}</b><em class="${mkCls(v&&v.pct)}">${v&&mkN(v.chg)?(v.chg>0?"+":v.chg<0?MK_MINUS:"")+mkPx(s,Math.abs(v.chg)):""} ${v?mkSgn(v.pct):""}</em></div>${mkSpark(v&&v.spark)}</a>`;}
function mkBreadth(){const r=(MK.d.nq||{}).rows;if(!r)return null;let a=0,d=0,u=0;MK_BREADTH.forEach(s=>{const x=r[s];if(!x||!mkN(x.pct))return;if(x.pct>0)a++;else if(x.pct<0)d++;else u++;});return a+d+u?{a,d,u}:null;}
const MK_VIEW={},MK_AFTER={};
MK_VIEW.pulse=()=>{const n=mkNarrative(),br=mkBreadth(),nq=MK.d.nq;
  const narr=n?`<div class="mk-narr ${n.tone==="Risk-on"?"on":n.tone==="Risk-off"?"off":""}"><span class="mk-tone">${n.tone}</span><p>${mkE(n.txt)}.</p></div>`:"";
  const tiles=LM.qAt?`<div class="mk-tiles">${MK_PULSE.map(mkTile).join("")}</div>`:mkLoading();
  let bb=mkLoading();if(br){const t=br.a+br.d+br.u,pa=br.a/t*100,pd=br.d/t*100;
    const top=MK_BREADTH.map(s=>[s,nq.rows[s]]).filter(x=>x[1]&&mkN(x[1].pct)).sort((p,q)=>q[1].pct-p[1].pct);
    bb=`<div class="mk-br"><div class="mk-brh"><b class="up-t">${br.a} advancing</b><b class="down-t">${br.d} declining</b></div><div class="mk-brbar" role="img" aria-label="${br.a} advancing, ${br.d} declining, ${br.u} unchanged"><i class="a" style="width:${pa}%"></i><i class="u" style="width:${100-pa-pd}%"></i><i class="d" style="width:${pd}%"></i></div>
     <p class="small muted">${pa>=65?"Broad buying: most large US names are up.":pd>=65?"Broad selling: most large US names are down.":"Split tape: buyers and sellers are evenly matched."} Measured on ${t} large US stocks and sector ETFs${nq.st?` · ${mkE(nq.st)}`:""}${nq.asOf?` · last trade ${mkE(nq.asOf)}`:""}.</p>
     <div class="mk-lead"><div><span class="tiny muted">Leading</span>${top.slice(0,4).map(([s,x])=>`<span><b>${s}</b><em class="${mkCls(x.pct)}">${mkSgn(x.pct)}</em></span>`).join("")}</div><div><span class="tiny muted">Lagging</span>${top.slice(-4).reverse().map(([s,x])=>`<span><b>${s}</b><em class="${mkCls(x.pct)}">${mkSgn(x.pct)}</em></span>`).join("")}</div></div></div>`;}
  return `${narr}${mkErr(["q"])}${mkCard("Futures, indices, rates, metals and crypto","Change against the previous close. Sparkline: today's 15-minute closes.",tiles,mkSrc("Yahoo Finance via Zapier",["q"],"Futures can be delayed about 10 min"))}
   ${mkCard("Market breadth","How many of the big names are actually moving with the index.",mkErr(["nq"])+bb,mkSrc("Nasdaq.com via Zapier",["nq"]))}`;};

/* ----- Money Flow ----- */
function mkTreemap(items,x,y,w,h){const out=[];const tot=items.reduce((a,b)=>a+b.v,0);if(!tot)return out;let rest=items.map(i=>({...i,a:i.v/tot*w*h}));
  const worst=(row,len)=>{const s=row.reduce((a,b)=>a+b.a,0),mx=Math.max(...row.map(r=>r.a)),mn=Math.min(...row.map(r=>r.a));return Math.max(len*len*mx/(s*s),s*s/(len*len*mn));};
  while(rest.length){const len=Math.min(w,h);let row=[rest[0]],i=1;while(i<rest.length&&worst([...row,rest[i]],len)<=worst(row,len)){row.push(rest[i]);i++;}
    const s=row.reduce((a,b)=>a+b.a,0);if(w>=h){const cw=s/h;let cy=y;row.forEach(r=>{const rh=r.a/cw;out.push({...r,x,y:cy,w:cw,h:rh});cy+=rh;});x+=cw;w-=cw;}
    else{const ch=s/w;let cx=x;row.forEach(r=>{const rw=r.a/ch;out.push({...r,x:cx,y,w:rw,h:ch});cx+=rw;});y+=ch;h-=ch;}rest=rest.slice(i);}
  return out;}
const mkHeat=p=>{if(!mkN(p))return "var(--sunk)";const k=Math.min(1,Math.abs(p)/3);return `color-mix(in srgb,${p>=0?"#13945F":"#D24B59"} ${Math.round(18+k*62)}%,var(--panel))`;};
MK_VIEW.flow=()=>{const nq=MK.d.nq;if(!nq)return mkErr(["nq"])+mkCard("Sector money flow","",mkLoading(),mkSrc("Nasdaq.com via Zapier",["nq"]));
  const sec=MK_SECT.map(([s,n])=>{const x=nq.rows[s];if(!x||!mkN(x.pct))return null;return {s,n,pct:x.pct,f:x.pct/100*x.v*x.p/1e6,dv:x.v*x.p/1e6};}).filter(Boolean).sort((a,b)=>b.f-a.f);
  const mx=Math.max(1,...sec.map(x=>Math.abs(x.f)));
  const bars=sec.map(x=>`<div class="mk-fl"><span class="mk-fln"><b>${x.s}</b><em>${mkE(x.n)}</em></span><div class="mk-flb"><i class="${x.f>=0?"pos":"neg"}" style="${x.f>=0?"left:50%":"right:50%"};width:${Math.abs(x.f)/mx*50}%"></i></div><span class="mk-flv ${mkCls(x.f)}">${x.f>=0?"+":MK_MINUS}${Math.abs(x.f).toLocaleString("en-US",{maximumFractionDigits:0})}M</span></div>`).join("");
  const def=["XLP","XLU","XLV","XLRE"],cyc=["XLK","SMH","XLY","XLC","XLF","XLI","XLE","XLB"],avg=a=>{const v=a.map(s=>(sec.find(x=>x.s===s)||{}).pct).filter(mkN);return v.length?v.reduce((p,q)=>p+q,0)/v.length:null;};
  const dA=avg(def),cA=avg(cyc),inn=sec.filter(x=>x.f>0).slice(0,2),out=sec.filter(x=>x.f<0).slice(-2).reverse();
  const rot=sec.length?`${inn.length?"Money is leaning into "+inn.map(x=>x.n.toLowerCase()).join(" and "):"No sector is drawing net buying"}${out.length?", and leaving "+out.map(x=>x.n.toLowerCase()).join(" and "):""}. ${dA!=null&&cA!=null?(dA-cA>.4?"Defensives are beating growth and cyclicals: a cautious, risk-off rotation.":cA-dA>.4?"Growth and cyclicals are beating defensives: a risk-on rotation.":"Defensives and cyclicals are moving together, so there's no clear rotation."):""}`:"";
  const mg=MK_MEGA.map(s=>{const x=nq.rows[s];return x&&mkN(x.pct)?{s,pct:x.pct,v:Math.max(1,x.v*x.p),p:x.p}:null;}).filter(Boolean).sort((a,b)=>b.v-a.v);
  const tm=mkTreemap(mg,0,0,100,100);
  const tmH=tm.length?`<div class="mk-tm" role="img" aria-label="Mega caps sized by dollar volume, coloured by % change">${tm.map(r=>`<div class="mk-tmc" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%;background:${mkHeat(r.pct)}"><b>${r.s}</b><span>${mkSgn(r.pct)}</span><em>${mkUSD(r.p,2)}</em></div>`).join("")}</div>`:mkEmpty("No mega-cap prices came back","Try Refresh in a minute.");
  return `${mkErr(["nq","sec5"])}<div class="mk-rot"><span class="eyebrow">Where money is rotating</span><p>${mkE(rot)}</p></div>
   ${mkCard("Sector money flow (US$ millions)","Proxy: % move × shares traded × price. Positive means heavy volume on an up day. It's an estimate of pressure, not actual fund flows.",`<div class="mk-flow">${bars}</div>`,mkSrc("Nasdaq.com via Zapier",["nq"],nq.asOf?"Last trade "+mkE(nq.asOf):""))}
   ${mkCard("Sector heat map","Today's % change for each sector ETF.",`<div class="mk-sht">${sec.slice().sort((a,b)=>b.pct-a.pct).map(x=>`<div style="background:${mkHeat(x.pct)}"><b>${x.s}</b><span>${mkE(x.n)}</span><em>${mkSgn(x.pct)}</em></div>`).join("")}</div>`,mkSrc("Nasdaq.com via Zapier",["nq"]))}
   ${mkCard("Sector relative performance, 5 days","Each sector ETF rebased to 0% five sessions ago; the dashed line is SPY.",mkSec5(),mkSrc("Yahoo Finance via Zapier",["sec5"],"Hourly closes"))}
   ${mkCard("Mega-cap heat map","Box size = dollar volume traded. Colour = % change against the previous close.",tmH,mkSrc("Nasdaq.com via Zapier",["nq"]))}`;};

/* ----- Option Pulse ----- */
function mkOptStats(o){const R=o.rows,px=o.px;let cO=0,pO=0,cV=0,pV=0;R.forEach(r=>{cO+=r[1];pO+=r[2];cV+=r[3];pV+=r[4];});
  const above=R.filter(r=>r[0]>=px),below=R.filter(r=>r[0]<=px);
  const cw=above.reduce((a,r)=>r[1]>(a?a[1]:-1)?r:a,null),pw=below.reduce((a,r)=>r[2]>(a?a[2]:-1)?r:a,null);
  let mp=null,best=Infinity;R.forEach(c=>{let pay=0;R.forEach(r=>{pay+=r[1]*Math.max(0,c[0]-r[0])+r[2]*Math.max(0,r[0]-c[0]);});if(pay<best){best=pay;mp=c[0];}});
  return {cO,pO,cV,pV,pcr:cO?pO/cO:null,pcrV:cV?pV/cV:null,cw:cw&&cw[1]?cw[0]:null,pw:pw&&pw[2]?pw[0]:null,mp};}
function mkBins(o,span=.08,maxRows=36){const lo=o.px*(1-span),hi=o.px*(1+span),R=o.rows.filter(r=>r[0]>=lo&&r[0]<=hi);if(!R.length)return [];
  const ks=[...new Set(R.map(r=>r[0]))],step0=ks.length>1?Math.min(...ks.slice(1).map((k,i)=>k-ks[i]).filter(d=>d>0)):1;
  const nice=[.5,1,2,2.5,5,10,20,25,50,100];let step=step0;for(const s of nice){if(s>=step0&&(hi-lo)/s<=maxRows){step=s;break;}}
  const m=new Map();R.forEach(r=>{const b=Math.floor(r[0]/step)*step;const e=m.get(b)||[b,0,0,0,0];for(let i=1;i<5;i++)e[i]+=r[i];m.set(b,e);});return {rows:[...m.values()].sort((a,b)=>b[0]-a[0]),step};}
function mkMirror(rows,step,px,ci,pi,lblC,lblP,diff){if(!rows.length)return "";const mx=Math.max(1,...rows.map(r=>Math.max(Math.abs(r[ci]),Math.abs(r[pi])))),H=16,W=mkVW(600),mid=W/2,cw=W/2-34;
  const y0=8,h=rows.length*H+y0*2;let pxY=null;rows.forEach((r,i)=>{if(px>=r[0]&&px<r[0]+step)pxY=y0+i*H+H/2;});
  return `<div class="mk-white mk-mir"><svg viewBox="0 0 ${W} ${h+22}" role="img" aria-label="${lblC} versus ${lblP} by strike">
   <text x="${mid-26}" y="12" text-anchor="end" class="mk-svl">${lblP}</text><text x="${mid+26}" y="12" class="mk-svl">${lblC}</text>
   <g transform="translate(0,16)">${rows.map((r,i)=>{const y=y0+i*H,pv=r[pi],cv=r[ci],pw=Math.abs(pv)/mx*cw,cwid=Math.abs(cv)/mx*cw;
     return `<rect x="${mid-24-pw}" y="${y+2}" width="${pw}" height="${H-4}" rx="2" fill="${diff&&pv<0?"#E9B3B9":"#D24B59"}"/><rect x="${mid+24}" y="${y+2}" width="${cwid}" height="${H-4}" rx="2" fill="${diff&&cv<0?"#A9D9C3":"#13945F"}"/>
      <text x="${mid}" y="${y+H/2+4}" text-anchor="middle" class="mk-svk">${r[0]%1?r[0].toFixed(1):r[0]}</text>`;}).join("")}
   ${pxY!=null?`<line x1="0" x2="${W}" y1="${pxY}" y2="${pxY}" stroke="#B8862F" stroke-dasharray="4 3"/><text x="${W-4}" y="${pxY-3}" text-anchor="end" class="mk-svp">price ${px.toFixed(2)}</text>`:""}</g></svg></div>`;}
const mkOptPick=()=>`<div class="mk-seg" role="group" aria-label="Options symbol">${[["QQQ","QQQ · Nasdaq-100"],["SPY","SPY · S&P 500"],["GLD","GLD · Gold"]].map(([s,l])=>`<button class="chip" data-mkopt="${s}" aria-pressed="${MK.optSym===s}">${l}</button>`).join("")}</div>`;
MK_VIEW.opt=()=>{const o=MK.d["opt_"+MK.optSym],k="opt_"+MK.optSym;
  const note=`<p class="tiny muted mk-note">Yahoo's options endpoint now refuses requests without a browser session ("Invalid Crumb"), so option open interest comes from Nasdaq's public option chain (OPRA composite). Open interest updates once a day, after the close.</p>`;
  if(!o)return mkOptPick()+mkErr([k])+mkCard("Open interest by strike","",mkLoading(),mkSrc("Nasdaq.com via Zapier",[k]))+note;
  const s=mkOptStats(o),B=mkBins(o),bias=s.pcr==null?"":s.pcr>1.2?"Puts dominate: traders are paying for protection, often a sign of caution (or of hedged longs).":s.pcr<.7?"Calls dominate: positioning leans bullish, which can also mean complacency.":"Calls and puts are fairly balanced.";
  const fut=MK.optSym==="QQQ"?"NQ":MK.optSym==="SPY"?"ES":"GC";
  return `${mkOptPick()}${mkErr([k])}
   <div class="mk-kpis">${[["Price",mkUSD(o.px,2)],["Put/call (open interest)",s.pcr!=null?s.pcr.toFixed(2):"–"],["Put/call (volume)",s.pcrV!=null?s.pcrV.toFixed(2):"–"],["Call wall",s.cw!=null?mkUSD(s.cw,s.cw%1?1:0):"–"],["Put wall",s.pw!=null?mkUSD(s.pw,s.pw%1?1:0):"–"],["Max pain",s.mp!=null?mkUSD(s.mp,s.mp%1?1:0):"–"]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
   ${mkCard(`Open interest by strike · ${mkE(o.sym)} · expires ${mkE(o.exp)}`,`Puts on the left, calls on the right, ±8% around the price${B.step?` (grouped in US$${B.step} steps)`:""}. ${bias}`,mkMirror(B.rows||[],B.step,o.px,1,2,"Calls","Puts"),mkSrc("Nasdaq.com option chain via Zapier",[k],"Prices as of "+mkE(o.asOf)))}
   <div class="mk-read card"><h3>How to read it</h3><ul class="small"><li><b>Call wall</b> (biggest call open interest above price) often acts as a ceiling: dealers who sold those calls tend to sell into rallies toward it.</li><li><b>Put wall</b> (biggest put open interest below price) often acts as a floor for the same reason.</li><li><b>Max pain</b> is the price where option buyers as a group lose the most at expiry. Price sometimes drifts toward it into expiry week.</li><li>${mkE(o.sym)} moves with ${fut} futures, so its walls map roughly onto ${fut} levels (see Liquidity Map).</li></ul></div>${note}`;};

/* ----- OI Flow ----- */
function mkCOTH(c){if(!c)return mkLoading();
  const rows=c.m.map(m=>{const w=m.w,l=w[0];if(!l)return "";const nets=w.slice(0,16).reverse().map(x=>x.net),mx=Math.max(1,...nets.map(Math.abs));
    const bars=`<svg class="mk-cotb" viewBox="0 0 ${nets.length*10} 28" aria-hidden="true"><line x1="0" x2="${nets.length*10}" y1="14" y2="14" stroke="currentColor" stroke-opacity=".25"/>${nets.map((v,i)=>`<rect x="${i*10+1}" y="${v>=0?14-v/mx*13:14}" width="8" height="${Math.max(1,Math.abs(v)/mx*13)}" fill="${v>=0?"#13945F":"#D24B59"}"><title>${mkE(w[nets.length-1-i]?w[nets.length-1-i].d:"")}: net ${v.toLocaleString("en-US")}</title></rect>`).join("")}</svg>`;
    return `<tr><td><b>${mkE(m.name)}</b><span>${mkE(m.grp)}</span></td><td class="${mkCls(l.net)}">${l.net>0?"Net long ":l.net<0?"Net short ":"Flat "}${Math.abs(l.net).toLocaleString("en-US")}</td><td class="${mkCls(l.dNet)}">${l.dNet>0?"+":l.dNet<0?MK_MINUS:""}${Math.abs(l.dNet).toLocaleString("en-US")}</td><td>${bars}</td></tr>`;}).join("");
  const d=c.m[0]&&c.m[0].w[0]?c.m[0].w[0].d:"";
  return `<div class="mk-hscroll"><table class="mk-cot" data-g="1"><thead><tr><th>Market · trader group</th><th>Net contracts</th><th>Week change</th><th>Net position, last 16 weeks</th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="tiny muted">Positions as of Tuesday ${mkE(d)}, published by the CFTC the following Friday (US time). Leveraged funds are hedge funds and CTAs; asset managers are pension and mutual funds; managed money is the speculative group in commodities.</p>`;}
MK_VIEW.oi=()=>{const k="opt_"+MK.optSym,o=MK.d[k],pv=MK.d["optprev_"+MK.optSym];let flow;
  if(!o)flow=mkLoading();
  else{const B=mkBins(o);let diffRows=null;
    if(pv&&pv.rows&&pv.asOf!==o.asOf&&pv.exp===o.exp){const pm=new Map(pv.rows.map(r=>[r[0],r]));const D={...o,rows:o.rows.map(r=>{const p=pm.get(r[0]);return [r[0],p?r[1]-p[1]:0,p?r[2]-p[2]:0,0,0];})};diffRows=mkBins(D);}
    const act=o.rows.filter(r=>Math.abs(r[0]/o.px-1)<.08).map(r=>({k:r[0],c:r[3]/Math.max(1,r[1]),p:r[4]/Math.max(1,r[2]),cv:r[3],pv:r[4]})).flatMap(x=>[{k:x.k,t:"Calls",r:x.c,v:x.cv},{k:x.k,t:"Puts",r:x.p,v:x.pv}]).filter(x=>x.v>=500).sort((a,b)=>b.r-a.r).slice(0,6);
    flow=(diffRows&&diffRows.rows.length?`<p class="small">Change in open interest since ${mkE(pv.asOf)}: bars to the right of centre mean contracts were <b>added</b>, pale bars mean contracts were <b>closed</b>.</p>${mkMirror(diffRows.rows,diffRows.step,o.px,1,2,"Call OI change","Put OI change",true)}`
      :`<div class="callout small">Open-interest change needs two trading days of data. Today's chain (as of ${mkE(o.asOf)}) is saved; the change view fills in after the next session's data loads.</div>`)+
     `<h4 class="mk-h4">Busiest strikes today (volume ÷ open interest)</h4>${act.length?`<div class="mk-act">${act.map(x=>`<div><b>${x.t==="Calls"?`<span class="up-t">Calls</span>`:`<span class="down-t">Puts</span>`} ${x.k}</b><span>${x.v.toLocaleString("en-US")} traded · ${x.r.toFixed(1)}× open interest</span></div>`).join("")}</div><p class="tiny muted">A ratio above 1× means more contracts traded today than were open, a sign of new positioning at that strike.</p>`:mkEmpty("No unusual strike activity","No strike near the price traded more than 500 contracts above its open interest.")}`;}
  return `${mkOptPick()}${mkErr([k,"cot"])}${mkCard(`Options flow · ${mkE(MK.optSym)}`,"Where positions are being added or closed. Open interest is published once a day.",flow,mkSrc("Nasdaq.com option chain via Zapier",[k],o?"Chain as of "+mkE(o.asOf):""))}
   ${mkCard("Futures positioning (CFTC Commitments of Traders)","Who is net long or short in the big US futures, and how that changed in the latest week.",mkCOTH(MK.d.cot),mkSrc("CFTC public reporting via Zapier",["cot"],"Weekly"))}`;};

/* ----- Stock Radar ----- */
const MK_RAD=[["Futures",["NQ=F","ES=F","YM=F","RTY=F","GC=F","SI=F","CL=F"]],["Indices",["^GSPC","^NDX"]],["Mega caps",MK_MEGA],["Sector ETFs",MK_SECT.map(x=>x[0])],["Crypto",["BTC-USD","ETH-USD","SOL-USD"]]];
function mkRadarScore(b){const c=b.map(x=>x[4]),h=b.map(x=>x[2]),l=b.map(x=>x[3]),v=b.map(x=>x[5]),last=c[c.length-1],s20=mkSMA(c,20),s50=mkSMA(c,50),s50p=c.length>=55?mkSMA(c.slice(0,-5),50):null,rsi=mkRSI(c);
  const tr=[];for(let i=1;i<b.length;i++)tr.push(Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1])));const atr=tr.length>=14?tr.slice(-14).reduce((a,x)=>a+x,0)/14:null,atrp=atr?atr/last*100:null;
  const vAvg=v.slice(-21,-1).filter(x=>x>0),vr=vAvg.length>=5&&v[v.length-1]>0?v[v.length-1]/(vAvg.reduce((a,x)=>a+x,0)/vAvg.length):null;
  const d50=s50?(last/s50-1)*100:null,cl=(x,a,b2)=>Math.max(0,Math.min(100,(x-a)/(b2-a)*100));
  let tScore=null;if(s20&&s50){tScore=50+(last>s20?15:-15)+(last>s50?15:-15)+(s50p?(s50>s50p?20:-20):0);tScore=Math.max(0,Math.min(100,tScore));}
  return {last,rsi,atrp,vr,d50,s20,s50,ax:[["Trend",tScore],["Momentum",rsi],["Volatility",atrp!=null?cl(atrp,0,5):null],["Volume",vr!=null?cl(vr,0,2):null],["Vs 50-day",d50!=null?cl(d50,-10,10):null]]};}
function mkSpider(ax){const N=ax.length,cx=150,cy=150,R=108,pt=(i,r)=>[cx+Math.sin(i/N*2*Math.PI)*r,cy-Math.cos(i/N*2*Math.PI)*r];
  const rings=[.25,.5,.75,1].map(f=>`<polygon points="${ax.map((_,i)=>pt(i,R*f).join(",")).join(" ")}" fill="none" stroke="#DDE2EA"/>`).join("");
  const poly=ax.map((a,i)=>pt(i,R*(mkN(a[1])?a[1]:0)/100).join(",")).join(" ");
  return `<div class="mk-white mk-spw"><svg viewBox="-84 -8 468 322" role="img" aria-label="Radar of ${ax.map(a=>a[0]+" "+(mkN(a[1])?Math.round(a[1]):"n/a")).join(", ")}">${rings}${ax.map((_,i)=>{const p=pt(i,R);return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#DDE2EA"/>`;}).join("")}
   <polygon points="${poly}" fill="rgba(59,120,196,.18)" stroke="#3B78C4" stroke-width="2"/>${ax.map((a,i)=>{const p=pt(i,R*(mkN(a[1])?a[1]:0)/100),q=pt(i,R+22);return `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#3B78C4"/><text x="${q[0]}" y="${q[1]+4}" text-anchor="${Math.abs(q[0]-cx)<8?"middle":q[0]>cx?"start":"end"}" class="mk-svl">${a[0]} ${mkN(a[1])?Math.round(a[1]):"–"}</text>`;}).join("")}</svg></div>`;}
function mkGauge(v,label){const a=Math.PI*(1-(mkN(v)?v:50)/100),x=100+Math.cos(a)*78,y=100-Math.sin(a)*78;
  return `<div class="mk-white mk-gauge"><svg viewBox="0 0 200 118" role="img" aria-label="${label}"><defs><linearGradient id="mkGg" x1="0" x2="1"><stop offset="0" stop-color="#D24B59"/><stop offset=".5" stop-color="#C9CED6"/><stop offset="1" stop-color="#13945F"/></linearGradient></defs>
   <path d="M22 100 A78 78 0 0 1 178 100" fill="none" stroke="url(#mkGg)" stroke-width="14" stroke-linecap="round"/><line x1="100" y1="100" x2="${x}" y2="${y}" stroke="#1D232B" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="6" fill="#1D232B"/></svg><b>${mkN(v)?Math.round(v)+" · ":""}${label}</b></div>`;}
MK_VIEW.radar=()=>{const s=MK.radarSym,k="rad_"+s,d=MK.d[k];
  const sel=`<label class="mk-sel">Symbol <select id="mkRadSel" class="input">${MK_RAD.map(([g,l])=>`<optgroup label="${g}">${l.map(x=>`<option value="${mkE(x)}"${x===s?" selected":""}>${mkE(mkShort(x))}${mkWL(x)?" · "+mkE(mkWL(x)[2]):""}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
  if(!d)return sel+mkErr([k])+mkCard("Radar","",mkLoading(),mkSrc("Yahoo Finance via Zapier",[k]));
  const r=mkRadarScore(d.b),tS=r.ax[0][1],comp=mkN(tS)&&mkN(r.rsi)?(tS+r.rsi)/2:tS??r.rsi;
  const lab=!mkN(comp)?"Not enough data":comp>=65?"Bullish trend":comp>=55?"Leaning bullish":comp>45?"Neutral":comp>35?"Leaning bearish":"Bearish trend";
  const txt=[`${mkShort(s)} is ${mkN(r.d50)?(r.d50>=0?"above":"below")+` its 50-day average by ${Math.abs(r.d50).toFixed(1)}%`:"too new for a 50-day average"}`,
    mkN(r.rsi)?`RSI(14) is ${r.rsi.toFixed(0)}${r.rsi>=70?", overbought, so chasing here is risky":r.rsi<=30?", oversold, so selling here is late":r.rsi>=55?", showing buyers in control":r.rsi<=45?", showing sellers in control":", neutral"}`:"",
    mkN(r.atrp)?`a typical day moves ${r.atrp.toFixed(1)}% (ATR), which is ${r.atrp>3?"wild: size down":r.atrp<1?"calm":"normal"} for it`:"",
    mkN(r.vr)?`and the last session traded ${r.vr.toFixed(1)}× its 20-day average volume${r.vr>1.5?", so big players were active":r.vr<.7?", so conviction was low":""}`:""].filter(Boolean).join("; ")+".";
  return `${sel}${mkErr([k])}<div class="mk-g2">${mkCard(`${mkE(mkShort(s))} radar`,"Each axis is scored 0 to 100 from the last 6 months of daily candles.",mkSpider(r.ax),"")}
   ${mkCard("Trend strength","Trend and momentum combined.",mkGauge(comp,lab)+`<p class="mk-sum">${mkE(txt)}</p><div class="mk-kpis sm">${[["Last",lmPx(r.last)],["20-day avg",lmPx(r.s20)],["50-day avg",lmPx(r.s50)],["ATR %",mkN(r.atrp)?r.atrp.toFixed(2)+"%":"–"]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>`,"")}</div>
   ${mkSrc("Yahoo Finance via Zapier",[k],"Daily candles · education, not a signal")}`;};

/* ----- Calm Zone ----- */
function mkCalmPts(){const d=MK.d.s1d;if(!d||!d.c)return [];return MK_SCR.filter(s=>s!=="^TNX").map(s=>{const c=d.c[s];if(!c||c.length<25)return null;const rv=mkRV(c),ch=(c[c.length-1]/c[c.length-6]-1)*100;return mkN(rv)&&mkN(ch)?{s,rv,ch}:null;}).filter(Boolean);}
MK_VIEW.calm=()=>{const P=mkCalmPts();if(!P.length)return mkErr(["s1d"])+mkCard("Calm Zone","",mkLoading(),mkSrc("Yahoo Finance via Zapier",["s1d"]));
  const W=mkVW(640),H=Math.round(Math.min(380,W*.8)),L=48,B=40,T=16,Rr=16,xs=P.map(p=>p.rv),ys=P.map(p=>p.ch),x0=0,x1=Math.max(10,Math.ceil(Math.max(...xs)/10)*10),ym=Math.max(2,Math.ceil(Math.max(...ys.map(Math.abs)))),
    X=v=>L+(v-x0)/(x1-x0)*(W-L-Rr),Y=v=>T+(ym-v)/(2*ym)*(H-T-B),med=[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
  const ticks=[];for(let v=0;v<=x1;v+=x1>60?20:10)ticks.push(v);
  const svg=`<div class="mk-white mk-scw"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Scatter of 20-day realised volatility against 5-day change">
   <rect x="${L}" y="${T}" width="${X(med)-L}" height="${H-T-B}" fill="rgba(19,148,95,.05)"/><text x="${L+6}" y="${T+14}" class="mk-svl">Calm</text><text x="${W-Rr-6}" y="${T+14}" text-anchor="end" class="mk-svl">Wild</text>
   ${ticks.map(v=>`<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H-B}" stroke="#EEF1F6"/><text x="${X(v)}" y="${H-B+16}" text-anchor="middle" class="mk-svk">${v}%</text>`).join("")}
   ${[-ym,-ym/2,0,ym/2,ym].map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v===0?"#C9CED6":"#EEF1F6"}"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" class="mk-svk">${v>0?"+":v<0?MK_MINUS:""}${Math.abs(v).toFixed(ym<4?1:0)}%</text>`).join("")}
   <text x="${(L+W-Rr)/2}" y="${H-6}" text-anchor="middle" class="mk-svl">20-day realised volatility (annualised)</text><text transform="translate(12 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle" class="mk-svl">5-day change</text>
   ${(()=>{const boxes=[];return P.map(p=>{const x=X(p.rv),y=Y(p.ch),lb=mkShort(p.s),bw=lb.length*6.4+4;let ly=null;for(const dy of [4,-8,16,-20,28]){const r=[x+8,y+dy-9,x+8+bw,y+dy+2];if(!boxes.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1])){boxes.push(r);ly=y+dy;break;}}
     return `<g><circle cx="${x}" cy="${y}" r="5.5" fill="${p.ch>=0?"#13945F":"#D24B59"}" fill-opacity=".85"><title>${lb}: ${p.rv.toFixed(0)}% vol, ${mkSgn(p.ch,1)}</title></circle>${ly!=null?`<text x="${x+8}" y="${ly}" class="mk-svk b">${lb}</text>`:""}</g>`;}).join("");})()}</svg></div><p class="tiny muted">Where dots crowd together some labels are hidden; tap or hover a dot for its name.</p>`;
  const calm=[...P].sort((a,b)=>a.rv-b.rv),q=P.length;
  return `${mkErr(["s1d"])}${mkCard("Calm Zone: volatility vs recent move","Left = calm (small daily swings), right = wild. Up = gained over 5 days, down = lost.",svg,mkSrc("Yahoo Finance via Zapier",["s1d"],"Daily closes, 6 months"))}
   <div class="mk-g2"><div class="card mk-card"><h3>Calmest</h3><ul class="mk-ul">${calm.slice(0,5).map(p=>`<li><b>${mkShort(p.s)}</b><span>${p.rv.toFixed(0)}% vol · <em class="${mkCls(p.ch)}">${mkSgn(p.ch,1)}</em></span></li>`).join("")}</ul></div>
   <div class="card mk-card"><h3>Wildest</h3><ul class="mk-ul">${calm.slice(-5).reverse().map(p=>`<li><b>${mkShort(p.s)}</b><span>${p.rv.toFixed(0)}% vol · <em class="${mkCls(p.ch)}">${mkSgn(p.ch,1)}</em></span></li>`).join("")}</ul></div></div>
   <p class="small muted">Why it matters: the same 1% risk needs a smaller position in a wild market (wider stops) than in a calm one. Calm markets that suddenly turn wild often mark the start of a bigger move. ${q} markets shown; the US 10-year yield is left out because it's a rate, not a price.</p>`;};

/* ----- Crypto & Gold ----- */
MK_VIEW.cx=()=>{const ok=MK.d.okx,d=MK.d.s1d;
  const coins=["BTC-USD","ETH-USD","SOL-USD"].map(mkTile).join("");
  const der=ok?["BTC","ETH"].map(c=>{const e=ok.c[c];if(!e)return `<div class="mk-dv">${mkEmpty(c+" futures data missing","OKX didn't return it this time.")}</div>`;const oi=e.oi||[],l=oi[oi.length-1],f=oi[0],ch=l&&f&&f[1]?(l[1]/f[1]-1)*100:null,fr=e.fr;
     return `<div class="mk-dv"><b>${c} perpetual (OKX)</b><div class="mk-kpis sm"><div><span>Open interest</span><b>${l?"US$"+mkBig(l[1]):"–"}</b></div><div><span>${oi.length?oi.length-1:7}-day OI change</span><b class="${mkCls(ch)}">${mkSgn(ch,1)}</b></div><div><span>Funding (8h)</span><b class="${mkCls(fr)}">${mkN(fr)?(fr*100).toFixed(4)+"%":"–"}</b></div><div><span>Funding, yearly rate</span><b>${mkN(fr)?(fr*3*365*100).toFixed(1)+"%":"–"}</b></div></div>${oi.length>1?`<span class="tiny muted">Open interest, last ${oi.length} days (US$)</span>`+mkSpark(oi.map(x=>x[1]),200,30):""}${e.fh&&e.fh.length>2?`<span class="tiny muted">Funding, last ${e.fh.length} settlements (green = longs pay)</span>`+mkBarsSvg(e.fh.map(x=>x[1])):""}
      <p class="tiny muted">${mkN(fr)?(fr>0.0003?"Longs are paying a lot to stay long: crowded, vulnerable to a flush lower.":fr>0?"Longs pay shorts a small fee: mildly bullish positioning.":fr<-0.0001?"Shorts are paying longs: bearish crowding, vulnerable to a squeeze higher.":"Funding is flat: positioning is balanced."):""} ${mkN(ch)?(ch>5?"Open interest is rising fast: new leverage is coming in.":ch<-5?"Open interest is falling: positions are being closed.":""):""}</p></div>`;}).join(""):mkLoading();
  let rel=mkLoading();if(d&&d.c){const S=["GC=F","DX-Y.NYB","^TNX"],C=S.map(s=>(d.c[s]||[]).slice(-63));if(C.every(c=>c.length>10)){
     const n=Math.min(...C.map(c=>c.length)),R=C.map(c=>c.slice(-n).map(v=>v/c[c.length-n]*100)),all=R.flat(),lo=Math.min(...all),hi=Math.max(...all),W=mkVW(600),H=220,col=["#B8862F","#3B78C4","#7A5CC4"];
     const corr=(a,b)=>{const ra=a.slice(1).map((v,i)=>v/a[i]-1),rb=b.slice(1).map((v,i)=>v/b[i]-1),k=Math.min(ra.length,rb.length,20),A=ra.slice(-k),Bv=rb.slice(-k),ma=A.reduce((p,q)=>p+q,0)/k,mb=Bv.reduce((p,q)=>p+q,0)/k;let sab=0,sa=0,sb=0;for(let i=0;i<k;i++){sab+=(A[i]-ma)*(Bv[i]-mb);sa+=(A[i]-ma)**2;sb+=(Bv[i]-mb)**2;}return sa&&sb?sab/Math.sqrt(sa*sb):null;};
     const cd=corr(C[0].slice(-n),C[1].slice(-n)),cy=corr(C[0].slice(-n),C[2].slice(-n));
     rel=`<div class="mk-white mk-relw"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gold, dollar index and 10-year yield rebased to 100">${[lo,(lo+hi)/2,hi].map(v=>{const y=10+(hi-v)/(hi-lo||1)*(H-30);return `<line x1="40" x2="${W}" y1="${y}" y2="${y}" stroke="#EEF1F6"/><text x="36" y="${y+4}" text-anchor="end" class="mk-svk">${v.toFixed(0)}</text>`;}).join("")}
      ${R.map((r,j)=>`<polyline fill="none" stroke="${col[j]}" stroke-width="2" points="${r.map((v,i)=>`${(40+i/(n-1)*(W-44)).toFixed(1)},${(10+(hi-v)/(hi-lo||1)*(H-30)).toFixed(1)}`).join(" ")}"/>`).join("")}</svg>
      <div class="mk-leg">${["Gold","Dollar index (DXY)","US 10Y yield"].map((l,j)=>`<span><i style="background:${col[j]}"></i>${l} ${mkSgn(R[j][n-1]-100,1)}</span>`).join("")}</div></div>
      <p class="small">Over the last 20 sessions gold's daily moves had a correlation of <b>${mkN(cd)?cd.toFixed(2):"–"}</b> with the dollar and <b>${mkN(cy)?cy.toFixed(2):"–"}</b> with the 10-year yield. ${mkN(cd)&&cd<-.3?"The usual inverse link with the dollar is holding.":mkN(cd)&&cd>.3?"Gold is rising and falling with the dollar, which is unusual and often points to safe-haven buying.":"The usual inverse link with the dollar is weak right now."} Normally a stronger dollar and higher real yields weigh on gold.</p>`;}}
  return `${mkErr(["q","okx","s1d"])}<div class="mk-tiles three">${coins}</div>${mkSrc("Yahoo Finance via Zapier",["q"])}
   ${mkCard("Crypto futures positioning","Perpetual swaps on OKX: how much leverage is open and who pays whom to hold it.",`<div class="mk-g2 tight">${der}</div>`,mkSrc("OKX public API via Zapier",["okx"],"Funding settles every 8 hours"))}
   ${mkCard("Gold vs dollar vs 10-year yield","Last 3 months, each rebased to 100 so you can compare direction.",rel,mkSrc("Yahoo Finance via Zapier",["s1d"]))}`;};

/* ----- Liquidity Map ----- */
function mkLevels(d,sym){const b=d.b.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]})),px=d.px,L=[];if(b.length<30)return {L,px};
  /* CME trading day starts 18:00 New York */
  const ny=t=>parts(new Date(t*1000),"America/New_York"),tday=t=>{const p=ny(t);let k=Date.UTC(p.y,p.m-1,p.d);if(p.h>=18)k+=864e5;return k;};
  const days=new Map();b.forEach(x=>{const k=tday(x.t);const e=days.get(k)||{h:-Infinity,l:Infinity,k};e.h=Math.max(e.h,x.h);e.l=Math.min(e.l,x.l);days.set(k,e);});
  const dk=[...days.keys()].sort((a,c)=>a-c),cur=dk[dk.length-1],prev=days.get(dk[dk.length-2]);
  if(prev){L.push({p:prev.h,k:"Previous day high",w:"Stops from shorts rest above it; a sweep above often runs those stops before deciding direction.",s:"h"});L.push({p:prev.l,k:"Previous day low",w:"Stops from longs rest below it; a break can accelerate selling.",s:"l"});}
  const wk=k=>{const d=new Date(k),dow=d.getUTCDay();return k-((dow+6)%7)*864e5;},curW=wk(cur),pw=dk.filter(k=>wk(k)<curW&&wk(k)>=curW-7*864e5).map(k=>days.get(k));
  if(pw.length){L.push({p:Math.max(...pw.map(x=>x.h)),k:"Previous week high",w:"A weekly extreme: big resting buy stops above it.",s:"h"});L.push({p:Math.min(...pw.map(x=>x.l)),k:"Previous week low",w:"A weekly extreme: big resting sell stops below it.",s:"l"});}
  /* sessions in New York time: Asia 18:00–02:00, London 02:00–08:00, New York 08:00–16:00, latest completed or current */
  const sess=[["Asia",18,26],["London",26,32],["New York",32,40]];sess.forEach(([n,a,z])=>{const sel=b.filter(x=>{const p=ny(x.t),hh=p.h<18?p.h+24:p.h;return hh>=a&&hh<z;});if(!sel.length)return;
    const lastDay=tday(sel[sel.length-1].t),s2=sel.filter(x=>tday(x.t)===lastDay);L.push({p:Math.max(...s2.map(x=>x.h)),k:n+" session high",w:`Highest price of the latest ${n} session. Intraday traders' stops sit just above.`,s:"h"});L.push({p:Math.min(...s2.map(x=>x.l)),k:n+" session low",w:`Lowest price of the latest ${n} session. Stops sit just below.`,s:"l"});});
  /* swing pivots (3 bars each side) and equal highs/lows */
  const piv=[];for(let i=3;i<b.length-3;i++){const w=b.slice(i-3,i+4);if(b[i].h===Math.max(...w.map(x=>x.h)))piv.push({p:b[i].h,s:"h",t:b[i].t});if(b[i].l===Math.min(...w.map(x=>x.l)))piv.push({p:b[i].l,s:"l",t:b[i].t});}
  const tol=px*.0008;["h","l"].forEach(sd=>{const P=piv.filter(x=>x.s===sd).slice(-40);const used=new Set();P.forEach((a,i)=>{if(used.has(i))return;const g=P.filter((x,j)=>j!==i&&!used.has(j)&&Math.abs(x.p-a.p)<=tol);if(g.length){used.add(i);P.forEach((x,j)=>{if(Math.abs(x.p-a.p)<=tol)used.add(j);});
    L.push({p:sd==="h"?Math.max(a.p,...g.map(x=>x.p)):Math.min(a.p,...g.map(x=>x.p)),k:sd==="h"?"Equal highs":"Equal lows",w:`${g.length+1} swing ${sd==="h"?"highs":"lows"} at almost the same price: an obvious pool of ${sd==="h"?"buy":"sell"} stops that price often reaches for.`,s:sd});}});
    const last=P.slice(-3);last.forEach(x=>L.push({p:x.p,k:sd==="h"?"Swing high":"Swing low",w:sd==="h"?"Recent swing high: breakout buyers and short stops sit above.":"Recent swing low: breakdown sellers and long stops sit below.",s:sd}));});
  /* round numbers */
  const step=sym==="GC=F"?50:sym==="NQ=F"?250:sym==="ES=F"?50:Math.pow(10,Math.floor(Math.log10(px))-1)*5;for(let k=-2;k<=2;k++){const r=(Math.round(px/step)+k)*step;L.push({p:r,k:"Round number",w:"Round numbers attract orders, take-profits and option strikes.",s:r>px?"h":"l"});}
  /* option walls mapped from the ETF (approximate) */
  const etf=sym==="GC=F"?"GLD":"QQQ",o=MK.d["opt_"+etf];if(o&&o.px){const st=mkOptStats(o),ratio=px/o.px;if(st.cw)L.push({p:st.cw*ratio,k:`Call wall (${etf} ${st.cw}, scaled)`,w:`Largest ${etf} call open interest, scaled to ${mkShort(sym)} by price ratio. Approximate: often caps rallies into expiry.`,s:"h",opt:1});if(st.pw)L.push({p:st.pw*ratio,k:`Put wall (${etf} ${st.pw}, scaled)`,w:`Largest ${etf} put open interest, scaled to ${mkShort(sym)}. Approximate: often supports dips.`,s:"l",opt:1});}
  /* dedupe within tolerance, keep the more important label */
  const rank=k=>/week/.test(k)?0:/day/.test(k)?1:/Equal/.test(k)?2:/wall/.test(k)?3:/session/.test(k)?4:/Swing/.test(k)?5:6;
  const out=[];L.filter(x=>mkN(x.p)&&Math.abs(x.p/px-1)<.06).sort((a,c)=>rank(a.k)-rank(c.k)).forEach(x=>{if(!out.some(y=>Math.abs(y.p-x.p)<=tol*1.5))out.push(x);});
  return {L:out.sort((a,c)=>c.p-a.p),px};}
const mkLiqPick=()=>`<div class="mk-seg" role="group" aria-label="Instrument">${[["NQ=F","NQ · Nasdaq-100 futures"],["GC=F","GC · Gold futures"]].map(([s,l])=>`<button class="chip" data-mkliq="${s}" aria-pressed="${MK.liqSym===s}">${l}</button>`).join("")}</div>`;
MK_VIEW.liq=()=>{const s=MK.liqSym,k="liq_"+s,d=MK.d[k];if(!d)return mkLiqPick()+mkErr([k])+mkCard("Liquidity map","",mkLoading(),mkSrc("Yahoo Finance via Zapier",[k]));
  const {L,px}=mkLevels(d,s),near=L.slice().sort((a,c)=>Math.abs(a.p-px)-Math.abs(c.p-px));
  const row=x=>{const dist=x.p-px;return `<li class="${x.s==="h"?"ab":"be"}${x.opt?" op":""}"><div class="mk-lvp"><b>${mkPx(s,x.p)}</b><span class="${dist>=0?"up-t":"down-t"}">${dist>=0?"+":MK_MINUS}${mkPx(s,Math.abs(dist))} (${mkSgn(dist/px*100)})</span></div><div class="mk-lvk"><b>${mkE(x.k)}</b><span>${mkE(x.w)}</span></div></li>`;};
  const ab=L.filter(x=>x.p>=px),be=L.filter(x=>x.p<px);
  return `${mkLiqPick()}${mkErr([k])}<div class="mk-liq"><div class="card mk-card"><div class="mk-ch"><div><h3>${mkE(mkShort(s))} · 1-hour candles</h3><p class="small muted">Dashed lines are the nearest levels from the ladder.</p></div></div><div class="mk-lc" id="mkLc" aria-label="${mkE(mkShort(s))} 1-hour candlestick chart"></div></div>
   <div class="card mk-card mk-lad"><h3>Level ladder</h3><p class="small muted">Price now <b>${mkPx(s,px)}</b>. Levels where stop orders likely rest: highs have buy stops above, lows have sell stops below.</p>
    <ol class="mk-lv">${ab.map(row).join("")}<li class="mk-now" aria-label="Current price"><span>Price ${mkPx(s,px)}</span></li>${be.map(row).join("")}</ol></div></div>
   ${mkSrc("Yahoo Finance via Zapier",[k],"1-hour candles, last month · sessions in New York time")}
   <p class="tiny muted">Sessions use New York time: Asia 6 pm–2 am, London 2–8 am, New York 8 am–4 pm (${(()=>{try{const t=zoned(parts(new Date(),"America/New_York").y,parts(new Date(),"America/New_York").m,parts(new Date(),"America/New_York").d,8,0,"America/New_York");return "New York 8 am is "+tLocal(t)+" Sydney today";}catch{return "";}})()}). Levels are computed, not predictions: price can slice straight through any of them.</p>`;};
MK_AFTER.liq=()=>{const s=MK.liqSym,d=MK.d["liq_"+s],host=$("#mkLc");if(!d||!host)return;if(!window.LightweightCharts){host.innerHTML=`<div class="callout bad small" style="margin:12px">The chart library didn't load, so the chart can't be drawn. The ladder is still computed from real candles.</div>`;return;}
  const ch=LightweightCharts.createChart(host,{autoSize:true,layout:{background:{type:"solid",color:"#FFFFFF"},textColor:"#5E6672",fontFamily:"IBM Plex Mono, monospace",fontSize:11},grid:{vertLines:{color:"#F1F3F7"},horzLines:{color:"#F1F3F7"}},rightPriceScale:{borderColor:"#E6EAF0"},timeScale:{borderColor:"#E6EAF0",timeVisible:true},crosshair:{mode:0},handleScroll:{vertTouchDrag:false}});
  MK.lc=ch;const se=ch.addCandlestickSeries({upColor:"#1E9E78",downColor:"#E0515F",borderVisible:false,wickUpColor:"#1E9E78",wickDownColor:"#E0515F"});
  const vis=d.b.slice(-160);se.setData(vis.map(x=>({time:x[0],open:x[1],high:x[2],low:x[3],close:x[4]})));const vHi=Math.max(...vis.map(x=>x[2])),vLo=Math.min(...vis.map(x=>x[3])),pad=(vHi-vLo)*.08;
  const {L,px}=mkLevels(d,s);L.filter(x=>x.p<=vHi+pad&&x.p>=vLo-pad).sort((a,c)=>Math.abs(a.p-px)-Math.abs(c.p-px)).slice(0,6).forEach(x=>se.createPriceLine({price:x.p,color:x.opt?"#7A5CC4":x.s==="h"?"#1E9E78":"#E0515F",lineWidth:1,lineStyle:2,axisLabelVisible:true,title:x.k.replace(/ \(.*\)/,"")}));
  try{ch.timeScale().fitContent();}catch{}};

/* ----- Screeners (RSI heat map) ----- */
MK_VIEW.scr=()=>{const a=MK.d.s15,b=MK.d.s1h,c=MK.d.s1d;if(!a&&!b&&!c)return mkErr(["s15","s1h","s1d"])+mkCard("RSI heat map","",mkLoading(),mkSrc("Yahoo Finance via Zapier",["s15","s1h","s1d"]));
  const cols=[["15m",a&&a.rsi],["1h",b&&b.rsi],["4h",b&&b.rsi4],["1d",c&&c.rsi]],val=(m,s)=>m&&mkN(m[s])?m[s]:null;
  let ob=0,os=0,allOB=0,allOS=0;MK_SCR.forEach(s=>{const v=cols.map(([,m])=>val(m,s)).filter(mkN);if(v.some(x=>x>=70))ob++;if(v.some(x=>x<=30))os++;if(v.length===4&&v.every(x=>x>=70))allOB++;if(v.length===4&&v.every(x=>x<=30))allOS++;});
  const cell=v=>{if(!mkN(v))return `<td class="na">–</td>`;const k=v>=70?Math.min(1,(v-70)/20):v<=30?Math.min(1,(30-v)/20):0,bg=v>=70?`color-mix(in srgb,#D24B59 ${Math.round(28+k*55)}%,var(--panel))`:v<=30?`color-mix(in srgb,#13945F ${Math.round(28+k*55)}%,var(--panel))`:v>=60?"color-mix(in srgb,#D24B59 9%,var(--panel))":v<=40?"color-mix(in srgb,#13945F 9%,var(--panel))":"var(--panel)";return `<td style="background:${bg}"><b>${v.toFixed(0)}</b></td>`;};
  const grid=`<div class="mk-hscroll"><table class="mk-rsi" data-g="1"><thead><tr><th>Symbol</th>${cols.map(([l])=>`<th>${l}</th>`).join("")}</tr></thead><tbody>${MK_SCR.map(s=>`<tr><th><b>${mkShort(s)}</b><span>${mkE((mkWL(s)||[,,s])[2])}</span></th>${cols.map(([,m])=>cell(val(m,s))).join("")}</tr>`).join("")}</tbody></table></div>`;
  return `${mkErr(["s15","s1h","s1d"])}<div class="mk-narr"><span class="mk-tone">RSI scan</span><p><b>${ob}</b> overbought on at least one timeframe, <b>${os}</b> oversold on at least one. ${allOB+allOS?`<b>${allOB+allOS}</b> agree on all four (${allOB} overbought, ${allOS} oversold).`:"None agree on all four timeframes."}</p></div>
   ${mkCard("RSI(14) heat map","Red: overbought (70 or more). Green: oversold (30 or less). Agreement across timeframes matters more than one hot cell.",grid,mkSrc("Yahoo Finance via Zapier",["s15","s1h","s1d"],"3 calls: 15m, 1h (4h built from it), 1d"))}
   <p class="small muted">Overbought doesn't mean "sell": strong trends stay overbought for weeks. Use RSI extremes as a warning not to chase, and wait for price structure (a lower high, a break of a swing low) to confirm a turn.</p>`;};

/* ---------- 4. ticker strip on every page ---------- */
const MK_TICK=["NQ=F","ES=F","GC=F","^VIX","DX-Y.NYB","BTC-USD","^TNX","CL=F"];
function mkTickHTML(){const has=MK_TICK.some(s=>mkQ(s));if(!has)return `<a class="mk-tk-empty" href="#intel">Market prices load when Today or Markets opens · Open Market Intelligence</a>`;
  const it=MK_TICK.map(s=>{const v=mkQ(s),p=v&&v.pct;return `<a class="mk-tki" href="#intel" title="${mkE((mkWL(s)||[,,s])[2])}"><b>${mkShort(s)}</b><span>${v?mkPx(s,v.price):"–"}</span><em class="${mkCls(p)}"><svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">${p>0?'<path d="M4 1l3.2 5H.8z" fill="currentColor"/>':p<0?'<path d="M4 7L.8 2h6.4z" fill="currentColor"/>':'<path d="M1 4h6" stroke="currentColor"/>'}</svg>${mkSgn(p)}</em></a>`;}).join("");
  return `<div class="mk-tkr"><div class="mk-tkg">${it}</div><div class="mk-tkg" aria-hidden="true">${it}</div></div><span class="mk-tkat">${LM.qAt?`<i class="mk-dot${zNow()-LM.qAt<=tdCadence().px*1.5?" on":""}"></i><span data-ago="${LM.qAt}">${mkAgo(LM.qAt)}</span>`:""}</span>`;}
function mkTickPaint(){let el=document.getElementById("mkTick");const tb=document.querySelector(".topbar");if(!tb)return;
  if(!el){el=document.createElement("nav");el.id="mkTick";el.className="mk-tick";el.setAttribute("aria-label","Market ticker: futures, dollar, yields and bitcoin");tb.after(el);}
  const sig=MK_TICK.map(s=>{const v=mkQ(s);return v?v.price+"|"+v.pct:"";}).join(",")+(LM.qAt||"");if(el.dataset.sig===sig)return;el.dataset.sig=sig;el.innerHTML=mkTickHTML();}
{const _ze=zEnsure;zEnsure=async function(){try{return await _ze.apply(this,arguments);}finally{try{mkTickPaint();if(route.page==="intel")mkPaintIf();}catch(e){}}};}
{const _r=render;render=function(){_r.apply(this,arguments);try{mkTickPaint();}catch(e){}if(!LM.qAt)zSnapLoad().then(ch=>{if(ch)mkTickPaint();}).catch(()=>{});};}
setInterval(()=>{try{mkTickPaint();}catch(e){}},60000);

/* ---------- 5. Today: hero carousel ---------- */
function mkStreak(){const tz="Australia/Sydney",day=d=>new Intl.DateTimeFormat("en-CA",{timeZone:tz}).format(d);const t=day(new Date());S.days=Array.isArray(S.days)?S.days:[];
  if(!S.days.includes(t)){S.days=[...S.days,t].slice(-90);try{save();}catch(e){}}
  let n=0,d=new Date();const set=new Set(S.days);if(!set.has(day(d)))d=new Date(d.getTime()-864e5);while(set.has(day(d))){n++;d=new Date(d.getTime()-864e5);}return n;}
function mkSessions(){const now=new Date(),ny=parts(now,"America/New_York");const rows=[["Asia (Tokyo)","Asia/Tokyo",9,0,15,0],["London","Europe/London",8,0,16,30],["New York stocks","America/New_York",9,30,16,0]];
  const fmtT=d=>tLocal(d);return rows.map(([n,tz,a,b,c,e])=>{const p=parts(now,tz);let s=zoned(p.y,p.m,p.d,a,b,tz),f=zoned(p.y,p.m,p.d,c,e,tz);if(now>f){s=new Date(s.getTime()+864e5);f=new Date(f.getTime()+864e5);}
    const open=now>=s&&now<f&&!["Sat","Sun"].includes(parts(now,tz).wd);return {n,open,s:fmtT(s),f:fmtT(f),d:dLocal(s)};});}
function mkCarousel(hero){const s=jStats(),pct=typeof syPct==="function"?syPct():0,st=mkStreak(),n=mkNarrative(),ss=mkSessions(),ev=(LM.news||[]).filter(x=>x.hi).slice(0,3);
  const pulseTiles=["NQ=F","ES=F","GC=F","^VIX","DX-Y.NYB","BTC-USD"].map(x=>{const v=mkQ(x);return `<div><span>${mkShort(x)}</span><b>${v?mkPx(x,v.price):"–"}</b><em class="${mkCls(v&&v.pct)}">${v?mkSgn(v.pct):""}</em></div>`;}).join("");
  const slides=[
   ["Continue learning",hero],
   ["Market Pulse",`<a class="hc-card hc-mk" href="#intel"><span class="eyebrow">Market Pulse${LM.qAt?" · "+zAgo(LM.qAt):""}</span><h2>${n?mkE(n.tone):"Markets"}</h2><p>${n?mkE(n.txt)+".":"Prices load through your Zapier connector when you open Today or Markets."}</p><div class="hc-q">${pulseTiles}</div><span class="btn gold hero-btn">Open Market Intelligence${ix("chev",16)}</span></a>`],
   ["Sessions",`<a class="hc-card" href="#markets"><span class="eyebrow">Today's sessions · Sydney time</span><h2>When the markets open</h2><div class="hc-ss">${ss.map(x=>`<div class="${x.open?"on":""}"><b>${x.n}</b><span>${x.open?"Open now · closes "+x.f:x.d+" "+x.s+" – "+x.f}</span></div>`).join("")}<div><b>CME futures (NQ, ES, GC)</b><span>Nearly 24 hours, Mon–Fri US time, with a 1-hour daily break</span></div></div>
     <div class="hc-ev"><span class="tiny muted">Key US events in the news</span>${ev.length?ev.map(x=>`<span><i class="zd-hi" aria-hidden="true"></i>${mkE(x.title)}</span>`).join(""):`<span class="small muted">No CPI, FOMC, payrolls or Powell headlines in the last day. Check the calendar before trading.</span>`}</div></a>`],
   ["Your progress",`<a class="hc-card" href="#path"><span class="eyebrow">Your progress</span><h2>${pct}% of the core course</h2><div class="hc-big"><div class="ring" style="--p:${pct}"><div>${pct}%</div></div><div><b>${st} day${st===1?"":"s"}</b><span>study streak (days you opened the Desk in a row)</span></div></div><span class="btn hero-btn">Open the learning path${ix("chev",16)}</span></a>`],
   ["Journal",`<a class="hc-card" href="#journal"><span class="eyebrow">Journal</span><h2>${s.n?s.n+" trade"+(s.n===1?"":"s")+" logged":"No trades logged yet"}</h2><div class="hc-k"><div><b>${s.n}</b><span>Trades</span></div><div><b>${s.n?fmt(s.win*100,0)+"%":"–"}</b><span>Win rate</span></div><div><b class="${s.tot>0?"up-t":s.tot<0?"down-t":""}">${sgn(s.tot)}R</b><span>Total</span></div></div><p>${s.n?"Review your last five trades: same setup, same rules?":"Log every paper trade, win or lose. Patterns show up after about 20."}</p><span class="btn hero-btn">Log a trade${ix("chev",16)}</span></a>`]];
  return `<section class="hc" aria-roledescription="carousel" aria-label="Today highlights" id="hc"><div class="hc-track" id="hcT" tabindex="0">${slides.map(([l,h],i)=>`<div class="hc-slide" role="group" aria-roledescription="slide" aria-label="${i+1} of ${slides.length}: ${l}">${h}</div>`).join("")}</div>
   <div class="hc-nav"><div class="hc-dots" role="tablist" aria-label="Choose slide">${slides.map(([l],i)=>`<button role="tab" aria-label="${l}" aria-selected="${i===0}" data-hc="${i}"></button>`).join("")}</div><button class="hc-pp" id="hcPP" aria-label="Pause slideshow"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/></svg></button></div></section>`;}
{const _h=VIEWS.home;VIEWS.home=function(){let h=_h.apply(this,arguments);try{const i=h.indexOf('<a class="hero"');if(i<0)return h;const e=h.indexOf("</a>",i)+4;
  /* the hero itself contains no nested <a>; it ends at its own closing tag */
  h=h.slice(0,i)+mkCarousel(h.slice(i,e))+h.slice(e);}catch(e){}return h.replace('<div class="tiles">','<div class="tiles mk-tiles-home">');};}
function mkCarInit(){const root=$("#hc"),T=$("#hcT");if(!root||!T)return;const dots=$$("#hc [data-hc]"),n=dots.length,rm=matchMedia("(prefers-reduced-motion: reduce)").matches;let i=0,paused=rm,hold=false,tm=null;
  const pp=$("#hcPP"),setPP=()=>{pp.setAttribute("aria-label",paused?"Play slideshow":"Pause slideshow");pp.innerHTML=paused?'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z" fill="currentColor"/></svg>':'<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/></svg>';};
  const go=(k,smooth=true)=>{i=(k+n)%n;T.scrollTo({left:T.clientWidth*i,behavior:smooth&&!rm?"smooth":"auto"});mark();};
  const mark=()=>dots.forEach((d,j)=>d.setAttribute("aria-selected",j===i));
  const tick=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!document.body.contains(T))return;if(!paused&&!hold&&!document.hidden)go(i+1);tick();},6000);};
  T.addEventListener("scroll",()=>{const k=Math.round(T.scrollLeft/Math.max(1,T.clientWidth));if(k!==i){i=k;mark();}},{passive:true});
  root.addEventListener("mouseenter",()=>hold=true);root.addEventListener("mouseleave",()=>hold=false);root.addEventListener("focusin",()=>hold=true);root.addEventListener("focusout",()=>hold=false);
  T.addEventListener("touchstart",()=>{hold=true;},{passive:true});T.addEventListener("touchend",()=>{setTimeout(()=>hold=false,4000);},{passive:true});
  dots.forEach(d=>d.onclick=()=>go(+d.dataset.hc));pp.onclick=()=>{paused=!paused;setPP();};
  T.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();go(i+1);}else if(e.key==="ArrowLeft"){e.preventDefault();go(i-1);}});
  setPP();tick();cleanup.push(()=>clearTimeout(tm));}
{const _ah=AFTER.home;AFTER.home=(...x)=>{const r=_ah&&_ah(...x);try{mkCarInit();}catch(e){}return r;};}
{const _hp=zHomePaint;zHomePaint=function(){_hp();try{const mk=document.querySelector(".hc-mk");if(mk){const n=mkNarrative();mk.querySelector("h2").textContent=n?n.tone:"Markets";mk.querySelector("p").textContent=n?n.txt+".":"";
  const q=mk.querySelector(".hc-q");if(q)q.innerHTML=["NQ=F","ES=F","GC=F","^VIX","DX-Y.NYB","BTC-USD"].map(x=>{const v=mkQ(x);return `<div><span>${mkShort(x)}</span><b>${v?mkPx(x,v.price):"–"}</b><em class="${mkCls(v&&v.pct)}">${v?mkSgn(v.pct):""}</em></div>`;}).join("");}}catch(e){}};}
/* Today's markets tile: no AUD/USD */
{const _m=homeMkHTML;homeMkHTML=function(){return _m().replace(/<div class="t-q"><span>EURUSD<\/span>[\s\S]*?<\/div>/,()=>{const v=mkQ("^VIX");return `<div class="t-q"><span>VIX</span><b class="${mkCls(v&&v.pct)}">${v?mkPx("^VIX",v.price):"–"}</b><em class="${mkCls(v&&v.pct)}">${v&&mkN(v.pct)?mkSgn(v.pct):""}</em></div>`;});};}

/* (USD-only text fixes for static content live in v7m_post.py) */

/* =====================================================================
   v7m round 2: auto-update on a cadence, more real-data charts
   ===================================================================== */
const MK_IXTF={"1m":["1m","1d"],"5m":["5m","5d"],"15m":["15m","5d"],"1h":["1h","1mo"],"1d":["1d","1y"]};
MK.ixSym="NQ=F";MK.ixTf="5m";MK.sig="";
const mkAgo=ts=>{if(!ts)return "never";if(window.TD_SNAP_AT)ts=Math.min(ts,window.TD_SNAP_AT);/* static copy: data is as old as its snapshot */const s=Math.max(0,zNow()-ts);return s<60?s+" s ago":s<3600?Math.floor(s/60)+" min ago":s<86400?Math.floor(s/3600)+" h ago":Math.floor(s/86400)+" days ago";};
const mkFreshK=keys=>keys.every(k=>{const at=k==="q"?LM.qAt:(MK.d[k]||{}).at;return at&&zNow()-at<=(k==="q"?tdCadence().px:mkTTL(k))*1.5;});
const mkSig=()=>JSON.stringify([mkTabKeys().map(k=>k==="q"?[LM.qAt,LM.err.quotes]:[(MK.d[k]||{}).at,MK.err[k]]),Z.state,MK.tab]);
function mkPaintIf(){if(route.page!=="intel")return;const s=mkSig();if(s===MK.sig)return;
  const key="ix_"+MK.ixSym+"_"+MK.ixTf,d=MK.d[key];
  if(MK.tab==="chart"&&MK.lc&&MK.lcKey===key&&d&&MK.lcSe){try{mkIxSet(d);const sr=$("#mkBody .mk-src");if(sr)sr.outerHTML=mkSrc("Yahoo Finance via Zapier",[key],mkIxNote());MK.sig=s;return;}catch(e){}}
  mkPaint();}
/* sector ETFs, 5 days of hourly closes (1 call) */
async function mkFetchSec5(force){const syms=[...MK_SECT.map(x=>x[0]),"SPY"];const r=await zGet(Y_SPARK,{symbols:syms.join(","),range:"5d",interval:"1h"},{ttl:mkTTL("sec5"),force});const S=mkSparkSeries(r.v),o={c:{},t:{}};
  Object.keys(S).forEach(s=>{o.c[s]=S[s].c.map(v=>+v.toPrecision(6));o.t[s]=S[s].t;});if(!Object.keys(o.c).length)throw {code:"bad_data"};return o;}
/* VIX term structure, daily closes (1 call) */
async function mkFetchVol(force){const r=await zGet(Y_SPARK,{symbols:"^VIX,^VIX9D,^VIX3M",range:"6mo",interval:"1d"},{ttl:mkTTL("vol"),force});const S=mkSparkSeries(r.v),o={c:{},t:{}};
  Object.keys(S).forEach(s=>{o.c[s]=S[s].c.slice(-130).map(v=>+v.toPrecision(6));o.t[s]=S[s].t.slice(-130);});if(!o.c["^VIX"])throw {msg:"Yahoo didn't return the VIX series this time."};return o;}
/* generic white line chart: series [{n,c,col,dash}] */
function mkLines(S,o={}){const W=mkVW(o.w||640),H=o.h||240,L=46,R=o.lbl?64:12,T=10,B=22;const all=S.flatMap(s=>s.c).filter(mkN);if(all.length<2)return mkEmpty("Not enough data","The source returned too few points to draw.");
  let lo=Math.min(...all),hi=Math.max(...all);if(o.zero){lo=Math.min(lo,0);hi=Math.max(hi,0);}const pad=(hi-lo)*.06||1;lo-=pad;hi+=pad;const n=Math.max(...S.map(s=>s.c.length));
  const X=i=>L+i/(n-1)*(W-L-R),Y=v=>T+(hi-v)/(hi-lo)*(H-T-B),f=o.fmt||(v=>v.toFixed(1));
  const grid=[0,.25,.5,.75,1].map(k=>{const v=lo+(hi-lo)*k;return `<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EEF1F6"/><text x="${L-5}" y="${Y(v)+3}" text-anchor="end" class="mk-svk">${f(v)}</text>`;}).join("");
  const z=o.zero?`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#C9CED6"/>`:"";
  const ends=[];const lines=S.map(s=>{const off=n-s.c.length;const pts=s.c.map((v,i)=>mkN(v)?`${X(i+off).toFixed(1)},${Y(v).toFixed(1)}`:null).filter(Boolean).join(" ");const lv=s.c[s.c.length-1];if(mkN(lv))ends.push({y:Y(lv),s});
    return `<polyline fill="none" stroke="${s.col}" stroke-width="${s.w||1.8}" ${s.dash?'stroke-dasharray="5 4"':""} points="${pts}"><title>${mkE(s.n)}</title></polyline>`;}).join("");
  let lbl="";if(o.lbl){ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<11)ends[i].y=ends[i-1].y+11;lbl=ends.map(e=>`<text x="${W-R+4}" y="${e.y+3}" class="mk-svk b" fill="${e.s.col}">${mkE(e.s.n)}</text>`).join("");}
  return `<div class="mk-white"><svg viewBox="0 0 ${W} ${H+Math.max(0,(ends.length?ends[ends.length-1].y:0)-H+10)}" role="img" aria-label="${mkE(o.label||"Line chart")}">${grid}${z}${lines}${lbl}${o.xl?`<text x="${L}" y="${H-4}" class="mk-svk">${mkE(o.xl[0])}</text><text x="${W-R}" y="${H-4}" text-anchor="end" class="mk-svk">${mkE(o.xl[1])}</text>`:""}</svg></div>`;}
function mkBarsSvg(v){const W=200,H=34,mx=Math.max(...v.map(Math.abs))||1,bw=W/v.length;return `<svg class="mk-fhb" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="currentColor" stroke-opacity=".25"/>${v.map((x,i)=>`<rect x="${i*bw+.5}" y="${x>=0?H/2-x/mx*(H/2-1):H/2}" width="${Math.max(1,bw-1)}" height="${Math.max(.5,Math.abs(x)/mx*(H/2-1))}" fill="${x>=0?"#13945F":"#D24B59"}"/>`).join("")}</svg>`;}
const MK_PAL=["#3B78C4","#B8862F","#13945F","#D24B59","#7A5CC4","#E08A2E","#2A9DAF","#8C6D4F","#C2508F","#5E8C31","#6B7480","#1D232B"];
const mkDay=t=>{try{return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York"}).format(new Date(t*1000));}catch{return "";}};
function mkSec5(){const d=MK.d.sec5;if(!d)return mkLoading();const syms=MK_SECT.map(x=>x[0]).filter(s=>d.c[s]&&d.c[s].length>3);
  const S=syms.map((s,i)=>({n:s,col:MK_PAL[i%MK_PAL.length],c:d.c[s].map(v=>(v/d.c[s][0]-1)*100)}));if(d.c.SPY)S.push({n:"SPY",col:"#1D232B",dash:1,w:2.2,c:d.c.SPY.map(v=>(v/d.c.SPY[0]-1)*100)});
  const end=S.map(s=>[s.n,s.c[s.c.length-1]]).sort((a,b)=>b[1]-a[1]),t0=(d.t[syms[0]]||[])[0];
  return mkLines(S,{zero:1,lbl:1,h:280,fmt:v=>(v>0?"+":"")+v.toFixed(1)+"%",label:"Sector ETFs, 5-day % change",xl:[t0?zSyd(t0)+" Syd":"5 days ago","now"]})+`<p class="small">Leader <b>${end[0][0]}</b> ${mkSgn(end[0][1])}, laggard <b>${end[end.length-1][0]}</b> ${mkSgn(end[end.length-1][1])} over five sessions.</p>`;}
/* ----- Live Chart ----- */
const mkIxNote=()=>MK.ixTf==="1d"?"Daily candles, 1 year":"Shaded: Asia, London and New York sessions";
const mkIxSel=()=>`<div class="mk-row"><label class="mk-sel">Symbol <select id="mkIxSel" class="input">${[...MK_RAD,["Rates & volatility",["^VIX","DX-Y.NYB","^TNX"]]].map(([g,l])=>`<optgroup label="${g}">${l.map(x=>`<option value="${mkE(x)}"${x===MK.ixSym?" selected":""}>${mkE(mkShort(x))}${mkWL(x)?" · "+mkE(mkWL(x)[2]):""}</option>`).join("")}</optgroup>`).join("")}</select></label>
  <div class="mk-seg" role="group" aria-label="Timeframe">${Object.keys(MK_IXTF).map(k=>`<button class="chip" data-mkix="${k}" aria-pressed="${k===MK.ixTf}">${k}</button>`).join("")}</div></div>`;
function mkSessOf(t){const p=parts(new Date(t*1000),"America/New_York"),h=p.h+p.mi/60;return h>=18||h<2?0:h<8?1:h<17?2:-1;}
function mkSessLegend(){try{const n=parts(new Date(),"America/New_York"),s=h=>tLocal(zoned(n.y,n.m,n.d,h,0,"America/New_York"));
  return `<div class="mk-leg2"><span><i class="s0"></i>Asia ${s(18)}–${s(2)}</span><span><i class="s1"></i>London ${s(2)}–${s(8)}</span><span><i class="s2"></i>New York ${s(8)}–${s(17)}</span><span class="muted">Sydney time (New York 6 pm, 2 am, 8 am, 5 pm)</span></div>`;}catch{return "";}}
MK_VIEW.chart=()=>{const k="ix_"+MK.ixSym+"_"+MK.ixTf,d=MK.d[k];
  return `${mkIxSel()}${mkErr([k])}<div class="card mk-card"><div class="mk-ch"><div><h3>${mkE(mkShort(MK.ixSym))} · ${MK.ixTf} candles</h3><p class="small muted">${d?`Last ${mkPx(MK.ixSym,d.px)} · ${d.b.length} candles`:""}</p></div></div>
   ${d?`<div class="mk-lc mk-ixc" id="mkIx" aria-label="${mkE(mkShort(MK.ixSym))} candlestick chart"></div>${MK.ixTf!=="1d"?mkSessLegend():""}`:mkLoading()}${mkSrc("Yahoo Finance via Zapier",[k],mkIxNote())}</div>`;};
function mkIxSet(d){const B=d.b.slice(-300);MK.lcSe.setData(B.map(x=>({time:x[0],open:x[1],high:x[2],low:x[3],close:x[4]})));
  if(MK.lcSs)MK.lcSs.setData(MK.ixTf==="1d"?[]:B.map(x=>{const s=mkSessOf(x[0]);return {time:x[0],value:1,color:["rgba(122,92,196,.10)","rgba(59,120,196,.10)","rgba(184,134,47,.13)"][s]||"rgba(0,0,0,0)"};}));
  if(MK.lcVo)MK.lcVo.setData(B.map(x=>({time:x[0],value:x[5]||0,color:x[4]>=x[1]?"rgba(30,158,120,.35)":"rgba(224,81,95,.35)"})));}
MK_AFTER.chart=()=>{const key="ix_"+MK.ixSym+"_"+MK.ixTf,d=MK.d[key],host=$("#mkIx");if(!d||!host)return;
  if(!window.LightweightCharts){host.innerHTML=`<div class="callout bad small" style="margin:12px">The chart library didn't load, so the chart can't be drawn.</div>`;return;}
  const ch=LightweightCharts.createChart(host,{autoSize:true,layout:{background:{type:"solid",color:"#FFFFFF"},textColor:"#5E6672",fontFamily:"IBM Plex Mono, monospace",fontSize:11},grid:{vertLines:{color:"#F1F3F7"},horzLines:{color:"#F1F3F7"}},rightPriceScale:{borderColor:"#E6EAF0"},timeScale:{borderColor:"#E6EAF0",timeVisible:MK.ixTf!=="1d"},crosshair:{mode:0},handleScroll:{vertTouchDrag:false}});
  MK.lc=ch;MK.lcKey=key;
  MK.lcSs=ch.addHistogramSeries({priceScaleId:"sess",priceLineVisible:false,lastValueVisible:false,base:0});ch.priceScale("sess").applyOptions({scaleMargins:{top:0,bottom:0},visible:false});
  MK.lcVo=ch.addHistogramSeries({priceScaleId:"vol",priceLineVisible:false,lastValueVisible:false,priceFormat:{type:"volume"}});ch.priceScale("vol").applyOptions({scaleMargins:{top:.82,bottom:0},visible:false});
  MK.lcSe=ch.addCandlestickSeries({upColor:"#1E9E78",downColor:"#E0515F",borderVisible:false,wickUpColor:"#1E9E78",wickDownColor:"#E0515F"});
  mkIxSet(d);try{ch.timeScale().fitContent();}catch{}};
{const _cs=mkChartStop;mkChartStop=function(){_cs();MK.lcSe=MK.lcSs=MK.lcVo=null;MK.lcKey=null;};}
/* ----- Volatility & correlation ----- */
function mkCorr(){const s1=MK.d.s1d,v=MK.d.vol;if(!s1||!s1.c)return null;const syms=["NQ=F","ES=F","GC=F","DX-Y.NYB","^TNX","BTC-USD","CL=F","^VIX"];
  const src=s=>s==="^VIX"?(v&&v.c&&v.t?[v.c[s],v.t[s]]:null):(s1.c[s]&&s1.t?[s1.c[s],s1.t[s]]:null);const M={};
  syms.forEach(s=>{const x=src(s);if(!x||!x[0]||!x[1])return;const m=new Map();x[1].forEach((t,i)=>m.set(mkDay(t),x[0][i]));M[s]=m;});const have=syms.filter(s=>M[s]);if(have.length<3)return null;
  let days=[...M[have[0]].keys()].filter(d=>have.every(s=>M[s].has(d))).sort().slice(-21);if(days.length<10)return null;
  const R={};have.forEach(s=>{const c=days.map(d=>M[s].get(d));R[s]=c.slice(1).map((x,i)=>x/c[i]-1);});
  const pc=(a,b)=>{const n=a.length,ma=a.reduce((p,q)=>p+q,0)/n,mb=b.reduce((p,q)=>p+q,0)/n;let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){ab+=(a[i]-ma)*(b[i]-mb);aa+=(a[i]-ma)**2;bb+=(b[i]-mb)**2;}return aa&&bb?ab/Math.sqrt(aa*bb):null;};
  return {have,n:days.length-1,from:days[0],to:days[days.length-1],m:have.map(a=>have.map(b=>a===b?1:pc(R[a],R[b])))};}
const mkCorrBg=v=>!mkN(v)?"var(--panel)":`color-mix(in srgb,${v>=0?"#3B78C4":"#E08A2E"} ${Math.round(Math.abs(v)*70)}%,var(--panel))`;
MK_VIEW.vol=()=>{const v=MK.d.vol,s1=MK.d.s1d;let term=mkLoading();
  if(v&&v.c){const L=s=>{const c=v.c[s];return c&&c.length?c[c.length-1]:null;},a=L("^VIX9D"),b=L("^VIX"),c=L("^VIX3M"),r=mkN(b)&&mkN(c)?b/c:null;
    const S=[["^VIX9D","VIX 9-day","#E08A2E"],["^VIX","VIX (30-day)","#D24B59"],["^VIX3M","VIX 3-month","#3B78C4"]].filter(x=>v.c[x[0]]).map(([s,n,col])=>({n,col,c:v.c[s].slice(-63)}));
    term=`<div class="mk-kpis">${[["VIX 9-day",a],["VIX 30-day",b],["VIX 3-month",c]].map(([l,x])=>`<div><span>${l}</span><b>${mkN(x)?x.toFixed(2):"–"}</b></div>`).join("")}<div><span>VIX ÷ VIX 3-month</span><b class="${r>1?"down-t":"up-t"}">${mkN(r)?r.toFixed(2):"–"}</b></div></div>
     <p class="small">${!mkN(r)?"The 3-month VIX didn't come back, so the term structure can't be read.":r>1?"Backwardation: near-term fear is above longer-term fear. That's typical of a stressed market where moves are big and fast; size down.":r>.9?"The curve is nearly flat: the market is pricing near-term risk about as high as the next three months. Stay alert.":"Contango: near-term volatility is priced below the 3-month level, the normal calm state."}</p>${mkLines(S,{h:220,lbl:0,label:"VIX term structure, 3 months",xl:["3 months ago","now"]})}<div class="mk-leg">${S.map(s=>`<span><i style="background:${s.col}"></i>${s.n}</span>`).join("")}</div>`;}
  const C=mkCorr();const corr=C?`<div class="mk-hscroll"><table class="mk-corr" data-g="1"><thead><tr><th></th>${C.have.map(s=>`<th>${mkShort(s)}</th>`).join("")}</tr></thead><tbody>${C.have.map((a,i)=>`<tr><th>${mkShort(a)}</th>${C.m[i].map((x,j)=>`<td style="background:${i===j?"var(--sunk)":mkCorrBg(x)}" title="${mkShort(a)} vs ${mkShort(C.have[j])}">${i===j?"":mkN(x)?x.toFixed(2):"–"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="tiny muted">${C.n} daily returns, ${mkE(C.from)} to ${mkE(C.to)} (days all markets traded). +1 = move together, −1 = move opposite. Blue positive, orange negative. Two highly correlated positions are really one bigger bet.</p>`:(s1?mkEmpty("Not enough shared days","Correlation needs at least 10 days when every market traded."):mkLoading());
  let tbl=mkLoading();if(s1&&s1.c){const rows=MK_SCR.map(s=>{const c=s1.c[s];if(!c||c.length<16)return null;const ch=c.slice(-15).slice(1).map((x,i)=>Math.abs(x/c.slice(-15)[i]-1)*100),am=ch.reduce((p,q)=>p+q,0)/ch.length,last=c[c.length-1];return {s,am,pts:am/100*last,rv:mkRV(c),last};}).filter(Boolean).sort((a,b)=>b.am-a.am);
    tbl=`<div class="mk-hscroll"><table class="mk-cot" data-g="1"><thead><tr><th>Market</th><th>Avg daily move</th><th>In price</th><th>20-day vol</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${mkShort(r.s)}</b><span>${mkE((mkWL(r.s)||[,,r.s])[2])}</span></td><td>${r.am.toFixed(2)}%</td><td>${mkPx(r.s,r.pts)}</td><td>${mkN(r.rv)?r.rv.toFixed(0)+"%":"–"}</td></tr>`).join("")}</tbody></table></div>
     <p class="tiny muted">Average absolute close-to-close move over the last 14 sessions: an ATR-style range from closing prices only (true ATR also uses highs and lows; Stock Radar shows it per symbol). Use it to set stops wider than normal noise.</p>`;}
  return `${mkErr(["vol","s1d"])}${mkCard("VIX term structure","Expected S&P 500 volatility over 9 days, 30 days and 3 months.",term,mkSrc("Yahoo Finance via Zapier",["vol"],"Daily closes"))}
   ${mkCard("Correlation matrix (20 days)","How the big markets have moved together recently.",corr,mkSrc("Yahoo Finance via Zapier",["s1d","vol"],"Daily closes"))}
   ${mkCard("Average daily move","Which markets are moving the most right now.",tbl,mkSrc("Yahoo Finance via Zapier",["s1d"]))}`;};
/* chart tab + vol tab events */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-mkix]");if(!b||route.page!=="intel")return;MK.ixTf=b.dataset.mkix;mkPaint();mkLoadTab("chart");});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="mkIxSel"){MK.ixSym=e.target.value;mkPaint();mkLoadTab("chart");}});
/* hub header: what the refresh cadence is and why */
const mkCadNote=()=>{const C=tdCadence(),m=x=>x>=3600?Math.round(x/3600)+" h":x>=60?Math.round(x/60)+" min":x+" s";
  return C.standalone?`${window.TD_SNAP_AT?"On this copy, market data is a snapshot taken every 30 minutes; the time it was taken shows at the bottom left.":`Auto-refresh while this tab is visible: prices every ${m(C.px)}, charts, sectors and options every ${m(C.bars)}, news every ${m(C.news)}, CFTC every ${m(C.cot)}.`}`
   :`Auto-refresh while this page is open: prices every ${m(C.px)}, following your Settings interval, because inside Claude each refresh uses one Zapier task. The deployed web version of the Desk refreshes every 30 s.`;};
{const _v=VIEWS.intel;VIEWS.intel=sub=>_v(sub).replace('<div id="mkTop"></div>',`<p class="mk-cad"><i class="mk-dot on"></i><span id="mkCad">${mkCadNote()}</span></p><div id="mkTop"></div>`);}
/* standalone build: v6d's price and news TTLs follow the cadence too (after v7s sets them from Settings) */
function mkApplyCad(){if(!(window.TD_STANDALONE===true))return;const C=tdCadence();try{ZQ_TTL=C.px;ZN_TTL=C.news;ZP_TTL=C.news;}catch(e){}}
setTimeout(mkApplyCad,0);document.addEventListener("td-prefs",()=>setTimeout(()=>{mkApplyCad();const n=$("#mkCad");if(n)n.textContent=mkCadNote();},0));
/* the loop: fetch whatever is stale for the visible page, repaint only when data changed */
let mkAutoBusy=false;
async function mkAutoTick(){if(document.hidden||mkAutoBusy)return;mkAutoBusy=true;const pg=route.page;
  try{if(await zSnapLoad().catch(()=>false)){mkTickPaint();if(pg==="home")zHomePaint();}
    if(zBlocking())return;
    if(pg==="home"){await zEnsure({quotes:1,news:1});zHomePaint();}
    else if(pg==="intel"){await Promise.allSettled([zEnsure({quotes:1}),mkLoadTab(MK.tab)]);}
    else if(pg==="news"){await zEnsure({news:1});AFTER.news.paint&&AFTER.news.paint();}
    else{await zEnsure({quotes:1});if(pg==="live"&&typeof zLivePaint==="function")zLivePaint();}}
  catch(e){}finally{mkAutoBusy=false;}}
setInterval(mkAutoTick,window.TD_STANDALONE===true?10000:20000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)mkAutoTick();});
/* "Updated 12 s ago" counters and live dots */
setInterval(()=>{if(document.hidden)return;$$("[data-ago]").forEach(el=>{const v=+el.dataset.ago;if(v)el.textContent=mkAgo(v);});},1000);
/* Today markets tile: live dot + counter */
{const _m=homeMkHTML;homeMkHTML=function(){return _m().replace(/<span class="t-fresh">[^<]*·/,()=>`<span class="t-fresh"><i class="mk-dot${LM.qAt&&zNow()-LM.qAt<=tdCadence().px*1.5?" on":""}"></i>Updated <span data-ago="${LM.qAt||0}">${mkAgo(LM.qAt)}</span> ·`);};}
