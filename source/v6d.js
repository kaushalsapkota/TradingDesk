"use strict";
/* =====================================================================
   v6 D — live data through the user's Zapier connector.
   Every fetch runs server-side in Zapier (Webhooks GET for JSON, RSS for news), so it works the same on phone
   and laptop and never opens a browser. Each call is one Zapier task, so nothing polls: data refreshes when a
   page opens and the shared snapshot is stale (prices 10 min, news and odds 30 min), or on Refresh.
   Snapshot: data/users/<id>/live (shared by every device of this user).
   ===================================================================== */
const ZAP="Zapier",ZT_GET="execute_zapier_write_action",ZT_RSS="execute_zapier_read_action";
const ZQ_TTL=600,ZN_TTL=1800,ZP_TTL=1800,Z_MIN_FORCE=30;
const Y_SPARK="https://query1.finance.yahoo.com/v8/finance/spark",Y_CHART="https://query1.finance.yahoo.com/v8/finance/chart/",PM_EVENTS="https://gamma-api.polymarket.com/markets";
const Z={failAt:{},mcp:undefined,mcpP:null,cache:new Map(),inflight:new Map(),state:null,code:null,busy:0,snapT:0,saveQ:Promise.resolve(),forceAt:{}};
const zChartUrl=sym=>Y_CHART+String(sym).replace(/\^/g,"%5E");
const zNow=()=>Math.floor(Date.now()/1000);
const zAgo=ts=>{if(!ts)return "never";if(window.TD_SNAP_AT)ts=Math.min(ts,window.TD_SNAP_AT);const s=zNow()-ts;return s<60?"just now":s<3600?Math.round(s/60)+" min ago":s<86400?Math.round(s/3600)+" h ago":Math.round(s/86400)+" days ago";};
const zSyd=ts=>ts?new Date(ts*1000).toLocaleString("en-AU",{timeZone:"Australia/Sydney",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}):"";
const zFresh=(at,src)=>at?`Updated ${zAgo(at)} · ${src}`:"";

/* ---------- the old browser transport is switched off for good ---------- */
brMcp=async()=>null;
brTab=async()=>{throw {code:"no_browser"};};
brGet=async()=>{throw {code:"no_browser"};};
brJSON=async()=>{throw {code:"no_browser"};};
lmTimer=()=>{};

/* ---------- transport ---------- */
function zMcp(){if(Z.mcp!==undefined)return Promise.resolve(Z.mcp);
  if(!Z.mcpP)Z.mcpP=(async()=>{try{Z.mcp=window.claude&&window.claude.use?(await window.claude.use("mcp"))||null:null;}catch{Z.mcp=null;}if(!Z.mcp)Z.state="off";return Z.mcp;})();return Z.mcpP;}
const Z_KIND={server_not_connected:"missing",server_not_found:"missing",selection_required:"choose",needs_reauth:"reauth",not_in_manifest:"denied",approval_required:"denied",consent_required:"denied",
  not_granted:"off",capability_disabled:"off",capability_removed:"off",no_mcp:"off",user_changed:"off",blocked_by_policy:"policy",
  server_unavailable:"busy",upstream_error:"busy",rate_limited:"busy",timeout:"busy",cancelled:"busy",tool_error:"source",bad_data:"source",bad_request:"source",transform_error:"source"};
const zKind=e=>Z_KIND[e&&e.code]||"busy";
const zBlocking=()=>["off","missing","choose","reauth","denied","policy"].includes(Z.state);
const Z_MSG={busy:"Zapier didn't answer just now. Try Refresh in a minute.",
  source:"The data source returned an error through Zapier (the site may be limiting requests, or your Zapier plan may be out of tasks).",
  off:"This view can't reach your connectors.",missing:"The Zapier connector isn't connected.",choose:"Choose which Zapier connector to use.",reauth:"Your Zapier sign-in has expired.",
  denied:"Zapier isn't allowed for this page yet.",policy:"Your organisation blocks this connector."};
const zMsg=e=>/task limit|out of tasks|billing period/i.test(String(e&&(e.message||e.text)||""))?"Your Zapier plan has used all its tasks for this billing period, so nothing new can load until it resets or the plan is raised. Saved data still shows.":Z_MSG[zKind(e)];
function zResults(r){let p=r&&r.payload;if(typeof p==="string"){try{p=JSON.parse(p);}catch{p=null;}}
  if(p==null||typeof p!=="object"){const t=((r&&r.content)||[]).map(c=>c&&typeof c.text==="string"?c.text:"").join("");try{p=JSON.parse(t);}catch{p=null;}}
  if(p&&!Array.isArray(p)&&typeof p.results==="string"){try{p.results=JSON.parse(p.results);}catch{}}
  if(p&&Array.isArray(p.results))return p.results;
  if(p&&p.result&&Array.isArray(p.result.results))return p.result.results;
  if(Array.isArray(p))return p;
  throw {code:"bad_data"};}
async function zCall(tool,input,ms=60000){const mcp=await zMcp();if(!mcp){Z.state="off";throw {code:"no_mcp"};}
  for(let a=0;a<2;a++){let sig;try{sig=AbortSignal.timeout?AbortSignal.timeout(ms):undefined;}catch{}
    try{Z.busy++;const r=await mcp.callTool(ZAP,tool,input,sig?{signal:sig}:undefined);const out=zResults(r);Z.state="ok";Z.code=null;return out;}
    catch(e){const err=e&&e.code?e:{code:"upstream_error"};
      if(a===0&&err.retryable){await new Promise(res=>setTimeout(res,Math.min(err.retryAfterMs||0,8000)+400+Math.random()*900));continue;}
      Z.code=err.code;const k=zKind(err);if(k!=="busy"&&k!=="source"||!Z.state||Z.state==="ok")Z.state=k;throw err;}
    finally{Z.busy--;}}}
/* JSON GET through Zapier Webhooks. Returns {v, at} (at = unix seconds when Zapier fetched it). */
async function zGet(url,data,o={}){const key=url+"|"+JSON.stringify(data||{}),ttl=(o.ttl??300),c=Z.cache.get(key);
  if(!o.force&&c&&zNow()-c.at<ttl)return c;if(Z.inflight.has(key))return Z.inflight.get(key);
  const p=(async()=>{const res=await zCall(ZT_GET,{selected_api:"WebHookCLIAPI",action:"get",params:{url,data:data||{}}});
    let v=res.length===1?res[0]:res;if(typeof v==="string"){try{v=JSON.parse(v);}catch{throw {code:"bad_data"};}}
    const e={v,at:zNow()};Z.cache.set(key,e);if(Z.cache.size>60)Z.cache.delete(Z.cache.keys().next().value);return e;})();
  Z.inflight.set(key,p);try{return await p;}finally{Z.inflight.delete(key);}}
