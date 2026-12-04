/* =====================================================================
   v9 L: the landing page inside the artifact preview
   - the website shows the landing from gate.js to signed-out visitors, with Clerk sign-in
   - the artifact preview has no sign-in: the landing opens when the Desk starts (once per
     visit) and every button simply opens the Desk
   - "Welcome page" in the sidebar footer brings it back; deep links open straight into the Desk
   ===================================================================== */
(function(){
  if(window.TD_STANDALONE||(window.TDL&&window.TDL.landing))return; // website: gate.js owns the landing
  const KEY="td_land_seen",html=document.documentElement;
  function close(){const g=document.getElementById("tdl-gate");if(g)g.remove();html.classList.remove("tdl-gated");try{sessionStorage.setItem(KEY,"1");}catch(e){}
    try{if(typeof render==="function")render();}catch(e){}}
  function open(){
    if(!window.TDLLanding)return;
    let g=document.getElementById("tdl-gate");if(!g){g=document.createElement("div");g.id="tdl-gate";document.body.appendChild(g);}
    html.classList.add("tdl-gated");
    TDLLanding.render(g,{productName:"Trading Desk",priceLabel:"US$49 a month",trialDays:0,freePreview:{enabled:false}},{
      health:false,
      legal:'<a href="#disclaimer" data-tdl-go="disclaimer">Disclaimer</a><a href="#terms" data-tdl-go="terms">Terms</a><a href="#privacy" data-tdl-go="privacy">Privacy</a>',
      go:()=>close()});
    /* legal links open the Desk's own pages */
    g.querySelectorAll("[data-tdl-go]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const au=g.querySelector("#ldAudio");if(au)au.pause();close();location.hash=a.dataset.tdlGo;}));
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
