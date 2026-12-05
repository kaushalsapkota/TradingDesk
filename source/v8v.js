/* =====================================================================
   v8 V: the voice never gets left behind
   - the video waits (up to 3 s) while its recorded narration downloads, with a small
     "Loading the voice" badge, then carries on from exactly where it was
   - if the phone has paused audio (iOS after a call, app switch, lock screen, or a page
     opened without a tap) the video pauses and shows "Tap for sound" instead of playing silently
   - a voice that can't load after retries lets the video continue with captions, and says so
   ===================================================================== */
(function(){
  const XA=window.XA;if(!XA)return;
  const vwKey=sc=>sc.__akey+"/"+sc.__aid;
  function badge(el,kind){let b=el.querySelector(":scope > .vw-badge");
    if(!kind){if(b)b.remove();return;}
    if(!b){b=document.createElement("div");b.className="vw-badge";el.appendChild(b);}
    if(b.dataset.k===kind)return;b.dataset.k=kind;
    b.classList.toggle("vw-pill",kind==="pill");
    b.innerHTML=kind==="load"?'<span class="vw-spin" aria-hidden="true"></span><span>Loading the voice…</span>'
      :'<button type="button" class="vw-tap"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8v4h3l4 3V5L6 8z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5.5a6.3 6.3 0 0 1 0 9"/></svg>Tap for sound</button>';
    b.setAttribute("role","status");}
  let VIS_AT=Date.now();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)VIS_AT=Date.now();});
  function guard(){document.querySelectorAll(".player").forEach(el=>{const api=el._v6,sc=el.__sc;
    if(!api||!sc||!sc.__audio||api.dead){if(el.__vw||el.__vs){el.__vw=el.__vs=0;badge(el,null);}return;}
    const key=vwKey(sc),ready=!!XA.buf[key],exhausted=(XA.tries[key]||0)>=4,gaveUp=exhausted||el.__vgu===key,voiceOn=typeof VOICE==="undefined"||VOICE.on!==false;
    /* 1. waiting for the recording to download */
    if(el.__vw){if(ready||gaveUp||Date.now()-el.__vw>3000||!voiceOn){if(!ready&&voiceOn){el.__vgu=key;try{if(exhausted&&!el.__vgt){el.__vgt=1;toast("The voice couldn't load on this connection, so the lesson carries on with captions. Tap the speaker to try again.");}}catch(e){}}
        el.__vw=0;badge(el,null);if(!api.ended)api.resume();}return;}
    /* 2. paused in the background because the device cut the sound: carry on when sound is back */
    if(el.__vs){const st=XA.ctx&&XA.ctx.state;if(st==="running"||!voiceOn){el.__vs=0;badge(el,null);if(!api.ended)api.resume();}
      else if(!document.hidden){if(XA.ctx&&XA.ctx.resume){try{Promise.resolve(XA.ctx.resume()).catch(()=>{});}catch(e){}}
        /* back on screen but the phone still holds the sound (iOS needs a tap): carry on playing with captions
           and the small "Tap for sound" pill instead of sitting paused */
        if(Date.now()-VIS_AT>900){el.__vs=0;if(!api.ended)api.resume();el.__vp=1;badge(el,"pill");}}return;}
    /* 3. sound is off while you watch: keep the video going and offer a small "Tap for sound" pill (like YouTube's unmute) */
    if(el.__vp){const st=XA.ctx&&XA.ctx.state;if(st==="running"||!voiceOn||!api.playing){el.__vp=0;badge(el,null);}}
    /* the "couldn't load" note only after four real failed downloads, never after a slow wait or once it has loaded */
    if(exhausted&&!ready&&voiceOn&&!el.__vgt&&api.playing){el.__vgt=1;el.__vgu=key;try{toast("The voice couldn't load on this connection, so the lesson carries on with captions. Tap the speaker to try again.");}catch(e){}}
    if(!api.playing||api.ended||!voiceOn)return;
    if(!ready&&!gaveUp){if(!el.__vw0||el.__vw0.k!==key)el.__vw0={k:key,t:Date.now()};
      /* a short wait at most (the download starts as soon as the player appears); after that the voice joins in when it arrives */
      if(Date.now()-el.__vw0.t<3000){el.__vw=el.__vw0.t;api.pause();badge(el,"load");}return;}
    if(ready&&XA.ctx&&XA.ctx.state!=="running"){el.__sus=(el.__sus||0)+1;if(el.__sus>=5){el.__sus=0;
        if(document.hidden){el.__vs=el.__vseq=(el.__vseq||0)+1;api.pause();badge(el,"tap");}else if(!el.__vp){el.__vp=1;badge(el,"pill");}}}
    else el.__sus=0;});}
  setInterval(guard,150);
  document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".vw-tap");if(!t)return;e.stopPropagation();e.preventDefault();
    const el=t.closest(".player"),c=XA.ctx;
    try{if(navigator.audioSession)navigator.audioSession.type="playback";}catch(er){}
    const pid=el&&el.__vs;let done=false;const go=()=>{if(!el||done)return;done=true;if(pid&&el.__vs!==pid)return;const was=el.__vs;el.__vs=0;el.__vp=0;badge(el,null);if(was&&el._v6&&!el._v6.ended)el._v6.resume();};
    if(!c){go();return;}
    try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);}catch(er){}
    Promise.resolve(c.resume&&c.resume()).then(go,go);setTimeout(go,1500);},true);
  /* any play, pause or seek by the viewer during the short voice wait ends the wait: the viewer is in charge,
     so the guard never resumes a video they paused */
  const takeOver=e=>{const t=e.target.closest&&e.target.closest('.player [data-a="play"],.player .bigplay,.player .pv-mid,.player .chaps,.player .tl,.player .screen');if(!t)return;const el=t.closest(".player");
    if(el&&el.__vw){el.__vw=0;el.__vw0={k:el.__vw0&&el.__vw0.k,t:0};badge(el,null);}};
  document.addEventListener("click",takeOver,true);
  document.addEventListener("keydown",e=>{if(e.key!==" "&&e.key!=="k"&&e.key!=="K")return;const t=e.target;
    if(e.metaKey||e.ctrlKey||(t.closest&&t.closest("input,textarea,select,[contenteditable]")))return;
    const own=t.closest&&t.closest(".player");
    document.querySelectorAll(".player").forEach(el=>{if(!el.__vw||(own&&own!==el)||el.closest("[hidden]"))return;el.__vw=0;el.__vw0={k:el.__vw0&&el.__vw0.k,t:0};badge(el,null);});},true);
  /* the speaker button clears a "gave up" so the voice is tried again */
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('.player [data-a="voice"]');if(!b)return;const el=b.closest(".player");
    if(el&&el.__sc){const k=vwKey(el.__sc);el.__vgu=null;el.__vgt=0;if((XA.tries[k]||0)>=4){XA.tries[k]=0;delete XA.fail[k];}}},true);
})();
