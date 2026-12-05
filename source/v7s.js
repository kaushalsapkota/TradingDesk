/* =====================================================================
   v7 S : You — settings, private profile, PIN lock, sign out on this
   device, data export and deletion, privacy policy, terms, disclaimer.
   Profile lives ONLY in the private per-user doc data/users/<id>/profile.
   Device preferences live in localStorage "td_prefs" and are exposed as
   window.TD_PREFS (event "td-prefs" on document when one changes).
   ===================================================================== */
const TS_VER="7.0",TS_DATE="2 November 2026";
Object.assign(IXP,{
 card:'<rect x="2.8" y="5" width="14.4" height="10" rx="2"/><path d="M2.8 8.4h14.4M5.6 12.2h3"/>',
 user:'<circle cx="10" cy="7" r="3.2"/><path d="M3.8 16.5c.9-3 3.3-4.6 6.2-4.6s5.3 1.6 6.2 4.6"/>',
 gear:'<circle cx="10" cy="10" r="2.6"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M4.9 15.1l1.4-1.4M13.7 6.3l1.4-1.4"/>',
 lock:'<rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>',
 shield:'<path d="M10 2.8 16 5v4.6c0 3.6-2.5 6.3-6 7.6-3.5-1.3-6-4-6-7.6V5z"/><path d="m7.4 10 1.9 1.9 3.4-3.6"/>',
 doc:'<path d="M5.5 2.8h6l3 3v11.4h-9z"/><path d="M11.5 2.8v3h3M8 10h4.5M8 13h4.5"/>',
 out:'<path d="M8 4H4.5v12H8"/><path d="M12 6.5 15.5 10 12 13.5M15.5 10H7.5"/>',
 dl:'<path d="M10 3.5v9M6.2 9 10 12.8 13.8 9"/><path d="M4 15.8h12"/>',
 sliders:'<path d="M4 6h6M14 6h2M4 14h2M10 14h6"/><circle cx="12" cy="6" r="1.8"/><circle cx="8" cy="14" r="1.8"/>',
 eye:'<path d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z"/><circle cx="10" cy="10" r="2.2"/>',
 info:'<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5M10 6.6h.01"/>',
 kbd:'<rect x="2.5" y="5" width="15" height="10" rx="2"/><path d="M5.5 8h.01M8.5 8h.01M11.5 8h.01M14.5 8h.01M6.5 12h7"/>',
 belloff:'<path d="M6 8a4 4 0 0 1 6.9-2.8M14 8.5c0 3.5 1.5 5 1.5 5h-11S6 12 6 8.6"/><path d="M8.5 16a1.6 1.6 0 0 0 3 0M3.5 3.5l13 13"/>',
 bin:'<path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10"/>',
 spark:'<path d="M10 3v3M10 14v3M3 10h3M14 10h3M5.3 5.3l2 2M12.7 12.7l2 2M5.3 14.7l2-2M12.7 7.3l2-2"/>',
 globe:'<circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3c2.5 2.5 2.5 11.5 0 14M10 3c-2.5 2.5-2.5 11.5 0 14"/>',
 back:'<path d="M12.5 4.5 7 10l5.5 5.5"/>'
});
ICON.settings='<circle cx="10" cy="10" r="2.6"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M4.9 15.1l1.4-1.4M13.7 6.3l1.4-1.4"/>';
{const g=NAV.find(x=>x[0]==="You");if(g)g[1].push(["settings","Settings"]);PAGES.push("settings","profile","privacy","terms","disclaimer");}
const TS_TITLES={settings:"Settings",profile:"Profile",privacy:"Privacy",terms:"Terms of use",disclaimer:"Disclaimer"};
{const _mn=markNav;markNav=function(){_mn.apply(this,arguments);try{const t=TS_TITLES[route.page];if(t&&route.page!=="settings")$("#topTitle").textContent=t;
  if(route.page==="profile"){const a=$('#nav .nav[data-k="settings"]');if(a)a.setAttribute("aria-current","page");}}catch(e){}};}

/* ---------- small utilities ---------- */
const tsWait=(p,ms,what)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej({code:"timeout",message:(what||"Request")+" timed out after "+Math.round(ms/1000)+" s"}),ms))]);
const tsLS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v;}catch{return d;}},set(k,v){try{localStorage.setItem(k,v);return true;}catch{return false;}},del(k){try{localStorage.removeItem(k);}catch{}},
  json(k,d){try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v;}catch{return d;}}};
const tsB64e=u=>{let s="";u.forEach(b=>s+=String.fromCharCode(b));return btoa(s);};
const tsB64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function tsInitials(n){const w=String(n||"").trim().split(/\s+/).filter(Boolean);if(!w.length)return "";return ((w[0][0]||"")+(w.length>1?w[w.length-1][0]:"")).toUpperCase();}
function tsAvatar(n,cls=""){const i=tsInitials(n);return `<span class="ts-av ${cls}" aria-hidden="true">${i?esc(i):ix("user",18)}</span>`;}
const tsSw=(id,on,lab)=>`<button type="button" class="ts-sw" role="switch" id="${id}" aria-checked="${on?"true":"false"}" aria-label="${esc(lab)}"><i></i></button>`;
const tsSeg=(key,opts,cur,lab)=>`<div class="ts-seg" role="radiogroup" aria-label="${esc(lab)}" data-seg="${key}">${opts.map(([v,l])=>`<button type="button" role="radio" data-v="${esc(v)}" aria-checked="${String(v)===String(cur)}">${esc(l)}</button>`).join("")}</div>`;

/* ---------- 1. device preferences ---------- */
const TSP_DEF={captions:true,autoplay:false,reduce:false,text:"m",tf:"5m",px:10,news:30,lockMin:15};
const TSP={...TSP_DEF,...tsLS.json("td_prefs",{})};
window.TD_PREFS=TSP;
function tsPrefSet(k,v){TSP[k]=v;tsLS.set("td_prefs",JSON.stringify(TSP));tsApplyPrefs();try{document.dispatchEvent(new CustomEvent("td-prefs",{detail:{key:k,value:v}}));}catch{}}
function tsApplyPrefs(){const d=document.documentElement;d.classList.toggle("td-rm",!!TSP.reduce);d.setAttribute("data-tdtext",TSP.text||"m");
  /* refresh intervals: v7s_post.py turns v6d's TTL constants into lets; if it didn't, these assignments throw and are ignored */
  try{ZQ_TTL=Math.max(600,(+TSP.px||10)*60);}catch(e){}try{ZN_TTL=Math.max(1800,(+TSP.news||30)*60);ZP_TTL=ZN_TTL;}catch(e){}}
tsApplyPrefs();
try{if(typeof LM==="object"&&LM&&["5m","15m","1h","4h","1d","1wk"].includes(TSP.tf))LM.tf=TSP.tf;}catch(e){}

/* captions default + autoplay next lesson: watch for players and end cards the player module renders */
let tsAutoT=0;
function tsPlayerPrefs(){const app=document.getElementById("app");if(!app)return;
  if(TSP.captions===false)app.querySelectorAll(".player:not([data-tscc])").forEach(p=>{p.dataset.tscc="1";const b=p.querySelector('[data-a="cc"]');if(b&&b.getAttribute("aria-pressed")==="true")b.click();});
  const nx=app.querySelector('.endcard [data-e="next"]');
  if(nx&&TSP.autoplay&&!nx.dataset.tsauto){nx.dataset.tsauto="1";const card=nx.closest(".endcard");const note=document.createElement("p");note.className="ts-auto";
    let n=5;note.innerHTML=`Next lesson in <b>${n}</b> s · <button type="button">Stay here</button>`;card.appendChild(note);
    clearInterval(tsAutoT);tsAutoT=setInterval(()=>{if(!document.body.contains(nx)){clearInterval(tsAutoT);return;}n--;const b=note.querySelector("b");if(b)b.textContent=n;if(n<=0){clearInterval(tsAutoT);nx.click();}},1000);
    note.querySelector("button").onclick=()=>{clearInterval(tsAutoT);note.textContent="Autoplay paused for this lesson.";};}}
{let q=0;const mo=new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{tsPlayerPrefs();}catch(e){}});});
  const a=document.getElementById("app");if(a)mo.observe(a,{childList:true,subtree:true});}

/* ---------- 2. Claude account + private profile ---------- */
const PF_DEF={name:"",country:"AU",tz:"Australia/Sydney",phone:"",focus:[],level:"",firm:"",goal:""};
const TSPF={state:"idle",id:null,signed:null,data:null,err:"",savedAt:0,me:null};
let tsCapsP=null;
function tsCaps(){if(tsCapsP)return tsCapsP;tsCapsP=(async()=>{const o={user:null,db:null,dl:null};if(!window.claude||!window.claude.use)return o;
  const g=async n=>{try{return await tsWait(window.claude.use(n),10000,n)||null;}catch{return null;}};
  [o.user,o.db,o.dl]=await Promise.all([g("user"),g("db"),g("downloads")]);return o;})();return tsCapsP;}
