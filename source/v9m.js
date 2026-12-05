/* =====================================================================
   v9 M: Market Intelligence > Macro & Calendar
   Free sources only, no keys and no daily limits:
   - central bank press releases straight from the Federal Reserve, the RBA and the ECB (RSS)
   - the economic calendar widget from TradingView (website only: Claude's artifact viewer blocks widgets)
   - live Bitcoin and Ether trades from Coinbase's public feed (website only, same reason; Binance blocks US visitors)
   Every item shows its source and Sydney time; nothing is invented.
   ===================================================================== */
const V9M_FEEDS=[["Federal Reserve","https://www.federalreserve.gov/feeds/press_all.xml"],["Reserve Bank of Australia","https://www.rba.gov.au/rss/rss-cb-media-releases.xml"],["European Central Bank","https://www.ecb.europa.eu/rss/press.html"]];
const V9M={news:null,at:0,err:"",busy:false,bank:"all",tick:{},ws:null,wsState:"off",paintT:0};
const v9mWeb=()=>!!window.TD_STANDALONE;
MK_TABS.splice(1,0,["macro","Macro & Calendar"]);
MK_NEED.macro=[];
const v9mBank=u=>{const f=V9M_FEEDS.find(x=>u&&String(u).indexOf(new URL(x[1]).hostname)>=0);return f?f[0]:"Central bank";};
async function v9mLoad(force){
  if(V9M.busy)return;V9M.busy=true;V9M.tried=Date.now();v9mRepaint();
  try{const r=await zRSS(V9M_FEEDS.map(f=>f[1]),{force,ttl:600});V9M.news=(Array.isArray(r.v)?r.v:[]).filter(x=>x&&x.title);V9M.at=r.at;V9M.err="";}
  catch(e){V9M.err=zMsg(e)||"The feeds didn't answer.";}
  V9M.busy=false;v9mRepaint();}
function v9mRepaint(){if(route.page==="intel"&&MK.tab==="macro")mkPaint();}
function v9mNewsHTML(){
  if(!V9M.news)return V9M.err?mkEmpty("Nothing to show yet",mkE(V9M.err)+" Press Refresh to try again."):mkEmpty("Loading central bank news…","Reading the Fed, RBA and ECB press feeds.");
  const list=V9M.news.map(x=>({...x,bank:v9mBank(x.feed_url||x.link),t:Date.parse(x.isoDate||x.pubDate||"")||0}))
    .filter(x=>V9M.bank==="all"||x.bank===V9M.bank).sort((a,b)=>b.t-a.t);
  /* "All banks": the latest few from each bank, so a quiet bank (the RBA publishes less often) still shows */
  const per={};const pick=V9M.bank==="all"?list.filter(x=>(per[x.bank]=(per[x.bank]||0)+1)<=5):list.slice(0,14);
  list.length=0;list.push(...pick);
  if(!list.length)return mkEmpty("No releases","This bank hasn't published anything in the feed yet.");
  return `<ol class="v9m-news">${list.map((x,i)=>`<li style="--i:${i}"><span class="v9m-bank" data-b="${mkE(x.bank)}">${mkE(x.bank.replace("Reserve Bank of Australia","RBA").replace("Federal Reserve","Fed").replace("European Central Bank","ECB"))}</span>
    <a href="${mkE((/^https?:\/\//i.test(String(x.link||""))?x.link:""))||"#intel"}" target="_blank" rel="noopener">${mkE(x.title)}</a><time class="mono small muted">${x.t?mkE(zSyd(Math.floor(x.t/1000)))+" Syd":""}</time></li>`).join("")}</ol>`;}
function v9mTickHTML(){
  if(!v9mWeb())return `<p class="small muted">Live crypto trades stream on the website. In Claude, crypto prices are in <a href="#mi-cx">Crypto &amp; Gold</a>.</p>`;
  const row=(k,n)=>{const t=V9M.tick[k];return `<div class="v9m-tk" data-k="${k}"><b>${n}</b><span class="mono v9m-px">${t?"US$"+t.c.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):"…"}</span>
    <span class="mono small ${t?(t.ch>=0?"up-t":"down-t"):"muted"} v9m-ch">${t?(t.ch>=0?"+":"")+t.ch.toFixed(2)+"% 24h":"connecting"}</span></div>`;};
  return `<div class="v9m-tks">${row("BTC","Bitcoin")}${row("ETH","Ether")}</div>`;}
MK_VIEW.macro=()=>{
  const banks=["all",...V9M_FEEDS.map(f=>f[0])];
  const news=mkCard("Central bank news","Rate decisions, statements and speeches, the moment each bank publishes them.",
    `<div class="chips v9m-chips" role="group" aria-label="Filter by bank">${banks.map(b=>`<button class="chip" data-v9b="${mkE(b)}" aria-pressed="${V9M.bank===b}">${b==="all"?"All banks":mkE(b)}</button>`).join("")}</div>${v9mNewsHTML()}`,
    `<div class="mk-src"><span>Source <b>Fed, RBA and ECB press feeds</b></span><span>${V9M.busy?"Fetching…":V9M.at?`<span class="mk-live"><i class="mk-dot on"></i>Updated <span data-ago="${V9M.at}">${mkAgo(V9M.at)}</span></span> · ${mkSyd(V9M.at)} Syd`:"Not loaded yet"}</span><button class="btn sm" data-v9ref="1"${V9M.busy?" disabled":""}><i class=ix-refresh></i> Refresh</button></div>`);
  const cal=mkCard("Economic calendar","CPI, jobs, GDP and central bank decisions with their expected impact. High-impact releases move NQ, ES and gold fastest.",
    v9mWeb()?`<div class="v9m-cal" id="v9cal"><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div></div></div>`
      :`<p class="small muted">The live calendar widget runs on the website. In Claude, open it on <a href="https://www.tradingview.com/economic-calendar/" target="_blank" rel="noopener">TradingView's economic calendar</a>.</p>`,
    `<div class="mk-src"><span>Source <b>TradingView economic calendar</b> (free widget)</span><span>Times shown in your device's time zone</span></div>`);
  const live=mkCard("Live crypto trades","Every trade on Coinbase, as it happens. Crypto trades all day, every day.",v9mTickHTML(),
    v9mWeb()?`<div class="mk-src"><span>Source <b>Coinbase public market feed</b></span><span><span class="mk-live"><i class="mk-dot${V9M.wsState==="on"?" on":""}"></i><span class="v9m-st">${V9M.wsState==="on"?"Streaming":V9M.wsState==="err"?"Reconnecting…":"Connecting…"}</span></span></span></div>`:"");
  return `<div class="v9m-grid"><div class="v9m-col">${news}</div><div class="v9m-col">${live}${cal}</div></div>`;};
function v9mCalendar(){
  const box=document.getElementById("v9cal");if(!box||box.dataset.on)return;box.dataset.on="1";
  const t=document.documentElement.dataset.theme,dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
  const s=document.createElement("script");s.src="https://s3.tradingview.com/external-embedding/embed-widget-events.js";s.async=true;
  s.text=JSON.stringify({colorTheme:dark?"dark":"light",isTransparent:true,width:"100%",height:"560",locale:"en",importanceFilter:"0,1",countryFilter:"us,au,eu,gb,jp,cn"});
  box.querySelector(".tradingview-widget-container").appendChild(s);}
function v9mStream(){
  if(!v9mWeb()||V9M.ws)return;
  let ws;try{ws=new WebSocket("wss://ws-feed.exchange.coinbase.com");}catch(e){V9M.wsState="err";return;}
  V9M.ws=ws;V9M.wsState="conn";
  ws.onopen=()=>{ws.send(JSON.stringify({type:"subscribe",product_ids:["BTC-USD","ETH-USD"],channels:["ticker"]}));V9M.wsState="on";v9mTickPaint();};
  ws.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.type!=="ticker"||!d.product_id)return;const k=d.product_id==="BTC-USD"?"BTC":"ETH";
    const c=+d.price,o=+d.open_24h,prev=V9M.tick[k];
    V9M.tick[k]={c,ch:o?(c-o)/o*100:0,dir:prev?Math.sign(c-prev.c):0};
    if(!V9M.paintT)V9M.paintT=setTimeout(()=>{V9M.paintT=0;v9mTickPaint();},500);}catch(er){}};
  ws.onclose=()=>{V9M.ws=null;if(route.page==="intel"&&MK.tab==="macro"){V9M.wsState="err";v9mTickPaint();clearTimeout(V9M.rt);V9M.rt=setTimeout(()=>{if(route.page==="intel"&&MK.tab==="macro")v9mStream();},4000);}else V9M.wsState="off";};
  ws.onerror=()=>{try{ws.close();}catch(er){}};}
