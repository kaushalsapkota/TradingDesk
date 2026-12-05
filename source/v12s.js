/* =====================================================================
   v12 S : Settings in one dialog-style page, like a modern app's
   settings: a left menu and one section at a time, each with its own
   address (#settings/account, #settings/billing …) so Back works.
   Also: the account menu (name, plan, Settings, Usage, Billing, Plans,
   Help, Log out), the account chip at the foot of the side menu, the
   #plans page, wellbeing reminders, and Back closing any open dialog.
   Everything shown comes from the user's own data: the account (Clerk
   on the website), progress, journal, tools and alerts.
   ===================================================================== */
Object.assign(IXP,{
 bell:'<path d="M5.5 8.5a4.5 4.5 0 0 1 9 0c0 4 1.5 5.5 1.5 5.5H4s1.5-1.5 1.5-5.5"/><path d="M8.5 16.5a1.6 1.6 0 0 0 3 0"/>',
 chart:'<path d="M3.5 16.5h13"/><path d="M6 13.5V9M10 13.5V5.5M14 13.5v-6"/>',
 heart:'<path d="M10 16s-6-3.6-6-8a3.4 3.4 0 0 1 6-2.2A3.4 3.4 0 0 1 16 8c0 4.4-6 8-6 8z"/>',
 palette:'<path d="M10 3a7 7 0 1 0 0 14c1.2 0 1.6-.9 1.2-1.8-.5-1 .1-2.2 1.3-2.2H15a2 2 0 0 0 2-2A7 7 0 0 0 10 3z"/><circle cx="6.5" cy="9" r=".9"/><circle cx="9" cy="6.2" r=".9"/><circle cx="12.6" cy="6.8" r=".9"/>',
 devices:'<rect x="2.5" y="4" width="11" height="8" rx="1.4"/><path d="M5.5 15h5"/><rect x="14" y="7.5" width="3.8" height="8" rx="1"/>',
 help:'<circle cx="10" cy="10" r="7"/><path d="M8 8a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4M10 14h.01"/>',
 copy:'<rect x="7" y="7" width="9" height="9" rx="1.6"/><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7"/>',
 camera:'<path d="M3.5 7h2.6l1.4-2h5l1.4 2h2.6v8.5h-13z"/><circle cx="10" cy="11" r="2.6"/>'
});
if(!PAGES.includes("plans"))PAGES.push("plans");
{const g=NAV.find(x=>x[0]==="You");if(g)g[1]=g[1].filter(x=>x[0]!=="settings");}
const ST_SECS=[["account","Account","user","profile name photo email password devices sessions sign out delete"],["billing","Billing","card","plan membership subscription invoices payment card cancel"],["usage","Usage","chart","progress lessons streak journal trainer limits"],
 null,["appearance","Appearance","palette","theme dark light text size motion captions voice chart timeframe refresh"],["notifications","Notifications","bell","alerts sessions price open close browser"],["wellbeing","Wellbeing","heart","breaks limits quiet days review loss"],["privacy","Privacy & security","shield","pin lock data export delete policy"],
 null,["devices","Devices & sync","devices","sync phone laptop clock sydney time"],["about","Help & about","help","version shortcuts terms disclaimer sources faq"]];
const stKeys=()=>ST_SECS.filter(Boolean).map(s=>s[0]);

