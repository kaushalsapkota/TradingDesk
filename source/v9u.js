/* =====================================================================
   v9 U: interface clean-up
   - no "Laptop / desktop" or "iPhone" device badges and no "This device" card:
     the Desk works the same everywhere, so it no longer labels the device
   ===================================================================== */
devBadges=function(){["devTop","devSide"].forEach(id=>{const e=document.getElementById(id);if(e)e.remove();});};
devCardHTML=function(){return "";};
devBadges();

/* the Desk's TD monogram in the sidebar and top bar (the same mark as the website and icons) */
(function(){
  const svg=(s,id)=>'<svg class="tdl-logo" width="'+s+'" height="'+s+'" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="30" y2="28"><stop offset="0" stop-color="#E2C27E"/><stop offset=".55" stop-color="#B8893A"/><stop offset="1" stop-color="#8E6A2C"/></linearGradient></defs>'+
    '<path class="lg-t" d="M3.5 7.5h14" stroke="url(#'+id+')" stroke-width="2.6" stroke-linecap="round" fill="none"/><path class="lg-w" d="M10.5 7.5v18" stroke="url(#'+id+')" stroke-width="1.5" stroke-linecap="round" fill="none"/>'+
    '<rect class="lg-c" x="7.6" y="11" width="5.8" height="10.5" rx="1.4" fill="url(#'+id+')"/><path class="lg-d" d="M19 7.5h2.6a9.25 9.25 0 0 1 0 18.5H19z" stroke="url(#'+id+')" stroke-width="2.6" stroke-linejoin="round" fill="none"/>'+
    '<circle class="lg-s" cx="24.6" cy="11.4" r="1.1" fill="#fff" opacity="0"/></svg>';
  let n=0;
  function swap(){document.querySelectorAll(".brand > svg:not(.tdl-logo), .tb-logo > svg:not(.tdl-logo)").forEach(el=>{const sz=+el.getAttribute("width")||30;el.outerHTML=svg(sz,"tdlb"+(++n));});}
  swap();new MutationObserver(swap).observe(document.body||document.documentElement,{childList:true,subtree:true});
})();

/* the Desk opens in the light design; Dark (or Auto) stays one tap away in the theme switch */
try{if(!localStorage.getItem("td_theme")){localStorage.setItem("td_theme","light");if(typeof applyTheme==="function")applyTheme();}}catch(e){}