function v9mStop(){clearTimeout(V9M.rt);if(V9M.ws){const w=V9M.ws;V9M.ws=null;w.onclose=null;try{w.close();}catch(e){}}V9M.wsState="off";}
function v9mTickPaint(){
  ["BTC","ETH"].forEach(k=>{const el=document.querySelector(`.v9m-tk[data-k="${k}"]`),t=V9M.tick[k];if(!el||!t)return;
    el.querySelector(".v9m-px").textContent="US$"+t.c.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
    const ch=el.querySelector(".v9m-ch");ch.textContent=(t.ch>=0?"+":"")+t.ch.toFixed(2)+"% 24h";ch.className="mono small v9m-ch "+(t.ch>=0?"up-t":"down-t");
    if(t.dir){el.classList.remove("fl-up","fl-dn");void el.offsetWidth;el.classList.add(t.dir>0?"fl-up":"fl-dn");}});
  const st=document.querySelector(".v9m-st");if(st){st.textContent=V9M.wsState==="on"?"Streaming":V9M.wsState==="err"?"Reconnecting…":"Connecting…";const dt=st.previousElementSibling;if(dt)dt.classList.toggle("on",V9M.wsState==="on");}}
MK_AFTER.macro=()=>{
  if(!V9M.busy&&(!V9M.tried||(V9M.news&&Date.now()-V9M.tried>600e3)))v9mLoad(false);
  v9mCalendar();v9mStream();v9mTickPaint();
  if(!MK.__v9mClean){MK.__v9mClean=1;cleanup.push(()=>{MK.__v9mClean=0;v9mStop();});}};
/* leaving the tab stops the stream */
{const _st=mkSetTab;mkSetTab=function(k,s){if(k!=="macro")v9mStop();return _st(k,s);};}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-v9b]");if(b){V9M.bank=b.dataset.v9b;v9mRepaint();return;}
  const r=e.target.closest&&e.target.closest("[data-v9ref]");if(r){v9mLoad(true);}});
try{if(route.page==="intel")render();}catch(e){}