async function tsId(){const c=await tsCaps();if(!c.user||typeof c.user.id!=="function")return null;try{return (await tsWait(c.user.id(),10000,"Sign-in check"))||null;}catch{return null;}}
const tsFirst=()=>{const n=(TSPF.data&&TSPF.data.name)||tsLS.get("td_pname","");return String(n||"").trim().split(/\s+/)[0]||"";};
const tsFull=()=>((TSPF.data&&TSPF.data.name)||tsLS.get("td_pname","")||"").trim();
async function pfLoad(force){if(TSPF.state==="loading"||(TSPF.state==="ready"&&!force))return;TSPF.state="loading";TSPF.err="";tsPaintAll();
  try{const c=await tsCaps();const id=await tsId();TSPF.id=id;TSPF.signed=!!id;
    if(c.user&&typeof c.user.me==="function"){try{TSPF.me=await tsWait(c.user.me(),5000,"Profile");}catch{}}
    if(!id||!c.db){TSPF.state="nosign";TSPF.data=null;tsPaintAll();return;}
    const s=await tsWait(c.db.doc("data/users/"+id+"/profile").get(),10000,"Loading your profile");
    const d=s&&s.exists!==false&&s.data?s.data()||{}:{};
    TSPF.data={...PF_DEF,...d,focus:Array.isArray(d.focus)?d.focus:[]};
    if(!TSPF.data.name&&TSPF.me&&TSPF.me.name)TSPF.data.name=TSPF.me.name;
    TSPF.state="ready";tsCacheName();}
  catch(e){TSPF.state="error";TSPF.err=(e&&e.message)||"Couldn't load your profile";}
  tsPaintAll();if(route.page==="home"&&!busyPage())render();}
function tsCacheName(){const f=tsFirst();if(f)tsLS.set("td_pname",f);else tsLS.del("td_pname");}
async function pfSave(v){const c=await tsCaps();if(!TSPF.id||!c.db)throw {message:"Sign in to Claude to save a private profile"};
  const body={...v,updatedAt:new Date().toISOString()};
  await tsWait(c.db.doc("data/users/"+TSPF.id+"/profile").set(body),10000,"Saving");TSPF.data={...PF_DEF,...body};TSPF.savedAt=Date.now();tsCacheName();}

/* phone: optional, stored as E.164 (+ country code, 8 to 15 digits) */
const TS_DIAL={AU:"61",NP:"977",IN:"91",US:"1",CA:"1",GB:"44",NZ:"64",SG:"65",HK:"852",AE:"971",JP:"81",PH:"63",LK:"94",BD:"880",PK:"92",MY:"60",ID:"62",ZA:"27",DE:"49",FR:"33",IE:"353",QA:"974",SA:"966",KR:"82",CN:"86"};
function tsPhone(raw,cc){let s=String(raw||"").trim();if(!s)return {ok:true,v:""};
  if(/[^\d\s()+.\-]/.test(s))return {ok:false,msg:"Use digits only, starting with + and your country code."};
  s=s.replace(/[\s().\-]/g,"");if(s.startsWith("00"))s="+"+s.slice(2);
  if(!s.startsWith("+")){const d=TS_DIAL[cc];if(d&&s.startsWith("0"))s="+"+d+s.slice(1);else if(d)s="+"+d+s;else return {ok:false,msg:"Add your country code, for example +61 412 345 678."};}
  if(!/^\+[1-9]\d{7,14}$/.test(s))return {ok:false,msg:"That number doesn't look complete. Example: +61 412 345 678."};return {ok:true,v:s};}
const TS_CC="AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW".split(" ");
let tsCountryList=null;
function tsCountries(){if(tsCountryList)return tsCountryList;let dn=null;try{dn=new Intl.DisplayNames(["en"],{type:"region"});}catch{}
  tsCountryList=TS_CC.map(c=>[c,(dn&&dn.of(c))||c]).sort((a,b)=>a[1].localeCompare(b[1]));return tsCountryList;}
function tsZones(){let z=[];try{z=Intl.supportedValuesOf("timeZone");}catch{}if(!z.length)z=["Australia/Sydney","Australia/Melbourne","Australia/Brisbane","Australia/Perth","Australia/Adelaide","Asia/Kathmandu","Asia/Kolkata","Asia/Singapore","Asia/Tokyo","Europe/London","America/New_York","America/Chicago","Pacific/Auckland","UTC"];
  if(!z.includes("Australia/Sydney"))z.unshift("Australia/Sydney");return z;}
const TS_FOCUS=[["nq","Nasdaq futures (NQ)"],["es","S&P futures (ES)"],["gold","Gold (GC / XAU)"],["fx","Forex"]];
const TS_LEVEL=[["","Choose one"],["new","Brand new"],["learning","Learning, under 6 months"],["practising","Practising, 6 to 24 months"],["experienced","Experienced, 2+ years"]];

/* greeting on Today + name under the logo */
{const _h=VIEWS.home;VIEWS.home=function(){let h=_h.apply(this,arguments);const n=tsFirst();
  if(n)h=h.replace(/(<h1>Good (?:morning|afternoon|evening)), [^<]*(<\/h1>)/,(m,a,b)=>`${a}, ${esc(n)}${b}`);return h;};}

/* ---------- 3. PIN lock (this device only; PBKDF2-SHA-256, random salt) ---------- */
const LK_ITER=210000,TSLK={locked:false,last:Date.now(),hidAt:0,busy:false,view:"pin",entry:""};
const lkCfg=()=>tsLS.json("td_lock",null);
const lkOk=()=>!!(window.crypto&&crypto.subtle&&crypto.getRandomValues);
async function lkHash(pin,salt,iter){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:tsB64d(salt),iterations:iter},k,256);return tsB64e(new Uint8Array(bits));}
async function lkSet(pin){const salt=tsB64e(crypto.getRandomValues(new Uint8Array(16)));const hash=await lkHash(pin,salt,LK_ITER);
  if(tsLS.set("td_lock",JSON.stringify({v:1,salt,hash,iter:LK_ITER,len:pin.length,onOpen:true,at:Date.now()}))===false)return false;tsLS.del("td_lockf");return true;}
