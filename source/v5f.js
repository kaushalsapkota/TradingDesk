/* =====================================================================
   v5 F — Premium redesign layer: YouTube-style shell, search, shelves,
   tabbed watch page, slim world-clock strip, SVG icon set
   ===================================================================== */
/* ---------- 1. one icon set (stroke 1.6, currentColor) ---------- */
const IXP={
 play:'<path d="M6.5 4.5v11l9-5.5z" fill="#000"/>',pause:'<path d="M6 4.5h2.6v11H6zM11.4 4.5H14v11h-2.6z" fill="#000"/>',
 first:'<path d="M5 4.5v11"/><path d="M15 4.5 8 10l7 5.5z" fill="#000"/>',skip:'<path d="m4 5 5.5 5L4 15M10.5 5 16 10l-5.5 5"/>',
 chev:'<path d="m8 4.5 5.5 5.5L8 15.5"/>',chevl:'<path d="M12 4.5 6.5 10l5.5 5.5"/>',chevd:'<path d="m4.5 8 5.5 5.5L15.5 8"/>',chevu:'<path d="m4.5 12.5 5.5-5.5 5.5 5.5"/>',
 up:'<path d="M10 16V4M5 9l5-5 5 5"/>',x:'<path d="M5 5l10 10M15 5 5 15"/>',refresh:'<path d="M16 10a6 6 0 1 1-1.8-4.3"/><path d="M16 3.5v3.3h-3.3"/>',
 ext:'<path d="M8 4.5H4.5v11h11V12"/><path d="M11 4.5h4.5V9M15.5 4.5 9 11"/>',check:'<path d="m4.5 10.5 3.5 3.5 7.5-8"/>',
 vol:'<path d="M3.5 8h3l4-3.5v11l-4-3.5h-3z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5.5a6.5 6.5 0 0 1 0 9"/>',mute:'<path d="M3.5 8h3l4-3.5v11l-4-3.5h-3z"/><path d="m13.5 8 4 4M17.5 8l-4 4"/>',
 full:'<path d="M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4"/>',expand:'<path d="M10 3v14M6.5 6.5 10 3l3.5 3.5M6.5 13.5 10 17l3.5-3.5"/>',
 dot:'<circle cx="10" cy="10" r="4" fill="#000"/>',search:'<circle cx="8.8" cy="8.8" r="5.3"/><path d="m13 13 4 4"/>',
 sun:'<circle cx="10" cy="10" r="3.4"/><path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M4.7 15.3 6 14M14 6l1.3-1.3"/>',
 moon:'<path d="M15.8 12.6A6.5 6.5 0 0 1 7.4 4.2a6.5 6.5 0 1 0 8.4 8.4z"/>',auto:'<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5v13a6.5 6.5 0 0 0 0-13z" fill="#000"/>',
 cursor:'<path d="m5 3.5 10 6-4.3 1.2L8.5 15z"/>',hline:'<path d="M3 10h14"/><circle cx="6" cy="10" r="1.3" fill="#000"/><circle cx="14" cy="10" r="1.3" fill="#000"/>',
 trend:'<path d="M4 15.5 16 4.5"/><circle cx="4.5" cy="15" r="1.4" fill="#000"/><circle cx="15.5" cy="5" r="1.4" fill="#000"/>',
 fib:'<path d="M3 4.5h14M3 8.2h14M3 11.8h14M3 15.5h14" stroke-dasharray="2 2"/><path d="M4.5 16 15.5 4"/>',measure:'<path d="M10 3v14M7 5.5 10 3l3 2.5M7 14.5 10 17l3-2.5"/><path d="M5 10h10" stroke-dasharray="2 2"/>',
 trash:'<path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10"/>',zone:'<rect x="3.5" y="6" width="13" height="8" rx="1"/>',chan:'<path d="M3 13 14 4M6 16l11-9"/>',
 pos:'<rect x="4" y="3.5" width="12" height="6" rx="1"/><rect x="4" y="10.5" width="12" height="6" rx="1"/>',menu:'<path d="M3 5.5h14M3 10h14M3 14.5h14"/>',
 clock:'<circle cx="10" cy="10" r="6.5"/><path d="M10 6.5V10l2.5 1.8"/>',list:'<path d="M7 5.5h10M7 10h10M7 14.5h10"/><circle cx="3.8" cy="5.5" r=".9" fill="#000"/><circle cx="3.8" cy="10" r=".9" fill="#000"/><circle cx="3.8" cy="14.5" r=".9" fill="#000"/>',
 warn:'<path d="M10 3.5 17 16H3z"/><path d="M10 8.5v3.5M10 14h.01"/>',star:'<path d="m10 3.5 2 4.3 4.6.5-3.4 3.1 1 4.6L10 13.6 5.8 16l1-4.6-3.4-3.1 4.6-.5z"/>',
 next:'<path d="M5 4.5 12 10l-7 5.5z" fill="#000"/><path d="M15 4.5v11"/>',book:'<path d="M4 4.5h5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 0-1.5-1.5H4zM16 4.5h-5A1.5 1.5 0 0 0 9.5 6"/><path d="M16 4.5v10h-5a1.5 1.5 0 0 0-1.5 1.5"/>'};
