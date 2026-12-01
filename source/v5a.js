"use strict";
/* =====================================================================
   v5 A — which device am I on? + phone fixes
   ===================================================================== */
const DEV=(()=>{const ua=navigator.userAgent||"",plat=((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||"")+"";
  const iPad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),iPhone=/iPhone|iPod/.test(ua),android=/Android/i.test(ua),aPhone=android&&/Mobile/i.test(ua);
  const os=iPhone||iPad?"iOS":android?"Android":/Mac/i.test(plat+ua)?"macOS":/Win/i.test(plat+ua)?"Windows":/CrOS/.test(ua)?"ChromeOS":/Linux/i.test(plat+ua)?"Linux":"";
  const coarse=()=>matchMedia("(pointer:coarse)").matches;
  const kind=()=>{if(iPhone||aPhone)return "phone";if(iPad||android)return "tablet";if(coarse()&&Math.min(innerWidth,screen.width||innerWidth)<700)return "phone";return "desktop";};
  const name=()=>{const k=kind();if(iPhone)return "iPhone";if(iPad)return "iPad";if(aPhone)return "Android phone";if(k==="tablet")return "Tablet";if(k==="phone")return "Phone";
    return os==="macOS"?"Mac":os==="Windows"?"Windows PC":os==="ChromeOS"?"Chromebook":"Laptop / desktop";};
  return {get kind(){return kind();},get name(){return name();},os,iOS:iPhone||iPad,live:null,checked:false};})();
const DEV_IC={phone:'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="1" width="6" height="10" rx="1.4"/><path d="M5.3 9h1.4"/></svg>',
  tablet:'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.8" y="1" width="8.4" height="10" rx="1.4"/></svg>',
  desktop:'<svg width="13" height="12" viewBox="0 0 13 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="1.5" width="10" height="7" rx="1"/><path d="M.5 10.5h12"/></svg>'};
function devApply(){const d=document.documentElement;d.dataset.device=DEV.kind;d.dataset.os=DEV.os||"other";devBadges();}
function devBadges(){const live=DEV.live,html=`${DEV_IC[DEV.kind]}${esc(DEV.name)}${DEV.kind==="desktop"?` <i class="${live?"on":""}" title="${live?"Live data on":"Live data off here"}"></i>`:""}`;
  let t=$("#devTop");if(!t){t=document.createElement("span");t.id="devTop";t.className="devb";const clk=$("#topClock");clk.parentNode.insertBefore(t,clk);}t.innerHTML=html;t.title="You're using the Desk on: "+DEV.name;
  let s=$("#devSide");if(!s){s=document.createElement("span");s.id="devSide";s.className="devb";const f=$(".sidefoot");f&&f.prepend(s);}
  s.innerHTML=html+(DEV.kind==="desktop"?(live?" · live data on":live===false?" · live data off":""):" · synced");s.title=t.title;}
async function devCheckLive(){try{const m=await brMcp();DEV.live=!!m;}catch{DEV.live=false;}DEV.checked=true;devBadges();if(route.page==="home")devCardPaint();}
/* remember when each kind of device last opened the Desk (synced with your other devices) */
function devStamp(){const k=DEV.kind==="tablet"?"phone":DEV.kind;S.devs=S.devs||{};const o=S.devs[k]||{};
  if(Date.now()-(o.t||0)<5*60*1000&&o.n===DEV.name)return;S.devs[k]={t:Date.now(),n:DEV.name,os:DEV.os};save();}
{const _ms=mergeState;mergeState=function(r){const mine=JSON.parse(JSON.stringify(S.devs||{}));_ms(r);const theirs=(r&&r.devs)||{};const m={...theirs};
  Object.entries(mine).forEach(([k,v])=>{if(!m[k]||(v.t||0)>(m[k].t||0))m[k]=v;});S.devs=m;};}