async function lkVerify(pin){const c=lkCfg();if(!c)return true;const h=await lkHash(pin,c.salt,c.iter||LK_ITER);let d=h.length^c.hash.length;for(let i=0;i<h.length;i++)d|=h.charCodeAt(i)^(c.hash.charCodeAt(i)||0);return d===0;}
const lkValid=p=>/^\d{4,6}$/.test(p);
function lkFails(){return tsLS.json("td_lockf",{n:0,until:0});}
function lkLock(why){if(!lkCfg()||TSLK.locked)return;TSLK.locked=true;TSLK.entry="";TSLK.view="pin";tsCloseMenu();tsCloseModal();
  try{if(window.speechSynthesis)speechSynthesis.cancel();}catch{}
  document.querySelectorAll(".topbar,.shell,#tabbar,#sgLayer").forEach(e=>{e.setAttribute("inert","");e.setAttribute("aria-hidden","true");});
  let o=document.getElementById("tsLock");if(!o){o=document.createElement("div");o.id="tsLock";o.className="ts-lock";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-labelledby","tsLockH");document.body.appendChild(o);}
  lkPaint();document.documentElement.classList.add("ts-locked");}
function lkUnlock(){TSLK.locked=false;TSLK.last=Date.now();const o=document.getElementById("tsLock");if(o)o.remove();document.documentElement.classList.remove("ts-locked");
  document.querySelectorAll(".topbar,.shell,#tabbar,#sgLayer").forEach(e=>{e.removeAttribute("inert");e.removeAttribute("aria-hidden");});}
function lkPaint(msg,bad){const o=document.getElementById("tsLock");if(!o)return;const c=lkCfg()||{len:4},n=tsFirst(),f=lkFails(),wait=Math.max(0,Math.ceil((f.until-Date.now())/1000));
  if(TSLK.view==="forgot"){o.innerHTML=`<div class="ts-lockcard"><span class="ts-lockic">${ix("lock",26)}</span><h2 id="tsLockH">Forgot your PIN?</h2>
    <p class="small muted">Your PIN only exists on this device, so it can't be emailed or recovered. To get back in, clear this device's copy of the Desk. That removes the PIN, your preferences and the cached copy of your progress and journal on this device.</p>
    <p class="small">Your synced profile, progress and journal stay in your Claude account and come back when the Desk reloads while you're signed in to Claude.</p>
    <div class="ts-btns"><button class="btn" type="button" data-lk="back">Cancel</button><button class="btn ts-danger" type="button" data-lk="wipe">Clear this device and unlock</button></div></div>`;}
  else{o.innerHTML=`<div class="ts-lockcard"><span class="ts-lockic">${ix("lock",26)}</span><h2 id="tsLockH">${n?"Welcome back, "+esc(n):"Desk locked"}</h2>
    <p class="small muted">Enter your ${c.len}-digit PIN to open the Desk.</p>
    <div class="ts-dots${bad?" bad":""}" aria-hidden="true">${Array.from({length:c.len},(_,i)=>`<i class="${i<TSLK.entry.length?"on":""}"></i>`).join("")}</div>
    <p class="ts-lkmsg small" role="status" aria-live="polite">${wait?`Too many tries. Try again in ${wait} s.`:esc(msg||"")}</p>
    <div class="ts-pad" role="group" aria-label="PIN keypad">${["1","2","3","4","5","6","7","8","9","","0","del"].map(k=>k===""?"<span></span>":k==="del"?`<button type="button" data-k="del" aria-label="Delete last digit">${ix("back",22)}</button>`:`<button type="button" data-k="${k}">${k}</button>`).join("")}</div>
    <button class="ts-link" type="button" data-lk="forgot">Forgot PIN?</button></div>`;
    if(wait){clearTimeout(TSLK.wt);TSLK.wt=setTimeout(()=>{if(TSLK.locked&&TSLK.view==="pin")lkPaint();},1000);}}
  o.onclick=lkClick;}
async function lkKey(k){if(TSLK.busy||TSLK.view!=="pin")return;const c=lkCfg();if(!c){lkUnlock();return;}const f=lkFails();if(f.until>Date.now()){lkPaint();return;}
  if(k==="del"){TSLK.entry=TSLK.entry.slice(0,-1);lkPaint();return;}if(!/^\d$/.test(k)||TSLK.entry.length>=c.len)return;TSLK.entry+=k;lkPaint();
  if(TSLK.entry.length===c.len){TSLK.busy=true;let ok=false;try{ok=await lkVerify(TSLK.entry);}catch{}TSLK.busy=false;TSLK.entry="";
    if(ok){tsLS.del("td_lockf");lkUnlock();toast("Unlocked");return;}
    const n=(f.n||0)+1,until=n>=5?Date.now()+Math.min(300,30*Math.pow(2,n-5))*1000:0;tsLS.set("td_lockf",JSON.stringify({n,until}));
    lkPaint(n>=5?"":`Wrong PIN. ${5-n} ${5-n===1?"try":"tries"} left before a short wait.`,true);}}
function lkClick(e){const k=e.target.closest("[data-k]");if(k){lkKey(k.dataset.k);return;}const a=e.target.closest("[data-lk]");if(!a)return;
  if(a.dataset.lk==="forgot"){TSLK.view="forgot";lkPaint();}else if(a.dataset.lk==="back"){TSLK.view="pin";lkPaint();}else if(a.dataset.lk==="wipe"){tsWipeLocal();tsReload();}}
document.addEventListener("keydown",e=>{if(!TSLK.locked)return;if(/^\d$/.test(e.key)){e.preventDefault();lkKey(e.key);}else if(e.key==="Backspace"){e.preventDefault();lkKey("del");}else if(e.key==="Escape"&&TSLK.view==="forgot"){TSLK.view="pin";lkPaint();}},true);
/* idle + background timers */
{const poke=()=>{TSLK.last=Date.now();};["pointerdown","keydown","wheel","touchstart"].forEach(t=>document.addEventListener(t,poke,{passive:true,capture:true}));
  setInterval(()=>{const m=+TSP.lockMin||0;if(m>0&&lkCfg()&&!TSLK.locked&&Date.now()-TSLK.last>m*60000)lkLock("idle");},15000);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){TSLK.hidAt=Date.now();return;}const m=+TSP.lockMin||0;if(m>0&&TSLK.hidAt&&Date.now()-TSLK.hidAt>m*60000)lkLock("away");TSLK.hidAt=0;});}
if(lkCfg()&&lkCfg().onOpen!==false)lkLock("open");

/* ---------- 4. this device: wipe (sign out / forgot PIN) ---------- */
function tsStopWrites(){try{clearTimeout(timers.s);clearTimeout(timers.j);}catch{}window.__tdWiped=true;}
{const _si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__tdWiped)return;return _si.call(this,k,v);};}
function tsWipeLocal(){tsStopWrites();try{localStorage.clear();}catch{}try{sessionStorage.clear();}catch{}}
function tsReload(){try{location.reload();}catch{}}
function tsDoneScreen(title,body){tsCloseMenu();tsCloseModal();lkUnlock();let o=document.getElementById("tsDone");if(!o){o=document.createElement("div");o.id="tsDone";o.className="ts-lock";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");document.body.appendChild(o);}
  document.querySelectorAll(".topbar,.shell").forEach(e=>{e.setAttribute("inert","");e.setAttribute("aria-hidden","true");});
  o.innerHTML=`<div class="ts-lockcard"><span class="ts-lockic">${ix("shield",26)}</span><h2>${title}</h2>${body}<div class="ts-btns"><button class="btn gold" type="button" id="tsReopen">Open the Desk again</button></div></div>`;
  o.querySelector("#tsReopen").onclick=tsReload;}
function tsSignOut(){tsWipeLocal();tsDoneScreen("Signed out on this device",`<p class="small muted">This device's copy of the Desk, your preferences and PIN have been cleared. Nothing synced to your Claude account was deleted.</p><p class="small muted">The Desk uses your Claude sign-in, so opening it again while signed in to Claude brings your data back. To sign out completely, also sign out of Claude from Claude's own account menu.</p>`);}

/* ---------- 5. modal + account menu ---------- */
function tsModal(title,html,onMount){tsCloseModal();const o=document.createElement("div");o.id="tsModal";o.className="ts-modal";
  o.innerHTML=`<div class="ts-mcard" role="dialog" aria-modal="true" aria-labelledby="tsMH"><div class="ts-mhead"><h3 id="tsMH">${title}</h3><button class="iconbtn" type="button" data-x aria-label="Close">${ix("x",18)}</button></div><div class="ts-mbody">${html}</div></div>`;
  document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-x]"))tsCloseModal();});
  tsModal.prev=document.activeElement;const f=o.querySelector("[data-first]")||o.querySelector("button");f&&f.focus();onMount&&onMount(o);return o;}
function tsCloseModal(){const o=document.getElementById("tsModal");if(o){o.remove();try{tsModal.prev&&tsModal.prev.focus();}catch{}}}
function tsSignOutAsk(){tsModal("Sign out on this device?",`<p class="small">This clears this device's copy of the Desk: cached progress and journal, preferences, display name and PIN lock. Your synced data stays safe in your Claude account.</p>
  <div class="ts-btns"><button class="btn" type="button" data-x data-first>Cancel</button><button class="btn ts-danger" type="button" id="tsSoGo">${ix("out",18)} Sign out on this device</button></div>`,o=>{o.querySelector("#tsSoGo").onclick=tsSignOut;});}