const ixSvg=(p,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p.replace(/#000/g,"currentColor")}</svg>`;
const ix=(k,s)=>ixSvg(IXP[k]||"",s);
{const st=document.createElement("style");st.id="ixcss";
 st.textContent='[class^="ix-"],[class*=" ix-"]{display:inline-block;flex:none;width:1.1em;height:1.1em;vertical-align:-.18em;background:currentColor;-webkit-mask:var(--ixm) center/contain no-repeat;mask:var(--ixm) center/contain no-repeat;font-style:normal}'+
 Object.entries(IXP).map(([k,p])=>`.ix-${k}{--ixm:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`)}")}`).join("");
 document.head.appendChild(st);}

/* ---------- 2. lesson progress (synced) ---------- */
S.prog=S.prog||{};
{const _ms=mergeState;mergeState=function(r){const mine={...(S.prog||{})},myAt={...(S.progAt||{})},last=S.last;_ms(r);const th=(r&&r.prog)||{},thAt=(r&&r.progAt)||{},m={...th},at={...thAt};Object.entries(mine).forEach(([k,v])=>{const a=myAt[k]||0,b=thAt[k]||0;
  /* an explicit mark (watched / not watched) wins over older progress; otherwise the furthest point wins */
  if(a>b){m[k]=v;at[k]=a;}else if(b>a){m[k]=th[k]!=null?th[k]:v;}else m[k]=Math.max(v||0,m[k]||0);});S.prog=m;S.progAt=at;if(last)S.last=last;};}
const lProg=id=>{const p=(S.prog||{})[id];if(p==null)return S.seen.includes(id)?1:0;return p;};
const lDone=id=>lProg(id)>=.9;
{const _mp=mountPlayer;mountPlayer=function(id,key,opt={}){const isL=LESSONS.some(l=>l.id===key);if(!isL)return _mp(id,key,opt);
  S.prog=S.prog||{};if(S.prog[key]==null)S.prog[key]=.02;S.last=key;let N=1;try{N=sceneFor(key).steps.length;}catch{}
  const on=opt.onStep,oe=opt.onEnd;const o={...opt,onStep:k=>{const v=(k+1)/N*.95;if(v>(S.prog[key]||0)){S.prog[key]=+v.toFixed(3);save();}on&&on(k);},onEnd:()=>{S.prog[key]=1;save();const b=$("[data-wmark]");if(b)wMarkPaint(b,key);oe&&oe();}};
  return _mp(id,key,o);};}

/* ---------- 3. app shell: YouTube-style top bar + compact nav ---------- */
const BRAND_SVG='<svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="8" fill="var(--gold-soft)"/><line x1="9" y1="7" x2="9" y2="23" stroke="var(--down)" stroke-width="1.6"/><rect x="6.5" y="11" width="5" height="8" rx="1" fill="var(--down)"/><line x1="15" y1="5" x2="15" y2="22" stroke="var(--up)" stroke-width="1.6"/><rect x="12.5" y="8" width="5" height="10" rx="1" fill="var(--up)"/><line x1="21" y1="9" x2="21" y2="25" stroke="var(--gold)" stroke-width="1.6"/><rect x="18.5" y="12" width="5" height="8" rx="1" fill="var(--gold)"/></svg>';
const THM_IC={system:"auto",light:"sun",dark:"moon"},THM_L={system:"Theme: automatic",light:"Theme: light",dark:"Theme: dark"};
function shellInit(){const tb=$(".topbar");if(!tb||tb.dataset.v5f)return;tb.dataset.v5f="1";
  const mb=$("#menuBtn"),tt=$("#topTitle"),clk=$("#topClock");mb.innerHTML=ix("menu",20);
  const logo=document.createElement("a");logo.className="tb-logo";logo.href="#home";logo.setAttribute("aria-label","Trading Desk home");logo.innerHTML=BRAND_SVG+`<span><b>Trading Desk</b><small>Learn · Practise · Plan</small></span>`;
  const sw=document.createElement("div");sw.className="tb-search";sw.innerHTML=`<button class="iconbtn tb-sback" aria-label="Close search">${ix("chevl",20)}</button>
   <label class="tb-sbox">${ix("search",18)}<input id="qSearch" type="search" placeholder="Search lessons, topics, patterns" autocomplete="off" aria-label="Search the Desk" role="combobox" aria-expanded="false" aria-controls="qRes"></label><div class="tb-res" id="qRes" role="listbox" hidden></div>`;
  const right=document.createElement("div");right.className="tb-right";
  right.innerHTML=`<button class="iconbtn tb-sbtn" id="qOpen" aria-label="Search">${ix("search",20)}</button><button class="iconbtn" id="thmBtn"></button>`;
  tb.insertBefore(logo,tt);tb.insertBefore(sw,tt);tb.appendChild(right);right.insertBefore(clk,right.firstChild);
  thmPaint();$("#thmBtn").onclick=()=>{const order=["system","light","dark"],n=order[(order.indexOf(THEME())+1)%3];try{localStorage.setItem("td_theme",n);}catch{}applyTheme();thmPaint();
    if(route.page==="trainer"&&typeof drawT==="function")drawT();if(route.page==="journal"&&typeof drawEquity==="function")try{render();}catch{}toast(THM_L[n]);};
  /* desktop: the menu button collapses the nav to an icon rail (like YouTube) */
  mb.addEventListener("click",e=>{if(innerWidth<=960)return;e.stopImmediatePropagation();const d=document.documentElement,on=!d.classList.contains("navmini");d.classList.toggle("navmini",on);try{localStorage.setItem("td_navmini",on?"1":"0");}catch{}},true);
  try{if(localStorage.getItem("td_navmini")==="1")document.documentElement.classList.add("navmini");}catch{}
  searchInit();}
function thmPaint(){const b=$("#thmBtn");if(!b)return;const t=THEME();b.innerHTML=ix(THM_IC[t]||"auto",19);b.title=THM_L[t];b.setAttribute("aria-label",THM_L[t]+" (tap to change)");}
/* nav: short labels + titles so the rail stays tidy */
const NAV_SHORT={watch:"Lessons",real:"Real chart examples",bootcamp:"Technical Bootcamp",futures:"Futures",topics:"New topics",styles:"Trading styles",library:"Further reading",trainer:"Trainer",terminal:"Market terminal",refs:"Sources library"};
{const _rn=renderNav;renderNav=function(){_rn();$$("#nav .nav").forEach(a=>{const k=a.dataset.k,lab=NAV_SHORT[k];const txt=[...a.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();
  [...a.childNodes].forEach(n=>{if(n.nodeType===3)n.remove();});const s=document.createElement("span");s.className="nl";s.textContent=lab||txt;a.insertBefore(s,a.querySelector(".badge"));a.title=lab||txt;});};}

/* ---------- 4. search: lessons, topics, patterns, pages ---------- */
let SIDX=null;
function searchIndex(){if(SIDX)return SIDX;const o=[];
  LESSONS.forEach(l=>o.push({t:l.t,k:"Lesson",h:"#"+l.id,s:l.tag+" "+(l.d||""),ic:"play"}));
  if(typeof TOPICS!=="undefined")TOPICS.forEach(x=>o.push({t:x.t,k:"Topic",h:"#t-"+x.id,s:x.tag+" "+x.sum,ic:"book"}));
  PATTERNS.forEach(p=>o.push({t:p.n,k:"Candlestick",h:"#c-"+p.id,s:"candle pattern "+(p.t||""),ic:"chart"}));
  PA.forEach(c=>o.push({t:c.t,k:"Price action",h:"#p-"+c.id,s:c.sum||"",ic:"chart"}));
  PLAYS.forEach(p=>o.push({t:p.n,k:"Strategy",h:"#s-"+p.id,s:(p.idea||"")+" "+(p.lvl||""),ic:"chart"}));
  NAV.forEach(([g,items])=>items.forEach(([k,l])=>o.push({t:NAV_SHORT[k]||l,k:"Page · "+g,h:"#"+k,s:l,ic:"page"})));
  return SIDX=o;}
function searchRun(q){q=q.trim().toLowerCase();if(!q)return [];const w=q.split(/\s+/);
  return searchIndex().map(x=>{const t=x.t.toLowerCase(),s=(x.s||"").toLowerCase();if(!w.every(v=>t.includes(v)||s.includes(v)))return null;
    let sc=t.startsWith(q)?100:t.includes(q)?70:w.every(v=>t.includes(v))?50:20;if(x.k==="Lesson")sc+=6;if(x.k.startsWith("Page"))sc+=4;return {...x,sc};}).filter(Boolean).sort((a,b)=>b.sc-a.sc).slice(0,9);}
function searchInit(){const inp=$("#qSearch"),res=$("#qRes"),tb=$(".topbar");let sel=-1,list=[];
  const close=()=>{res.hidden=true;inp.setAttribute("aria-expanded","false");sel=-1;};
  const paint=()=>{list=searchRun(inp.value);if(!inp.value.trim()){close();return;}res.hidden=false;inp.setAttribute("aria-expanded","true");
    res.innerHTML=list.length?list.map((x,i)=>`<a href="${x.h}" role="option" class="${i===sel?"sel":""}" data-i="${i}"><span class="sr-ic">${ix(x.ic==="play"?"play":x.ic==="book"?"book":x.ic==="page"?"chev":"trend",16)}</span><span class="sr-t">${esc(x.t)}</span><span class="sr-k">${esc(x.k)}</span></a>`).join("")
      :`<p class="sr-none">Nothing found for “${esc(inp.value)}”. Try a word like <b>retest</b>, <b>risk</b> or <b>VWAP</b>.</p>`;};
  const go2=i=>{const x=list[i];if(!x)return;try{document.dispatchEvent(new CustomEvent("tdl:searchpick",{detail:x}));}catch{}location.hash=x.h.slice(1);inp.value="";close();tb.classList.remove("searching");inp.blur();};
  inp.addEventListener("input",()=>{sel=-1;paint();});inp.addEventListener("focus",()=>{if(inp.value)paint();});
  inp.addEventListener("keydown",e=>{if(e.key==="ArrowDown"){sel=Math.min(list.length-1,sel+1);paint();e.preventDefault();}else if(e.key==="ArrowUp"){sel=Math.max(0,sel-1);paint();e.preventDefault();}
    else if(e.key==="Enter"){go2(sel<0?0:sel);e.preventDefault();}else if(e.key==="Escape"){inp.value="";close();inp.blur();tb.classList.remove("searching");}});
  res.addEventListener("click",e=>{const a=e.target.closest("[data-i]");if(!a)return;e.preventDefault();go2(+a.dataset.i);});
  document.addEventListener("click",e=>{if(!e.target.closest||!e.target.closest(".tb-search,#qOpen")){close();if(!inp.value)tb.classList.remove("searching");}});
  $("#qOpen").onclick=()=>{tb.classList.add("searching");setTimeout(()=>inp.focus(),30);};
  $(".tb-sback").onclick=()=>{inp.value="";close();tb.classList.remove("searching");};
  document.addEventListener("keydown",e=>{if(e.key==="/"&&!e.target.closest("input,textarea,select")){e.preventDefault();if(innerWidth<=960)tb.classList.add("searching");inp.focus();}});}

/* ---------- 5. slim world-clock strip (tap for the full board) ---------- */
const NB_SHORT={fx:"FX & gold",us:"US stocks",cme:"Futures",crypto:"Crypto"};
{const _nt=nowText;nowText=function(){const d=new Date(),np=S.settings.region==="np",homeTz=np?"Asia/Kathmandu":"Australia/Sydney",homeN=np?"Kathmandu":"Sydney";
  const tf=o=>new Intl.DateTimeFormat("en-AU",{timeZone:homeTz,...o}).format(d);
  const hm=tf({hour:"numeric",minute:"2-digit",hour12:true}).replace(/\s?(am|pm)/i,(_,a)=>`<small>${a.toLowerCase()}</small>`);
  const mk=NB_MKTS.filter(m=>np?(m.np||m.id==="fx"||m.id==="crypto"):!m.np),open=mk.filter(m=>m.open(d));
  const full=document.documentElement.dataset.nb==="full";
  return `<div class="nb-line"><span class="nb-now">${ix("clock",15)}<b>${hm}</b><span>${homeN} · ${tf({weekday:"short",day:"numeric",month:"short"})}</span></span>
   <span class="nb-dots">${mk.map(m=>`<span class="${m.open(d)?"on":""}" title="${esc(m.n)}: ${m.open(d)?"open":"closed"}"><i></i>${esc(NB_SHORT[m.id]||m.n)}</span>`).join("")}</span>
   <span class="nb-sum">${open.length} of ${mk.length} markets open</span>
   <span class="nb-tog">${full?"Hide":"World times"}${ix(full?"chevu":"chevd",14)}</span></div>
   <div class="nb-full">${_nt()}</div>`;};}
{const _nb=nowbar;nowbar=function(){return `<div class="nowbar" id="nowbar" role="button" tabindex="0" aria-label="World clock and market hours. Tap for all cities" aria-expanded="${document.documentElement.dataset.nb==="full"}">${nowText()}</div>`;};}
try{if(localStorage.getItem("td_nb")==="full")document.documentElement.dataset.nb="full";}catch{}
function nbToggle(){const d=document.documentElement,full=d.dataset.nb!=="full";if(full)d.dataset.nb="full";else delete d.dataset.nb;try{localStorage.setItem("td_nb",full?"full":"");}catch{}
  const el=$("#nowbar");if(el){el.innerHTML=nowText();el.setAttribute("aria-expanded",full);}}
document.addEventListener("click",e=>{const n=e.target.closest&&e.target.closest("#nowbar");if(!n||e.target.closest("a,button:not(#nowbar)"))return;nbToggle();});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.id==="nowbar"){e.preventDefault();nbToggle();}});