/* Several RSS feeds in one Zapier call (max 10). Returns {v:items, at}. */
async function zRSS(urls,o={}){urls=urls.slice(0,10);const key="rss|"+urls.join("|"),ttl=(o.ttl??300),c=Z.cache.get(key);
  if(!o.force&&c&&zNow()-c.at<ttl)return c;if(Z.inflight.has(key))return Z.inflight.get(key);
  const p=(async()=>{const res=await zCall(ZT_RSS,{selected_api:"RSSCLIAPI",action:"multi_feed",params:{urls}});
    const v=res.length===1&&Array.isArray(res[0])?res[0]:res;const e={v,at:zNow()};Z.cache.set(key,e);return e;})();
  Z.inflight.set(key,p);try{return await p;}finally{Z.inflight.delete(key);}}

/* ---------- permissions / connect card ---------- */
async function zPerm(){let p=null;try{p=window.claude&&window.claude.use?await window.claude.use("permissions"):null;}catch{}
  if(!p){toast("Open this page's Permissions menu and turn Zapier on, then press Try again.");return;}
  let st="unavailable";try{st=await p.state("mcp:"+ZAP);}catch{}
  try{if(st==="prompt")await p.request(["mcp:"+ZAP]);else await p.manage();}catch{toast("Open this page's Permissions menu and turn Zapier on.");return;}
  zRetry();}
function zRetry(){Z.state=null;Z.code=null;Z.retryForce=true;render();}
const Z_CARD={off:["Live data isn't available in this view","Live prices, news and odds come from your Zapier connector, and this view can't reach connectors. Open the Desk on claude.ai or in the Claude app (phone or laptop) while signed in."],
  missing:["Connect Zapier to load live data","Add the Zapier connector in claude.ai Settings, Connectors, then press Try again. Prices, charts, news and odds are then fetched by Zapier on any device."],
  choose:["Choose your Zapier connector","You have more than one Zapier connector. Claude asks which one to use; if that prompt was closed, reload the page or pick one in Permissions."],
  reauth:["Reconnect Zapier","Your Zapier sign-in has expired. Reconnect it in claude.ai Settings, Connectors, then press Try again."],
  denied:["Allow Zapier for this page","Live prices, charts, news and Polymarket odds are fetched by your Zapier connector, on your phone and laptop alike. Allow it for this page to turn them on."],
  policy:["Zapier is blocked here","Your organisation's policy blocks the Zapier connector for this page, so live data can't load. Saved data still shows."]};
const Z_PLUG='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4"/></svg>';
function zCard(snapAt){const k=Z_CARD[Z.state]?Z.state:"denied",[t,b]=Z_CARD[k];
  return `<div class="card zc" role="status"><div class="zc-h"><span class="zc-ic">${Z_PLUG}</span><div><h3>${t}</h3><p class="small">${b}</p></div></div>
   <div class="zc-b">${k!=="off"&&k!=="policy"?`<button class="btn gold sm" data-zperm="1">${k==="denied"?"Allow Zapier":"Open permissions"}</button>`:""}<button class="btn sm" data-zretry="1">Try again</button></div>
   <p class="tiny muted">${snapAt?`Showing the last data saved ${zAgo(snapAt)} on one of your devices.`:"Nothing saved yet. Once data loads on any of your devices it's saved to your account, so phone and laptop both show it."}</p></div>`;}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-zperm],[data-zretry],[data-zrefresh]");if(!t)return;
  if(t.dataset.zperm)zPerm();else if(t.dataset.zretry)zRetry();else zRefresh(t);});

/* ---------- shared snapshot ---------- */
async function zDB(){if(!window.claude||!window.claude.use)return null;try{const db=await claude.use("db"),u=await claude.use("user");if(!db||!u)return null;const id=await u.id();return id?{db,id}:null;}catch{return null;}}
lmLoadSnap=async function(){const c=await zDB();if(!c)return null;try{const d=await c.db.doc("data/users/"+c.id+"/live").get();const s=d&&d.exists!==false?(d.data?d.data():d):null;
  if(!s)return null;const at=s.at||0;return {...s,qAt:s.qAt??(s.quotes&&Object.keys(s.quotes).length?at:0),nAt:s.nAt??(s.news&&s.news.length?at:0),pAt:s.pAt??(s.poly&&s.poly.length?at:0)};}catch{return null;}};
function zApplySnap(s){if(!s)return;let ch=false;
  if((s.qAt||0)>(LM.qAt||0)&&s.quotes){LM.quotes={...LM.quotes,...s.quotes};LM.qAt=s.qAt;LM.ok.quotes=s.qAt;ch=true;}
  if((s.nAt||0)>(LM.nAt||0)&&Array.isArray(s.news)){LM.news=s.news;LM.nAt=s.nAt;LM.ok.news=s.nAt;ch=true;}
  if((s.pAt||0)>(LM.pAt||0)&&Array.isArray(s.poly)){LM.poly=s.poly;LM.pAt=s.pAt;LM.ok.poly=s.pAt;ch=true;}
  Z.snapAt=Math.max(Z.snapAt||0,s.qAt||0,s.nAt||0,s.pAt||0);return ch;}
async function zSnapLoad(){if(Date.now()-Z.snapT<60000)return false;Z.snapT=Date.now();return zApplySnap(await lmLoadSnap());}
const zSlimNews=n=>({title:n.title,src:n.src,link:n.link,ts:n.ts,cat:n.cat,hi:!!n.hi});
lmSave=function(){Z.saveQ=Z.saveQ.then(async()=>{const c=await zDB();if(!c)return;const ref=c.db.doc("data/users/"+c.id+"/live");
  try{const cur=await lmLoadSnap();if(cur)zApplySnap(cur);
    await ref.set({v:2,src:"zapier",quotes:LM.quotes||{},qAt:LM.qAt||0,news:(LM.news||[]).slice(0,120).map(zSlimNews),nAt:LM.nAt||0,poly:(LM.poly||[]).slice(0,40),pAt:LM.pAt||0,at:zNow()});}catch{}}).catch(()=>{});return Z.saveQ;};