function tsKeys(){const R=[["/","Search lessons, topics and pages"],["?","Show these shortcuts"],[",","Open Settings"],["Shift + L","Lock the Desk (when a PIN is set)"],["Esc","Close menus and dialogs"]],
  P=[["Space or K","Play or pause a lesson"],["Left / Right","Previous or next chapter"],["F","Full screen"],["C","Captions on or off"],["M","Narration on or off"],[">","Change speed"],["0","Restart from the beginning"]];
  const t=a=>`<dl class="ts-keys">${a.map(([k,d])=>`<div><dt>${k.split(" ").map((x,i,arr)=>arr.length>1&&/^(or|\+|\/)$/.test(x)?`<span>${x}</span>`:`<kbd>${esc(x)}</kbd>`).join(" ")}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`;
  tsModal("Keyboard shortcuts",`<h4 class="ts-kh">Anywhere</h4>${t(R)}<h4 class="ts-kh">While a lesson plays</h4>${t(P)}`);}
document.addEventListener("keydown",e=>{if(TSLK.locked||e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target;if(tg&&tg.closest&&tg.closest("input,textarea,select,[contenteditable]"))return;
  if(e.key==="?"){e.preventDefault();tsKeys();}else if(e.key===","){e.preventDefault();go("settings");}else if(e.key==="L"&&e.shiftKey&&lkCfg()){e.preventDefault();lkLock("key");}
  else if(e.key==="Escape"){tsCloseMenu();tsCloseModal();}});

function tsAcctBtn(){const r=document.querySelector(".tb-right")||document.querySelector(".topbar");if(!r)return;let b=document.getElementById("acctBtn");
  if(!b){b=document.createElement("button");b.id="acctBtn";b.type="button";b.className="iconbtn ts-acct";b.setAttribute("aria-haspopup","menu");b.setAttribute("aria-expanded","false");r.appendChild(b);
    b.onclick=e=>{e.stopPropagation();document.getElementById("acctMenu")?tsCloseMenu():tsOpenMenu();};}
  const n=tsFull();b.innerHTML=tsAvatar(n,"sm");b.setAttribute("aria-label",n?"Account: "+n:"Account and settings");b.title=n||"Account";
  const lg=document.querySelector(".tb-logo small");if(lg&&tsFirst())lg.textContent=tsFirst();}
function tsOpenMenu(){tsCloseMenu();const b=document.getElementById("acctBtn");const m=document.createElement("div");m.id="acctMenu";m.className="ts-menu";m.setAttribute("role","menu");
  const n=tsFull(),pin=lkCfg();
  m.innerHTML=`<div class="ts-mwho">${tsAvatar(n)}<div><b>${esc(n||"Your Desk")}</b><span class="tiny muted">${TSPF.signed?"Signed in with Claude":TSPF.signed===false?"Not signed in · this device only":"Checking sign-in"}</span></div></div>
   <a role="menuitem" href="#profile">${ix("user",18)} Profile</a><a role="menuitem" href="#settings">${ix("gear",18)} Settings</a><a role="menuitem" href="#privacy">${ix("shield",18)} Privacy</a><a role="menuitem" href="#terms">${ix("doc",18)} Terms of use</a>
   <hr>${pin?`<button role="menuitem" type="button" data-m="lock">${ix("lock",18)} Lock Desk now</button>`:`<a role="menuitem" href="#settings" data-m="pin">${ix("lock",18)} Set up a PIN lock</a>`}
   <button role="menuitem" type="button" data-m="out">${ix("out",18)} Sign out on this device</button>`;
  document.body.appendChild(m);if(b){b.setAttribute("aria-expanded","true");const r=b.getBoundingClientRect();m.style.top=Math.round(r.bottom+8)+"px";m.style.right=Math.max(8,Math.round(innerWidth-r.right))+"px";}
  m.onclick=e=>{const a=e.target.closest("[data-m]"),l=e.target.closest("a");tsCloseMenu();if(a&&a.dataset.m==="lock"){lkLock("menu");return;}if(a&&a.dataset.m==="out"){tsSignOutAsk();return;}
    if(a&&a.dataset.m==="pin")TSS.focus="security";if(l&&l.getAttribute("href")===location.hash){e.preventDefault();render();window.scrollTo(0,0);}};
  const f=m.querySelector("[role=menuitem]");f&&f.focus();
  m.addEventListener("keydown",e=>{const it=[...m.querySelectorAll("[role=menuitem]")],i=it.indexOf(document.activeElement);if(e.key==="ArrowDown"){e.preventDefault();it[(i+1)%it.length].focus();}else if(e.key==="ArrowUp"){e.preventDefault();it[(i-1+it.length)%it.length].focus();}});}
function tsCloseMenu(){const m=document.getElementById("acctMenu");if(m)m.remove();const b=document.getElementById("acctBtn");if(b)b.setAttribute("aria-expanded","false");}
document.addEventListener("click",e=>{if(!e.target.closest("#acctMenu,#acctBtn"))tsCloseMenu();});
window.addEventListener("hashchange",tsCloseMenu);

/* ---------- 6. the Settings page ---------- */
const TSS={focus:"",prof:"idle",pmsg:"",pin:"",pinMsg:"",exp:"",del:"",delMsg:""};
const TS_SECS=[["profile","Profile","user"],["security","Sign-in & security","shield"],["prefs","Preferences","sliders"],["access","Accessibility","eye"],["notif","Notifications","belloff"],["data","Data & privacy","dl"],["about","About & support","info"]];
const TS_NEW=[["2 Nov 2026","Settings, a private profile, PIN lock, data export and deletion, and plain-English privacy, terms and disclaimer pages."],
  ["2 Nov 2026","The course is now a syllabus: 11 modules, units from zero to funded, and one clear next unit everywhere."],
  ["2 Nov 2026","Smoother video lessons on phones, three narrator voices and the Studio series of animated lessons."],
  ["2 Nov 2026","Live prices, news and prediction-market odds through your Zapier connector, cached so nothing polls."],
  ["1 Nov 2026","Glass design, a searchable top bar, real chart examples and a 100-source library."]];
const tsSecHead=(id,t,ic,sub)=>`<header class="ts-sh"><span class="ts-shic">${ix(ic,18)}</span><div><h2 id="ts-h-${id}">${t}</h2>${sub?`<p class="small muted">${sub}</p>`:""}</div></header>`;
const tsRow=(t,d,ctl,cls="")=>`<div class="ts-row ${cls}"><div class="ts-rt"><b>${t}</b>${d?`<span class="small muted">${d}</span>`:""}</div><div class="ts-rc">${ctl}</div></div>`;

function tsProfileHTML(){const st=TSPF.state;
  if(st==="idle"||st==="loading")return `<div class="ts-skel" role="status" aria-live="polite"><span class="ts-spin"></span> Loading your private profile…</div>`;
  if(st==="error")return `<div class="ts-alert bad" role="alert"><b>Couldn't load your profile.</b> <span class="small">${esc(TSPF.err)}. Your profile is only stored in your Claude account, so it needs a connection.</span><button class="btn" type="button" id="pfRetry">Try again</button></div>`;
  if(st==="nosign")return `<div class="ts-alert"><b>Sign in to Claude to keep a private profile.</b><span class="small">Your profile is only saved in your own private area of your Claude account, never on this device. Open the Desk in Claude while signed in, then come back here.</span></div>`;
  const p=TSPF.data||PF_DEF,cs=tsCountries(),zs=tsZones();
  return `<form id="pfForm" class="ts-form" novalidate>
   <div class="ts-f ts-wide"><label for="pfName">Display name</label><input id="pfName" name="name" autocomplete="name" maxlength="60" value="${esc(p.name)}" placeholder="Your name"><span class="ts-hint">Used for your greeting on Today and on your avatar.</span></div>
   <div class="ts-f"><label for="pfCountry">Country</label><select id="pfCountry" name="country" autocomplete="country">${cs.map(([c,n])=>`<option value="${c}"${c===p.country?" selected":""}>${esc(n)}</option>`).join("")}</select></div>
   <div class="ts-f"><label for="pfTz">Time zone</label><select id="pfTz" name="tz">${zs.map(z=>`<option${z===p.tz?" selected":""}>${esc(z)}</option>`).join("")}</select></div>
   <div class="ts-f ts-wide"><label for="pfPhone">Phone <span class="muted">(optional)</span></label><input id="pfPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="22" value="${esc(p.phone)}" placeholder="+61 412 345 678" aria-describedby="pfPhoneH"><span class="ts-hint" id="pfPhoneH">Saved only in your private profile. The Desk never calls, texts or shares it.</span></div>
   <fieldset class="ts-f ts-wide"><legend>Trading focus</legend><div class="ts-chips">${TS_FOCUS.map(([k,l])=>`<label class="ts-chip"><input type="checkbox" name="focus" value="${k}"${p.focus.includes(k)?" checked":""}><span>${l}</span></label>`).join("")}</div></fieldset>
   <div class="ts-f"><label for="pfLevel">Experience</label><select id="pfLevel" name="level">${TS_LEVEL.map(([k,l])=>`<option value="${k}"${k===p.level?" selected":""}>${l}</option>`).join("")}</select></div>
   <div class="ts-f"><label for="pfFirm">Prop firm <span class="muted">(optional)</span></label><input id="pfFirm" name="firm" maxlength="60" value="${esc(p.firm)}" placeholder="e.g. Topstep, Apex"></div>
   <div class="ts-f ts-wide"><label for="pfGoal">Goal</label><textarea id="pfGoal" name="goal" maxlength="280" rows="3" placeholder="e.g. Pass a 50K evaluation by June with no rule breaks">${esc(p.goal)}</textarea></div>
   <div class="ts-fbar ts-wide"><button class="btn gold" type="submit" id="pfSave">Save profile</button><span class="ts-pstate small" id="pfState" role="status" aria-live="polite">${tsPState()}</span></div>
  </form>`;}
function tsPState(){if(TSS.prof==="saving")return `<span class="ts-spin"></span> Saving…`;if(TSS.prof==="error")return `<span class="down-t">${esc(TSS.pmsg)}</span>`;
  if(TSS.prof==="saved")return `<span class="up-t">${ix("check",16)} Saved to your private profile</span>`;return TSPF.data&&TSPF.data.updatedAt?`<span class="muted">Last saved ${esc(new Date(TSPF.data.updatedAt).toLocaleString("en-AU",{dateStyle:"medium",timeStyle:"short"}))}</span>`:"";}