/* ---------- 6. video cards, shelves, continue-learning hero ---------- */
const lLen=id=>{try{return lessonLen(id);}catch{return "";}};
const lChap=id=>{try{return sceneFor(id).steps.length;}catch{return 0;}};
function vCard(l,o={}){const p=lProg(l.id),done=p>=.9;
  return `<a class="vc" href="#${l.id}"${o.tab?` data-wtab="${o.tab}"`:""}><div class="vc-th"><canvas data-th2="${l.id}" aria-hidden="true"></canvas>${o.badge?`<span class="vc-badge">${o.badge}</span>`:""}
   <span class="vc-dur">${lLen(l.id)}</span>${done?`<span class="vc-ok">${ix("check",13)}Watched</span>`:""}${p>0&&p<1?`<i class="vc-pb"><i style="width:${Math.round(Math.max(p,.04)*100)}%"></i></i>`:done?`<i class="vc-pb"><i style="width:100%"></i></i>`:""}<span class="vc-play">${ix("play",22)}</span></div>
   <div class="vc-meta"><b>${esc(l.t)}</b><span>${esc(o.sub||l.tag)}${o.sub?"":` · ${lChap(l.id)} chapters`}</span></div></a>`;}
function tCard(x){const d=(S.done||[]).includes("t-"+x.id);
  return `<a class="vc" href="#t-${x.id}"><div class="vc-th fig">${TFIG[x.id]()}<span class="vc-badge">${esc(x.tag)}</span>${d?`<span class="vc-ok">${ix("check",13)}Learnt</span>`:""}</div>
   <div class="vc-meta"><b>${esc(x.t)}</b><span>${esc(x.sum)}</span></div></a>`;}