const devAgo=t=>{if(!t)return "not yet";const s=(Date.now()-t)/1000;return s<90?"just now":s<3600?Math.round(s/60)+" min ago":s<86400?Math.round(s/3600)+" h ago":Math.round(s/86400)+" days ago";};
function devCardHTML(){const k=DEV.kind,dv=S.devs||{},phone=k!=="desktop",live=DEV.live;
  const liveTxt=phone?`<span class="no">View only on ${esc(DEV.name)}</span>: prices, charts and real examples show the last snapshot your laptop saved.`
    :live?`<span class="ok">On</span>: this window can read Yahoo Finance, Google News and Polymarket through the Claude desktop app.`
    :live===false?`<span class="no">Off in this window.</span> Open the Desk in the Claude desktop app on your laptop to turn it on.`:"Checking…";
  return `<div class="card stack devcard" id="devCard"><div class="row between"><h3 style="margin:0">This device</h3><span class="devb">${DEV_IC[k]}${esc(DEV.name)}</span></div>
   <div class="kv"><span>Using</span><b>${esc(DEV.name)}${DEV.os&&DEV.name!==DEV.os?" · "+esc(DEV.os):""} · ${phone?"touch layout":"full layout"}</b>
   <span>Live data</span><div>${liveTxt}</div>
   <span>Your progress</span><div id="devSync">${esc(($("#syncState")||{}).textContent||"")}</div>
   <span>Laptop</span><div>${dv.desktop?`Last opened ${devAgo(dv.desktop.t)} (${esc(dv.desktop.n)})`:"Not opened on a laptop yet"}</div>
   <span>Phone</span><div>${dv.phone?`Last opened ${devAgo(dv.phone.t)} (${esc(dv.phone.n)})`:"Not opened on a phone yet"}</div></div>
   <p class="tiny muted" style="margin:0">${phone?"Best here: video lessons, flashcards, the trainer and your journal. Load live data and real chart examples on your laptop; they appear here once saved.":"Best here: live charts, real chart examples and drawing tools. Lessons, journal and notes sync to your phone automatically."}</p></div>`;}
function devCardPaint(){const c=$("#devCard");if(c)c.outerHTML=devCardHTML();}
function blockEnd(h,i){const re=/<div\b|<\/div>/g;re.lastIndex=i;let d=0,m;while((m=re.exec(h))){d+=m[0]==="</div>"?-1:1;if(d===0)return re.lastIndex;}return -1;}
{const _hv=VIEWS.home;VIEWS.home=sub=>{const h=_hv(sub),card=devCardHTML(),k=h.indexOf('<div class="cc">'),e=k>=0?blockEnd(h,k):-1;return e>0?h.slice(0,e)+card+h.slice(e):h+card;};}

/* the canvas lessons are drawn for a 640px-wide screen, then scaled down like a real video, so nothing gets cut off on a phone */
{const _prep=prep;prep=function(cv){
  if(!cv||!cv.closest||cv.id==="tCv"||!(cv.closest(".player .screen")||cv.closest(".st-box")))return _prep(cv);
  const r=cv.getBoundingClientRect(),VW=640;if(r.width>=VW||r.width<10)return _prep(cv);
  const dpr=Math.min(window.devicePixelRatio||1,2),s=r.width/VW,w=VW,h=Math.max(r.height,10)/s;
  if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
  const g=cv.getContext("2d");g.setTransform(dpr*s,0,0,dpr*s,0,0);g.clearRect(0,0,w,h);return [g,w,h];};}

/* full screen on iPhone: Safari can only full-screen videos, so the player fills the screen itself */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('.player [data-a="full"]');if(!b)return;const P=b.closest(".player");
  const native=document.fullscreenEnabled&&P.requestFullscreen&&!DEV.iOS;if(native&&!P.classList.contains("pfull"))return;
  e.stopPropagation();e.preventDefault();const on=!P.classList.contains("pfull");P.classList.toggle("pfull",on);P.classList.remove("pip");document.documentElement.classList.toggle("noscroll",on);},true);
window.addEventListener("hashchange",()=>document.documentElement.classList.remove("noscroll"));

/* phone tab bar */
const TABS=[["home","Today"],["watch","Lessons"],["trainer","Trainer"],["journal","Journal"],["live","Markets"]];
function tabbar(){let t=$("#tabbar");if(!t){t=document.createElement("nav");t.id="tabbar";t.className="tabbar";t.setAttribute("aria-label","Quick links");document.body.appendChild(t);
  t.innerHTML=TABS.map(([k,l])=>`<a href="#${k}" data-k="${k}">${icon(k==="live"?"markets":k)}<span>${l}</span></a>`).join("");}
  const pg=route.page==="topics"||route.page==="real"?"watch":route.page;t.querySelectorAll("a").forEach(a=>a.setAttribute("aria-current",a.dataset.k===pg?"page":"false"));}

/* keep the device info fresh */
let devRz;window.addEventListener("resize",()=>{clearTimeout(devRz);devRz=setTimeout(()=>{const before=document.documentElement.dataset.device;devApply();if(before!==DEV.kind)devStamp();},200);});
window.addEventListener("orientationchange",()=>setTimeout(devApply,300));