function tsSecurityHTML(){const c=lkCfg(),signed=TSPF.signed;
  const acct=`<div class="ts-acctrow"><span class="ts-dot ${signed?"on":signed===false?"off":""}"></span><div><b>${signed?"Signed in with your Claude account":signed===false?"Not signed in":"Checking your sign-in…"}</b>
    <span class="small muted">${signed?"The Desk never sees a password. Claude handles sign-in, and your data is kept in your private area of the Desk's storage.":signed===false?"Without a Claude sign-in, everything stays on this device only and your profile can't be saved.":""}</span></div></div>`;
  let pin;
  if(!lkOk())pin=`<p class="small muted">PIN lock needs a secure browser feature that isn't available here.</p>`;
  else if(TSS.pin==="set"||TSS.pin==="change")pin=`<form id="lkForm" class="ts-form ts-pinform" novalidate>${TSS.pin==="change"?`<div class="ts-f"><label for="lkOld">Current PIN</label><input id="lkOld" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]*"></div>`:""}
     <div class="ts-f"><label for="lkNew">New PIN (4 to 6 digits)</label><input id="lkNew" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]*"></div>
     <div class="ts-f"><label for="lkNew2">Type it again</label><input id="lkNew2" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]*"></div>
     <div class="ts-fbar ts-wide"><button class="btn gold" type="submit">Save PIN</button><button class="btn" type="button" data-pin="cancel">Cancel</button><span class="small down-t" role="alert">${esc(TSS.pinMsg)}</span></div></form>`;
  else if(TSS.pin==="remove")pin=`<form id="lkRm" class="ts-form ts-pinform" novalidate><div class="ts-f"><label for="lkRmP">Current PIN</label><input id="lkRmP" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]*"></div>
     <div class="ts-fbar ts-wide"><button class="btn ts-danger" type="submit">Remove PIN</button><button class="btn" type="button" data-pin="cancel">Cancel</button><span class="small down-t" role="alert">${esc(TSS.pinMsg)}</span></div></form>`;
  else pin=c?`<div class="ts-btns"><button class="btn gold" type="button" data-pin="lock">${ix("lock",18)} Lock now</button><button class="btn" type="button" data-pin="change">Change PIN</button><button class="btn" type="button" data-pin="remove">Remove PIN</button></div>`
     :`<div class="ts-btns"><button class="btn gold" type="button" data-pin="set">${ix("lock",18)} Set up a PIN</button></div>`;
  return `${acct}
   <div class="ts-sub"><h3>PIN lock on this device</h3><p class="small muted">A privacy screen for when someone else picks up your phone or laptop. The PIN is never stored: only a salted, slow hash of it stays on this device, so it can't be read back. It isn't a substitute for your Claude sign-in, which is what actually protects your synced data.</p>
   ${c?tsRow("Status",`On · ${c.len}-digit PIN set ${new Date(c.at).toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"})}`,`<span class="pill gold">Locked on open</span>`):""}
   ${pin}
   ${c?tsRow("Lock after I'm away","Locks when the Desk sits idle or in the background this long.",`<select id="tsLockMin" class="ts-sel" aria-label="Auto-lock after">${[[1,"1 minute"],[5,"5 minutes"],[15,"15 minutes"],[30,"30 minutes"],[60,"1 hour"],[0,"Only when opened"]].map(([v,l])=>`<option value="${v}"${+TSP.lockMin===v?" selected":""}>${l}</option>`).join("")}</select>`):""}</div>
   <div class="ts-sub"><h3>Sign out on this device</h3><p class="small muted">Clears this device's copy of the Desk, your preferences and PIN, then closes the Desk. Your synced data stays in your Claude account.</p><div class="ts-btns"><button class="btn" type="button" id="tsSo">${ix("out",18)} Sign out on this device</button></div></div>`;}

function tsPrefsHTML(){const th=THEME();
  return `${tsRow("Theme","Automatic follows your device's light or dark setting.",tsSeg("theme",[["system","Auto"],["light","Light"],["dark","Dark"]],th,"Theme"))}
  <div class="ts-sub"><h3>Lessons</h3>${typeof voiceCard==="function"?voiceCard():""}
   ${tsRow("Captions","Show captions when a lesson starts. You can still toggle them in the player.",tsSw("tsCap",TSP.captions!==false,"Captions on by default"))}
   ${tsRow("Autoplay next lesson","When a lesson ends, start the next one after 5 seconds.",tsSw("tsAuto",!!TSP.autoplay,"Autoplay next lesson"))}</div>
  <div class="ts-sub"><h3>Charts and live data</h3>
   ${tsRow("Default chart timeframe","Where Live markets charts start.",`<select id="tsTf" class="ts-sel" aria-label="Default chart timeframe">${[["5m","5 minutes"],["15m","15 minutes"],["1h","1 hour"],["4h","4 hours"],["1d","Daily"],["1wk","Weekly"]].map(([v,l])=>`<option value="${v}"${TSP.tf===v?" selected":""}>${l}</option>`).join("")}</select>`)}
   ${tsRow("Refresh prices","Each refresh uses one Zapier task, so the Desk only fetches when a page opens and the data is older than this.",tsSeg("px",[[10,"10 min"],[15,"15 min"],[30,"30 min"]],TSP.px,"Price refresh interval"))}
   ${tsRow("Refresh news and odds","Headlines and prediction-market odds.",tsSeg("news",[[30,"30 min"],[60,"60 min"]],TSP.news,"News refresh interval"))}
   ${tsRow("Currency","Markets on the Desk are quoted in US dollars.",`<span class="pill">USD</span>`)}
   ${tsRow("Clock","Times on the Desk are shown in Sydney time and switch between AEST and AEDT automatically.",`<span class="pill">Sydney</span>`)}</div>`;}

function tsAccessHTML(){return `${tsRow("Text size","Makes text across the Desk larger.",tsSeg("text",[["m","Default"],["l","Large"],["xl","Larger"]],TSP.text,"Text size"))}
  ${tsRow("Reduce motion","Turns off animated transitions. Lesson videos still play.",tsSw("tsRm",!!TSP.reduce,"Reduce motion"))}
  ${tsRow("Keyboard shortcuts","Press ? anywhere to see them.",`<button class="btn" type="button" id="tsKeys">${ix("kbd",18)} Show shortcuts</button>`)}
  ${tsRow("Reset layout and tips","Brings back the default lesson view, menu width, world clock and chart choices on this device.",`<button class="btn" type="button" id="tsReset">Reset</button>`)}`;}

function tsDataHTML(){const sync=($("#syncState")||{}).textContent||"";
  const rows=[["Profile: name, country, time zone, phone, focus, experience, prop firm, goal","Your private area in the Desk's storage on Claude","Only you"],
   ["Course progress, flashcards, notes, trainer score","Your private area, plus a copy on this device","Only you"],
   ["Trade journal","Your private area, plus a copy on this device","Only you"],
   ["Saved market data (prices, headlines, odds)","Your private area","Only you"],
   ["Preferences: theme, voice, captions, text size, refresh","This device only","Anyone using this device"],
   ["PIN lock","This device only, as a salted hash. The PIN itself is never stored.","Nobody can read it back"],
   ["Shared desk notes","The Desk's shared storage","Everyone the Desk is shared with. Only editors can change them."],
   ["Your Claude password","Never seen by the Desk","Claude handles sign-in"]];
  return `${tsRow("Sync status",esc(sync)||"Checking…",`<span class="ts-dot ${TSPF.signed?"on":"off"}"></span>`)}
  <div class="ts-sub"><h3>What's stored where</h3><div class="ts-tbl" role="table" aria-label="What's stored where"><div class="ts-tr ts-th" role="row"><span role="columnheader">What</span><span role="columnheader">Where</span><span role="columnheader">Who can see it</span></div>
   ${rows.map(r=>`<div class="ts-tr" role="row">${r.map((c,i)=>`<span role="cell"${i?` data-l="${i===1?"Where":"Who"}"`:""}>${esc(c)}</span>`).join("")}</div>`).join("")}</div>
   <p class="small muted">No ads, no analytics, no trackers and no cookies. Nothing is sold or shared. Read the <a href="#privacy">privacy policy</a>.</p></div>
  <div class="ts-sub"><h3>Download my data</h3><p class="small muted">A JSON file with your profile, progress, notes, journal and preferences.</p>
   <div class="ts-btns"><button class="btn gold" type="button" id="tsExp">${ix("dl",18)} Download my data</button><span class="small" role="status" aria-live="polite" id="tsExpMsg">${esc(TSS.exp)}</span></div><div id="tsExpBox"></div></div>
  <div class="ts-sub ts-dz"><h3>Delete my data</h3><p class="small muted">Permanently deletes your private profile, progress, notes, journal and saved market data from your Claude account, and everything the Desk keeps on this device. This can't be undone. Download your data first if you want a copy.</p>
   <div class="ts-f"><label for="tsDelIn">Type <b>DELETE</b> to confirm</label><input id="tsDelIn" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(TSS.del)}"></div>
   <div class="ts-btns"><button class="btn ts-danger" type="button" id="tsDel"${TSS.del==="DELETE"?"":" disabled"}>${ix("bin",18)} Delete everything</button><span class="small" role="status" aria-live="polite" id="tsDelMsg">${esc(TSS.delMsg)}</span></div></div>`;}