function shelf(id,title,sub,cards,more){if(!cards.length)return "";return `<section class="shelf" data-shelf="${id}"><div class="shelf-h"><div><h2>${title}</h2>${sub?`<span>${sub}</span>`:""}</div>
  <div class="shelf-nav">${more?`<a class="btn sm ghost" href="${more[1]}">${more[0]}</a>`:""}<button class="iconbtn sm" data-sh="-1" aria-label="Scroll ${esc(title)} left">${ix("chevl",16)}</button><button class="iconbtn sm" data-sh="1" aria-label="Scroll ${esc(title)} right">${ix("chev",16)}</button></div></div>
  <div class="shelf-row" tabindex="-1">${cards.join("")}</div></section>`;}
const SHELVES=[["Foundations","Foundations","Start here: what price is and how markets move"],["Price action","Price action","Read structure, levels and breakouts"],["Strategy","Strategy","Complete trades from setup to target"],
  ["Risk","Risk","Sizing, stops and why 1% matters"],["Indicators","Indicators","Momentum tools and how to read them"],["Advanced","Advanced","Liquidity, order blocks and gaps"],["Mindset","Fundamentals,Psychology","News, emotions and discipline"],["Technical Bootcamp","Technical Bootcamp","17 price action topics in order"]];
function nextLesson(){const last=S.last&&LESSONS.find(l=>l.id===S.last);if(last&&!lDone(last.id))return {l:last,resume:true};
  const pathIds=PATH.flatMap(p=>p.todo).filter(t=>t[0]==="watch").map(t=>t[1]);const order=[...pathIds.map(id=>LESSONS.find(l=>l.id===id)).filter(Boolean),...LESSONS];
  const l=order.find(x=>!lDone(x.id));return {l:l||LESSONS[0],resume:false,all:!l};}