/* ---------- prices (one Yahoo spark call per 20 symbols) ---------- */
function zSparkRows(j){const out={};if(!j||typeof j!=="object")return out;
  const one=(s,r)=>{if(!s||!r||typeof r!=="object")return;const c0=Array.isArray(r.close)?r.close:[],t0=Array.isArray(r.timestamp)?r.timestamp:[],cl=[],ts=[];
    c0.forEach((v,k)=>{if(v!=null&&isFinite(v)){cl.push(+v);ts.push(t0[k]);}});
    const last=cl.length?cl[cl.length-1]:(r.fulldayPrice??r.regularMarketPrice??null);if(last==null||!isFinite(last))return;
    let prev=r.previousClose??r.chartPreviousClose??null;if(prev==null&&r.fulldayChange!=null)prev=last-r.fulldayChange;
    out[s]={price:+last,prev:prev!=null&&isFinite(prev)?+prev:null,ts:(ts.length?ts[ts.length-1]:null)||r.regularMarketTime||null,spark:cl.slice(-60)};};
  if(j.spark&&Array.isArray(j.spark.result)){j.spark.result.forEach(x=>{const rr=x&&x.response&&x.response[0];if(!rr)return;const q=rr.indicators&&rr.indicators.quote&&rr.indicators.quote[0];one(x.symbol,{...rr.meta,timestamp:rr.timestamp,close:q&&q.close});});return out;}
  Object.entries(j).forEach(([s,r])=>one((r&&r.symbol)||s,r));return out;}
lmQuotes=async function(force){const syms=WLALL.map(w=>w[0]),chunks=[];for(let i=0;i<syms.length;i+=20)chunks.push(syms.slice(i,i+20));
  let got=0,err=null,at=0;
  for(const c of chunks){try{const r=await zGet(Y_SPARK,{symbols:c.join(","),range:"1d",interval:"15m"},{ttl:ZQ_TTL,force});const rows=zSparkRows(r.v);at=Math.max(at,r.at);
      for(const s of c){const q=rows[s];if(!q)continue;LM.quotes[s]={price:q.price,prev:q.prev,chg:q.prev!=null?q.price-q.prev:null,pct:q.prev?(q.price/q.prev-1)*100:null,ts:q.ts,spark:q.spark,at:r.at};got++;}}
    catch(e){err=e;if(zBlocking())break;}}
  if(got){LM.qAt=at;LM.ok.quotes=at;LM.err.quotes=null;}else{Z.failAt.quotes=zNow();LM.err.quotes=err?zMsg(err):"No prices came back for the watchlist.";}
  lmPaintWL();lmPaintConn();return got;};
stateOf=function(q){if(!q||!q.ts)return "";return zNow()-q.ts<1200?"":"closed";};

/* ---------- chart candles (one Yahoo chart call per symbol + timeframe, cached 10 min) ---------- */
lmLoadChart=async function(keep,force){const tf=TFS.find(t=>t[0]===LM.tf),iv=tf[0]==="4h"?"1h":tf[0],want=LM.sym+LM.tf,meta=()=>$("#lmMeta");
  if(!(await zMcp())||zBlocking()){LM.bars=null;const m=meta();if(m)m.innerHTML=`<span>The chart draws from live candles, which need your Zapier connector (see above). Nothing is drawn rather than inventing prices.</span>`;lmPaintConn();return;}
  const m0=meta();if(m0&&!keep)m0.innerHTML=`<span>Loading ${lmEsc(LM.sym)} ${lmEsc(tf[1])} candles from Yahoo Finance via Zapier…</span>`;
  try{const r=await zGet(zChartUrl(LM.sym),{range:tf[2],interval:iv},{ttl:ZQ_TTL,force});if(want!==LM.sym+LM.tf)return;const j=r.v;
    const c=j&&j.chart&&j.chart.result&&j.chart.result[0];if(!c)throw {code:"bad_data"};
    const q=(c.indicators&&c.indicators.quote&&c.indicators.quote[0])||{},ts=c.timestamp||[];let bars=[];
    ts.forEach((t,i)=>{const o=q.open&&q.open[i],h=q.high&&q.high[i],l=q.low&&q.low[i],cl=q.close&&q.close[i];if([o,h,l,cl].every(v=>v!=null&&isFinite(v)))bars.push({time:t,open:o,high:h,low:l,close:cl,volume:q.volume?q.volume[i]||0:0});});
    if(bars.length>20){const rng=bars.map(b=>b.high-b.low).sort((x,y)=>x-y),med=rng[Math.floor(rng.length/2)]||0;if(med>0)bars=bars.filter((b,i)=>{const p=bars[i-1]||b;return (b.high-b.low)<=med*25&&Math.abs(b.open-p.close)<=med*40;});}
    if(tf[0]==="4h"){const out=[];bars.forEach(b=>{const t=b.time-b.time%14400,L=out[out.length-1];if(L&&L.time===t){L.high=Math.max(L.high,b.high);L.low=Math.min(L.low,b.low);L.close=b.close;L.volume+=b.volume;}else out.push({...b,time:t});});bars=out;}
    if(!bars.length)throw {code:"bad_data"};
    LM.bars=bars;LM.meta=c.meta||{};LM.chartAt=r.at;LM.ok.chart=r.at;LM.err.chart=null;lmDraw(keep);}
  catch(e){LM.err.chart=zMsg(e);const m=meta();if(m)m.innerHTML=`<span class="down-t">${LM.err.chart}</span><span>Nothing is drawn rather than inventing prices.</span>`;}
  lmPaintConn();lmDck();};
{const _draw=lmDraw;lmDraw=function(keep){_draw(keep);const m=$("#lmMeta"),b=LM.bars||[];if(!m||!b.length)return;const md=LM.meta||{};
  m.innerHTML=`<span>Source <b>Yahoo Finance via Zapier</b></span><span>Candles <b>${b.length}</b></span><span>Fetched <b>${zSyd(LM.chartAt)}</b> Syd (${zAgo(LM.chartAt)})</span><span>${/=F/.test(LM.sym)||md.instrumentType==="FUTURE"?"CME futures on Yahoo may be delayed by the exchange":"Exchange delays may apply"}</span>`;};}

/* ---------- news (Google News RSS, all categories in one call) ---------- */
const ZNEWS=[["Gold","gold price OR XAUUSD OR gold futures","US"],["Nasdaq & US stocks","Nasdaq OR \"S&P 500\" OR Wall Street stocks","US"],["Forex","forex OR \"US dollar\" OR EURUSD OR USDJPY OR \"dollar index\"","US"],
  ["Economy & Fed","Federal Reserve OR FOMC OR CPI OR payrolls OR Powell","US"],["Crypto","bitcoin OR ethereum OR crypto market","US"],["Bonds & yields","Treasury yields OR \"10-year yield\" OR bond market","US"]];