function tsAboutHTML(){return `${tsRow("Version",`Trading Desk ${TS_VER} · ${TS_DATE}`,`<span class="pill">v${TS_VER}</span>`)}
  <div class="ts-sub"><h3>What's new</h3><ol class="ts-new">${TS_NEW.map(([d,t])=>`<li><span class="tiny muted mono">${d}</span><span class="small">${esc(t)}</span></li>`).join("")}</ol></div>
  <div class="ts-sub"><h3>Policies and sources</h3><div class="ts-links"><a href="#privacy">${ix("shield",18)} Privacy policy</a><a href="#terms">${ix("doc",18)} Terms of use</a><a href="#disclaimer">${ix("warn",18)} Disclaimer</a><a href="#refs">${ix("book",18)} Sources library</a></div>
   <p class="small muted">The Desk is for education only. It isn't financial advice, and trading can lose you money. Read the <a href="#disclaimer">disclaimer</a>.</p></div>`;}

/* other parts of the site can add or hide sections: window.TS_EXTRA={secs:[[key,label,icon,after]],body:{key:fn},subs:{key:text},hide:[key]} */
const tsSecs=()=>{const x=window.TS_EXTRA,list=TS_SECS.filter(a=>!(x&&x.hide&&x.hide.includes(a[0])));if(x&&x.secs)x.secs.forEach(([k,l,ic,after])=>{if(list.some(a=>a[0]===k))return;const i=list.findIndex(a=>a[0]===after);list.splice(i<0?list.length:i+1,0,[k,l,ic]);});return list;};
function tsSettingsView(sub,isProfile){const n=tsFull(),signed=TSPF.signed;
  const body={...((window.TS_EXTRA&&window.TS_EXTRA.body)||{}),profile:tsProfileHTML,security:tsSecurityHTML,prefs:tsPrefsHTML,access:tsAccessHTML,
    notif:()=>`<p class="small">The Desk sends no notifications, emails, texts or pop-ups, by design. Check in when it suits you: Today shows what changed and what's next.</p>`,data:tsDataHTML,about:tsAboutHTML};
  const subs={profile:"Private to you. Stored only in your Claude account.",security:"Claude sign-in, PIN lock and signing out on this device.",prefs:"How lessons, charts and live data behave on this device.",access:"",notif:"",data:"Export, delete and see exactly what's kept.",about:"",...((window.TS_EXTRA&&window.TS_EXTRA.subs)||{})};
  return `<div class="ts-page">${head("You",isProfile?"Profile":"Settings",isProfile?"Your name, country and trading focus. Kept private in your Claude account.":"Your profile, sign-in, preferences and data, in one place.")}
  <section class="ts-hero" aria-label="Account"><span class="ts-avwrap">${tsAvatar(n,"lg")}</span><div class="ts-hwho"><b class="ts-hname">${esc(n||"Add your name")}</b>
    <span class="small muted">${signed?"Signed in with Claude · profile private to you":signed===false?"Not signed in · saved on this device only":"Checking sign-in…"}</span></div>
    <div class="ts-hact">${lkCfg()?`<button class="btn" type="button" data-pin="lock">${ix("lock",18)} Lock</button>`:""}<a class="btn" href="#privacy">${ix("shield",18)} Privacy</a></div></section>
  <div class="ts-grid"><nav class="ts-toc" aria-label="Settings sections">${tsSecs().map(([k,l,ic])=>`<a href="#settings" data-sec="${k}">${ix(ic,18)}<span>${l}</span></a>`).join("")}</nav>
   <div class="ts-secs">${tsSecs().map(([k,l,ic])=>`<section class="ts-sec card" id="ts-${k}" aria-labelledby="ts-h-${k}">${tsSecHead(k,l,ic,subs[k])}<div class="ts-body" data-body="${k}">${body[k]()}</div></section>`).join("")}</div></div></div>`;}
VIEWS.settings=sub=>tsSettingsView(sub,false);
VIEWS.profile=sub=>tsSettingsView(sub,true);
function tsRepaint(k){const b=document.querySelector(`[data-body="${k}"]`);if(!b)return;const f={profile:tsProfileHTML,security:tsSecurityHTML,data:tsDataHTML}[k];if(f){b.innerHTML=f();tsBind();}}
function tsPaintAll(){try{tsAcctBtn();}catch(e){}if(route.page==="settings"||route.page==="profile"){
  const h=document.querySelector(".ts-hero");if(h){const n=tsFull();h.querySelector(".ts-avwrap").innerHTML=tsAvatar(n,"lg");h.querySelector(".ts-hname").textContent=n||"Add your name";
    h.querySelector(".ts-hwho .small").textContent=TSPF.signed?"Signed in with Claude · profile private to you":TSPF.signed===false?"Not signed in · saved on this device only":"Checking sign-in…";}
  const a=document.activeElement;if(!(a&&a.closest&&a.closest("#pfForm")))tsRepaint("profile");if(!(a&&a.closest&&a.closest("#lkForm,#lkRm")))tsRepaint("security");}}

function tsBind(){const app=$("#sgLayer")||$("#app");if(!app)return;
  app.querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();const s=document.getElementById("ts-"+a.dataset.sec);if(s){s.scrollIntoView({behavior:TSP.reduce?"auto":"smooth",block:"start"});app.querySelectorAll("[data-sec]").forEach(x=>x.removeAttribute("aria-current"));a.setAttribute("aria-current","true");}});
  app.querySelectorAll(".ts-seg").forEach(g=>g.onclick=e=>{const b=e.target.closest("[data-v]");if(!b)return;const k=g.dataset.seg,v=b.dataset.v;
    g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));
    if(k==="theme"){tsLS.set("td_theme",v);applyTheme();try{thmPaint();}catch{}}else tsPrefSet(k,k==="px"||k==="news"?+v:v);
    toast(k==="text"?"Text size updated":k==="theme"?"Theme updated":"Saved on this device");});
  app.querySelectorAll(".ts-seg").forEach(g=>g.onkeydown=e=>{if(!/Arrow(Left|Right)/.test(e.key))return;const it=[...g.querySelectorAll("[data-v]")],i=it.findIndex(x=>x.getAttribute("aria-checked")==="true"),n=it[(i+(e.key==="ArrowRight"?1:-1)+it.length)%it.length];n.focus();n.click();e.preventDefault();});
  const sw=(id,k,msg)=>{const b=document.getElementById(id);if(b)b.onclick=()=>{const on=b.getAttribute("aria-checked")!=="true";b.setAttribute("aria-checked",String(on));tsPrefSet(k,on);toast(msg(on));};};
  sw("tsCap","captions",o=>o?"Captions on when lessons start":"Captions off when lessons start");sw("tsAuto","autoplay",o=>o?"Next lesson plays automatically":"Autoplay off");sw("tsRm","reduce",o=>o?"Motion reduced":"Motion back on");
  const tf=$("#tsTf");if(tf)tf.onchange=()=>{tsPrefSet("tf",tf.value);try{LM.tf=tf.value;}catch{}toast("Default timeframe saved");};
  const lm=$("#tsLockMin");if(lm)lm.onchange=()=>{tsPrefSet("lockMin",+lm.value);toast("Auto-lock updated");};
  if(typeof bindVoice==="function"&&$("#vSel")&&!$("#vSel").dataset.tsb){$("#vSel").dataset.tsb="1";try{bindVoice();}catch(e){}}
  const k=$("#tsKeys");if(k)k.onclick=tsKeys;
  const rs=$("#tsReset");if(rs)rs.onclick=()=>{["td_nb","td_navmini","td_view","sy_view","td_wtab","td_pip","td_rxtf","lmbig"].forEach(tsLS.del);document.documentElement.classList.remove("navmini");delete document.documentElement.dataset.nb;toast("Layout and tips reset on this device");};
  const so=$("#tsSo");if(so)so.onclick=tsSignOutAsk;
  app.querySelectorAll("[data-pin]").forEach(b=>b.onclick=()=>{const a=b.dataset.pin;if(a==="lock"){lkLock("button");return;}TSS.pin=a==="cancel"?"":a;TSS.pinMsg="";tsRepaint("security");const f=$("#lkOld")||$("#lkNew")||$("#lkRmP");f&&f.focus();});
  const lf=$("#lkForm");if(lf)lf.onsubmit=async e=>{e.preventDefault();const o=$("#lkOld"),a=$("#lkNew").value.trim(),b=$("#lkNew2").value.trim();const fail=m=>{TSS.pinMsg=m;tsRepaint("security");};
    if(o&&!(await lkVerify(o.value.trim())))return fail("Current PIN is wrong.");if(!lkValid(a))return fail("Use 4 to 6 digits.");if(/^(\d)\1+$/.test(a)||"0123456789".includes(a)||"9876543210".includes(a))return fail("Pick something less easy to guess.");
    if(a!==b)return fail("The two PINs don't match.");if(!(await lkSet(a)))return fail("This browser couldn't save the PIN (storage is full or blocked). Free some space and try again.");TSS.pin="";TSS.pinMsg="";tsPrefSet("lockMin",TSP.lockMin);tsRepaint("security");toast("PIN set. The Desk locks when it opens and after you're away.");};
  const rm=$("#lkRm");if(rm)rm.onsubmit=async e=>{e.preventDefault();if(!(await lkVerify($("#lkRmP").value.trim()))){TSS.pinMsg="Current PIN is wrong.";tsRepaint("security");return;}tsLS.del("td_lock");tsLS.del("td_lockf");TSS.pin="";tsRepaint("security");toast("PIN removed");};
  const rt=$("#pfRetry");if(rt)rt.onclick=()=>pfLoad(true);
  const pf=$("#pfForm");if(pf){pf.onsubmit=tsSubmitProfile;const ph=$("#pfPhone");if(ph)ph.onblur=()=>{const r=tsPhone(ph.value,$("#pfCountry").value);ph.setAttribute("aria-invalid",String(!r.ok));$("#pfPhoneH").textContent=r.ok?(r.v?"Will be saved as "+r.v+". Only in your private profile.":"Saved only in your private profile. The Desk never calls, texts or shares it."):r.msg;$("#pfPhoneH").classList.toggle("down-t",!r.ok);};
    pf.oninput=()=>{if(TSS.prof==="saved"||TSS.prof==="error"){TSS.prof="idle";$("#pfState").innerHTML=tsPState();}};}
  const ex=$("#tsExp");if(ex)ex.onclick=tsExport;
  const di=$("#tsDelIn"),db=$("#tsDel");if(di){di.oninput=()=>{TSS.del=di.value.trim();db.disabled=TSS.del!=="DELETE";};}if(db)db.onclick=tsDeleteAll;}

