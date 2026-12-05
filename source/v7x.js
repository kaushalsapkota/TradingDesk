/* =====================================================================
   v7x: recorded natural narration (Female, Male 1, Male 2)
   - TD_AUDIO = {f:{id:{ch:[[start,dur]..],total}}, m1:{...}, m2:{...}}
     files: f -> audio/<id>.mp3, m1 -> audio/m1/<id>.mp3, m2 -> audio/m2/<id>.mp3
   - the selected narrator (VOICE.pk) picks its own recording; never another voice's
   - ONE voice only: on a lesson that has a recording for the chosen narrator the device
     speech engine is silenced completely (no overlap at play, seek, chapter change or end)
   - every chapter lasts until its narration has finished (recorded length, or for device
     speech an estimate from the word count), so the ending never cuts the voice or captions
   - played through Web Audio, synced every 100 ms to the player (.player._v6: k, el, playing, ended, speed)
   ===================================================================== */
(function(){
  const A0=window.TD_AUDIO||{};
  const TDA=(A0.f||A0.m1||A0.m2)?{f:A0.f||{},m1:A0.m1||{},m2:A0.m2||{}}:{f:A0,m1:{},m2:{}};
  window.TD_AUDIO=TDA;
  const AC=window.AudioContext||window.webkitAudioContext;
  const XA={tries:{},drift:0,ctx:null,buf:{},load:{},src:null,cur:null,startCtx:0,startOff:0,rate:1,ok:!!AC,fail:{}};
  window.XA=XA;
  const pk=()=>"f"; /* female recorded narration only */
  const url=(key,id)=>"audio/"+(key==="f"?"":key+"/")+id+".mp3";
  const ctx=()=>{if(!XA.ctx&&AC){try{XA.ctx=new AC();
      /* one volume for the recording: the full-screen volume keys set XA.gain (v7v), saved as td_vvol */
      try{XA.gain=XA.ctx.createGain();XA.gain.connect(XA.ctx.destination);let v=NaN;try{v=parseFloat(localStorage.getItem("td_vvol"));}catch(e){}XA.gain.gain.value=v>=0&&v<=1?v:1;}catch(e){XA.gain=null;}
    }catch(e){XA.ok=false;}}return XA.ctx;};
  const words=t=>String(t||"").replace(/<[^>]+>/g," ").split(/\s+/).filter(Boolean).length;
  /* chapter length: never shorter than its narration */
  if(typeof sceneDur==="function"){const _sd=sceneDur;
    sceneDur=function(sc,i,speed=1){const base=_sd(sc,i,speed),sp=speed||1,a=sc&&sc.__audio,s=sc&&sc.steps&&sc.steps[i];
      if(a&&a.ch[i])return Math.max(base,(a.ch[i][1]*1000+300)/sp);
      /* device voice: about 2.6 words a second at normal rate, plus a breath */
      const rate=(typeof VOICE!=="undefined"&&VOICE.rate)||1,w=s?words(s.cap):0;
      return Math.max(base,(w/2.6*1000/rate+1200)/sp);};}
  /* attach the chosen narrator's recording when the scene is built */
  function attach(sc,id){if(!sc||!id)return sc;sc.__aid=id;const key=pk(),m=TDA[key]||{},a=m[id];
    sc.__akey=key;sc.__audio=(a&&a.ch&&a.ch.length===sc.steps.length&&XA.ok)?a:null;return sc;}
  if(typeof sceneFor==="function"){const _sf=sceneFor;sceneFor=function(id){return attach(_sf(id),id);};}
  if(typeof Player==="function"){const _P=Player;Player=function(host,sc,opt){const off=_P(host,sc,opt);try{const el=host.querySelector(".player");if(el)el.__sc=sc;}catch(e){}return off;};}
  function get(key,id){const k=key+"/"+id;if(XA.buf[k])return Promise.resolve(XA.buf[k]);if(XA.load[k])return XA.load[k];
    const c=ctx();if(!c)return Promise.reject("noctx");
    XA.load[k]=fetch(url(key,id)).then(r=>{if(!r.ok)throw new Error("http "+r.status);return r.arrayBuffer();})
      .then(b=>new Promise((res,rej)=>{try{const p=c.decodeAudioData(b,res,rej);if(p&&p.then)p.then(res,rej);}catch(e){rej(e);}}))
      .then(ab=>{XA.buf[k]=ab;delete XA.tries[k];delete XA.load[k];XA.lru=(XA.lru||[]).filter(x=>x!==k);XA.lru.push(k);
      /* keep about three decoded lessons in memory (each is several MB); never the one playing */
      while(XA.lru.length>3){const i=XA.lru.findIndex(x=>x!==XA.cur&&x!==k);if(i<0)break;delete XA.buf[XA.lru[i]];XA.lru.splice(i,1);}return ab;}).catch(e=>{XA.tries[k]=(XA.tries[k]||0)+1;XA.fail[k]=String(e&&e.message||e);delete XA.load[k];
      if(XA.tries[k]<4)setTimeout(()=>{delete XA.fail[k];},1500*XA.tries[k]*XA.tries[k]);throw e;});
    return XA.load[k];}
  XA.get=get;
  function stop(){if(XA.src){try{XA.src.onended=null;XA.src.stop();}catch(e){}try{XA.src.disconnect();}catch(e){}}XA.src=null;XA.cur=null;}
  function start(k,off,rate){const c=ctx(),b=XA.buf[k];if(!c||!b)return;stop();if(off<0||off>=b.duration-0.05)return;
    const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(XA.gain||c.destination);
    try{s.start(0,off);}catch(e){return;}XA.src=s;XA.cur=k;XA.startCtx=c.currentTime;XA.startOff=off;XA.rate=rate;
    try{window.speechSynthesis&&speechSynthesis.cancel();}catch(e){}}
  const now=()=>XA.src&&XA.ctx?XA.startOff+(XA.ctx.currentTime-XA.startCtx)*XA.rate:-1;
  function players(){return [...document.querySelectorAll(".player")].filter(el=>el._v6&&el.__sc);}
  function active(){const ps=players();return ps.find(el=>el._v6.playing)||ps[0]||null;}
  /* one voice only: silence device speech whenever a recorded lesson is on the page */
  const recorded=()=>players().some(el=>el.__sc.__audio);
  try{if(window.speechSynthesis&&speechSynthesis.speak){const _speak=speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak=function(u){if(u&&u.text&&u.text.trim().length>1){ /* never use the robotic device voice: recorded narration only */setTimeout(()=>{try{u.onstart&&u.onstart({});u.onend&&u.onend({});}catch(e){}},0);return;}return _speak(u);};}}catch(e){}
  /* narrator changed: rebuild the lesson so chapter lengths match the new voice */
  let lastPk=pk();
  function tick(){const cur=pk();if(cur!==lastPk){lastPk=cur;stop();const el=active();if(el&&typeof render==="function"){try{render();}catch(e){}}return;}
    const el=active(),sc=el&&el.__sc,au=sc&&sc.__audio;if(!au){if(XA.src)stop();return;}
    const key=sc.__akey,k=key+"/"+sc.__aid,api=el._v6;
    if(!XA.buf[k]){if(!XA.load[k]&&!XA.fail[k])get(key,sc.__aid).catch(()=>{});if(XA.src)stop();return;}
    const on=api.playing&&!api.ended&&(typeof VOICE==="undefined"||VOICE.on!==false);
    /* el is real time; at 1.5x or 2x the recording has moved el x speed into the chapter */
    const i=api.k,rate=api.speed||1,t=api.el/1000*rate,ch=au.ch[i];
    if(!on||!ch||t<0||t>=ch[1]){if(XA.src)stop();return;}
    if(XA.ctx&&XA.ctx.state!=="running"){try{Promise.resolve(XA.ctx.resume()).catch(()=>{});}catch(e){}return;}
    const want=ch[0]+t;
    const off=XA.src&&XA.cur===k?Math.abs(now()-want):9;XA.drift=off>0.35?XA.drift+1:0;
    if(!XA.src||XA.cur!==k||XA.rate!==rate||off>1.2||XA.drift>=3){XA.drift=0;start(k,want,rate);}}
  setInterval(tick,100);
  /* iPhone: unlock audio inside the first tap on a player and start loading the recording */
  const unlock=e=>{try{if(navigator.audioSession&&navigator.audioSession.type!=="playback")navigator.audioSession.type="playback";}catch(er){}if(!e.target.closest||!e.target.closest(".player,.vbar,.pv-mid,.vvcard"))return;const c=ctx();if(!c)return;
    try{if(c.state!=="running")Promise.resolve(c.resume()).catch(()=>{});const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);}catch(err){}
    const el=active(),sc=el&&el.__sc;if(sc&&sc.__audio)get(sc.__akey,sc.__aid).catch(()=>{});};
  ["pointerdown","click","touchend","keydown"].forEach(t=>document.addEventListener(t,unlock,true));
  window.addEventListener("hashchange",()=>{stop();setTimeout(()=>{const el=active(),sc=el&&el.__sc;if(sc&&sc.__audio&&XA.ctx)get(sc.__akey,sc.__aid).catch(()=>{});},300);});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")stop();});
})();