/* ---------- routes: #settings/<section>, #profile -> account, #plans ---------- */
{const _ph=parseHash;parseHash=function(){const h=(location.hash||"").slice(1),m=h.match(/^(settings|profile)(?:\/([a-z]+))?$/);
  if(m)return {page:"settings",sub:m[1]==="profile"?"account":(stKeys().includes(m[2])?m[2]:"")};if(h==="plans")return {page:"plans",sub:""};return _ph();};}
{const _mn=markNav;markNav=function(){_mn.apply(this,arguments);try{if(route.page==="plans")$("#topTitle").textContent="Plans";if(route.page==="settings")$("#topTitle").textContent="Settings";}catch(e){}};}
/* where the X and Back buttons go: the last page outside Settings and Plans */
let stNav=0;
window.addEventListener("hashchange",()=>{stNav++;const h=location.hash||"#home";if(!/^#(settings|profile|plans)\b/.test(h))try{sessionStorage.setItem("td_back",h);}catch{}});
function stLeave(){let h="#home";try{h=sessionStorage.getItem("td_back")||"#home";}catch{}location.hash=h;}
function stBack(){if(stNav>0)history.back();else stLeave();}

/* ---------- who is signed in, and their plan ---------- */
const stWho=()=>{try{if(window.TDL&&TDL.clerkUser&&TDL.who)return TDL.who();}catch(e){}return null;};
const stPlan=()=>{try{return (window.TDL&&TDL.planBadge&&TDL.planBadge())||"";}catch(e){return "";}};
const stSite=()=>!!(window.TDL&&TDL.config);
const stMe=()=>{S.me=S.me&&typeof S.me==="object"?S.me:{};return S.me;};
const stName=()=>{const w=stWho();return (w&&w.name&&w.name!=="You"?w.name:"")||tsFull();};
const stCall=()=>(stMe().call||"").trim()||String(stName()).split(/\s+/)[0]||"";
function stAvatar(cls=""){const w=stWho(),u=w&&w.avatar;if(u&&/^https:\/\//.test(u))return `<span class="ts-av ${cls} sg-avimg" aria-hidden="true"><img src="${esc(u)}" alt="" referrerpolicy="no-referrer"></span>`;return tsAvatar(stName(),cls);}
const stDate=d=>{const t=d instanceof Date?d:new Date(d);return isNaN(t)?"":t.toLocaleString("en-AU",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",timeZone:"Australia/Sydney"});};
const stSw=(id,on,lab,attr="")=>`<button type="button" class="ts-sw" role="switch" id="${id}" ${attr} aria-checked="${on?"true":"false"}" aria-label="${esc(lab)}"><i></i></button>`;
const stRow=(t,d,ctl)=>`<div class="sg-row"><div class="sg-rt"><b>${t}</b>${d?`<span>${d}</span>`:""}</div><div class="sg-rc">${ctl}</div></div>`;
const stH=(t,sub)=>`<h3 class="sg-h">${t}</h3>${sub?`<p class="sg-sub">${sub}</p>`:""}`;
const TT2=()=>{S.tools=S.tools||{};return S.tools;};
const stWb=()=>{const t=TT2();t.wb=t.wb||{brk:0,cap:0,loss:0,quiet:[],pm:false};return t.wb;};

/* greeting on Today uses "what should we call you" */
{const _h=VIEWS.home;VIEWS.home=function(){let h=_h.apply(this,arguments);const n=(stMe().call||"").trim();if(n)h=h.replace(/(<h1>Good (?:morning|afternoon|evening)),? ?[^<]*(<\/h1>)/,(m,a,b)=>`${a}, ${esc(n)}${b}`);return h;};}

/* ---------- 1. Account ---------- */
/* inside Claude the profile also lives in the private profile doc (v7s pfLoad/pfSave), so it comes back after this device is cleared */
const stPD=()=>(typeof TSPF!=="undefined"&&TSPF.data)||{};
/* this device's answers once saved here; otherwise (a new or cleared device) the private profile's */
const stPv=k=>stMe().at?stMe()[k]:(stPD()[k]!==undefined?stPD()[k]:stMe()[k]);
function stAccountHTML(){const w=stWho(),u=window.TDL&&TDL.clerkUser,full=stName(),me={...stMe(),level:stPv("level")||"",focus:stPv("focus")||[],firm:stPv("firm")||"",goal:stPv("goal")||""};
  const photo=u?`<label class="btn sm" for="stPhoto">${ix("camera",16)} Upload</label><input type="file" id="stPhoto" accept="image/png,image/jpeg,image/webp" hidden>`:"";
  const prof=`${stH("Profile")}
   <div class="sg-row sg-photo"><div class="sg-rt"><b>Profile photo</b><span>${u?"PNG, JPEG or WebP, up to 10 MB.":"Your initials show here until you sign in."}</span></div><div class="sg-rc">${stAvatar("lg")}${photo}</div></div>
   <form id="stProf" class="sg-form" novalidate>
    ${stRow(`<label for="stFull">Full name</label>`,"",`<input id="stFull" class="sg-in" maxlength="60" autocomplete="name" value="${esc(full)}" placeholder="Your name">`)}
    ${stRow(`<label for="stCallIn">What should the Desk call you?</label>`,"Used in your greeting on Today.",`<input id="stCallIn" class="sg-in" maxlength="30" value="${esc(me.call||"")}" placeholder="${esc(String(full).split(/\s+/)[0]||"First name")}">`)}
    ${stRow(`<label for="stLvl">What best describes your trading?</label>`,"",`<select id="stLvl" class="sg-in">${TS_LEVEL.map(([k,l])=>`<option value="${k}"${k===(me.level||"")?" selected":""}>${l}</option>`).join("")}</select>`)}
    <div class="sg-row sg-col"><div class="sg-rt"><b>What do you trade?</b><span>The Desk puts these markets first on Today and in Live markets.</span></div><div class="ts-chips">${TS_FOCUS.map(([k,l])=>`<label class="ts-chip"><input type="checkbox" name="stFocus" value="${k}"${(me.focus||[]).includes(k)?" checked":""}><span>${l}</span></label>`).join("")}</div></div>
    ${stRow(`<label for="stFirm">Prop firm</label>`,"Optional. Set your rules in the Prop rule tracker.",`<input id="stFirm" class="sg-in" maxlength="40" value="${esc(me.firm||"")}" placeholder="e.g. Topstep">`)}
    <div class="sg-row sg-col"><div class="sg-rt"><label for="stGoal"><b>Your goal</b></label><span>Shown on your pre-market checklist as a reminder.</span></div><textarea id="stGoal" class="sg-in" maxlength="200" rows="2" placeholder="e.g. Pass a 50K evaluation with no rule breaks">${esc(me.goal||"")}</textarea></div>
    <div class="sg-bar"><button class="btn gold" type="submit" id="stProfSave">Save profile</button><span class="small up-t" id="stProfMsg" role="status" aria-live="polite">${Date.now()-(stSaveMsg.at||0)<6000?esc(stSaveMsg.t||""):""}</span></div>
   </form>`;
  const acct=u?`${stH("Account")}
    ${stRow("Email",esc(w.email||""),`<button class="btn sm" type="button" data-clerk-profile>Change</button>`)}
    ${stRow("Sign-in",esc((TDL.signInMethod&&TDL.signInMethod())||"Signed in"),`<button class="btn sm" type="button" data-clerk-profile>Password and two-step</button>`)}
    ${stRow("Account ID",`<span class="mono sg-id">${esc(u.id||"")}</span>`,`<button class="iconbtn sg-copy" type="button" data-copy="${esc(u.id||"")}" aria-label="Copy account ID">${ix("copy",16)}</button>`)}
    ${u.createdAt?stRow("Member since",esc(new Date(u.createdAt).toLocaleDateString("en-AU",{day:"numeric",month:"long",year:"numeric",timeZone:"Australia/Sydney"})),""):""}
    <div class="sg-hrow">${stH("Where you're signed in")}<button class="btn sm" type="button" id="stOutAll">Sign out of all other devices</button></div>
    <div id="stSess" class="sg-sess" aria-live="polite"><div class="sg-skel"></div><div class="sg-skel"></div></div>
    ${stH("Sign out or delete")}
    ${stRow("Sign out","Ends your session here and clears this device's copy of the Desk.",`<button class="btn sm" type="button" data-acct-out>${ix("out",16)} Sign out</button>`)}
    ${stRow("Delete account","Removes your sign-in. Cancel your membership first in Billing. Opens your account security page.",`<button class="btn sm ts-danger" type="button" data-clerk-profile>Delete account</button>`)}`
   :`${stH("This device")}${stRow("Saved on this device","Progress, journal and settings are kept in this browser. Turn on sync in Devices & sync to use them on your phone and laptop.",`<a class="btn sm" href="#settings/devices">Devices & sync</a>`)}
    ${stRow("Sign out on this device","Clears this device's copy of the Desk, its preferences and PIN.",`<button class="btn sm" type="button" id="stLocalOut">${ix("out",16)} Sign out</button>`)}`;
  return prof+acct;}
async function stLoadSessions(){const box=$("#stSess");if(!box||!(window.TDL&&TDL.sessions))return;
  try{const L=await TDL.sessions();if(!$("#stSess"))return;if(!L||!L.length){box.innerHTML=`<p class="small muted">Only this device.</p>`;return;}
    L.sort((a,b)=>(b.current-a.current)||((+new Date(b.lastActive))-(+new Date(a.lastActive))));stLoadSessions.list=L;
    box.innerHTML=`<div class="sg-tw"><table class="sg-tab"><thead><tr><th>Device</th><th>Location</th><th>Signed in</th><th>Last active</th><th><span class="sr">Action</span></th></tr></thead><tbody>${L.map(x=>`<tr>
      <td><span class="sg-dev">${ix(x.mobile?"tablet":"desktop",16)}<b>${esc(x.browser||x.device||"Browser")}</b>${x.current?`<span class="sg-cur">This device</span>`:""}</span></td>
      <td>${esc(x.place||"Unknown")}</td><td>${esc(stDate(x.signedIn))||"–"}</td><td>${esc(stDate(x.lastActive))||"–"}</td>
      <td>${x.current?"":`<button class="btn sm" type="button" data-revoke="${esc(x.id)}">Sign out</button>`}</td></tr>`).join("")}</tbody></table></div>`;}
  catch(e){box.innerHTML=`<p class="small down-t">Couldn't load your devices. ${esc(e&&e.message||"")}</p>`;}}

/* ---------- 2. Billing ---------- */
function stBillingHTML(){if(window.TDL&&TDL.planHTML&&TDL.clerkUser)return `${stH("Your plan")}<div data-body="plan">${TDL.planHTML()}</div>
  ${stRow("All plans","Compare the free preview and membership.",`<a class="btn sm" href="#plans">View all plans</a>`)}
  ${stRow("Payment method and invoices","Change your card, download invoices or cancel. Payments are handled by Stripe; the Desk never sees your card.",`<button class="btn sm" type="button" data-clerk-billing>Manage</button>`)}
  ${stRow("Refunds","Cancel any time and keep access until the end of the month you paid for. See the terms for details.",`<a class="btn sm" href="#terms">Terms</a>`)}`;
  return `${stH("Your plan")}${stRow(stSite()?"Not signed in":"Membership","Plans, payments and invoices live with your account on the Trading Desk website.",`<a class="btn sm gold" href="#plans">View plans</a>`)}`;}

/* ---------- 3. Usage: real numbers from progress, journal and tools ---------- */
function stUsageHTML(){const t=TT2(),pct=(a,b)=>b?Math.min(100,Math.round(a/b*100)):0;
  let core=[],cd=0;try{core=syCore();cd=core.filter(syDone).length;}catch(e){}
  let ld=0,lt=0;try{lt=LESSONS.length;ld=LESSONS.filter(l=>lDone(l.id)).length;}catch(e){}
  let cards=0,ct=0;try{ct=CARDS.length;cards=Object.keys(S.cards||{}).filter(k=>/^f\d+$/.test(k)&&(S.cards[k].b||0)>0).length;}catch(e){}
  const rp=t.replay||{n:0,w:0},tr=(S.trainer&&S.trainer.you)||{n:0};
  const bars=[["Course units",cd,core.length],["Narrated lessons",ld,lt],["Flashcards learned",cards,ct]];
  const days=new Set(S.days||[]),dayK=k=>new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Sydney"}).format(new Date(Date.now()-k*864e5));
  const week=Array.from({length:7},(_,i)=>6-i).map(k=>({k:dayK(k),on:days.has(dayK(k)),l:new Date(Date.now()-k*864e5).toLocaleDateString("en-AU",{weekday:"narrow",timeZone:"Australia/Sydney"})}));
  const wk=new Set(week.map(x=>x.k)),tw=(J||[]).filter(x=>wk.has(x.date)).length,pm=Object.keys(t.pre||{}).filter(k=>wk.has(k)).length;
  let streak=0;try{streak=mkStreak();}catch(e){}
  const st=window.TDL&&TDL.member,free=st&&st.gated&&!st.member,fl=(window.TDL&&TDL.config&&TDL.config.freePreview&&TDL.config.freePreview.lessons)||3;
  return `${free?`${stH("Free preview")}<div class="sg-bars">${stBar("Narrated lessons in the preview",Math.min(ld,fl),fl)}</div>${stRow("Want everything?","Membership opens all lessons, live markets, the AI team and every tool.",`<a class="btn sm gold" href="#plans">Upgrade</a>`)}`:""}
   ${stH("Learning")}<div class="sg-bars">${bars.map(([l,a,b])=>stBar(l,a,b)).join("")}</div>
   ${stH("This week","Days you opened the Desk, Sydney time.")}
   <div class="sg-week" aria-label="Days active this week">${week.map(x=>`<span class="${x.on?"on":""}" title="${x.k}"><i></i>${esc(x.l)}</span>`).join("")}</div>
   <div class="sg-kpis">${[["Day streak",streak],["Trades journaled",tw],["Pre-market plans",pm]].map(([l,v])=>`<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
   ${stH("Practice, all time")}
   <div class="sg-kpis">${[["Journal trades",(J||[]).length],["Trainer trades",tr.n||0],["Chart replays",rp.n||0],["Replay win rate",rp.n?pct(rp.w,rp.n)+"%":"–"]].map(([l,v])=>`<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
   <p class="small muted sg-upd">${ix("refresh",14)} Updated just now · <a href="#path">Continue the course</a></p>`;}
const stBar=(l,a,b)=>{const p=b?Math.min(100,Math.round(a/b*100)):0;return `<div class="sg-barrow"><span>${esc(l)}</span><div class="sg-track" role="progressbar" aria-label="${esc(l)}" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}"><i style="--w:${p}%"></i></div><b>${a} / ${b}</b></div>`;};

/* ---------- 4. Appearance (reuses the Desk's preference controls) ---------- */
function stAppearanceHTML(){return `${stH("Look")}<div class="sg-v7">${tsAccessHTML()}</div>${stH("Lessons, charts and data")}<div class="sg-v7">${tsPrefsHTML()}</div>`;}

/* ---------- 5. Notifications: the same alerts as the Alerts page ---------- */
function stNotifHTML(){const perm="Notification" in window?Notification.permission:"unsupported",a=typeof alCfg==="function"?alCfg():{sess:{},lead:5,px:[]},wb=stWb();
  const pmsg=perm==="granted"?"On for this browser.":perm==="denied"?"Blocked in your browser's site settings, so alerts show inside the Desk only.":perm==="unsupported"?"This browser can't show notifications; alerts show inside the Desk.":"Get alerts while the Desk is in another tab.";
  return `${stH("Browser")}${stRow("Notifications",pmsg,perm==="default"?`<button class="btn sm gold" type="button" id="stPerm">Turn on</button>`:`<span class="pill">${perm==="granted"?"On":perm==="denied"?"Blocked":"Not available"}</span>`)}
   ${stH("Session alerts","Shown in Sydney time. Daylight saving in each city is handled for you.")}
   ${(typeof AL_SESS!=="undefined"?AL_SESS:[]).map(s=>stRow(esc(s[1]),"",stSw("stAl-"+s[0],!!a.sess[s[0]],s[1],`data-al="${s[0]}"`))).join("")}
   ${stRow("Heads-up","How early to warn you before a session opens.",`<select id="stLead" class="sg-in sg-sm">${[[0,"At the open"],[5,"5 minutes before"],[10,"10 minutes before"],[15,"15 minutes before"]].map(([v,l])=>`<option value="${v}"${+a.lead===v?" selected":""}>${l}</option>`).join("")}</select>`)}
   ${stRow("Pre-market reminder","15 minutes before the US open, if today's checklist isn't filled in.",stSw("stPmR",!!wb.pm,"Pre-market reminder"))}
   ${stH("Price alerts")}${stRow(`${(a.px||[]).filter(x=>!x.hit).length} waiting`,"Get told when NQ, ES, gold, EUR/USD or Bitcoin reaches your level.",`<a class="btn sm" href="#alerts">Manage</a>`)}
   <p class="small muted">Alerts run while the Desk is open in a tab or installed as an app. Quiet days in Wellbeing pause them.</p>`;}

/* ---------- 6. Wellbeing: breaks, limits and quiet days ---------- */
function stWellHTML(){const wb=stWb(),D=["S","M","T","W","T","F","S"];
  const sel=(id,cur,opts)=>`<select id="${id}" class="sg-in sg-sm">${opts.map(([v,l])=>`<option value="${v}"${+cur===v?" selected":""}>${l}</option>`).join("")}</select>`;
  return `${stH("Time and focus")}
   ${stRow("Break reminders","A nudge to step away from the screen after this much time on the Desk.",sel("stBrk",wb.brk,[[0,"Off"],[30,"Every 30 minutes"],[60,"Every hour"],[90,"Every 90 minutes"]]))}
   <div class="sg-row sg-col"><div class="sg-rt"><b>Quiet days</b><span>No session or price alerts on these days.</span></div><div class="sg-days" role="group" aria-label="Quiet days">${D.map((d,i)=>`<button type="button" aria-pressed="${(wb.quiet||[]).includes(i)}" data-qd="${i}" aria-label="${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][i]}">${d}</button>`).join("")}</div></div>
   ${stH("Trading limits","Reminders when you log trades in the journal. They never block you; they help you keep your own rules.")}
   ${stRow("Trades per day","Remind me when I reach this many trades in a day.",sel("stCap",wb.cap,[[0,"Off"],[2,"2 trades"],[3,"3 trades"],[5,"5 trades"]]))}
   ${stRow("Losses in a row","Remind me to stop for the day after this many losing trades in a row.",sel("stLoss",wb.loss,[[0,"Off"],[2,"2 losses"],[3,"3 losses"]]))}
   ${stH("Reflect")}${stRow("Your review","Look back at your setups, mistakes and checklist days.",`<a class="btn sm" href="#premarket">View</a>`)}`;}

/* ---------- 7. Privacy & security ---------- */
{const _sec=tsSecurityHTML;tsSecurityHTML=function(){const b=document.createElement("div");b.innerHTML=_sec.apply(this,arguments);
  b.querySelectorAll(".ts-acctrow,.tdl-acct").forEach(x=>x.remove());b.querySelectorAll(".ts-sub").forEach(x=>{const h=x.querySelector("h3");if(h&&/sign out/i.test(h.textContent))x.remove();});return b.innerHTML;};}
function stPrivacyHTML(){const site=stSite();let data="";
  try{const b=document.createElement("div");b.innerHTML=tsDataHTML();const subs=[...b.querySelectorAll(".ts-sub")];data=subs.slice(1).map(x=>x.outerHTML).join("");}catch(e){}
  const rows=site?[["Name, email, photo and sign-in","Your account with our sign-in provider, Clerk","Only you"],["Membership, card and invoices","Stripe. The Desk never sees your card number.","Only you"],["Course progress, journal, notes, tools","This device, plus your sync space if sync is on","Only you"],["Preferences and PIN lock","This device only. The PIN is stored as a salted hash.","Nobody can read it back"]]
   :[["Course progress, journal, notes, tools","This device, plus your private area if you're signed in","Only you"],["Preferences and PIN lock","This device only. The PIN is stored as a salted hash.","Nobody can read it back"]];
  return `${stH("PIN lock","A privacy screen for this device.")}<div class="sg-v7" data-body="security">${tsSecurityHTML()}</div>
   ${stH("Your data","No ads, no trackers and nothing sold.")}
   <div class="ts-tbl" role="table" aria-label="What's stored where"><div class="ts-tr ts-th" role="row"><span role="columnheader">What</span><span role="columnheader">Where</span><span role="columnheader">Who can see it</span></div>
   ${rows.map(r=>`<div class="ts-tr" role="row">${r.map((c,i)=>`<span role="cell"${i?` data-l="${i===1?"Where":"Who"}"`:""}>${esc(c)}</span>`).join("")}</div>`).join("")}</div>
   <div class="sg-v7">${data}</div>
   ${stH("Policies")}<div class="ts-links"><a href="#privacy">${ix("shield",18)} Privacy policy</a><a href="#terms">${ix("doc",18)} Terms of use</a><a href="#disclaimer">${ix("warn",18)} Disclaimer</a></div>`;}

/* ---------- 8. Devices & sync (moved here from the foot of the side menu) ---------- */
function stDevicesHTML(){const dv=S.devs||{},lab=(window.TDL&&TDL.syncLabel)?TDL.syncLabel():(($("#syncState")||{}).textContent||"Saved on this device");
  return `${stH("Sync")}${stRow("Status",esc(lab),window.TDL&&TDL.openSync?`<button class="btn sm gold" type="button" id="stSync">Sync settings</button>`:"")}
   ${stH("Your devices")}
   ${stRow("This device",esc((typeof DEV!=="undefined"&&DEV.name)||"This browser")+(typeof DEV!=="undefined"&&DEV.kind!=="desktop"?" · touch layout":" · full layout"),`<span class="pill">Now</span>`)}
   ${stRow("Laptop",dv.desktop?`Last opened ${esc(devAgo(dv.desktop.t))} (${esc(dv.desktop.n)})`:"Not opened on a laptop yet","")}
   ${stRow("Phone",dv.phone?`Last opened ${esc(devAgo(dv.phone.t))} (${esc(dv.phone.n)})`:"Not opened on a phone yet","")}
   ${stH("Time")}${stRow("Clock","Every time on the Desk is Sydney time, with AEST and AEDT handled for you.",`<span class="pill mono" id="stClock"></span>`)}`;}

/* ---------- 9. Help & about ---------- */
function stAboutHTML(){return `${stH("Help")}
  ${stRow("Getting started","The learning path takes you from zero to a funded account, one unit at a time.",`<a class="btn sm" href="#path">Open the path</a>`)}
  ${stRow("Keyboard shortcuts","Press ? anywhere.",`<button class="btn sm" type="button" id="stKeys">${ix("kbd",16)} Show</button>`)}
  ${stRow("Sources","Where every number and lesson fact comes from.",`<a class="btn sm" href="#refs">Sources</a>`)}
  <div class="sg-v7">${tsAboutHTML()}</div>`;}

const ST_BODY={account:stAccountHTML,billing:stBillingHTML,usage:stUsageHTML,appearance:stAppearanceHTML,notifications:stNotifHTML,wellbeing:stWellHTML,privacy:stPrivacyHTML,devices:stDevicesHTML,about:stAboutHTML};

/* ---------- the Settings page ---------- */
const stPhone=()=>matchMedia("(max-width: 760px)").matches;
function stNavHTML(cur){return `<label class="sg-search">${ix("search",16)}<input id="stQ" type="search" placeholder="Search" aria-label="Search settings" autocomplete="off"></label>
  <nav class="sg-nav" aria-label="Settings sections">${ST_SECS.map(s=>s?`<a href="#settings/${s[0]}" data-st="${s[0]}" data-kw="${esc(s[1].toLowerCase()+" "+s[3])}"${s[0]===cur?' aria-current="page"':""}>${ix(s[2],18)}<span>${s[1]}</span>${ix("chev",16)}</a>`:`<hr>`).join("")}</nav>`;}
VIEWS.settings=sub=>{const list=!sub&&stPhone(),cur=sub||"account",S_=ST_SECS.find(s=>s&&s[0]===cur);
  return `<div class="sg-shell${list?" sg-list":" sg-one"}" role="dialog" aria-modal="true" aria-label="Settings">
   <header class="sg-top">${!list&&stPhone()?`<a class="sg-backl" href="#settings">${ix("back",18)} Settings</a>`:`<h1>Settings</h1>`}<button class="iconbtn sg-x" type="button" id="stX" aria-label="Close settings">${ix("x",18)}</button></header>
   <div class="sg-grid"><aside class="sg-side">${stNavHTML(list?"":cur)}</aside>
    ${list?"":`<section class="sg-main" aria-labelledby="stTitle"><h2 id="stTitle" class="sg-title" tabindex="-1">${S_[1]}</h2><div class="sg-body" id="stBody">${ST_BODY[cur]()}</div></section>`}</div></div>`;};
VIEWS.profile=()=>VIEWS.settings("account");
AFTER.settings=AFTER.profile=sub=>{try{tsBind();}catch(e){}stBind(sub||"account");document.documentElement.classList.add("sg-open");
  const sc=$("#sgScrim");if(sc)sc.onclick=stLeave;
  const m=$(".sg-main");if(m&&!stPhone())m.scrollTop=0;};
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||route.page!=="settings")return;if(document.getElementById("tsModal")||document.getElementById("acctMenu")||document.getElementById("tsLock"))return;e.preventDefault();stLeave();});

function stSaveMsg(t,bad){stSaveMsg.t=bad?"":t;stSaveMsg.at=Date.now();const m=$("#stProfMsg");if(m){m.textContent=t;m.className="small "+(bad?"down-t":"up-t");}}
function stBind(sec){const app=$("#sgLayer")||$("#app");if(!app)return;
  const x=$("#stX");if(x)x.onclick=stLeave;
  const q=$("#stQ");if(q)q.oninput=()=>{const v=q.value.trim().toLowerCase();app.querySelectorAll(".sg-nav [data-st]").forEach(a=>{a.hidden=!!v&&!a.dataset.kw.includes(v);});app.querySelectorAll(".sg-nav hr").forEach(h=>h.hidden=!!v);};
  app.querySelectorAll("[data-copy]").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);toast("Copied");}catch{toast("Couldn't copy");}});
  /* account */
  const pf=$("#stProf");if(pf)pf.onsubmit=async e=>{e.preventDefault();const me=stMe(),btn=$("#stProfSave");btn.disabled=true;stSaveMsg("Saving…");
    me.call=$("#stCallIn").value.trim().slice(0,30);me.level=$("#stLvl").value;me.firm=$("#stFirm").value.trim().slice(0,40);me.goal=$("#stGoal").value.trim().slice(0,200);me.focus=[...app.querySelectorAll('[name=stFocus]:checked')].map(i=>i.value);me.at=Date.now();
    save();try{if(me.call)localStorage.setItem("td_pname",me.call);}catch{}
    const full=$("#stFull").value.trim().replace(/\s+/g," ").slice(0,60);let err="";
    const clerk=!!(window.TDL&&TDL.updateName&&TDL.clerkUser),priv=!clerk&&typeof TSPF!=="undefined"&&!!TSPF.id&&typeof pfSave==="function";let ok="Saved";
    if(full&&full!==stName()&&clerk){const p=full.split(" ");try{await TDL.updateName(p[0],p.slice(1).join(" "));}catch(er){err=(er&&er.errors&&er.errors[0]&&er.errors[0].longMessage)||(er&&er.message)||"Couldn't update your name";}}
    else if(priv){/* signed in to Claude: the private profile doc, keeping fields this form doesn't show (country, phone, time zone) */
      try{await pfSave({...PF_DEF,...(TSPF.data||{}),name:full,focus:me.focus,level:me.level,firm:me.firm,goal:me.goal});ok="Saved to your private profile";}
      catch(er){err=er&&er.code==="timeout"?"Saving timed out. Check your connection and try again.":(er&&er.message)||"Couldn't save. Try again.";}}
    else if(full&&full!==stName()){const p=full.split(" ");try{if(typeof TSPF!=="undefined"){TSPF.data=TSPF.data||{...PF_DEF};TSPF.data.name=full;}localStorage.setItem("td_pname",me.call||p[0]);}catch{}}
    if(!clerk&&!priv&&!err)ok="Saved on this device";
    btn.disabled=false;try{tsAcctBtn();stChip();}catch{}stSaveMsg(err||ok,!!err);if(!err)toast("Profile saved");};
  const ph=$("#stPhoto");if(ph)ph.onchange=async()=>{const f=ph.files&&ph.files[0];if(!f)return;if(f.size>10*1024*1024){toast("Pick a photo under 10 MB");return;}if(!/^image\/(png|jpeg|webp)$/.test(f.type)){toast("Use a PNG, JPEG or WebP photo");return;}
    toast("Uploading your photo…");try{await TDL.setPhoto(f);toast("Photo updated");render();}catch(e){toast("Couldn't upload: "+((e&&e.message)||"try again"));}};
  if($("#stSess"))stLoadSessions();
  const sh=$(".sg-shell");if(sh)sh.onclick=async e=>{const r=e.target.closest("[data-revoke]");if(r){r.disabled=true;const s=(stLoadSessions.list||[]).find(x=>x.id===r.dataset.revoke);try{await s.revoke();toast("Signed out of that device");}catch(er){toast("Couldn't sign that device out");}stLoadSessions();return;}
    if(e.target.closest("#stOutAll")){const L=(stLoadSessions.list||[]).filter(x=>!x.current);if(!L.length){toast("No other devices are signed in");return;}const R=await Promise.allSettled(L.map(x=>x.revoke()));const ok=R.filter(r=>r.status==="fulfilled").length;toast(ok===L.length?`Signed out of ${ok} other ${ok===1?"device":"devices"}`:`Signed out of ${ok} of ${L.length} devices. Try again for the rest.`);stLoadSessions();}};
  const lo=$("#stLocalOut");if(lo)lo.onclick=tsSignOutAsk;
  /* notifications */
  const pm=$("#stPerm");if(pm)pm.onclick=async()=>{try{await Notification.requestPermission();}catch{}render();};
  app.querySelectorAll("[data-al]").forEach(b=>b.onclick=()=>{const on=b.getAttribute("aria-checked")!=="true";b.setAttribute("aria-checked",String(on));alCfg().sess[b.dataset.al]=on;save();toast(on?"Alert on":"Alert off");});
  const ld=$("#stLead");if(ld)ld.onchange=()=>{alCfg().lead=+ld.value;save();toast("Heads-up updated");};
  const pr=$("#stPmR");if(pr)pr.onclick=()=>{const on=pr.getAttribute("aria-checked")!=="true";pr.setAttribute("aria-checked",String(on));stWb().pm=on;save();toast(on?"Pre-market reminder on":"Pre-market reminder off");};
  /* wellbeing */
  [["stBrk","brk"],["stCap","cap"],["stLoss","loss"]].forEach(([id,k])=>{const s=$("#"+id);if(s)s.onchange=()=>{stWb()[k]=+s.value;save();stBrkReset();toast("Saved");};});
  app.querySelectorAll("[data-qd]").forEach(b=>b.onclick=()=>{const wb=stWb(),i=+b.dataset.qd,on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(on));wb.quiet=(wb.quiet||[]).filter(x=>x!==i);if(on)wb.quiet.push(i);save();});
  /* devices and help */
  const sy=$("#stSync");if(sy)sy.onclick=()=>TDL.openSync();
  const ky=$("#stKeys");if(ky)ky.onclick=tsKeys;
  stClockTick();
  /* the section fades in; the current menu item stays in view on phones */
  const b=$("#stBody");if(b)b.classList.add("sg-anim");}
function stClockTick(){const c=$("#stClock");if(!c)return;c.textContent=new Date().toLocaleString("en-AU",{weekday:"short",hour:"numeric",minute:"2-digit",timeZone:"Australia/Sydney"})+" Sydney";}
setInterval(stClockTick,20e3);
/* the website's account and plan arrive after the page renders: repaint the open section */
let stRP=0;function stRepaint(){clearTimeout(stRP);stRP=setTimeout(()=>{try{stChip();tsAcctBtn();}catch{}if(route.page==="settings"&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".sg-main input,.sg-main textarea,.sg-main select")))render();},250);}
{let last="";setInterval(()=>{const k=[stName(),stPlan(),stWho()&&stWho().avatar].join("|");if(k!==last){last=k;stRepaint();}},1500);}

