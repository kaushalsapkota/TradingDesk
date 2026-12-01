/* =====================================================================
   v9 U: interface clean-up
   - no "Laptop / desktop" or "iPhone" device badges and no "This device" card:
     the Desk works the same everywhere, so it no longer labels the device
   ===================================================================== */
devBadges=function(){["devTop","devSide"].forEach(id=>{const e=document.getElementById(id);if(e)e.remove();});};
devCardHTML=function(){return "";};
devBadges();