function heroHTML(){const {l,resume,all}=nextLesson(),done=LESSONS.filter(x=>lDone(x.id)).length,p=lProg(l.id);
  return `<a class="hero" href="#${l.id}"><div class="hero-th"><canvas data-th2="${l.id}" aria-hidden="true"></canvas><span class="vc-dur">${lLen(l.id)}</span><span class="hero-play">${ix("play",30)}</span>${p>0&&p<1?`<i class="vc-pb"><i style="width:${Math.round(p*100)}%"></i></i>`:""}</div>
   <div class="hero-in"><span class="eyebrow">${all?"You've watched every lesson":resume?"Continue learning":"Up next for you"}</span><h2>${esc(l.t)}</h2><p>${esc(l.d)}</p>
    <div class="hero-meta"><span>${esc(l.tag)}</span><span>${lChap(l.id)} chapters</span><span>${lLen(l.id)}</span></div>
    <div class="hero-prog"><div class="bar"><i style="width:${Math.round(done/LESSONS.length*100)}%"></i></div><span>${done} of ${LESSONS.length} lessons watched</span></div>
    <span class="btn gold hero-btn">${ix("play",16)}${resume&&p>.05?"Resume":"Play lesson"}</span></div></a>`;}
/* lazy thumbnails: draw only when a card scrolls into view */
let thGen=0;
function thumbsInit(root=document){const cvs=[...root.querySelectorAll("canvas[data-th2]")],my=++thGen;let i=0;
  const step=()=>{if(my!==thGen)return;const t0=performance.now();while(i<cvs.length&&performance.now()-t0<12){const c=cvs[i++];if(document.body.contains(c))drawThumb(c,c.dataset.th2);}if(i<cvs.length)requestAnimationFrame(step);};
  requestAnimationFrame(step);cleanup.push(()=>{thGen++;});}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sh]");if(!b)return;const row=b.closest(".shelf").querySelector(".shelf-row");row.scrollBy({left:+b.dataset.sh*row.clientWidth*.9,behavior:"smooth"});});
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[data-wtab]");if(a)try{localStorage.setItem("td_wtab",a.dataset.wtab);}catch{}},true);

/* ---------- 7. Lessons home (#watch with no lesson chosen) ---------- */
const WF=[["all","All"],["path","Beginner path"],["Foundations","Foundations"],["Price action","Price action"],["Strategy","Strategy"],["Risk","Risk"],["Indicators","Indicators"],["futures","Futures"],["Technical Bootcamp","Bootcamp"],["Advanced","Advanced"],["topics","New topics"],["real","Real chart examples"],["todo","Not watched yet"]];
let wFilter="all";
function wItems(f){const L=id=>LESSONS.find(l=>l.id===id);
  if(f==="path"){const ids=[...new Set([...PATH.flatMap(p=>p.todo).filter(t=>t[0]==="watch").map(t=>t[1]),...LESSONS.filter(l=>l.tag==="Foundations").map(l=>l.id),"w-risk","w-stop","w-riskmath"])];return ids.map(L).filter(Boolean).map(l=>vCard(l));}
  if(f==="futures")return [...["w-leverage","w-margin","w-risk"].map(L).filter(Boolean).map(l=>vCard(l)),...TOPICS.filter(t=>["roll","orders","atr","vwap","vprofile","cot","intermarket","ruin"].includes(t.id)).map(tCard)];
  if(f==="topics")return TOPICS.map(tCard);
  if(f==="real")return Object.keys(RX_CFG).map(L).filter(Boolean).map(l=>vCard(l,{tab:"rx",badge:"Real chart"}));
  if(f==="todo")return LESSONS.filter(l=>!lDone(l.id)).map(l=>vCard(l));
  return LESSONS.filter(l=>l.tag===f).map(l=>vCard(l));}