async function tsSubmitProfile(e){e.preventDefault();const f=e.target,v={name:f.name.value.trim().slice(0,60),country:f.country.value,tz:f.tz.value,phone:"",focus:[...f.querySelectorAll('[name=focus]:checked')].map(x=>x.value),level:f.level.value,firm:f.firm.value.trim().slice(0,60),goal:f.goal.value.trim().slice(0,280)};
  const ph=tsPhone(f.phone.value,v.country),st=$("#pfState");
  if(!ph.ok){f.phone.setAttribute("aria-invalid","true");$("#pfPhoneH").textContent=ph.msg;$("#pfPhoneH").classList.add("down-t");f.phone.focus();TSS.prof="error";TSS.pmsg="Check the phone number";st.innerHTML=tsPState();return;}
  v.phone=ph.v;f.phone.value=ph.v;TSS.prof="saving";st.innerHTML=tsPState();const btn=$("#pfSave");btn.disabled=true;
  try{await pfSave(v);TSS.prof="saved";tsAcctBtn();const h=document.querySelector(".ts-hname");if(h)h.textContent=v.name||"Add your name";const av=document.querySelector(".ts-avwrap");if(av)av.innerHTML=tsAvatar(v.name,"lg");}
  catch(err){TSS.prof="error";TSS.pmsg=(err&&err.code==="timeout"?"Saving timed out. Check your connection and try again.":(err&&err.message)||"Couldn't save. Try again.");}
  btn.disabled=false;const s2=$("#pfState");if(s2)s2.innerHTML=tsPState();}
AFTER.settings=AFTER.profile=()=>{tsBind();if(TSPF.state==="idle"||TSPF.state==="error")pfLoad(TSPF.state==="error");
  const want=route.page==="profile"?"profile":TSS.focus;TSS.focus="";if(want&&want!=="profile"){const s=document.getElementById("ts-"+want);if(s)setTimeout(()=>s.scrollIntoView({block:"start"}),30);}
  if(route.page==="profile")setTimeout(()=>{const n=$("#pfName");if(n&&!("ontouchstart" in window))n.focus({preventScroll:true});},60);};

/* ---------- 7. export + delete ---------- */
async function tsUserDocs(){const c=await tsCaps(),id=await tsId();if(!c.db||!id)return {id:null,docs:{}};const docs={};
  try{const qs=await tsWait(c.db.collection("data/users/"+id).get(),10000,"Reading your data");(qs.docs||[]).forEach(d=>{try{docs[d.id]=d.data?d.data():null;}catch{}});}
  catch(e){for(const n of ["profile","state","journal","live"]){try{const s=await tsWait(c.db.doc("data/users/"+id+"/"+n).get(),10000,"Reading");if(s&&s.exists!==false)docs[n]=s.data();}catch{}}}
  return {id,docs};}
async function tsExport(){const msg=t=>{TSS.exp=t;const m=$("#tsExpMsg");if(m)m.textContent=t;};msg("Preparing your file…");
  let docs={};try{docs=(await tsUserDocs()).docs;}catch{}
  const cache=Object.keys(docs).filter(k=>k==="live"||/^rx_/.test(k)),other={};Object.keys(docs).forEach(k=>{if(!["profile","state","journal"].includes(k)&&!cache.includes(k))other[k]=docs[k];});
  const out={app:"Trading Desk",version:TS_VER,exportedAt:new Date().toISOString(),signedIn:!!TSPF.signed,
    profile:docs.profile||TSPF.data||null,
    progress:{completedSteps:S.done||[],lessonsWatched:S.seen||[],lessonProgress:S.prog||{},flashcards:S.cards||{},readiness:S.ready||{},trainer:S.trainer||{},settings:S.settings||{}},
    notes:S.notes||[],journal:J||[],
    preferences:{...TSP,theme:THEME(),narratorVoice:tsLS.get("td_vpreset","f"),narratorSpeed:+tsLS.get("td_vrate",".95")},
    otherSavedData:other,cachedMarketData:cache};
  const json=JSON.stringify(out,null,2),fn="trading-desk-data-"+new Date().toISOString().slice(0,10)+".json";
  const c=await tsCaps();
  if(c.dl&&typeof c.dl.save==="function"){try{const r=await c.dl.save({filename:fn,data:json});msg(r&&r.status==="delivered"?"Sent to your device.":"Saved "+fn+".");return;}
    catch(e){if(e&&e.code==="declined"){msg("Download cancelled.");return;}if(e&&e.code==="rate_limited"){msg("A download prompt is already open.");return;}}}
  msg("Downloads aren't available here, so copy your data below.");tsCopyBox(json);}
function tsCopyBox(json){const b=$("#tsExpBox");if(!b)return;b.innerHTML=`<div class="ts-copy"><textarea id="tsExpTa" readonly rows="8" aria-label="Your data as JSON">${esc(json)}</textarea><button class="btn" type="button" id="tsCopy">Copy to clipboard</button></div>`;
  $("#tsCopy").onclick=async()=>{const ta=$("#tsExpTa");let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true;}catch{}if(!ok){ta.focus();ta.select();try{ok=document.execCommand("copy");}catch{}}toast(ok?"Copied":"Select the text and copy it");};}
async function tsDeleteAll(){if(TSS.del!=="DELETE")return;const btn=$("#tsDel"),msg=t=>{TSS.delMsg=t;const m=$("#tsDelMsg");if(m)m.textContent=t;};btn.disabled=true;msg("Deleting…");
  try{refS=null;refJ=null;}catch(e){}tsStopWrites();const _zDB=typeof zDB==="function"?zDB:null,_rxDB=typeof rxDB==="function"?rxDB:null;try{zDB=async()=>null;}catch(e){}try{rxDB=async()=>null;}catch(e){}
  let failed=0;const c=await tsCaps(),id=await tsId();
  if(c.db&&id){const {docs}=await tsUserDocs();const names=new Set([...Object.keys(docs),"profile","state","journal","live"]);
    for(const n of names){try{await tsWait(c.db.doc("data/users/"+id+"/"+n).delete(),10000,"Deleting");}catch(e){failed++;}}}
  if(failed){window.__tdWiped=false;try{if(_zDB)zDB=_zDB;if(_rxDB)rxDB=_rxDB;}catch(e){}msg(`${failed} item${failed>1?"s":""} couldn't be deleted. Check your connection and try again.`);btn.disabled=false;return;}
  tsWipeLocal();TSPF.data=null;
  tsDoneScreen("Your data has been deleted",`<p class="small muted">Your private profile, progress, notes, journal and saved market data were removed from your Claude account${id?"":" (you weren't signed in, so there was nothing synced)"}, and this device's copy was cleared.</p><p class="small muted">Opening the Desk again starts fresh.</p>`);}

/* ---------- 8. privacy, terms, disclaimer ---------- */
const tsDoc=(eb,h,lede,secs)=>`<div class="ts-page">${head(eb,h,lede)}<article class="ts-doc">
  <div class="ts-note">${ix("info",18)}<p><b>Plain-English summary; not legal advice.</b> Have it reviewed before offering the Desk to others. Last updated ${TS_DATE}.</p></div>
  <nav class="ts-dtoc" aria-label="On this page">${secs.map((s,i)=>`<a href="#${route.page}" data-to="d${i}">${s[0]}</a>`).join("")}</nav>
  ${secs.map((s,i)=>`<section id="d${i}"><h2>${s[0]}</h2>${s[1]}</section>`).join("")}
  <p class="ts-docfoot small muted"><a href="#privacy">Privacy</a> · <a href="#terms">Terms of use</a> · <a href="#disclaimer">Disclaimer</a> · <a href="#settings">Settings</a></p></article></div>`;
