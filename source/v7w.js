/* =====================================================================
   v7w: narration that keeps working on real phones and laptops
   1. never pick Siri voices (iOS lists them but web pages can't use them) or a voice that already failed
   2. a failing voice is skipped and the next best one is used; narration only switches off
      after 4 failures in a row with the device default voice
   3. the iPhone unlock tap speaks a real (almost silent) sound, not a 0-volume one
   4. tapping the speaker button always retries, even after narration was switched off
   ===================================================================== */
(function(){
  if(typeof VVS==="undefined"||typeof vvPresets!=="function")return;
  VVS.bad=VVS.bad||{};VVS.defErrs=0;
  const okVoice=v=>v&&!/siri/i.test(v.name||"")&&!VVS.bad[v.voiceURI||v.name];
  const _pp=vvPresets;
  vvPresets=function(){
    let real;try{real=Object.getOwnPropertyDescriptor(speechSynthesis,"getVoices");const all=SpeechSynthesis.prototype.getVoices.call(speechSynthesis)||[];
      const keep=all.filter(okVoice);speechSynthesis.getVoices=()=>keep;return _pp();}
    catch(e){return _pp();}
    finally{try{if(real)Object.defineProperty(speechSynthesis,"getVoices",real);else delete speechSynthesis.getVoices;}catch{}}};
  const transient=c=>/interrupted|canceled|audio-busy|not-allowed/i.test(String(c||""));
  vvSpeechFail=function(why){
    const c=String(why&&why.message||why||"error").slice(0,60);VVS.last=c;if(transient(c))return;
    let pr={};try{pr=VOICE.preset()||{};}catch{}
    if(pr.v){VVS.bad[pr.v.voiceURI||pr.v.name]=1;VVS.defErrs=0;return;}   /* skip this voice next time, try the next best */
    VVS.defErrs++;VVS.errs=VVS.defErrs;
    if(VVS.defErrs>=4&&!VVS.off){VVS.off=true;try{speechSynthesis.cancel();}catch{}document.dispatchEvent(new CustomEvent("vv-speechoff"));}};
  /* a successful start clears the failure count */
  document.addEventListener("vv-speechok",()=>{VVS.defErrs=0;});
  vvUnlock=function(){if(vvUnlocked||!VOICE.ok)return;vvUnlocked=true;
    try{const u=new SpeechSynthesisUtterance(".");u.volume=0.01;u.rate=2;u.lang="en-AU";speechSynthesis.speak(u);vvPrimedAt=performance.now();}catch(e){}};
  /* speaker button: if narration was switched off, give it a fresh start inside this tap */
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('.player [data-a="voice"]');if(!b||!VVS.off)return;
    VVS.off=false;VVS.errs=0;VVS.defErrs=0;VVS.noted=false;VVS.bad={};VOICE.on=false;vvUnlocked=false;try{vvUnlock();}catch{}},true);
  /* Chrome and Safari load voices late: re-check presets when the list arrives */
  try{speechSynthesis.addEventListener("voiceschanged",()=>{try{vvPresets();}catch{}});}catch{}
})();
