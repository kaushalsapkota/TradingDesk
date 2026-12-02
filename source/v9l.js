/* =====================================================================
   v9 L: the landing page and sign-in inside the Claude artifact
   - the website shows the landing from gate.js to signed-out visitors, with Clerk sign-in
   - inside Claude, the viewer's Claude account is their Desk account: Sign in / Get started
     open a sign-in card showing who they are (name, photo, email from claude.use("user")),
     and "Continue" opens the Desk as them. Progress already saves to that account (db).
   - the landing opens when the Desk starts (once per visit); "Welcome page" in the sidebar
     footer brings it back; deep links open straight into the Desk
   ===================================================================== */
(function(){
  if(window.TD_STANDALONE||(window.TDL&&window.TDL.landing))return; // website: gate.js owns the landing
  const KEY="td_land_seen",html=document.documentElement;
  let who=null;
  const me=()=>who||(who=(async()=>{try{const u=window.claude&&window.claude.use?await window.claude.use("user"):null;return u?await u.me():null;}catch(e){return null;}})());
  function close(){const g=document.getElementById("tdl-gate");if(g)g.remove();html.classList.remove("tdl-gated");try{sessionStorage.setItem(KEY,"1");}catch(e){}
    try{if(typeof render==="function")render();}catch(e){}}
  const LOGO='<svg class="tdl-logo" width="40" height="40" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="tdlsg" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="30" y2="28"><stop offset="0" stop-color="#E2C27E"/><stop offset=".55" stop-color="#B8893A"/><stop offset="1" stop-color="#8E6A2C"/></linearGradient></defs><path class="lg-t" d="M3.5 7.5h14" stroke="url(#tdlsg)" stroke-width="2.6" stroke-linecap="round" fill="none"/><path class="lg-w" d="M10.5 7.5v18" stroke="url(#tdlsg)" stroke-width="1.5" stroke-linecap="round" fill="none"/><rect class="lg-c" x="7.6" y="11" width="5.8" height="10.5" rx="1.4" fill="url(#tdlsg)"/><path class="lg-d" d="M19 7.5h2.6a9.25 9.25 0 0 1 0 18.5H19z" stroke="url(#tdlsg)" stroke-width="2.6" stroke-linejoin="round" fill="none"/></svg>';
  /* the sign-in card: real identity from the viewer's Claude account */
  function signIn(kind,typed){
    const g=document.getElementById("tdl-gate");if(!g)return close();
    let s=g.querySelector(".v9l-sheet");if(s)s.remove();
    s=document.createElement("div");s.className="v9l-sheet";s.setAttribute("role","dialog");s.setAttribute("aria-modal","true");s.setAttribute("aria-labelledby","v9lH");
    s.innerHTML=`<div class="v9l-card">${LOGO}<h2 id="v9lH"></h2><p class="v9l-sub"></p>
      <div class="v9l-me" aria-busy="true"><span class="v9l-av"></span><span class="v9l-id"><b>Checking your account…</b><small></small></span></div>
      <button type="button" class="ld-pill ld-lg block v9l-go" disabled>Continue</button>
      <p class="v9l-fine">Your Claude account is your Desk account here: progress, journal, flashcards and notes are saved to it. On the website you sign in with an email code or Google instead.</p>
      <button type="button" class="v9l-back">Back to home</button></div>`;
    s.querySelector("h2").textContent=kind==="up"?"Create your account":"Sign in";
    s.querySelector(".v9l-sub").textContent=kind==="up"?"One step: your Claude account sets it up.":"Welcome back to the Desk.";
    g.appendChild(s);requestAnimationFrame(()=>s.classList.add("in"));
    const goBtn=s.querySelector(".v9l-go"),back=s.querySelector(".v9l-back");
    const shut=()=>{s.classList.remove("in");setTimeout(()=>s.remove(),250);};
    back.onclick=shut;s.addEventListener("click",e=>{if(e.target===s)shut();});
    s.addEventListener("keydown",e=>{if(e.key==="Escape")shut();});
    me().then(v=>{
      const box=s.querySelector(".v9l-me"),av=s.querySelector(".v9l-av"),b=s.querySelector(".v9l-id b"),sm=s.querySelector(".v9l-id small");
      box.removeAttribute("aria-busy");
      if(v&&v.id){
        if(v.avatarUrl){const im=document.createElement("img");im.src=v.avatarUrl;im.alt="";av.appendChild(im);}
        b.textContent=v.name||"Your Claude account";sm.textContent=v.email||"Signed in with Claude";
        goBtn.textContent=kind==="up"?"Create my account":"Continue as "+(v.name?v.name.split(" ")[0]:"me");
        try{localStorage.setItem("td_signed_in","1");}catch(e){}
      }else{
        b.textContent="Not signed in to Claude";sm.textContent="You can still use the Desk; progress stays on this device.";
        goBtn.textContent="Open the Desk";
      }
      if(typed&&v&&v.email&&typed.toLowerCase()!==String(v.email).toLowerCase())sm.textContent=v.email+" (your Claude account's email)";
      goBtn.disabled=false;goBtn.focus();
    });
    goBtn.onclick=()=>{goBtn.disabled=true;goBtn.textContent="Opening the Desk…";setTimeout(close,350);};
  }
  function open(){
    if(!window.TDLLanding)return;
    let g=document.getElementById("tdl-gate");if(!g){g=document.createElement("div");g.id="tdl-gate";document.body.appendChild(g);}
    html.classList.add("tdl-gated");
    TDLLanding.render(g,{productName:"Kaushal's Trading Desk",priceLabel:"US$29 a month",trialDays:7,freePreview:{enabled:false}},{
      health:false,
      legal:'<a href="#disclaimer" data-tdl-go="disclaimer">Disclaimer</a><a href="#terms" data-tdl-go="terms">Terms</a><a href="#privacy" data-tdl-go="privacy">Privacy</a>',
      go:(k,email)=>(k==="in"||k==="up"?signIn(k,email):close())});
    /* legal links open the Desk's own pages */
    g.querySelectorAll("[data-tdl-go]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();close();location.hash=a.dataset.tdlGo;}));
    me();
  }
  window.TDLandingOpen=open;
  function addLink(){const f=document.querySelector(".sidefoot");if(!f||document.getElementById("tdlWelcome"))return;
    const b=document.createElement("button");b.type="button";b.id="tdlWelcome";b.className="tdl-welcome";b.textContent="Welcome page";b.onclick=open;f.appendChild(b);}
  function start(){addLink();let seen=false;try{seen=sessionStorage.getItem(KEY)==="1";}catch(e){}
    /* a link to a lesson or page opens straight into the Desk */
    const deep=location.hash&&!/^#(home)?$/.test(location.hash);
    if(!seen&&!deep)open();}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else setTimeout(start,0);
})();