const zNewsUrl=([,q,g])=>`https://news.google.com/rss/search?q=${encodeURIComponent(q+" when:1d")}&hl=en-${g}&gl=${g}&ceid=${g}:en`;
const Z_HI=/\b(CPI|FOMC|NFP|non-?farm payrolls?|Powell|rates? decisions?)\b/i;
function zSrcOf(it){const s=it.raw&&it.raw.source;if(typeof s==="string")return s;if(s&&typeof s==="object")return s["#text"]||s._||s.text||s.value||s.title||"";return it.source||"";}
function zParseItems(items){const urls=ZNEWS.map(zNewsUrl),dec=u=>{try{return decodeURIComponent(String(u||"")).replace(/\+/g," ");}catch{return String(u||"");}};
  const catOf=fu=>{const i=urls.indexOf(fu);if(i>=0)return ZNEWS[i][0];const d=dec(fu);const k=ZNEWS.findIndex(c=>d.includes(c[1]));return k>=0?ZNEWS[k][0]:"Markets";};
  return (items||[]).filter(it=>it&&it.title).map(it=>{let title=String(it.title).trim(),src=String(zSrcOf(it)||"").trim();const m=title.match(/^(.*) - ([^-]{2,60})$/);
    if(m&&(!src||m[2].trim()===src)){title=m[1].trim();src=src||m[2].trim();}
    const t=Date.parse(it.pubDate||it.pub_date||it.isoDate||"");return {title,src:src||"Google News",link:it.link||it.url||"",ts:isFinite(t)?Math.floor(t/1000):null,cat:catOf(it.feed_url),hi:Z_HI.test(title)};});}