function wShelves(){return SHELVES.map(([id,tags,sub])=>{const t=tags.split(",");return shelf(id,id==="Mindset"?"News & psychology":id,sub,LESSONS.filter(l=>t.includes(l.tag)).map(l=>vCard(l)),id==="Technical Bootcamp"?["Course page","#bootcamp"]:null);}).join("")
  +shelf("topics","New topics","12 topics most courses teach, with diagrams and quizzes",TOPICS.map(tCard),["See all","#topics"])
  +shelf("real","Real chart examples","Each lesson's setup found on a real Yahoo Finance chart",Object.keys(RX_CFG).map(id=>LESSONS.find(l=>l.id===id)).filter(Boolean).map(l=>vCard(l,{tab:"rx",badge:"Real chart"})),["See all","#real"]);}
function wBody(){return wFilter==="all"?wShelves():`<div class="vgrid">${wItems(wFilter).join("")||`<p class="muted">Nothing here yet.</p>`}</div>`;}
function catalogueHTML(){const done=LESSONS.filter(l=>lDone(l.id)).length;
  return `${head("Video lessons","Lessons",`${LESSONS.length} animated lessons with narration, subtitles and a quiz each, plus ${TOPICS.length} new topics and real chart examples. ${done} watched so far.`)}
  <div class="chipbar" id="wChips" role="toolbar" aria-label="Filter lessons">${WF.map(([k,l])=>`<button class="chip" data-wf="${k}" aria-pressed="${k===wFilter}">${l}</button>`).join("")}</div>
  ${wFilter==="all"?heroHTML():""}<div id="wBody">${wBody()}</div>`;}
function catalogueAfter(){thumbsInit();$("#wChips").onclick=e=>{const b=e.target.closest("[data-wf]");if(!b)return;wFilter=b.dataset.wf;render();};
  const c=$('#wChips [aria-pressed="true"]');if(c&&c.scrollIntoView)c.parentNode.scrollLeft=c.offsetLeft-60;}