/* Settings opens as a window over the page you were on, like Claude's: the page stays behind, dimmed */
let sgBase=false;
{const _r=render;render=function(){const r=parseHash(),app=$("#app");
  if(r.page!=="settings"||!app){sgBase=true;const o=document.getElementById("sgLayer");if(o)o.remove();sgInert(false);document.documentElement.classList.remove("sg-open");return _r.apply(this,arguments);}
  if(!sgBase){const want=location.href;let h="#home";try{h=sessionStorage.getItem("td_back")||"#home";}catch{}if(/^#(settings|profile)\b/.test(h))h="#home";
    history.replaceState(history.state,"",h);try{_r.apply(this,arguments);}finally{history.replaceState(history.state,"",want);}sgBase=true;}
  route=r;try{markNav();}catch(e){}
  const old=document.getElementById("sgLayer"),first=!old,ae=document.activeElement,wasIn=!!(old&&ae&&old.contains(ae)),wasHref=wasIn&&ae.getAttribute?ae.getAttribute("href"):null;if(old)old.remove();
  app.insertAdjacentHTML("beforeend",`<div id="sgLayer"><div class="sg-scrim" id="sgScrim" aria-hidden="true"></div>${VIEWS.settings(r.sub)}</div>`);
  try{AFTER.settings(r.sub);}catch(e){console.error(e);}{const L=document.getElementById("sgLayer");if(L&&L.parentNode!==document.body)document.body.appendChild(L);if(L&&typeof TSLK!=="undefined"&&TSLK.locked){L.setAttribute("inert","");L.setAttribute("aria-hidden","true");}}try{stChip();tsAcctBtn();}catch(e){}
  /* a real dialog: the page behind can't be reached with Tab or a screen reader while Settings is open */
  sgInert(true);
  /* focus never falls back to the page: on first open the title, on a section change the same menu link (or the title) */
  if(first||wasIn){const L2=document.getElementById("sgLayer");let t=null;if(wasHref&&L2)t=[...L2.querySelectorAll("a[href]")].find(a=>a.getAttribute("href")===wasHref)||null;t=t||document.getElementById("stTitle");if(t)try{t.focus({preventScroll:true});}catch(e){}}};}
function sgInert(on){document.querySelectorAll(".topbar,.shell,#tabbar").forEach(e=>{
  if(on){if(!e.hasAttribute("inert")){e.setAttribute("inert","");e.dataset.sgInert="1";}}
  else if(e.dataset.sgInert){delete e.dataset.sgInert;if(!(typeof TSLK!=="undefined"&&TSLK.locked))e.removeAttribute("inert");}});}
/* entering Settings doesn't scroll the page behind it */
{let y=0;window.addEventListener("hashchange",()=>{if(route.page==="settings")requestAnimationFrame(()=>window.scrollTo(0,y));else y=window.scrollY;},true);
 document.addEventListener("scroll",()=>{if(route.page!=="settings")y=window.scrollY;},{passive:true});}

/* ---------- the account menu ---------- */
tsOpenMenu=function(anchor){tsCloseMenu();const b=anchor||document.getElementById("stChip")||document.getElementById("acctBtn");const m=document.createElement("div");m.id="acctMenu";m.className="ts-menu sg-menu";m.setAttribute("role","menu");
  const w=stWho(),n=stName(),plan=stPlan(),pin=lkCfg(),site=stSite();
  m.innerHTML=`<div class="sg-mtop"><span class="small muted">${esc(w&&w.email?w.email:site?"Not signed in":"Saved on this device")}</span></div>
   <div class="sg-mwho">${stAvatar()}<b>${esc(n||"Your Desk")}</b>${plan?`<span class="sg-badge${plan==="Free"?"":" on"}">${esc(plan)}</span>`:""}</div><hr>
   <a role="menuitem" href="#settings/account">${ix("gear",18)} Settings<kbd>,</kbd></a>
   <a role="menuitem" href="#settings/usage">${ix("chart",18)} Usage</a>
   ${site?`<a role="menuitem" href="#settings/billing">${ix("card",18)} Billing</a>`:""}
   <a role="menuitem" href="#settings/about">${ix("help",18)} Get help</a><hr>
   ${site?`<a role="menuitem" href="#plans">${ix("star",18)} ${plan==="Free"||!plan?"Upgrade plan":"View all plans"}</a>`:""}
   ${pin?`<button role="menuitem" type="button" data-m="lock">${ix("lock",18)} Lock now</button>`:""}
   <button role="menuitem" type="button" data-m="out">${ix("out",18)} Log out</button>`;
  document.body.appendChild(m);
  if(b){b.setAttribute("aria-expanded","true");const r=b.getBoundingClientRect(),up=r.top>innerHeight/2;
    if(up){m.style.bottom=Math.round(innerHeight-r.top+8)+"px";m.style.left=Math.max(8,Math.round(r.left))+"px";m.classList.add("up");}
    else{m.style.top=Math.round(r.bottom+8)+"px";m.style.right=Math.max(8,Math.round(innerWidth-r.right))+"px";}}
  requestAnimationFrame(()=>m.classList.add("in"));
  m.onclick=e=>{const a=e.target.closest("[data-m]"),l=e.target.closest("a");tsCloseMenu();
    if(a&&a.dataset.m==="lock"){lkLock("menu");return;}
    if(a&&a.dataset.m==="out"){if(window.TDL&&TDL.account&&TDL.clerkUser)TDL.account.signOut();else tsSignOutAsk();return;}
    if(l&&l.getAttribute("href")===location.hash){e.preventDefault();render();}};
  const f=m.querySelector("[role=menuitem]");f&&f.focus({preventScroll:true});
  m.addEventListener("keydown",e=>{const it=[...m.querySelectorAll("[role=menuitem]")],i=it.indexOf(document.activeElement);if(e.key==="ArrowDown"){e.preventDefault();it[(i+1)%it.length].focus();}else if(e.key==="ArrowUp"){e.preventDefault();it[(i-1+it.length)%it.length].focus();}});};
{const _cm=tsCloseMenu;tsCloseMenu=function(){_cm.apply(this,arguments);const c=document.getElementById("stChip");if(c)c.setAttribute("aria-expanded","false");};}
document.addEventListener("click",e=>{if(!e.target.closest("#acctMenu,#acctBtn,#stChip"))tsCloseMenu();},true);

/* the account chip at the foot of the side menu: replaces the clock and the sync line */
function stChip(){const f=document.querySelector(".sidefoot");if(!f)return;let c=document.getElementById("stChip");
  if(!c){c=document.createElement("button");c.type="button";c.id="stChip";c.className="sg-chip";c.setAttribute("aria-haspopup","menu");c.setAttribute("aria-expanded","false");f.appendChild(c);
    c.onclick=e=>{e.stopPropagation();if(document.getElementById("acctMenu")){tsCloseMenu();return;}tsOpenMenu(c);c.setAttribute("aria-expanded","true");};}
  const n=stName(),p=stPlan();c.innerHTML=`${stAvatar("sm")}<span class="sg-chipt"><b>${esc(n||"Your Desk")}</b><small>${esc(p?p+" plan":stSite()?"Not signed in":"This device")}</small></span>${ix("chevu",16)}`;
  c.setAttribute("aria-label",`Account menu${n?": "+n:""}`);}
{const _r=render;render=function(){_r.apply(this,arguments);try{stChip();}catch(e){}};}
stChip();

/* ---------- the plans page ---------- */
VIEWS.plans=()=>{const lab=(window.TDL&&TDL.config&&TDL.config.clerkBilling&&TDL.config.clerkBilling.label)||"US$49 a month";
  return `<div class="sg-plans"><div class="sg-ptop"><button class="btn sm" type="button" id="plBack">${ix("back",16)} Back</button><button class="iconbtn" type="button" id="plX" aria-label="Close plans">${ix("x",18)}</button></div>
  ${head("Membership","Choose your plan","Every lesson, live markets, the AI research team and every trading tool. Cancel any time and keep access until the end of the month you paid for.")}
  <div class="sg-pslot" id="plSlot" aria-busy="true"><div class="sg-skel tall"></div><div class="sg-skel tall"></div></div>
  <div class="grid g2 sg-pcmp">
   <div class="card stack"><h3>Free preview</h3><ul class="sg-ul"><li>The learning path and course pages</li><li>3 narrated video lessons</li><li>Candlestick library and flashcards</li></ul></div>
   <div class="card stack sg-pmem"><h3>Member <span class="pill gold">${esc(lab)}</span></h3><ul class="sg-ul"><li>All 94 lessons and the full path</li><li>Live prices, news, odds and calendar</li><li>AI research team and AI coach</li><li>Chart replay, futures sizer, prop rule tracker, pre-market checklist and alerts</li><li>Journal, trainer and sync across devices</li></ul></div></div>
  <p class="small muted">Payments are processed securely by Stripe. Prices in US dollars. General education only, not financial advice. <a href="#terms">Terms</a></p></div>`;};
AFTER.plans=()=>{const slot=$("#plSlot");$("#plBack").onclick=stBack;$("#plX").onclick=stLeave;
  const tryMount=(n)=>{if(!document.body.contains(slot))return;if(window.TDL&&TDL.mountPlans&&TDL.clerk){slot.innerHTML="";slot.removeAttribute("aria-busy");if(TDL.mountPlans(slot)){cleanup.push(()=>TDL.unmountPlans(slot));return;}}
    if(n<16&&window.TDL&&TDL.config&&TDL.config.clerk){setTimeout(()=>tryMount(n+1),400);return;}
    slot.removeAttribute("aria-busy");
    slot.innerHTML=window.TDL&&TDL.config&&TDL.config.accounts?`<div class="callout">${ix("card",18)} <span>Sign in to choose a plan.</span> <button class="btn sm gold" type="button" data-tdl-unlock>Sign in or subscribe</button></div>`
      :`<div class="callout">${ix("info",18)} <span>Membership checkout is on the Trading Desk website. Everything here keeps working on this device in the meantime.</span></div>`;};
  tryMount(0);};

/* ---------- wellbeing reminders ---------- */
const stNote=(t,b)=>{try{if(typeof alNote==="function")alNote(t,b);else toast(t+(b?" · "+b:""));}catch{toast(t);}};
let stActive=0,stBrkLast=Date.now();function stBrkReset(){stActive=0;stBrkLast=Date.now();}
setInterval(()=>{const wb=stWb();if(document.hidden||!wb.brk||TSLK.locked)return;stActive+=30e3;if(stActive>=wb.brk*60e3){stActive=0;stNote("Time for a short break","You've been on the Desk "+wb.brk+" minutes. Stand up, look away, breathe.");}},30e3);
/* trade limits: checked whenever the journal is saved */
{let told="",seen=-1;const chk=()=>{try{const n=(J||[]).length;if(n===seen)return;const first=seen<0;seen=n;if(first)return;const wb=stWb();if(!wb.cap&&!wb.loss)return;
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Sydney"}).format(new Date()),T=(J||[]).filter(x=>x.date===today).sort((a,b)=>(a.ts||0)-(b.ts||0));
  if(wb.cap&&T.length>=wb.cap&&told!==today+"c"){told=today+"c";stNote(`That's ${T.length} trades today`,`You set a limit of ${wb.cap}. Review on the pre-market page before taking another.`);}
  if(wb.loss){let k=0;for(let i=T.length-1;i>=0;i--){const v=Number.isFinite(T[i].pl)?T[i].pl:T[i].r;if(v<0)k++;else break;}if(k>=wb.loss&&told!==today+"l"+T.length){told=today+"l"+T.length;stNote(`${k} losses in a row`,"Your rule says stop for today. The market will be there tomorrow.");}}}catch(e){}};
  setInterval(chk,3000);setTimeout(chk,1500);}
/* pre-market reminder: 15 minutes before the US open on weekdays, if today's checklist is empty */
{const fired=new Set();setInterval(()=>{try{const wb=stWb();if(!wb.pm||typeof nextSess!=="function")return;const s=AL_SESS.find(x=>x[0]==="us");const t=nextSess(s,Date.now()-60e3),at=t-15*60e3,now=Date.now();
  if(now>=at&&now-at<120e3&&!fired.has(at)){fired.add(at);const d=new Intl.DateTimeFormat("en-CA",{timeZone:"Australia/Sydney"}).format(new Date());const p=(TT2().pre||{})[d];if(!p||!(p.c&&p.c.length&&p.c.every(Boolean)))stNote("Pre-market checklist","The US opens in 15 minutes. Open Pre-market to set your plan.");}}catch(e){}},30e3);}
window.TD_QUIET=()=>{try{const wb=stWb();if(!(wb.quiet||[]).length)return false;const wd=new Date(new Date().toLocaleString("en-US",{timeZone:"Australia/Sydney"})).getDay();return wb.quiet.includes(wd);}catch(e){return false;}};

/* ---------- Back closes whatever is open, instead of leaving the page ---------- */
{const OV=[["tsModal",()=>tsCloseModal()],["acctMenu",()=>tsCloseMenu()],["tdl-dialog",()=>{const d=document.getElementById("tdl-dialog");const x=d&&d.querySelector("[data-x]");x?x.click():d&&d.remove();}],["tdl-plans",()=>{const x=document.querySelector("#tdl-plans .tdl-plans-x");x&&x.click();}],["scrim",()=>closeMenu()],
   [".cl-modalBackdrop",()=>{const x=document.querySelector(".cl-modalCloseButton");if(x)x.click();else try{TDL.clerk.closeUserProfile();}catch(e){}}],[".cl-drawerBackdrop",()=>{const x=document.querySelector(".cl-drawerClose");x&&x.click();}]];
  const cur=()=>{for(const [k,f] of OV){if(k[0]==="."?document.querySelector(k):document.getElementById(k))return [k,f];}return null;};
  let open=null,skip=0,q=0;
  const check=()=>{q=0;const c=cur(),k=c&&c[0];if(k&&k!==open){if(!open)history.pushState({tdov:k},"");else history.replaceState({tdov:k},"");open=k;}
    else if(!k&&open){open=null;/* wait a tick: if a link in the overlay just navigated, its new page entry stays and the old step is skipped later */setTimeout(()=>{if(!cur()&&history.state&&history.state.tdov){skip++;history.back();}},0);}};
  new MutationObserver(check).observe(document.body,{childList:true,subtree:true});
  window.addEventListener("popstate",e=>{if(skip){skip--;return;}const c=cur();if(open&&c){open=null;c[1]();return;}
    /* a step left over from a dialog that a link closed: step past it */
    if(e.state&&e.state.tdov&&!c){skip++;history.back();}});}

/* ---------- One profile entry: the account chip in the side menu. The top bar keeps search and the clock; the theme lives in Settings, Appearance ---------- */
{const _a=tsAcctBtn;tsAcctBtn=function(){const b=document.getElementById("acctBtn");if(b)b.remove();};
 const tidy=()=>{const t=document.getElementById("thmBtn");if(t)t.remove();const b=document.getElementById("acctBtn");if(b)b.remove();};
 tidy();{const _r=render;render=function(){const x=_r.apply(this,arguments);tidy();return x;};}
 new MutationObserver(()=>{if(document.getElementById("thmBtn")||document.getElementById("acctBtn"))tidy();}).observe(document.documentElement,{childList:true,subtree:true});}
/* unlocking the PIN screen while Settings is open keeps the page behind Settings out of reach */
if(typeof lkUnlock==="function"){const _u=lkUnlock;lkUnlock=function(){const r=_u.apply(this,arguments);try{if(route.page==="settings")sgInert(true);}catch(e){}return r;};}