VIEWS.privacy=()=>tsDoc("Privacy","Privacy policy","How the Desk handles your information, in plain English.",[
 ["The short version",`<ul><li>You sign in with your Claude account. The Desk never sees or stores a password.</li><li>Your profile, progress and journal are kept in your own private area of the Desk's storage, which other viewers can't read.</li><li>Your phone number is optional. If you add it, it's stored only in your private profile and never used to contact you.</li><li>No ads, no analytics, no trackers, no cookies. Your data is never sold or shared.</li><li>You can download or delete everything from <a href="#settings">Settings</a> at any time.</li></ul>`],
 ["Who runs the Desk","<p>Trading Desk is an independent learning project for people learning to trade US futures. It's general education, not a financial service.</p>"],
 ["What the Desk keeps",`<p><b>From your Claude sign-in:</b> an anonymous account ID that lets the Desk find your private storage. If the platform shares it, your display name may be used to suggest a name for your profile.</p>
  <p><b>Your profile:</b> display name, country, time zone, phone number (optional), trading focus, experience, prop firm (optional) and goal. You type all of it, and you can leave most of it blank.</p>
  <p><b>Your learning data:</b> course progress, flashcard results, notes, trainer scores, trade journal entries, and a saved copy of the market data you last loaded.</p>
  <p><b>On this device only:</b> preferences (theme, narrator voice and speed, captions, text size, refresh intervals), a copy of your progress and journal for offline use, your first name for a faster greeting, and, if you set one, a PIN lock stored as a salted hash, never as the PIN itself.</p>`],
 ["Where it's stored and who can see it",`<p>Synced data is stored in your private per-user area of the Desk's storage on Anthropic's artifact platform. Under the platform's rules, other people who open the Desk, including its owner, can't read that area. Device data stays in your browser's local storage on that device.</p>
  <p>The Desk also has shared notes that everyone it's shared with can see. Only put things there that you're happy for others to read.</p>
  <p>Anthropic operates the platform, so its own <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener">privacy policy</a> also applies to your Claude account and to questions you ask the AI coach, which are processed by Claude.</p>`],
 ["Live market data",`<p>Prices, headlines, prediction-market odds and positioning data are fetched through your own Zapier connection, from third-party sources including Yahoo Finance, Google News, Polymarket, the CFTC and exchange websites. Those requests contain market symbols and search terms, not your profile. Zapier and each source have their own privacy policies.</p>`],
 ["Other services the page uses",`<p>Lesson narration uses your device's built-in speech voices. On some browsers a voice may be provided by an online service. Fonts load from Google Fonts and the chart library loads from a public code library (unpkg). Like any website, those services can see your IP address when the page loads. The Desk doesn't send them anything else.</p>`],
 ["What we don't do","<p>No advertising, no analytics, no tracking pixels and no cookies. The Desk never sells, rents or shares your information, never uses it for marketing and never contacts you.</p>"],
 ["How it's protected",`<p>No online system can be guaranteed 100% secure, so here's exactly what the Desk does:</p><ul><li>Sign-in is handled by Claude. There's no separate Desk password to leak.</li><li>Synced data sits in your private per-user area, which other viewers can't read.</li><li>The optional PIN lock is hashed on your device with a random salt, so it can't be read back.</li><li>Nothing is shared with anyone else.</li></ul><p>Whoever can publish the Desk could change its code in a future version. Any change to how your data is handled will be described on this page first.</p>`],
 ["Your choices",`<ul><li><b>See and correct:</b> edit your profile any time in <a href="#profile">Profile</a>.</li><li><b>Download:</b> Settings, Data &amp; privacy, Download my data gives you a JSON file of everything.</li><li><b>Delete:</b> Settings, Data &amp; privacy, Delete my data permanently removes your synced data and this device's copy.</li><li><b>Sign out on this device:</b> clears the device copy and leaves your synced data in your Claude account.</li></ul>`],
 ["How long it's kept","<p>Until you delete it, or until the Desk itself is deleted. Device data stays until you sign out on that device, clear your browser data or delete your data in Settings.</p>"],
 ["Children","<p>The Desk is about trading, which carries real financial risk. It isn't intended for anyone under 18.</p>"],
 ["Changes and contact","<p>If this policy changes, the date at the top changes and the update is noted in Settings, What's new. For privacy questions, contact the Desk through the support address on the website.</p>"]]);
VIEWS.terms=()=>tsDoc("Terms","Terms of use","The ground rules for using the Desk.",[
 ["Using the Desk","<p>By using Trading Desk you agree to these terms. If you don't agree, please don't use it.</p>"],
 ["Education only, not financial advice",`<p>Everything on the Desk is general information for learning: lessons, examples, the AI coach, the trainer, the market data and the tools. It doesn't take into account your objectives, financial situation or needs, and it isn't a recommendation to buy, sell or hold anything.</p><p>The Desk and its author don't hold an Australian Financial Services Licence and don't give personal financial advice. Before acting on anything, consider whether it suits you and talk to a licensed adviser.</p>`],
 ["Your trades are your responsibility",`<p>You alone decide whether and how to trade, and you're responsible for the results, including losses. Trading futures, forex, CFDs and other leveraged products can lose more than you put in. See the <a href="#disclaimer">disclaimer</a>.</p>`],
 ["Market data may be wrong or late",`<p>Prices, news, odds and other data come from third parties through your Zapier connection, and are often delayed, incomplete or occasionally wrong. Charts in lessons are simulated or illustrative unless they say otherwise. Never rely on the Desk for live trading decisions; check your broker or the exchange.</p>`],
 ["Third-party content and trademarks",`<p>Links, sources, news and prop firm details belong to their owners and may change without notice. Names such as Nasdaq, S&amp;P 500, CME Group, COMEX, Yahoo Finance, Google, Polymarket, TradingView and prop firm names are trademarks of their owners and are used only to identify them. No endorsement is implied.</p>`],
 ["Acceptable use","<ul><li>Use the Desk for your own learning.</li><li>Don't try to access other people's data, break its security or overload the services it uses.</li><li>Don't put anything unlawful, abusive or someone else's private information in shared notes.</li><li>Follow Anthropic's and Zapier's terms when you use their services through the Desk.</li></ul>"],
 ["Membership, payments and refunds","<p>Membership is US$49 a month, billed by Stripe from the day you subscribe and every month after until you cancel. There is no free trial. You can cancel any time in Settings, Plan &amp; billing; you keep access until the end of the month you've paid for, and you won't be charged again.</p><p>Payments are not refunded for a change of mind, for time you didn't use, or for a part month after you cancel. This doesn't limit any right you have under consumer law, including the Australian Consumer Law: if the Desk has a major failure we can't fix, contact us and it will be put right.</p>"],
 ["Your content","<p>Your notes, journal and profile stay yours. You can download or delete them at any time in Settings.</p>"],
 ["No guarantees","<p>The Desk is provided as it is, without guarantees that it will be accurate, complete, available or error-free. To the extent the law allows, its author isn't liable for losses that come from using it. Nothing in these terms limits rights you have under the Australian Consumer Law that can't be excluded.</p>"],
 ["Changes","<p>These terms may be updated as the Desk changes. The date at the top shows the latest version, and continuing to use the Desk means you accept it.</p>"]]);
VIEWS.disclaimer=()=>tsDoc("Disclaimer","Disclaimer","Read this before you trade.",[
 ["General information only","<p>The Desk is a learning tool. Nothing on it is financial, investment, tax or legal advice, or a recommendation to trade any product. It doesn't consider your personal circumstances. Speak to a licensed professional before making financial decisions.</p>"],
 ["Trading is risky","<p>Most retail traders lose money. Futures, forex and other leveraged products magnify both gains and losses, and you can lose more than your deposit. Only trade with money you can afford to lose.</p>"],
 ["Examples aren't promises","<p>Lesson charts are simulated or illustrative unless marked as real data. Backtests, examples and past performance don't predict future results. Strategies that worked before can stop working.</p>"],
 ["Data and third parties","<p>Market data, news, odds and positioning reports come from third parties and may be delayed or inaccurate. Prop firm rules, prices and payouts change often; always read the firm's own current rules before buying an evaluation.</p>"],
 ["Tax","<p>Tax notes are general and based on Australian rules at the time of writing. Check with the ATO or a registered tax agent for your situation.</p>"],
 ["AI coach","<p>The AI coach is an AI model and can be wrong. Treat its answers as a starting point for your own research, not as advice.</p>"]]);
AFTER.privacy=AFTER.terms=AFTER.disclaimer=()=>{$$("#app [data-to]").forEach(a=>a.onclick=e=>{e.preventDefault();const s=document.getElementById(a.dataset.to);if(s)s.scrollIntoView({behavior:TSP.reduce?"auto":"smooth",block:"start"});});};

/* ---------- 9. wire up ---------- */
{const _r=render;render=function(){_r.apply(this,arguments);try{tsAcctBtn();}catch(e){}};}
tsAcctBtn();
setTimeout(()=>{pfLoad();},400);