/* ---------- 8. Watch page: player first, one action row, tabs, Up next ---------- */
const WTABS=[["ov","Overview & notes"],["tx","Transcript"],["qz","Quiz"],["rx","Real chart example"],["src","Sources"]];
function wMarkPaint(b,id){const d=lDone(id);b.setAttribute("aria-pressed",d);b.innerHTML=d?`${ix("check",16)}<span>Watched</span>`:`${ix("check",16)}<span>Mark watched</span>`;}
{const _wv=VIEWS.watch;VIEWS.watch=sub=>{if(!sub)return catalogueHTML();
  const h=_wv(sub),cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0],i=LESSONS.indexOf(cur),nx=LESSONS[i+1]||LESSONS[0];
  const tpl=document.createElement("template");tpl.innerHTML=h;const f=tpl.content;
  const cardOf=el=>el?(el.closest(".card")||el):null,inner=el=>el?el.innerHTML:"";
  const objC=[...f.querySelectorAll(".card h3")].find(x=>/Objectives/.test(x.textContent));const obj=objC?objC.parentNode.querySelector(".obj"):null;
  const txC=cardOf(f.querySelector("#tscript"));if(txC){const h3=txC.querySelector("h3");if(h3)h3.textContent="Transcript";}
  const vC=f.querySelector("#vSel")?cardOf(f.querySelector("#vSel")):[...f.querySelectorAll(".card")].find(c=>/speech voices/.test(c.textContent));if(vC){const h=vC.querySelector("h3");if(h)h.parentNode.remove();}
  const qz=f.querySelector("#quiz"),rx=f.querySelector("#rxCard");if(rx){const h3=rx.querySelector("h3");if(h3)h3.textContent="Pick a timeframe";}
  let sc=null;try{sc=sceneFor(cur.id);}catch{}
  const refs=typeof refsFor==="function"?refsFor(cur.id):[];
  const tabs=WTABS.filter(([k])=>k!=="rx"||rx);let tab="ov";try{tab=localStorage.getItem("td_wtab")||"ov";}catch{}if(!tabs.some(t=>t[0]===tab))tab="ov";
  const panel=(k,body)=>`<div class="wpanel" role="tabpanel" id="wp-${k}" data-wp="${k}" ${k===tab?"":"hidden"}>${body}</div>`;
  const order=[...LESSONS.slice(i+1),...LESSONS.slice(0,i)],up=order.slice(0,14);
  return `<div class="wl"><div class="wl-main">
   <div class="bc"><a href="#watch">Lessons</a>${ix("chev",12)}<span>${esc(cur.tag)}</span></div>
   <div id="mainPlayer"></div><div class="studio" id="studio" hidden></div>
   <div class="w-head"><h1 class="w-title">${esc(cur.t)}</h1><div class="w-meta"><span class="pill gold">${esc(cur.tag)}</span><span>${lLen(cur.id)}</span><span>${sc?sc.steps.length+" chapters":""}</span><span>${sc&&sc.draw?"Illustration":"Simulated chart"}</span></div></div>
   <div class="vbar" id="vbar" role="toolbar" aria-label="Lesson actions"><div class="seg" role="group" aria-label="How to watch">${ST_MODES.map(([k,l,ic])=>`<button data-vm="${k}" aria-pressed="false" title="${l}">${stIcon(ic)}<span>${l}</span></button>`).join("")}</div>
    <div class="vacts"><button class="vact" data-pip="1" aria-pressed="${pipOn()}" title="Keep the video playing in a small window when you scroll">${stIcon('<rect x="2" y="4" width="16" height="12" rx="2"/><rect x="10" y="10" width="6" height="4" rx="1" fill="currentColor"/>')}<span>Mini player</span></button>
     <button class="vact" data-wmark="${cur.id}"></button><a class="vact gold" href="#${nx.id}">${ix("next",16)}<span>Next lesson</span></a></div></div>
   <div class="wtabs" role="tablist" id="wTabs">${tabs.map(([k,l])=>`<button role="tab" data-wt="${k}" aria-selected="${k===tab}" aria-controls="wp-${k}">${k==="src"&&refs.length?`${l} <em>${refs.length}</em>`:l}</button>`).join("")}</div>
   ${panel("ov",`<div class="w-ov"><p class="w-desc">${esc(cur.d)}</p>${obj?`<div class="w-sec"><h3>What you'll learn</h3>${obj.outerHTML}</div>`:""}
     ${vC?`<details class="acc"><summary>${ix("vol",16)} Narrator voice and speed</summary><div class="in">${inner(vC)}</div></details>`:""}
     <p class="tiny muted">Keyboard: Space plays or pauses, arrow keys jump chapters, C toggles subtitles, M mutes, F goes full screen.</p></div>`)}
   ${panel("tx",txC?inner(txC):`<p class="muted">No transcript for this lesson.</p>`)}
   ${panel("qz",qz?inner(qz).replace(/^/,`<div class="quizbox" id="quiz">`)+"</div>":"")}
   ${rx?panel("rx",`<div class="card rx" id="rxCard" data-lesson="${rx.dataset.lesson}" data-tf="${rx.dataset.tf}">${rx.innerHTML}</div>`):""}
   ${panel("src",refs.length?`<p class="small muted">Trusted pages that explain this lesson's idea in more depth. They open in a new tab.</p><div class="ref-grid">${refs.map(refRow).join("")}</div><a class="btn sm ghost" href="#refs">Open the sources library ${ix("chev",14)}</a>`:`<p class="muted">See the <a href="#refs">sources library</a>.</p>`)}
  </div><aside class="wl-side" aria-label="Up next"><div class="un-h"><h2>Up next</h2><span>${LESSONS.filter(l=>lDone(l.id)).length}/${LESSONS.length} watched</span></div>
   <div class="un-list">${up.map((l,n)=>`<a class="un ${n===0?"first":""}" href="#${l.id}"><div class="un-th"><canvas data-th="${l.id}" aria-hidden="true"></canvas><span class="vc-dur">${lLen(l.id)}</span>${lDone(l.id)?`<i class="vc-pb"><i style="width:100%"></i></i>`:lProg(l.id)>0?`<i class="vc-pb"><i style="width:${Math.round(lProg(l.id)*100)}%"></i></i>`:""}</div>
     <div class="un-m"><b>${esc(l.t)}</b><span>${esc(l.tag)}</span>${lDone(l.id)?`<span class="un-ok">${ix("check",12)}Watched</span>`:""}</div></a>`).join("")}</div>
   <a class="btn ghost un-all" href="#watch">${ix("list",16)}All lessons</a></aside></div>`;};
 const _wa=AFTER.watch;AFTER.watch=sub=>{if(!sub)return catalogueAfter();const r=_wa(sub);const cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0];
  const b=$("[data-wmark]");if(b){wMarkPaint(b,cur.id);b.onclick=e=>{e.stopPropagation();S.prog=S.prog||{};S.prog[cur.id]=lDone(cur.id)?.5:1;(S.progAt=S.progAt||{})[cur.id]=Date.now();save();wMarkPaint(b,cur.id);toast(lDone(cur.id)?"Marked as watched":"Marked as not watched");};}
  const T=$("#wTabs");if(T)T.onclick=e=>{const t=e.target.closest("[data-wt]");if(!t)return;const k=t.dataset.wt;try{localStorage.setItem("td_wtab",k);}catch{}
    $$("#wTabs [data-wt]").forEach(x=>x.setAttribute("aria-selected",x===t));$$(".wpanel").forEach(p=>p.hidden=p.dataset.wp!==k);if(k==="rx")window.dispatchEvent(new Event("resize"));};
  return r;};}

/* ---------- 9. Today: hero + four tiles + shelves ---------- */
/* markets tile + headlines read the shared live snapshot (Zapier, see v6d.js); repainted in place when it refreshes */
function homeMkHTML(){const q=LM.quotes||{},pick=["NQ=F","ES=F","GC=F","EURUSD=X"],has=pick.some(x=>q[x]);
  const qrow=x=>{const w=WLALL.find(y=>y[0]===x)||[x,x],v=q[x];return `<div class="t-q"><span>${esc(w[1])}</span><b class="${v&&v.pct>0?"up-t":v&&v.pct<0?"down-t":""}">${v?lmPx(v.price):"–"}</b><em class="${v&&v.pct>0?"up-t":v&&v.pct<0?"down-t":""}">${v&&v.pct!=null?(v.pct>0?"+":"")+v.pct.toFixed(2)+"%":""}</em></div>`;};
  const at=LM.qAt,fr=has&&at&&typeof zAgo==="function"?`<span class="t-fresh">${zAgo(at)} · Yahoo via Zapier</span>`:"";
  return `<div class="t-qs">${pick.map(qrow).join("")}</div>${fr}<span class="tile-go">${has?"Open live markets":"Load live prices"}${ix("chev",14)}</span>`;}
function homeNewsHTML(){const n=(LM.news||[]).slice(0,4);
  return `<span class="tile-k">Headlines</span>${n.length?n.map(x=>`<a href="${esc((/^https?:\/\//i.test(String(x.link||""))?x.link:""))||"#news"}" target="_blank" rel="noopener">${x.hi?`<i class="zd-hi" title="High impact" aria-label="High impact"></i>`:""}${esc(x.title)}</a>`).join(""):`<p class="small muted">Headlines appear here once Live news loads through your Zapier connector.</p>`}<a class="small" href="#news">All news</a>`;}
VIEWS.home=()=>{const np=S.settings.region==="np",curPh=PATH.find(p=>!S.done.includes(p.id))||PATH[PATH.length-1],donePh=PATH.filter(p=>S.done.includes(p.id)).length,pct=Math.round(donePh/PATH.length*100);
  const s=jStats(),R=readiness(),rd=R.filter(r=>r[1]).length,hr=+new Intl.DateTimeFormat("en-AU",{timeZone:np?"Asia/Kathmandu":"Australia/Sydney",hour:"numeric",hour12:false}).format(new Date());
  const greet=hr<5?"Good evening":hr<12?"Good morning":hr<18?"Good afternoon":"Good evening",nm=(S.settings.name||"trader").split(" ")[0];
  const unw=LESSONS.filter(l=>!lDone(l.id)),{l:hl}=nextLesson();
  return `${head(np?"NEPSE mode · Kathmandu time":"Today · USD markets · Sydney time",`${greet}, ${esc(nm)}`,`One focus at a time. You're in <b>${esc(curPh.w)}: ${esc(curPh.t)}</b>.`)}
  ${heroHTML()}
  <div class="tiles">
   <a class="tile" href="#path"><span class="tile-k">Learning path</span><div class="tile-row"><div class="ring sm" style="--p:${pct}"><div>${pct}%</div></div><div><b>${esc(curPh.t)}</b><span>${esc(curPh.w)} · ${donePh} of ${PATH.length} phases done</span></div></div><span class="tile-go">Open the path${ix("chev",14)}</span></a>
   <a class="tile" href="#journal"><span class="tile-k">Journal</span><div class="tile-kpis"><div><b>${s.n}</b><span>Trades</span></div><div><b>${s.n?fmt(s.win*100,0)+"%":"–"}</b><span>Win rate</span></div><div><b class="${s.tot>0?"up-t":s.tot<0?"down-t":""}">${sgn(s.tot)}R</b><span>Total</span></div></div><span class="tile-go">Log a trade${ix("chev",14)}</span></a>
   <a class="tile" href="#path"><span class="tile-k">Ready for real money?</span><div class="tile-row"><div class="ring sm" style="--p:${Math.round(rd/R.length*100)}"><div>${rd}/${R.length}</div></div><div><b>${rd===R.length?"All checks pass":"Not yet"}</b><span>Every check must pass before live trading or a funded challenge.</span></div></div><span class="tile-go">See the checklist${ix("chev",14)}</span></a>
   <a class="tile" href="#live"><span class="tile-k">Markets</span><div id="tMk" class="t-mk">${homeMkHTML()}</div></a>
  </div>
  ${deskNotes.text?`<div class="callout info stack-s"><b>From the desk owner</b><div class="small">${md(deskNotes.text)}</div></div>`:""}
  ${shelf("next","Keep watching",`${unw.length} lessons left`,unw.filter(l=>l!==hl).slice(0,12).map(l=>vCard(l)),["All lessons","#watch"])}
  ${shelf("ttopics","New topics","Diagrams, rules and a quick quiz",TOPICS.map(tCard),["See all","#topics"])}
  <section class="core"><div class="shelf-h"><div><h2>The Core 5</h2><span>Master these before anything else</span></div></div><ol class="core-l">${CORE.map(([t,d])=>`<li><b>${t}</b><span>${d}</span></li>`).join("")}</ol></section>
  <details class="acc t-more"><summary>Headlines and sync</summary><div class="in"><div class="t-news" id="tNews">${homeNewsHTML()}</div>${devCardHTML()}</div></details>`;};
AFTER.home=()=>{thumbsInit();};

/* ---------- 10. page polish: readable ledes, page key on <html> ---------- */
function ledeFold(){$$("#app .head .lede").forEach(p=>{if(p.dataset.f)return;p.dataset.f="1";p.classList.add("fold");if(p.scrollHeight<=p.clientHeight+3){p.classList.remove("fold");return;}
  const b=document.createElement("button");b.className="lede-more";b.type="button";b.textContent="More";b.onclick=()=>{const o=p.classList.toggle("open");b.textContent=o?"Less":"More";};p.after(b);});}
{const _r=render;render=function(){document.documentElement.dataset.page=parseHash().page;document.documentElement.dataset.sub=parseHash().sub?"1":"";_r();try{ledeFold();}catch{}};}
shellInit();