lmNews=async function(force){try{const r=await zRSS(ZNEWS.map(zNewsUrl),{ttl:ZN_TTL,force});const fresh=zParseItems(r.v);
    const seen=new Set();LM.news=fresh.filter(n=>{const k=n.title.toLowerCase().replace(/[^a-z0-9]+/g," ").slice(0,80);if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,250);
    LM.nAt=r.at;LM.ok.news=r.at;LM.err.news=null;return LM.news.length;}
  catch(e){LM.err.news=zMsg(e);Z.failAt.news=zNow();return 0;}};
const zDot='<i class="zd-hi" title="High impact: scheduled data or Fed news" aria-label="High impact"></i>';
newsHTML=function(list){return (list||[]).map(n=>`<a class="ni" href="${lmEsc((/^https?:\/\//i.test(String(n.link||""))?n.link:""))||"#news"}" target="_blank" rel="noopener"><b>${n.hi?zDot:""}${lmEsc(n.title)}</b><span>${lmEsc(n.src)}${n.ts?" · "+zAgo(n.ts)+" · "+zSyd(n.ts)+" Syd":""} · ${lmEsc(n.cat)}</span></a>`).join("")||`<p class="small muted">No headlines in this filter yet.</p>`;};

/* ---------- Polymarket (public Gamma API) ---------- */
lmPoly=async function(force){try{const r=await zGet(PM_EVENTS,{active:"true",closed:"false",order:"volume24hr",ascending:"false",limit:"30"},{ttl:ZP_TTL,force});let a=r.v;
    if(a&&!Array.isArray(a))a=Array.isArray(a.data)?a.data:Array.isArray(a.events)?a.events:a.title?[a]:[];if(a.length===1&&Array.isArray(a[0]))a=a[0];
    /* the markets feed is ~8KB per item (the events feed is ~400KB per event); reshape markets into the event shape below */
    a=a.map(m=>m&&m.question&&!m.markets?{title:(m.events&&m.events[0]&&m.events[0].title)||m.question,slug:(m.events&&m.events[0]&&m.events[0].slug)||m.slug,markets:[m],volume24hr:m.volume24hr,volume:m.volume,endDate:m.endDate}:m);
    const arr=v=>{if(Array.isArray(v))return v;try{return JSON.parse(v||"[]");}catch{return [];}};
    LM.poly=a.filter(e=>e&&e.title).map(e=>{const mks=(e.markets||[]).filter(m=>m&&m.closed!==true&&m.active!==false);
      let best=null;mks.forEach(m=>{const pr=arr(m.outcomePrices).map(Number),oc=arr(m.outcomes);if(!pr.length||!isFinite(pr[0]))return;if(!best||pr[0]>best.yes)best={m,yes:pr[0],out:oc[0]||"Yes"};});
      const mk=best?best.m:(e.markets||[])[0]||{};
      return {title:e.title,slug:e.slug,q:mks.length>1&&mk.groupItemTitle?`${e.title}: ${mk.groupItemTitle}`:(mk.question||e.title),yes:best?best.yes:null,out:best?best.out:"Yes",vol24:+e.volume24hr||0,vol:+e.volume||0,end:e.endDate,n:mks.length||(e.markets||[]).length};});
    LM.pAt=r.at;LM.ok.poly=r.at;LM.err.poly=null;return LM.poly.length;}
  catch(e){LM.err.poly=zMsg(e);Z.failAt.poly=zNow();return 0;}};
{const _ph=polyHTML;polyHTML=function(){return _ph().replace(/ markets in this event \(showing the first\)/g," outcomes (showing the most likely)");};}

/* ---------- orchestration ---------- */
async function zEnsure(want,force){await zSnapLoad();if(Z.retryForce){force=true;Z.retryForce=false;}
  const mcp=await zMcp();if(!mcp||(zBlocking()&&!force))return false;
  const now=zNow(),old=(k,at,ttl)=>force?now-(at||0)>Z_MIN_FORCE:now-(at||0)>ttl&&now-(Z.failAt[k]||0)>300,jobs=[];
  if(want.quotes&&old("quotes",LM.qAt,ZQ_TTL))jobs.push(()=>lmQuotes(force));
  if(want.news&&old("news",LM.nAt,ZN_TTL))jobs.push(()=>lmNews(force));
  if(want.poly&&old("poly",LM.pAt,ZP_TTL))jobs.push(()=>lmPoly(force));
  if(!jobs.length)return false;zBusyPaint(true);
  let got=0;try{if(Z.state!=="ok"){got+=(await jobs.shift()())||0;if(zBlocking())return true;}const rs=await Promise.allSettled(jobs.map(f=>f()));rs.forEach(r=>{if(r.status==="fulfilled")got+=r.value||0;});}finally{zBusyPaint(false);}
  if(got)lmSave();return true;}
function zBusyPaint(on){$$("[data-zrefresh]").forEach(b=>{b.disabled=on;b.classList.toggle("is-busy",on);b.lastChild.textContent=on?" Refreshing…":" Refresh";});lmPaintConn();}
const zRefreshBtn=()=>`<button class="btn sm" data-zrefresh="1"><i class=ix-refresh></i> Refresh</button>`;
async function zRefresh(btn){const pg=route.page;if(zBlocking()){zRetry();return;}
  if(pg==="live"){await zEnsure({quotes:1},true);await lmLoadChart(true,true);zLivePaint();}
  else if(pg==="news"){await zEnsure({news:1},true);AFTER.news.paint&&AFTER.news.paint();}
  else if(pg==="poly"){await zEnsure({poly:1},true);AFTER.poly.paint&&AFTER.poly.paint();}
  else{await zEnsure({quotes:1,news:1},true);zHomePaint();}}

/* ---------- Live markets page ---------- */
lmNoBrowser=snap=>zCard(snap&&snap.at);
lmPaintConn=function(){const c=$("#lmConn");if(!c)return;const busy=Z.busy>0,blk=zBlocking();
  c.className="lm-conn "+(busy?"":blk?"bad":Z.state==="ok"?"ok":"");c.lastChild.textContent=busy?"Fetching via Zapier…":blk?"Live data off":Z.state==="ok"?"Live via Zapier · Yahoo Finance":LM.qAt?"Saved snapshot":"Not loaded yet";
  const a=$("#lmAt");if(a)a.textContent=LM.qAt?zFresh(LM.qAt,"Yahoo Finance via Zapier"):"";};
lmDck=function(){const el=$("#lmDck");if(!el)return;const row=(n,k,at)=>`<div><span>${n}</span><span class="${LM.err[k]?"no":at?"ok":""}">${LM.err[k]?lmEsc(LM.err[k]):at?"OK · "+zAgo(at):"not loaded"}</span></div>`;
  el.innerHTML=row("Prices · Yahoo Finance","quotes",LM.qAt)+row("Chart candles · Yahoo Finance","chart",LM.chartAt)+row("News · Google News","news",LM.nAt)+row("Odds · Polymarket","poly",LM.pAt)+
   `<p class="tiny muted" style="margin:6px 0 0">Fetched server-side by your Zapier connector, so it works on phone and laptop and never opens a browser. Each fetch uses one Zapier task, so prices refresh when you open a page and they're more than 10 minutes old, or when you press Refresh. Yahoo's free data is unofficial and futures can be delayed by the exchange. If something fails it says so here rather than showing invented numbers.</p>`;};
{const _v=VIEWS.live;VIEWS.live=()=>_v()
  .replace("Prices and candles from Yahoo Finance, read live by your Claude desktop app's built-in browser. Every number shows its source and time. Nothing is simulated.","Prices and candles from Yahoo Finance, fetched by your Zapier connector on phone or laptop. Every number shows its source and time. Nothing is simulated.")
  .replace('<span class="small muted" id="lmAt"></span></div>',`<span class="zr"><span class="small muted" id="lmAt"></span>${zRefreshBtn()}</span></div>`)
  .replace('<button class="btn" id="lmRe">Refresh now</button>','');}
function zLivePaint(){lmPaintWL();lmPaintConn();lmDck();const m=$("#lmNewsMini");if(m)m.innerHTML=LM.news?newsHTML(LM.news.slice(0,8)):`<p class="small muted">${zBlocking()?"Headlines need your Zapier connector.":"Loading…"}</p>`;
  const top=$("#lmTop");if(top)top.innerHTML=zBlocking()?zCard(Z.snapAt):(LM.err.quotes&&!LM.qAt?`<div class="callout bad small">${lmEsc(LM.err.quotes)}</div>`:"");}
AFTER.live=async()=>{lmStop();cleanup.push(lmStop);
  /* drawing tools, full screen and the bigger chart (same as before) */
  let big=false;try{big=localStorage.getItem("lmbig")==="1";}catch{}const lm=document.querySelector(".lm");if(lm)lm.classList.toggle("big",big);
  const dr=$("#lmDraw");if(dr){const clr=dr.querySelector('[data-d="clear"]');[["zone","zone","Zone (rectangle)"],["chan","chan","Parallel channel"],["long","pos","Long/short position: click entry, then stop"]].forEach(([k,ic,t])=>{const b=document.createElement("button");b.dataset.d=k;b.title=t;b.setAttribute("aria-label",t);b.innerHTML="<i class=ix-"+ic+"></i>";b.setAttribute("aria-pressed","false");dr.insertBefore(b,clr);});
    dr.onclick=e=>{const b=e.target.closest("[data-d]");if(!b)return;if(b.dataset.d==="clear"){dSave([]);lmDraw(true);hint("Drawings cleared for "+LM.sym+".");return;}
      DRW.tool=b.dataset.d;DRW.a=null;DRW.pts=[];$$("#lmDraw [data-d]").forEach(x=>x.setAttribute("aria-pressed",x===b));
      hint({cursor:"",hline:"Click the chart to place a horizontal line.",trend:"Click the first point of the trend line.",fib:"Click the start of the swing (high or low).",measure:"Click the first point to measure.",zone:"Click one corner of the zone.",chan:"Click the first point of the channel's main line.",long:"Click your entry price."}[DRW.tool]);};}
  const fs=document.querySelector("[data-full]");if(fs)fs.onclick=()=>{const c=document.querySelector(".lm-chart");try{document.fullscreenElement?document.exitFullscreen():c.requestFullscreen();}catch{}};
  const bg=document.querySelector("[data-big]");if(bg)bg.onclick=()=>{const l=document.querySelector(".lm");const on=!l.classList.contains("big");l.classList.toggle("big",on);try{localStorage.setItem("lmbig",on?"1":"0");}catch{}};
  /* watchlist, timeframes, chart types */
  $("#lmWL").onclick=e=>{const b=e.target.closest("[data-s]");if(b){LM.sym=b.dataset.s;lmPaintWL();lmLoadChart(false);}};
  $$(".lm-tools [data-tf]").forEach(b=>b.onclick=()=>{LM.tf=b.dataset.tf;$$(".lm-tools [data-tf]").forEach(x=>x.setAttribute("aria-pressed",x===b));lmLoadChart(false);});
  $$(".lm-tools [data-ty]").forEach(b=>b.onclick=()=>{LM.type=b.dataset.ty;$$(".lm-tools [data-ty]").forEach(x=>x.setAttribute("aria-pressed",x===b));lmDraw(true);});
  const fit=$(".lm-tools [data-fit]");if(fit)fit.onclick=()=>LM.chart&&LM.chart.timeScale().fitContent();
  zLivePaint();await zEnsure({quotes:1});if(!$("#lmWL"))return;zLivePaint();
  await Promise.allSettled([lmLoadChart(false),zEnsure({news:1})]);if(!$("#lmWL"))return;zLivePaint();};

/* ---------- Live news page ---------- */
VIEWS.news=()=>`${head("Live news","Everything moving the markets","Headlines from Google News for gold, Nasdaq and US stocks, forex, the economy and the Fed, crypto, and bonds and yields. All six feeds are fetched together by your Zapier connector. Tap a headline to read it at its source.")}
  <div class="zn-bar"><div class="lm-tabs" id="nwF">${["All","High impact",...ZNEWS.map(x=>x[0])].map(c=>`<button class="chip" data-f="${lmEsc(c)}" aria-pressed="${c===(LM.newsF||"All")}">${c==="High impact"?zDot:""}${lmEsc(c)}</button>`).join("")}</div>
   <div class="zr"><input id="nwQ" class="input" placeholder="Search headlines…" aria-label="Search headlines">${zRefreshBtn()}</div></div>
  <div id="nwTop"></div>
  <div class="zn-grid"><div class="card"><div id="nwList"><p class="small muted">Loading headlines…</p></div></div>
  <div class="card stack"><h3 style="margin:0">How to use news</h3><ul class="small" style="margin:0;padding-left:1.1em;display:grid;gap:6px"><li>${zDot}<b>The coral dot</b> marks CPI, FOMC, NFP, Powell and rate decisions. These move NQ, ES, gold and the dollar most.</li><li>Check the <a href="#markets">economic calendar times</a>: most prop firms ban or restrict trading around tier-1 releases.</li><li>Trade the price reaction, not the headline.</li></ul><p class="tiny muted" id="nwSt" style="margin:0"></p></div></div>`;
AFTER.news=async()=>{lmStop();cleanup.push(lmStop);if(!["All","High impact",...ZNEWS.map(x=>x[0])].includes(LM.newsF))LM.newsF="All";
  const paint=()=>{const q=(($("#nwQ")||{}).value||"").toLowerCase(),f=LM.newsF;let l=LM.news||[];if(f==="High impact")l=l.filter(n=>n.hi);else if(f!=="All")l=l.filter(n=>n.cat===f);if(q)l=l.filter(n=>n.title.toLowerCase().includes(q));
    const el=$("#nwList");if(!el)return;el.innerHTML=LM.news?newsHTML(l.slice(0,150)):`<p class="small muted">${zBlocking()?"Headlines need your Zapier connector.":"Loading headlines…"}</p>`;
    const top=$("#nwTop");if(top)top.innerHTML=zBlocking()?zCard(LM.nAt):"";
    const st=$("#nwSt");if(st)st.textContent=[LM.err.news,LM.nAt?`${(LM.news||[]).length} headlines · ${zFresh(LM.nAt,"Google News via Zapier")}`:""].filter(Boolean).join(" ");};
  AFTER.news.paint=paint;cleanup.push(()=>{AFTER.news.paint=null;});
  $("#nwF").onclick=e=>{const b=e.target.closest("[data-f]");if(!b)return;LM.newsF=b.dataset.f;$$("#nwF [data-f]").forEach(x=>x.setAttribute("aria-pressed",x===b));paint();};$("#nwQ").oninput=paint;
  paint();await zEnsure({news:1});paint();};

/* ---------- Polymarket page ---------- */
VIEWS.poly=()=>`${head("Polymarket odds","What the crowd is betting on","The 30 busiest open Polymarket events by 24-hour volume, from Polymarket's public data via your Zapier connector. A price of 63% means traders pay 63 cents for a share that pays $1 if it happens. These are crowd-implied odds, not forecasts or advice.")}
  <div class="zn-bar"><div class="lm-tabs" id="pmF">${["All",...Object.keys(PMKW)].map(c=>`<button class="chip" data-f="${c}" aria-pressed="${(LM.polyF||"All")===c}">${c}</button>`).join("")}</div><div class="zr">${zRefreshBtn()}</div></div>
  <div id="pmTop"></div>
  <div class="zn-grid"><div class="card"><div id="pmList"><p class="small muted">Loading…</p></div></div>
  <div class="card stack"><h3 style="margin:0">Using odds as a trader</h3><ul class="small" style="margin:0;padding-left:1.1em;display:grid;gap:6px"><li>Odds on Fed decisions, recessions or tariffs show what's already "priced in". Surprises move markets; expected outcomes often don't.</li><li>Thin markets (low volume) can be wrong or moved by a few traders.</li><li>Polymarket may be restricted in your country. Viewing public prices here is read-only.</li></ul><p class="tiny muted" id="pmSt" style="margin:0"></p></div></div>`;
AFTER.poly=async()=>{lmStop();cleanup.push(lmStop);if(LM.polyF&&!PMKW[LM.polyF])LM.polyF=null;
  const paint=()=>{const el=$("#pmList");if(!el)return;el.innerHTML=LM.poly?polyHTML():`<p class="small muted">${zBlocking()?"Odds need your Zapier connector.":"Loading…"}</p>`;
    const top=$("#pmTop");if(top)top.innerHTML=zBlocking()?zCard(LM.pAt):"";
    const st=$("#pmSt");if(st)st.textContent=[LM.err.poly,LM.pAt?zFresh(LM.pAt,"Polymarket via Zapier")+" · sorted by 24h volume":""].filter(Boolean).join(" ");};
  AFTER.poly.paint=paint;cleanup.push(()=>{AFTER.poly.paint=null;});
  $("#pmF").onclick=e=>{const b=e.target.closest("[data-f]");if(!b)return;LM.polyF=b.dataset.f==="All"?null:b.dataset.f;$$("#pmF [data-f]").forEach(x=>x.setAttribute("aria-pressed",x===b));paint();};
  paint();await zEnsure({poly:1});paint();};
if(LM.polyF==="Markets")LM.polyF=null;

/* ---------- Today: markets tile + headlines from the same snapshot ---------- */
function zHomePaint(){const a=$("#tMk");if(a&&typeof homeMkHTML==="function")a.innerHTML=homeMkHTML();const b=$("#tNews");if(b&&typeof homeNewsHTML==="function")b.innerHTML=homeNewsHTML();}
{const _ah=AFTER.home;AFTER.home=(...x)=>{const r=_ah&&_ah(...x);(async()=>{if(await zSnapLoad())zHomePaint();await zEnsure({quotes:1,news:1});zHomePaint();})();return r;};}

/* ---------- other pages that mentioned the desktop app ---------- */
{const _m=VIEWS.markets;VIEWS.markets=sub=>_m(sub).replace(" in the Claude desktop app on your Mac.",". They load through your Zapier connector, on your phone or laptop.");}
{const _g=VIEWS.guide;if(_g)VIEWS.guide=sub=>_g(sub)
  .replace("<td><b>Mac app</b> (Pro Chart tab), or the TradingView links in World markets</td><td>Claude pages are blocked from price feeds; the Mac app connects directly</td>","<td><b>Live markets</b> here, or the TradingView links in World markets</td><td>Yahoo Finance data fetched by your Zapier connector, on phone or laptop</td>")
  .replace("<td>Mac app's <b>Network URL</b> on the same Wi-Fi</td><td>Your Mac does the fetching; your phone views it</td>","<td><b>Live markets</b> on your phone</td><td>Zapier fetches the data, so the phone refreshes by itself</td>");}
devCheckLive=async function(){const m=await zMcp();DEV.live=!!m&&!zBlocking();DEV.checked=true;devBadges();if(route.page==="home")devCardPaint();};
devCardHTML=function(){const k=DEV.kind,dv=S.devs||{},phone=k!=="desktop",live=DEV.live;
  const liveTxt=live?`<span class="ok">On</span>: this device fetches Yahoo Finance, Google News and Polymarket through your Zapier connector.`
    :live===false?`<span class="no">Off here.</span> Live data needs the Zapier connector allowed for this page. <a href="#live">Live markets</a> shows how.`:"Checking…";
  return `<div class="card stack devcard" id="devCard"><div class="row between"><h3 style="margin:0">This device</h3><span class="devb">${DEV_IC[k]}${esc(DEV.name)}</span></div>
   <div class="kv"><span>Using</span><b>${esc(DEV.name)}${DEV.os&&DEV.name!==DEV.os?" · "+esc(DEV.os):""} · ${phone?"touch layout":"full layout"}</b>
   <span>Live data</span><div>${liveTxt}</div>
   <span>Your progress</span><div id="devSync">${esc(($("#syncState")||{}).textContent||"")}</div>
   <span>Laptop</span><div>${dv.desktop?`Last opened ${devAgo(dv.desktop.t)} (${esc(dv.desktop.n)})`:"Not opened on a laptop yet"}</div>
   <span>Phone</span><div>${dv.phone?`Last opened ${devAgo(dv.phone.t)} (${esc(dv.phone.n)})`:"Not opened on a phone yet"}</div></div>
   <p class="tiny muted" style="margin:0">${phone?"Best here: video lessons, flashcards, the trainer, your journal and quick price checks. Live data and real examples load here too.":"Best here: live charts, real chart examples and drawing tools. Lessons, journal, notes and live snapshots sync to your phone."}</p></div>`;};

/* ---------- AI coach: Claude (sample) + Zapier-backed tools ---------- */
const Z_COACH_RULES="\n\nLIVE DATA: you DO have tools that fetch real, current data through the user's Zapier connector: get_quotes (latest watchlist prices), get_quote_and_candles (Yahoo Finance quote plus recent candles for one symbol), get_news (Google News headlines by category or search) and get_polymarket (crowd odds). When asked about current prices, levels, structure, indicators, volatility, news, events or odds, call the tools first instead of guessing, and never invent numbers. Cite the source and Sydney time for every number, like: gold futures 3,898.9 (Yahoo Finance via Zapier, 2 Nov 10:42 Sydney). Compute indicators only from returned candles. Describe structure and possible scenarios, each with a clear invalidation level (the price that would prove the idea wrong). Never tell the learner to buy or sell, never predict prices. Futures quotes on Yahoo can be delayed. Each tool call uses one task from the user's Zapier plan, so usually call one or two tools. If a tool fails, say plainly that live data isn't available right now and keep teaching without current numbers.";
{const _cr=coachRules;coachRules=function(){return _cr().replace("You have no live prices and cannot browse the internet; if asked for current prices, news or recent events, say so plainly and suggest their Market Terminal (live Twelve Data prices, news and economic calendar) or asking Claude directly in chat with web search.","You can't browse arbitrary websites or watch videos.");};}
const zToolErr=e=>new Error((e&&e.code?zMsg(e):"Live data isn't available right now.")+" No live numbers are available for this answer.");
const zQ=s=>{const q=LM.quotes[s],w=WLALL.find(x=>x[0]===s);return q?{symbol:s,name:w?w[2]:s,price:q.price,change_pct:q.pct!=null?+q.pct.toFixed(2):null,previous_close:q.prev,last_trade_sydney:q.ts?zSyd(q.ts):null}:null;};
async function liveToolsZ(){const mcp=await zMcp();if(!mcp||zBlocking())return [];
  return [{name:"get_quotes",description:"Latest prices for the Desk watchlist (indices ^GSPC ^NDX ^DJI ^VIX DX-Y.NYB, futures NQ=F MNQ=F ES=F YM=F GC=F MGC=F CL=F SI=F, big US stocks, EURUSD=X GBPUSD=X USDJPY=X, US 10Y yield ^TNX, BTC-USD ETH-USD SOL-USD). Returns price, % change vs previous close and the Sydney fetch time. Pass the symbols you need.",
      inputSchema:{type:"object",properties:{symbols:{type:"array",items:{type:"string"}}}},
      execute:async i=>{try{await zEnsure({quotes:1});}catch{}if(!LM.qAt)throw zToolErr({code:Z.code||"upstream_error"});
        const want=Array.isArray(i.symbols)&&i.symbols.length?i.symbols.map(String):["NQ=F","ES=F","GC=F","^VIX","DX-Y.NYB","^TNX","BTC-USD"];
        return {source:"Yahoo Finance via Zapier",fetched_sydney:zSyd(LM.qAt),quotes:want.map(zQ).filter(Boolean),not_in_watchlist:want.filter(s=>!LM.quotes[s])};}},
    {name:"get_quote_and_candles",description:"Yahoo Finance quote and recent candles for ONE symbol (e.g. NQ=F, MNQ=F, ES=F, GC=F, ^GSPC, AAPL, EURUSD=X, BTC-USD). interval: 5m, 15m, 1h or 1d. Returns meta (price, previous close, day range, last trade Sydney time) and up to 80 candles as [unix time, open, high, low, close].",
      inputSchema:{type:"object",properties:{symbol:{type:"string"},interval:{type:"string",enum:["5m","15m","1h","1d"]}},required:["symbol"]},
      execute:async i=>{const iv=["5m","15m","1h","1d"].includes(i.interval)?i.interval:"1h",rg={"5m":"5d","15m":"5d","1h":"1mo","1d":"1y"}[iv];let r;
        try{r=await zGet(zChartUrl(String(i.symbol||"").trim()),{range:rg,interval:iv},{ttl:ZQ_TTL});}catch(e){throw zToolErr(e);}
        const c=r.v&&r.v.chart&&r.v.chart.result&&r.v.chart.result[0];if(!c)throw new Error("Yahoo Finance has no data for "+i.symbol+". Check the symbol (futures end in =F, forex in =X).");
        const q=(c.indicators&&c.indicators.quote&&c.indicators.quote[0])||{},m=c.meta||{},rd=v=>+(+v).toPrecision(7);
        const rows=(c.timestamp||[]).map((t,k)=>[t,q.open&&q.open[k],q.high&&q.high[k],q.low&&q.low[k],q.close&&q.close[k]]).filter(x=>x.every(v=>v!=null&&isFinite(v))).slice(-80).map(x=>[x[0],...x.slice(1).map(rd)]);
        return {source:"Yahoo Finance via Zapier",fetched_sydney:zSyd(r.at),interval:iv,meta:{symbol:m.symbol,name:m.shortName||m.longName,price:m.regularMarketPrice,previousClose:m.previousClose??m.chartPreviousClose,dayHigh:m.regularMarketDayHigh,dayLow:m.regularMarketDayLow,lastTradeSydney:m.regularMarketTime?zSyd(m.regularMarketTime):null,exchange:m.fullExchangeName,timezone:m.exchangeTimezoneName},candles:rows};}},
    {name:"get_news",description:"Recent Google News headlines (title, source, Sydney time, high_impact flag for CPI/FOMC/NFP/Powell/rate decisions). Give a category (Gold, Nasdaq & US stocks, Forex, Economy & Fed, Crypto, Bonds & yields) or a free search query such as 'Nvidia earnings'.",
      inputSchema:{type:"object",properties:{category:{type:"string",enum:ZNEWS.map(x=>x[0])},query:{type:"string"}}},
      execute:async i=>{let list,at;const fmt=l=>l.slice(0,12).map(n=>({title:n.title,source:n.src,time_sydney:n.ts?zSyd(n.ts):null,high_impact:!!n.hi}));
        if(i.query&&String(i.query).trim()){let r;try{r=await zRSS([`https://news.google.com/rss/search?q=${encodeURIComponent(String(i.query).trim()+" when:2d")}&hl=en-US&gl=US&ceid=US:en`],{ttl:ZN_TTL});}catch(e){throw zToolErr(e);}
          list=zParseItems(r.v).sort((a,b)=>(b.ts||0)-(a.ts||0));at=r.at;}
        else{try{await zEnsure({news:1});}catch{}if(!LM.news)throw zToolErr({code:Z.code||"upstream_error"});list=i.category?LM.news.filter(n=>n.cat===i.category):LM.news;at=LM.nAt;}
        return {source:"Google News via Zapier",fetched_sydney:zSyd(at),headlines:fmt(list)};}},
    {name:"get_polymarket",description:"Busiest open Polymarket events by 24h volume, with the most likely outcome's price (0-1 = crowd-implied probability). Optional filter word such as 'Fed', 'bitcoin' or 'recession'.",
      inputSchema:{type:"object",properties:{filter:{type:"string"}}},
      execute:async i=>{try{await zEnsure({poly:1});}catch{}if(!LM.poly)throw zToolErr({code:Z.code||"upstream_error"});const f=String(i.filter||"").toLowerCase();
        return {source:"Polymarket via Zapier",fetched_sydney:zSyd(LM.pAt),events:LM.poly.filter(p=>!f||(p.title+" "+p.q).toLowerCase().includes(f)).slice(0,15).map(p=>({question:p.q,outcome:p.out,price:p.yes,volume24h_usd:Math.round(p.vol24||0),ends:p.end}))};}}];}
liveTools=liveToolsZ;
{const _vc=VIEWS.coach;VIEWS.coach=sub=>_vc(sub).replace("<p class=\"tiny faint\">Education only",`<p class="tiny faint" id="coachLive"></p><p class="tiny faint">Education only`);}
AFTER.coach=()=>{
  const box=$("#msgs");
  const paint=()=>{box.innerHTML=chat.length?chat.map(m=>`<div class="msg ${m.role==="user"?"me":"ai"}">${m.role==="user"?esc(m.content):md(m.content)}</div>`).join(""):`<div class="msg ai"><p>Hi${S.settings.name?" "+esc(S.settings.name):""}! I'm your trading coach. Ask me anything about candles, price action, risk, funded accounts or tax, or ask what gold or the Nasdaq is doing right now.</p></div>`;box.scrollTop=box.scrollHeight;};
  paint();
  (async()=>{const el=$("#coachLive");if(!el)return;const m=await zMcp();if(!$("#coachLive"))return;el.textContent=m&&!zBlocking()?"Live data on: the coach can look up current prices, candles, news and Polymarket odds through your Zapier connector (one Zapier task per lookup).":"Live data off: the coach answers from general knowledge until the Zapier connector is allowed for this page.";})();
  async function send(text){text=(text||"").trim();if(!text||chatCtl)return;
    const sample=window.claude&&window.claude.use?await window.claude.use("sample"):null;
    chat.push({role:"user",content:text});chat.push({role:"assistant",content:"Thinking…"});paint();$("#ask").value="";
    if(!sample){chat[chat.length-1].content="The coach needs to run inside Claude while you're signed in. Open this page on claude.ai or in the Claude app.";paint();return;}
    chatCtl=new AbortController();$("#stop").hidden=false;$("#send").disabled=true;
    let LT=[];try{LT=await liveToolsZ();}catch{}
    const withTools=LT.map(t=>({...t,execute:async(i,ctx)=>{const last=chat[chat.length-1];if(last&&last.content==="Thinking…"){last.content="Checking live data…";const l=box.lastElementChild;if(l)l.innerHTML=md(last.content);}return t.execute(i||{},ctx);}}));
    const turns=[{role:"user",content:coachRules()+(LT.length?Z_COACH_RULES:"\n\nYou have no live data in this session; if asked for current prices or news, say so plainly and suggest allowing the Zapier connector for this page.")+"\n\nReply 'Ready.' to confirm."},{role:"assistant",content:"Ready."},...chat.slice(0,-1).slice(-15)];
    const run=tools=>sample(turns,{signal:chatCtl.signal,...(tools.length?{tools}:{cache:false}),onText:({text})=>{chat[chat.length-1].content=text;const last=box.lastElementChild;if(last)last.innerHTML=md(text);box.scrollTop=box.scrollHeight;}});
    try{let r;try{r=await run(withTools);}catch(e){if(e&&e.code==="tools_unavailable"&&withTools.length)r=await run([]);else throw e;}
      chat[chat.length-1].content=r.text+(r.truncated?"\n\n(Cut short. Ask me to continue.)":"");}
    catch(e){const map={not_granted:"You declined access, so the coach can't answer. Reload the page to be asked again.",rate_limited:"Too many questions at once. Wait a moment and try again.",cancelled:"Stopped."};
      chat[chat.length-1].content=(e&&e.text?e.text+"\n\n":"")+(map[e&&e.code]||"The coach couldn't answer just now. Try again in a moment.");}
    chatCtl=null;$("#stop").hidden=true;$("#send").disabled=false;paint();}
  $("#send").onclick=()=>send($("#ask").value);$("#ask").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send($("#ask").value);}};
  $("#stop").onclick=()=>chatCtl&&chatCtl.abort();$("#sugg").onclick=e=>{const b=e.target.closest(".chip");if(b)send(b.textContent);};
  if(VIEWS.coach.pending){const p=VIEWS.coach.pending;VIEWS.coach.pending=null;send(p);}
  cleanup.push(()=>{chatCtl&&chatCtl.abort();});};
