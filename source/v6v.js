/* =====================================================================
   v6 V : a video player that never stalls, three narrator voices,
   and the "Studio series" of clean animated lessons
   ===================================================================== */

/* ---------- 0. colours: read the CSS variables at most twice a second (drawChart used to read 15 per frame) ---------- */
{const _c=colors;let cache=null,at=-1e9,key="";colors=function(){const d=document.documentElement,k=(d.getAttribute("data-theme")||"")+"|"+d.className,n=performance.now();
  if(!cache||k!==key||n-at>500||n<at){cache=_c();at=n;key=k;}return cache;};}

/* ---------- 1. narrator voices: Female, Male 1, Male 2 ---------- */
const VV_PRE=[["f","Female"],["m1","Male 1"],["m2","Male 2"]];
const VV_NOVEL=/\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|princess|hysterical|deranged|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const VV_BADNAME=/india|indian|nepal|hindi|rishi|veena|\bneel\b|lekha|heera|\bravi\b|kalpana|hemant|aditi|raveena|prabhat|swara|sangeeta|\bisha\b/i;
const VV_FEM=/\b(samantha|karen|serena|moira|tessa|victoria|allison|ava|susan|zoe|zoey|fiona|kate|catherine|nicky|joelle|noelle|matilda|stephanie|zira|hazel|libby|sonia|natasha|aria|jenny|michelle|emma|clara|sara|ellie|olivia|amy|emily|salli|joanna|kimberly|ivy|kendra|nicole|freya|abbi|bella|hollie|maisie|annette|carly|elsie|tina|jane|molly|mia|evie|female|woman)\b/i;
const VV_MALE=/\b(daniel|arthur|aaron|gordon|lee|tom|alex|oliver|david|mark|george|ryan|william|guy|christopher|eric|brian|andrew|evan|nathan|jamie|malcolm|matthew|russell|thomas|ken|duncan|darren|neil|tim|liam|noah|elliot|ethan|jacob|james|roger|tony|davis|jason|brandon|connor|male|man)\b/i;
const vvLang=v=>String(v.lang||"").replace("_","-");
function vvOk(v){const l=vvLang(v);return /^en(-|$)/i.test(l)&&!/-(IN|NP)\b/i.test(l)&&!VV_NOVEL.test(v.name)&&!VV_BADNAME.test(v.name);}
function vvGender(v){const n=String(v.name||"").trim();if(/^google us english$/i.test(n))return "f";if(VV_FEM.test(n))return "f";if(VV_MALE.test(n))return "m";return "";}
function vvScore(v,g){const n=v.name,l=vvLang(v);let s=/^en-AU/i.test(l)?30:/^en-GB/i.test(l)?26:/^en-US/i.test(l)?22:/^en-(NZ|IE)/i.test(l)?16:8;
  if(/siri/i.test(n))s+=45;if(/premium/i.test(n))s+=40;if(/enhanced/i.test(n))s+=32;if(/natural|neural|online/i.test(n))s+=30;if(/google/i.test(n))s+=18;if(/compact/i.test(n))s-=20;
  if(g==="f"&&/samantha|karen|serena|moira/i.test(n))s+=12;if(g==="m"&&/daniel|arthur|aaron|gordon|\blee\b/i.test(n))s+=12;return s;}
const vvBase=v=>String(v.name).replace(/\s*\(.*\)\s*/g,"").replace(/^(microsoft|google|apple)\s+/i,"").trim().toLowerCase();
const vvAccent=v=>{const l=vvLang(v);return /AU/i.test(l)?"Australian":/GB/i.test(l)?"British":/US/i.test(l)?"American":/NZ/i.test(l)?"New Zealand":/IE/i.test(l)?"Irish":"English";};
const vvName=v=>`${String(v.name).replace(/^(Microsoft|Apple)\s+/,"").replace(/\s+-\s+English.*$/,"")} · ${vvAccent(v)}`;
function vvPresets(){const out={none:true,single:false,f:{},m1:{},m2:{}};if(!VOICE.ok)return out;let all=[];try{all=speechSynthesis.getVoices()||[];}catch{}
  const best={};all.filter(vvOk).forEach(v=>{const b=vvBase(v),sc=vvScore(v,vvGender(v));if(!best[b]||sc>best[b].s)best[b]={v,s:sc};});
  const ok=Object.values(best).map(x=>x.v);if(!ok.length)return out;out.none=false;
  const by=g=>ok.filter(v=>vvGender(v)===g).sort((a,b)=>vvScore(b,g)-vvScore(a,g));
  const fem=by("f"),male=by("m"),unk=by("");
  let f=fem[0]||null,m1=male[0]||null,m2=m1?(male.find(v=>v!==m1&&vvLang(v)!==vvLang(m1))||male.find(v=>v!==m1)||null):null;
  if(!f)f=unk[0]||null;if(!m1)m1=unk.find(v=>v!==f)||null;if(m1&&!m2)m2=unk.find(v=>v!==f&&v!==m1)||null;
  const any=f||m1||ok[0];out.single=new Set([f,m1,m2].filter(Boolean)).size<=1&&ok.length<=1;
  out.f=f?{v:f,pitch:1}:{v:any,pitch:1.15,note:"higher pitch"};
  out.m1=m1?{v:m1,pitch:1}:{v:any,pitch:.86,note:"lower pitch"};
  out.m2=m2?{v:m2,pitch:1}:{v:m1||any,pitch:m1?.8:.76,note:"deeper pitch"};
  return out;}
Object.defineProperty(VOICE,"pk",{get(){let p="f";try{p=localStorage.getItem("td_vpreset")||"f";}catch{}return VV_PRE.some(x=>x[0]===p)?p:"f";},
  set(v){try{localStorage.setItem("td_vpreset",v);}catch{}},configurable:true});
VOICE.preset=function(){const P=vvPresets();return P[this.pk]||P.f||{};};
VOICE.pick=function(){return (this.preset()||{}).v||null;};
function vvUtter(text,o={}){const u=new SpeechSynthesisUtterance(text),pr=VOICE.preset();if(pr.v){u.voice=pr.v;u.lang=pr.v.lang;}else u.lang="en-AU";
  u.rate=Math.max(.5,Math.min(2,(VOICE.rate||1)*(o.speed||1)));u.pitch=pr.pitch||1;return u;}
function vvTest(){if(!VOICE.ok)return;try{speechSynthesis.cancel();speechSynthesis.speak(vvUtter("Hi, I'm your narrator. A long lower wick shows sellers pushed price down, and buyers took it back before the close."));}catch{}}
const vvVoiceSubs=new Set();
if(VOICE.ok)try{speechSynthesis.addEventListener("voiceschanged",()=>vvVoiceSubs.forEach(f=>{try{f();}catch{}}));}catch{}
let vvUnlocked=false,vvPrimedAt=-1e9;
/* iOS only lets a page speak after speech starts inside a tap: speak a silent primer the first time */
function vvUnlock(){if(vvUnlocked||!VOICE.ok)return;vvUnlocked=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;u.rate=2;speechSynthesis.speak(u);vvPrimedAt=performance.now();}catch{}}
const VV_SAY=[[/\bPDH\b/g,"P D H"],[/\bPDL\b/g,"P D L"],[/\bNQ\b/g,"N Q"],[/\b4H\b/g,"4 hour"],[/\b1H\b/g,"1 hour"],[/\b1M\b/g,"1 minute"],[/18:00/g,"6 p.m."],[/\bT1\b/g,"T 1"],[/\bC([1-4])\b/g,"candle $1"],
  [/(^|\s)\+(\d+(?:\.\d+)?)R\b/g,"$1plus $2 R"],[/(^|\s)(?:minus |-)(\d+(?:\.\d+)?)R\b/g,"$1minus $2 R"],[/\b(\d+(?:\.\d+)?)R\b/g,"$1 R"]];
const vvSpeakable=t=>VV_SAY.reduce((s,[a,b])=>s.replace(a,b),t);
function voiceCard(){if(!VOICE.ok)return `<div class="card"><p class="small muted" style="margin:0">This device has no built-in speech voices, so lessons play with captions only.</p></div>`;
  return `<div class="card stack vvcard"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Narrator voice</h3><span class="tiny muted">Uses your device's voices</span></div>
  <div class="vpre" id="vSel" role="radiogroup" aria-label="Narrator voice"></div>
  <div class="vvrow"><label class="small muted vvrate">Speed <b id="vRt"></b><input id="vRate" type="range" min="0.8" max="1.3" step="0.05" aria-label="Narration speed"></label><button class="btn gold" id="vTry" type="button"><i class=ix-vol></i> Test voice</button></div>
  <p class="tiny muted vvnote" id="vNote" hidden></p>
  <p class="tiny muted" style="margin:0">Each preset picks the most natural English voice on this device (Australian, British or American). For a better voice on iPhone or Mac, open Settings, Accessibility, Spoken Content, Voices, English, and download a voice marked Premium or Enhanced, then reload this page.</p></div>`;}
function bindVoice(){const box=$("#vSel");if(!box)return;
  const paint=()=>{if(!document.body.contains(box))return;const P=vvPresets(),cur=VOICE.pk;
    box.innerHTML=VV_PRE.map(([k,l])=>{const x=P[k]||{};return `<button type="button" role="radio" data-vp="${k}" aria-checked="${k===cur}"><b>${l}</b><span>${x.v?esc(vvName(x.v))+(x.note?" · "+x.note:""):"No voice found"}</span></button>`;}).join("");
    const n=$("#vNote");if(n){const t=P.none?"No English voices were found on this device yet, so lessons play with captions. Voices sometimes load a few seconds after the page.":P.single?"This device has only one English voice, so the three presets use it at different pitches. Download more voices (below) for real variety.":"";n.textContent=t;n.hidden=!t;}};
  paint();vvVoiceSubs.add(paint);cleanup.push(()=>vvVoiceSubs.delete(paint));setTimeout(paint,800);
  box.onclick=e=>{const b=e.target.closest("[data-vp]");if(!b)return;VOICE.pk=b.dataset.vp;paint();document.dispatchEvent(new CustomEvent("vv-voice"));vvTest();};
  const r=$("#vRate");if(r){r.value=VOICE.rate;$("#vRt").textContent=(+r.value).toFixed(2)+"×";r.oninput=()=>{try{localStorage.setItem("td_vrate",r.value);}catch{}$("#vRt").textContent=(+r.value).toFixed(2)+"×";};
    r.onchange=()=>document.dispatchEvent(new CustomEvent("vv-voice"));}
  const t=$("#vTry");if(t)t.onclick=()=>{vvUnlock();vvTest();};}

/* ---------- 2. the player: a steady clock drives the video; speech follows it and never holds it up ----------
   v6p rework for real phones and the Claude app:
   - the clock is a 100 ms interval on performance.now() deltas (gaps over 2 s are clamped), so it keeps going when the
     frame is offscreen and requestAnimationFrame is throttled to zero; rAF only paints, at most 30 fps, and only when
     the picture would actually change; a drawing error is logged once and never stops the clock
   - narration never holds the video because speechSynthesis.speaking says so (it lies on iOS and Chrome): a chapter is
     extended only while this chapter's speech has started and a word boundary arrived in the last 1.2 s (cap 3 s, and
     at most 6% of the lesson in total). Text goes out in sentence-sized utterances (<= 180 chars) so Chrome's ~15 s
     cut-off never bites. Two speech errors switch the session to captions only.
   - tapping the picture shows the controls and a big centre button; only buttons pause. Double-tap a side third to
     jump a chapter. A hidden page pauses only after 1 s and resumes when it comes back.
   - long-press the time label for 1.5 s to show a small diagnostics panel */
const VV_GEAR='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="10" cy="10" r="2.6"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"/></svg>';
const VV_BIG='<svg width="30" height="30" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3.5 1.5v11l9-5.5z"/></svg>';
const VV_BIGP='<svg width="28" height="28" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z"/></svg>';
/* speech health for the whole session */
const VVS={errs:0,off:false,noted:false,last:""};
function vvSpeechFail(why){VVS.last=String(why&&why.message||why||"error").slice(0,60);VVS.errs++;
  if(VVS.errs>=2&&!VVS.off){VVS.off=true;try{speechSynthesis.cancel();}catch{}document.dispatchEvent(new CustomEvent("vv-speechoff"));}}
const vvSpeechOn=()=>VOICE.ok&&VOICE.on&&!VVS.off;
function vvCancel(){if(!VOICE.ok)return;try{speechSynthesis.cancel();}catch(e){}}
/* split text into utterances of at most 180 characters, at sentence, then clause, then word boundaries */
function vvSplit(t,max=180){const out=[];String(t).split(/(?<=[.!?:;])\s+/).forEach(s=>{s=s.trim();if(!s)return;
  while(s.length>max){let cut=Math.max(s.lastIndexOf(", ",max),s.lastIndexOf(" – ",max),s.lastIndexOf(" - ",max));if(cut<max*.4)cut=s.lastIndexOf(" ",max);if(cut<20)cut=max;
    out.push(s.slice(0,cut+(s[cut]===","?1:0)).trim());s=s.slice(cut+1).trim();}if(s)out.push(s);});return out;}
const VV_ALIVE=new Set();
Player=function(host,sc,opt={}){
  const N=sc.steps.length,title=opt.title||sc.title||"Animated lesson",studio=!!sc.studio,illus=studio?"Studio lesson":sc.draw&&!sc.sim?"Illustration":"Simulated chart";
  const dur1=i=>sceneDur(sc,i),cum=i=>{let t=0;for(let j=0;j<i;j++)t+=dur1(j);return t;},TOTAL=sceneTotal(sc);
  const lab=(s,i)=>s.label||((s.cap||"").match(/<b>([^<]{2,28})<\/b>/)||[])[1]||"Part "+(i+1);
  host.innerHTML=`<div class="player${studio?" vvst":""}"><div class="screen"><canvas role="img" aria-label="${esc(title)}"></canvas>
    <div class="chip"><span>${esc(sc.badge||"Lesson")}</span><span class="il">${illus}</span></div><div class="subs" aria-live="polite"></div>
    <button class="pv-mid" type="button" aria-label="Pause" tabindex="-1"></button><div class="pv-seek" aria-hidden="true"></div><div class="pv-note" role="status" hidden></div><pre class="pv-diag" hidden></pre>
    ${opt.titleCard!==false?`<div class="tcard vvt"><span>${esc(sc.badge||"Trading Desk")}</span><b>${esc(title)}</b><i>${N} chapters · ${fmtClock(TOTAL)}</i></div>`:""}</div>
    <div class="bar"><div class="tl" role="slider" aria-label="Seek" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="rail"><div class="fill"></div></div><div class="knob"></div></div>
    <div class="row"><button class="pbtn main" data-a="play" aria-label="Play"></button><span class="time" title="Hold for playback details"></span><span class="chap"></span>
      <button class="pbtn" data-a="gear" aria-label="Settings" aria-pressed="false" title="Speed, subtitles, voice">${VV_GEAR}</button><button class="pbtn" data-a="full" aria-label="Full screen" title="Full screen">${IC.full}</button></div>
    <div class="pset" hidden><button class="pbtn" data-a="prev" aria-label="Previous chapter" title="Previous chapter">${IC.back}</button><button class="pbtn" data-a="next" aria-label="Next chapter" title="Next chapter">${IC.fwd}</button>
      <button class="pbtn" data-a="voice" aria-pressed="false" aria-label="Narration" title="Narration (spoken by your device)"></button><button class="pbtn" data-a="cc" aria-pressed="true" aria-label="Subtitles" title="Subtitles">CC</button>
      <button class="pbtn" data-a="speed" aria-label="Playback speed" title="Playback speed">1×</button><button class="pbtn" data-a="replay" aria-label="Replay" title="Start again">${IC.replay}</button>
      ${VOICE.ok?`<span class="vpseg" role="group" aria-label="Narrator voice">${VV_PRE.map(([k,l])=>`<button type="button" data-vp="${k}" aria-pressed="false">${l}</button>`).join("")}</span>`:""}</div>
    ${opt.chapters!==false?`<div class="chaps">${sc.steps.map((s,i)=>`<button data-i="${i}"><b>${fmtClock(cum(i))}</b>${esc(lab(s,i))}</button>`).join("")}</div>`:""}</div></div>`;
  const q=s=>host.querySelector(s),P=q(".player"),scr=q(".screen"),cv=q("canvas"),subs=q(".subs"),playB=q('[data-a="play"]'),spB=q('[data-a="speed"]'),vB=q('[data-a="voice"]'),ccB=q('[data-a="cc"]');
  const tl=q(".tl"),fill=q(".fill"),knob=q(".knob"),timeEl=q(".time"),chapEl=q(".chap"),chips=[...host.querySelectorAll(".chaps button")],mid=q(".pv-mid"),seekFx=q(".pv-seek"),noteEl=q(".pv-note"),diag=q(".pv-diag");
  /* text nodes updated through .data: no childList mutations, so page-wide MutationObservers stay quiet while it plays */
  const tn=el=>{const t=document.createTextNode("");el.appendChild(t);return t;},subsT=tn(subs),timeT=tn(timeEl),chapT=tn(chapEl);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  sc.steps.forEach((_,i)=>{if(i){const t=document.createElement("i");t.className="tick";t.style.left=(cum(i)/TOTAL*100)+"%";tl.appendChild(t);}});
  let k=0,playing=false,el=0,speed=1,raf=0,iv=0,dead=false,ended=false,started=false,holding=false,dirty=true,drag=false,ccOn=true;
  let last=0,lastRaf=0,lastDraw=-1e9,frameKey="",drawErr=0,fpsN=0,fpsAt=0,fps=0,holdUsed=0,rafN=0,rafAt=0,rafRate=0,drawMs=0;
  const HOLD_BUDGET=TOTAL*.06;
  /* speech state for this player */
  let spokeFor=-1,spGen=0,spStarted=false,spDone=false,spLastB=-1e9,spCount=0;
  if(!VOICE.ok)vB.hidden=true;
  const dur=i=>sceneDur(sc,i,speed);
  const prevTo=i=>i>0?sc.steps[i-1].to:(sc.start??-1);
  const ovUpTo=i=>{let o=[];for(let j=0;j<=i;j++){if(sc.steps[j].clear)o=[];o=o.concat(sc.steps[j].ov||[]);}return o;};
  const OV=sc.draw?null:sc.steps.map((_,i)=>ovUpTo(i));
  /* sentences of each chapter, with where each starts (share of the chapter's text) */
  const SENT=sc.steps.map(s=>{const t=plain(s.say||s.cap),parts=t.split(/(?<=[.!?:])\s+/).filter(Boolean),L=t.length||1;let a=0;return parts.map(p=>{const st=a/L;a+=p.length+1;return {t:p,st};});});
  const SPAN=.9;
  const sentAt=(i,e)=>{const f=Math.min(1,Math.max(0,e)/(dur(i)*SPAN)),ss=SENT[i];let j=0;for(let n=0;n<ss.length;n++)if(ss[n].st<=f+1e-6)j=n;return j;};
  const sentStart=(i,j)=>((SENT[i][j]||{st:0}).st)*dur(i)*SPAN;
  /* proof the voice is really talking about this chapter right now */
  const talking=()=>vvSpeechOn()&&spokeFor===k&&spStarted&&!spDone&&performance.now()-spLastB<1200;
  function stopSpeech(){const was=spokeFor;spokeFor=-1;spGen++;if(VOICE.ok&&!VVS.off&&(was>=0||playing))vvCancel();}
  function speakFrom(i,j){spokeFor=-1;const my=++spGen;spStarted=false;spDone=false;spLastB=-1e9;if(!VOICE.ok)return;
    const fresh=performance.now()-vvPrimedAt<80;if(!fresh&&!VVS.off)vvCancel();
    if(!vvSpeechOn()||!playing)return;let parts=SENT[i].slice(j).map(x=>x.t);if(studio)parts=parts.map(vvSpeakable);
    const chunks=parts.flatMap(t=>vvSplit(t));if(!chunks.length)return;spokeFor=i;
    try{if(speechSynthesis.paused)speechSynthesis.resume();}catch{}
    for(let n=0;n<chunks.length;n++){if(my!==spGen||VVS.off)return;let u;
      try{u=vvUtter(chunks[n],{speed});}catch(e){vvSpeechFail(e);return;}
      u.onstart=()=>{if(my===spGen)spStarted=true;};
      u.onboundary=()=>{if(my===spGen)spLastB=performance.now();};
      if(n===chunks.length-1)u.onend=()=>{if(my===spGen)spDone=true;};
      u.onerror=ev=>{const c=ev&&ev.error;if(c==="interrupted"||c==="canceled")return;
        if(c==="not-allowed"){if(my===spGen){spDone=true;vvUnlocked=false;}return;}  /* iOS outside a tap: wait for the next tap */
        if(my===spGen)spDone=true;vvSpeechFail(c||"error");};
      try{speechSynthesis.speak(u);spCount++;}catch(e){vvSpeechFail(e);return;}}}
  /* line the picture up with the start of the sentence being read, then read from there */
  function resync(){if(vvSpeechOn()){const j=sentAt(k,el);el=Math.min(el,sentStart(k,j));speakFrom(k,j);}else stopSpeech();dirty=true;kick();}
  const icon=()=>{P.classList.toggle("isplaying",playing);playB.innerHTML=playing?IC.pause:IC.play;playB.setAttribute("aria-label",playing?"Pause":"Play");
    mid.innerHTML=playing?VV_BIGP:VV_BIG;mid.setAttribute("aria-label",playing?"Pause":"Play");
    vB.setAttribute("aria-pressed",String(!!(VOICE.on&&VOICE.ok&&!VVS.off)));vB.innerHTML=VOICE.on&&!VVS.off?"<i class=ix-vol></i>":"<i class=ix-mute></i>";
    host.querySelectorAll("[data-vp]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.vp===VOICE.pk)));};
  let chunks=[],ci=-1;
  function mkChunks(t){const out=[];plain(t).split(/(?<=[.!?:])\s+/).forEach(x=>{const w=x.split(" ");for(let i=0;i<w.length;i+=14)out.push(w.slice(i,i+14).join(" "));});return out.filter(Boolean);}
  function caption(){const s=sc.steps[k];chunks=studio?[]:mkChunks(s.cap);ci=-1;subsT.data=chunks[0]||"";if(studio){let r=q(".v6sr");if(!r){r=document.createElement("p");r.className="v6sr";r.setAttribute("aria-live","polite");r.style.cssText="position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";P.appendChild(r);}r.textContent=plain(s.cap);}chapT.data=`${k+1}/${N} · ${lab(s,k)}`;
    chips.forEach((c,i)=>c.className=i<k?"done":i===k?"now":"");const cur=chips[k];if(cur&&playing)try{cur.parentNode.scrollTo({left:cur.offsetLeft-40,behavior:"smooth"});}catch{}
    if(opt.onStep)try{opt.onStep(k);}catch(e){console.error(e);}dirty=true;kick();}
  function removeIntro(){started=true;const bp=q(".bigplay");if(bp)bp.remove();const tc=q(".tcard");if(tc)tc.remove();}
  function seekStep(i){unlock();removeIntro();k=Math.max(0,Math.min(N-1,i));el=0;ended=false;holding=false;hideEnd();caption();if(!playing){playing=true;last=performance.now();icon();}speakFrom(k,0);dirty=true;kick();}
  function seekPos(pos,commit){pos=Math.max(0,Math.min(TOTAL-1,pos));let i=0;while(i<N-1&&cum(i+1)<=pos)i++;
    const nk=i!==k;k=i;el=(pos-cum(i))/speed;ended=false;holding=false;hideEnd();if(nk||ci<0)caption();dirty=true;kick();
    if(commit){unlock();removeIntro();if(!playing){playing=true;last=performance.now();icon();}resync();}}
  function unlock(){vvUnlock();}
  function play(){unlock();removeIntro();if(ended){seekStep(0);return;}playing=!playing;holding=false;if(playing)last=performance.now();icon();if(playing)resync();else stopSpeech();dirty=true;kick();}
  function resume(){if(playing||ended||dead)return;playing=true;last=performance.now();holding=false;icon();resync();}
  function pause(){if(!playing)return;playing=false;holding=false;stopSpeech();icon();dirty=true;kick();}
  function finish(){playing=false;ended=true;holding=false;stopSpeech();icon();showEnd();dirty=true;kick();}
  function showEnd(){if(opt.onEnd)try{opt.onEnd();}catch(e){console.error(e);}const nx=opt.next;hideEnd();const e=document.createElement("div");e.className="endcard";
    e.innerHTML=`<b>Lesson complete</b>${nx?`<p>Up next: <b style="font-size:.95rem">${esc(nx.t)}</b></p>`:"<p>Replay it, or test yourself with the quiz below.</p>"}
      <div class="btns"><button data-e="replay">${IC.replay} Replay</button>${nx?`<button class="go" data-e="next">Next lesson <i class=ix-chev></i></button>`:""}</div>`;
    scr.appendChild(e);e.onclick=ev=>{const b=ev.target.closest("[data-e]");if(!b)return;ev.stopPropagation();if(b.dataset.e==="replay")seekStep(0);if(b.dataset.e==="next")location.hash=nx.href;};}
  function hideEnd(){const e=q(".endcard");if(e)e.remove();}
  /* --- the clock --- */
  function logic(){if(!playing||drag)return;const D=dur(k);if(el<D){holding=false;return;}
    /* narration still audibly mid-sentence: hold the last frame up to 3 s, within 6% of the whole lesson */
    const over=el-D;if(talking()&&over<Math.min(3000,HOLD_BUDGET-holdUsed)){holding=true;return;}
    if(holding)holdUsed+=over;holding=false;if(k<N-1){k++;el=0;caption();speakFrom(k,0);}else if(over>=800)finish();}  /* v7v: the end card waits 0.8 s after the last chapter */
  /* where the picture is: between interval ticks the time is interpolated, so motion stays smooth */
  const curEl=now=>playing&&!drag&&!holding?el+Math.max(0,Math.min(150,now-last)):el;
  const formT=i=>{const s=sc.steps[i],n=s.to-prevTo(i);return n>0?n*(s.slow?1500:520)/speed:0;};
  /* the frame only changes while something animates: a finished chapter is not redrawn until time or state changes */
  function visKey(e){const D=dur(k);let ve;if(reduce)ve=0;else if(!sc.draw)ve=Math.min(e,formT(k));else if(sc.vt)ve=Math.min(e,D*sc.vt(k));else if(studio)ve=Math.min(e,D);else if(sc.draw.length>=7)ve=e;else ve=Math.min(e,D*.82);
    const z=cv._sz||[0,0];return k+"|"+Math.round(ve/33)+"|"+z[0]+"x"+z[1]+"|"+(ccOn?1:0)+"|"+(playing?1:0);}
  function drawFrame(e){const D=dur(k);
    if(sc.draw){const [g,w,h]=prep(cv);sc.draw(g,w,h,colors(),k,reduce?1:clamp01(e/(D*.82)),e,{f:reduce?1:clamp01(e/D),cc:ccOn,playing});}
    else{const s=sc.steps[k],from=prevTo(k),n=s.to-from,fT=formT(k);let shown=s.to,partial=null;
      if(n>0&&e<fT&&!reduce){const per=fT/n,idx=Math.min(n-1,Math.floor(e/per)),f=(e%per)/per;shown=from+1+idx;
        const c=sc.candles[shown],[o,hh,l,cl]=c,upFirst=cl<o;const path=upFirst?[o,hh,l,cl]:[o,l,hh,cl];
        const seg=Math.min(2,Math.floor(f*3)),sf=f*3-seg,price=path[seg]+(path[seg+1]-path[seg])*sf;
        const seen=[o,price,...(seg>=1?[path[1]]:[]),...(seg>=2?[path[2]]:[])];partial=[o,Math.max(...seen),Math.min(...seen),price];}
      drawChart(cv,sc,shown,partial,OV[k]);}}
  function paint(now,force){if(dead)return false;const e=Math.max(0,curEl(now)),key=visKey(e);if(!force&&key===frameKey)return false;frameKey=key;
    const t0=performance.now();try{if(typeof wcPaint==="function")wcPaint(()=>drawFrame(e));else drawFrame(e);}catch(err){if(!drawErr++)console.warn("player draw error (logged once):",err);}drawMs=drawMs*.9+(performance.now()-t0)*.1;
    fpsN++;if(now-fpsAt>=1000){fps=Math.round(fpsN*1000/(now-fpsAt));fpsN=0;fpsAt=now;}return true;}
  function vvLoop(){raf=0;if(dead)return;const now=performance.now();lastRaf=now;rafN++;if(now-rafAt>=1000){rafRate=Math.round(rafN*1000/(now-rafAt));rafN=0;rafAt=now;}
    if(now-lastDraw>=30){const f=dirty;dirty=false;if(paint(now,f))lastDraw=now;}
    if(playing||drag||dirty)raf=requestAnimationFrame(vvLoop);}
  function kick(){if(!raf&&!dead)raf=requestAnimationFrame(vvLoop);}
  let lastUI="";
  function ui(now){const D=dur(k),done=cum(k)+Math.min(el,D)*speed,p=Math.max(0,Math.min(1,done/TOTAL)),key=Math.round(p*1000)+"|"+Math.floor(done/1000);
    if(chunks.length>1){const e=Math.max(0,el),tot=chunks.reduce((a,c)=>a+c.length,0);let acc=0,want=0;const f=Math.max(0,Math.min(1,e/(D*SPAN)))*tot;for(let i=0;i<chunks.length;i++){acc+=chunks[i].length;want=i;if(f<acc)break;}
      if(want!==ci){ci=want;subsT.data=chunks[want];}}else if(ci<0){ci=0;}
    if(!diag.hidden&&now-(ui.dAt||0)>250){ui.dAt=now;let sp="off";try{sp=!VOICE.ok?"none":VVS.off?"unavailable ("+VVS.last+")":!VOICE.on?"muted":`${spokeFor===k?"this chapter":"idle"} · started ${spStarted?"yes":"no"} · ${spDone?"done":"open"} · last word ${spLastB>0?((now-spLastB)/1000).toFixed(1)+"s ago":"never"} · speaking ${speechSynthesis.speaking?"yes":"no"}`;}catch{}
      diag.textContent=`fps ${fps} painted (only when the picture changes) · frames ${rafRate}/s · draw ${drawMs.toFixed(1)} ms\n${playing?"playing":"paused"}${holding?" (holding for voice)":""}\nclock ${fmtClock(done)} / ${fmtClock(TOTAL)} · el ${(el/1000).toFixed(2)}s\nchapter ${k+1}/${N} · ${(D/1000).toFixed(1)}s · speed ${speed}×\nvoice ${sp}\nutterances ${spCount} · errors ${VVS.errs} · held ${(holdUsed/1000).toFixed(1)}s\nframes: rAF ${Math.round(now-lastRaf)} ms ago · page ${document.visibilityState}${drawErr?" · draw errors "+drawErr:""}`;}
    if(key===lastUI)return;lastUI=key;
    fill.style.width=(p*100)+"%";knob.style.left=(p*100)+"%";timeT.data=fmtClock(done)+" / "+fmtClock(TOTAL);tl.setAttribute("aria-valuenow",String(Math.round(p*100)));}
  function tick(){if(dead)return;const now=performance.now();let dt=now-last;last=now;if(!(dt>0))dt=0;if(dt>2000)dt=document.visibilityState==="visible"?Math.min(dt,8000):100;  /* v7v: iOS freezes timers while scrolling; a visible page keeps real time so the picture stays with the narration */
    if(playing&&!drag)el+=dt;try{logic();}catch(e){console.error(e);}try{ui(now);}catch(e){}
    /* animation frames starved (offscreen frame, low-power mode): paint a few frames a second from here instead */
    if((playing||dirty)&&now-lastRaf>600&&now-lastDraw>240){const f=dirty;dirty=false;if(paint(now,f))lastDraw=now;}
    if(playing||dirty)kick();}
  iv=setInterval(tick,100);
  /* --- controls --- */
  q(".bar").addEventListener("click",e=>{const b=e.target.closest("[data-a],[data-i],[data-vp]");if(!b)return;
    if(b.dataset.vp){VOICE.pk=b.dataset.vp;icon();if(playing)resync();else{unlock();vvTest();}return;}
    if(b.dataset.i!=null){seekStep(+b.dataset.i);return;}const a=b.dataset.a;
    if(a==="gear"){const ps=q(".pset");ps.hidden=!ps.hidden;b.setAttribute("aria-pressed",String(!ps.hidden));}
    if(a==="play")play();if(a==="next")seekStep(k+1);if(a==="prev")seekStep(el>1500?k:k-1);if(a==="replay")seekStep(0);
    if(a==="speed"){const f=el/dur(k);speed=speed===1?1.25:speed===1.25?1.5:speed===1.5?2:speed===2?.75:1;spB.textContent=speed+"×";el=f*dur(k);if(playing)resync();}
    if(a==="voice"){if(VVS.off){note("Narration isn't available on this device, so captions stay on.");return;}VOICE.on=!VOICE.on;icon();if(VOICE.on&&playing){unlock();resync();}else stopSpeech();}
    if(a==="cc"){ccOn=!P.classList.toggle("nocc");ccB.setAttribute("aria-pressed",String(ccOn));dirty=true;kick();}
    if(a==="full"){const fe=document.fullscreenElement||document.webkitFullscreenElement;
      const fb=()=>{const on=!P.classList.contains("pfull");P.classList.toggle("pfull",on);P.classList.remove("pip");document.documentElement.classList.toggle("noscroll",on);dirty=true;kick();};
      if(P.classList.contains("pfull"))fb();
      else if(fe){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch{}}
      else{const rq=P.requestFullscreen||P.webkitRequestFullscreen;if(!rq)fb();else try{const r=rq.call(P);if(r&&r.catch)r.catch(fb);}catch{fb();}}}});
  const posAt=x=>{const r=tl.getBoundingClientRect();return (x-r.left)/Math.max(1,r.width)*TOTAL;};
  tl.addEventListener("pointerdown",e=>{drag=true;try{tl.setPointerCapture(e.pointerId);}catch{}if(playing)stopSpeech();seekPos(posAt(e.clientX),false);});
  tl.addEventListener("pointermove",e=>{if(drag)seekPos(posAt(e.clientX),false);});
  const endDrag=e=>{if(!drag)return;drag=false;seekPos(posAt(e.clientX),true);};tl.addEventListener("pointerup",endDrag);tl.addEventListener("pointercancel",()=>{drag=false;dirty=true;kick();});
  tl.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();seekStep(k+1);}if(e.key==="ArrowLeft"){e.preventDefault();seekStep(k-1);}});
  let actT=0,midT=0,noteT=0,seekT=0,lpT=0;
  const poke=()=>{P.classList.add("act");clearTimeout(actT);actT=setTimeout(()=>P.classList.remove("act"),3000);};P.addEventListener("mousemove",poke);P.addEventListener("touchstart",poke,{passive:true});
  const showMid=()=>{if(!started||ended)return;mid.classList.add("on");clearTimeout(midT);midT=setTimeout(()=>mid.classList.remove("on"),2500);};
  mid.addEventListener("click",e=>{e.stopPropagation();play();poke();showMid();});
  /* YouTube-style taps: a tap shows the controls; a double tap on the left or right third jumps a chapter */
  let tap={t:0,z:0};
  cv.addEventListener("click",e=>{if(!started){play();return;}const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/Math.max(1,r.width),z=x<1/3?-1:x>2/3?1:0,now=performance.now();
    if(z&&tap.z===z&&now-tap.t<350){tap={t:0,z:0};seekStep(k+z);seekFx.textContent=z<0?"Previous chapter":"Next chapter";seekFx.className="pv-seek on "+(z<0?"l":"r");clearTimeout(seekT);seekT=setTimeout(()=>seekFx.className="pv-seek",700);poke();return;}
    tap={t:now,z};poke();showMid();});
  /* long-press the time label: playback diagnostics, handy for reporting a problem */
  const lpStop=()=>clearTimeout(lpT);
  timeEl.addEventListener("pointerdown",()=>{lpStop();lpT=setTimeout(()=>{diag.hidden=!diag.hidden;ui.dAt=0;try{ui(performance.now());}catch{}},1500);});
  ["pointerup","pointerleave","pointercancel"].forEach(n=>timeEl.addEventListener(n,lpStop));
  timeEl.addEventListener("contextmenu",e=>e.preventDefault());
  diag.addEventListener("click",()=>{diag.hidden=true;});
  function note(t){noteEl.textContent=t;noteEl.hidden=false;clearTimeout(noteT);noteT=setTimeout(()=>{noteEl.hidden=true;},5000);}
  const onKey=e=>{if(e.defaultPrevented||dead||!document.body.contains(P)||P.closest("[hidden]")||e.target.closest("input,textarea,select")||e.metaKey||e.ctrlKey)return;const k2=e.key;if(k2===" "&&e.target!==P&&e.target.closest("button,a,[role=button],[role=slider],[tabindex]"))return;
    const click=a=>{const b=q(`[data-a="${a}"]`);if(b)b.click();};
    if(k2===" "||k2==="k"||k2==="K"){e.preventDefault();play();}else if(k2==="ArrowRight"||k2==="l"||k2==="L"){e.preventDefault();seekStep(k+1);}else if(k2==="ArrowLeft"||k2==="j"||k2==="J"){e.preventDefault();seekStep(el>1500?k:k-1);}
    else if(k2==="f"||k2==="F")click("full");else if(k2==="c"||k2==="C")click("cc");else if(k2==="m"||k2==="M")click("voice");else if(k2===">"||k2===".")click("speed");else if(k2==="0"||k2==="Home")seekStep(0);else return;poke();};
  document.addEventListener("keydown",onKey);
  /* background: pause only if the page stays hidden for a second (the Claude app can flicker visibility), resume on return */
  let hidT=0,resumeOnShow=false;
  /* v9: like YouTube, keep playing in a background tab while the narration is actually sounding;
     pause only when the device has cut the sound (lock screen, call), and pick up again on return */
  const audible=()=>{try{return !!(window.XA&&XA.ctx&&XA.ctx.state==="running"&&sc.__audio&&(typeof VOICE==="undefined"||VOICE.on!==false));}catch(e){return false;}};
  const onVis=()=>{if(dead)return;if(document.visibilityState==="hidden"){clearTimeout(hidT);hidT=setTimeout(()=>{if(!dead&&document.visibilityState==="hidden"&&playing&&!audible()){resumeOnShow=true;pause();}},1000);}
    else{clearTimeout(hidT);if(resumeOnShow){resumeOnShow=false;resume();}dirty=true;kick();}};
  document.addEventListener("visibilitychange",onVis);
  const onVoice=()=>{icon();if(playing)resync();};document.addEventListener("vv-voice",onVoice);
  const onSpeechOff=()=>{spokeFor=-1;spGen++;icon();if(!ccOn){ccOn=true;P.classList.remove("nocc");ccB.setAttribute("aria-pressed","true");dirty=true;kick();}
    if(!VVS.noted&&document.body.contains(P)&&!P.closest("[hidden]")){VVS.noted=true;note("Narration unavailable on this device, captions on");}};
  document.addEventListener("vv-speechoff",onSpeechOff);
  /* size is cached from a ResizeObserver: no layout reads while it plays. A resize (mini player, full screen) only repaints. */
  const measure=()=>{const r=cv.getBoundingClientRect();cv._sz=[Math.round(r.width*100)/100,Math.round(r.height*100)/100];};
  let ro=null;if("ResizeObserver" in window){ro=new ResizeObserver(es=>{const r=es[es.length-1].contentRect;if(r.width>0&&r.height>0)cv._sz=[Math.round(r.width*100)/100,Math.round(r.height*100)/100];dirty=true;frameKey="";if(!dead){kick();if(performance.now()-lastRaf>600){dirty=false;paint(performance.now(),true);}}});ro.observe(cv);}
  else{const rs=()=>{measure();dirty=true;kick();};window.addEventListener("resize",rs);ro={disconnect:()=>window.removeEventListener("resize",rs)};}
  measure();caption();icon();
  /* the first play is always a tap, so narration is allowed to start on every phone */
  const bp=document.createElement("button");bp.className="bigplay";bp.setAttribute("aria-label","Play lesson");bp.innerHTML=VV_BIG;bp.onclick=e=>{e.stopPropagation();play();};scr.appendChild(bp);
  if(VVS.off&&VOICE.ok)vB.title="Narration unavailable on this device";
  const api={get k(){return k;},get el(){return el;},get playing(){return playing;},get ended(){return ended;},get holding(){return holding;},get speed(){return speed;},get started(){return started;},
    get fps(){return fps;},get rafRate(){return rafRate;},get drawMs(){return drawMs;},get holdUsed(){return holdUsed;},get dead(){return dead;},N,TOTAL,play,pause,resume,seekStep,seekPos:p=>seekPos(p,true),P};
  P._v6=api;VV_ALIVE.add(api);
  last=performance.now();lastRaf=last;kick();
  return ()=>{if(dead)return;dead=true;VV_ALIVE.delete(api);document.removeEventListener("keydown",onKey);document.removeEventListener("visibilitychange",onVis);document.removeEventListener("vv-voice",onVoice);document.removeEventListener("vv-speechoff",onSpeechOff);
    [actT,midT,noteT,seekT,lpT,hidT].forEach(clearTimeout);cancelAnimationFrame(raf);raf=0;clearInterval(iv);if(ro)ro.disconnect();spGen++;if(VOICE.ok&&!VVS.off&&(spokeFor>=0||playing))vvCancel();spokeFor=-1;playing=false;};
};

/* ---------- 3. Studio scenes: a small drawing language for clean, light, reel-style lessons ---------- */
const SDC={ink:"#1b2030",ink2:"#3b4254",mute:"#7d8498",faint:"#b7bccb",line:"#e7e9f2",panel:"#f8f9fd",up:"#2BA88A",down:"#2E3440",coral:"#E2685A",gold:"#C3952B",vio:"#6455DB",blue:"#3D74E8",eq:"#8580B8"};
const SDS={up:"rgba(43,168,138,.13)",down:"rgba(226,104,90,.12)",vio:"rgba(100,85,219,.10)",gold:"rgba(195,149,43,.14)",blue:"rgba(61,116,232,.10)",gray:"rgba(120,128,152,.08)"};
const SDF={d:'"Manrope","Inter",system-ui,-apple-system,"Segoe UI",sans-serif',b:'"Inter",system-ui,-apple-system,"Segoe UI",sans-serif',m:'"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,monospace'};
const sdCol=c=>SDC[c]||c||SDC.ink;
const sdEase=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
function sdRR(g,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
/* captions carry cues like {wick}: whatever is tagged with that cue appears when the karaoke reaches that word */
function sdParse(cap){const toks=String(cap).trim().split(/\s+/),words=[],cues={};let pend=[];
  toks.forEach(t=>{let m;const lead=[];while((m=t.match(/^\{([\w-]+)\}/))){lead.push(m[1]);t=t.slice(m[0].length);}
    if(!t){pend.push(...lead);return;}[...pend,...lead].forEach(c=>cues[c]=words.length);pend=[];words.push(t);});
  pend.forEach(c=>cues[c]=words.length);
  const tot=words.reduce((a,w)=>a+w.length+1,0)||1;let a=0;const at=words.map(w=>{const s=a/tot;a+=w.length+1;return s;});
  const cf={};Object.entries(cues).forEach(([c,i])=>cf[c]=i<words.length?at[i]:1);return {text:words.join(" "),words,at,cf};}
function sdRich(s){const out=[];String(s).split(/(<em>.*?<\/em>)/).forEach(p=>{if(!p)return;const em=/^<em>/.test(p);p.replace(/<\/?em>/g,"").split(/(\s+)/).forEach(w=>{if(w)out.push({w,em});});});return out;}
function sdCam(def,c){const P=def.panels,rect=id=>{const p=P[id];if(!p)throw new Error("no panel "+id);return [p.x,p.y,p.x+p.w,p.y+p.h];};
  let r;if(typeof c==="string")r=rect(c);else if(Array.isArray(c))r=c.map(rect).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
  else{const p=P[c.p],x1=p.x+(c.i1)/p.slots*p.w,x2=p.x+(c.i2)/p.slots*p.w,y1=p.y+(p.hi-c.hi)/(p.hi-p.lo)*p.h,y2=p.y+(p.hi-c.lo)/(p.hi-p.lo)*p.h;r=[x1,y1,x2,y2];}
  const pw=(r[2]-r[0])*.03,ph=(r[3]-r[1])*.045;return {x:r[0]-pw,y:r[1]-ph,w:r[2]-r[0]+2*pw,h:r[3]-r[1]+2*ph};}
const SD_ORDER={zone:0,line:1,path:2,brace:3,candle:4,arrow:5,mark:6,lead:7,text:8,ruler:9,row:10};
function sdLesson(def){
  const steps=def.steps.map(s=>{const p=sdParse(s.cap);return {...s,cap:p.text,_p:p};});
  const objs=def.objs.map((o,n)=>{let at=o.at,f=0;if(typeof at==="string"){const i=steps.findIndex(s=>at in s._p.cf);if(i<0)throw new Error(def.id+": cue "+at+" not in any caption");f=steps[i]._p.cf[at];at=i;}else if(at==null)at=0;return {...o,_at:at,_f:f,_n:n};})
    .sort((a,b)=>(SD_ORDER[a.k]??5)-(SD_ORDER[b.k]??5)||a._n-b._n);
  let prev=null;const cams=steps.map(s=>{const c=s.cam!=null?sdCam(def,s.cam):prev||sdCam(def,Object.keys(def.panels));prev=c;return c;});
  return ()=>({studio:true,badge:"Studio series",title:def.title,thumb:def.thumb??1,steps,draw:(g,w,h,C,k,p,el,o)=>sdDraw(def,steps,objs,cams,g,w,h,k,p,o)});}
function sdWrap(g,items,maxW){const lines=[[]];let x=0;items.forEach(it=>{const ww=g.measureText(it.w).width;if(/^\s+$/.test(it.w)){if(x>0){lines[lines.length-1].push({...it,ww});x+=ww;}return;}
  if(x+ww>maxW&&x>0){const L=lines[lines.length-1];while(L.length&&/^\s+$/.test(L[L.length-1].w))L.pop();lines.push([]);x=0;}lines[lines.length-1].push({...it,ww});x+=ww;});
  return lines.map(L=>{while(L.length&&/^\s+$/.test(L[L.length-1].w))L.pop();return {items:L,w:L.reduce((a,b)=>a+b.ww,0)};});}
function sdDraw(def,steps,objs,cams,g,w,h,k,p,o){
  o=o||{};const tf=o.f!=null?o.f:(p>=1?1:p*.82),r=clamp01(tf/.9),st=steps[k];
  const S=w/640,W=640,H=h/S;
  const por=H/W>.78,u=por?1.55:1;
  const m=por?14:9,cx=m,cy=m,cw=W-2*m,chh=H-2*m;
  /* the backdrop and the soft-shadowed card are drawn once per size and reused (shadowBlur every frame is slow on phones) */
  {let a=1;try{a=g.getTransform().a||1;}catch{}const key=w+"x"+h+"x"+a;let B=sdDraw._bg;
   if(!B||B.key!==key){const oc=document.createElement("canvas");oc.width=Math.max(1,Math.round(w*a));oc.height=Math.max(1,Math.round(h*a));const og=oc.getContext("2d");og.setTransform(a*S,0,0,a*S,0,0);
     const bg=og.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#eef1fd");bg.addColorStop(1,"#e8e3f9");og.fillStyle=bg;og.fillRect(0,0,W,H);
     og.save();og.shadowColor="rgba(70,70,140,.13)";og.shadowBlur=18;og.shadowOffsetY=4;sdRR(og,cx,cy,cw,chh,por?22:16);og.fillStyle="#fff";og.fill();og.restore();B=sdDraw._bg={key,oc};}
   g.drawImage(B.oc,0,0,w,h);}
  g.save();g.scale(S,S);
  const pad=por?24:16,inW=cw-2*pad;
  /* header: step badge (+ an "illustrated example" note) */
  let y=cy+(por?20:13);const bH=17*u;g.font=`600 ${9.4*u}px ${SDF.m}`;g.textBaseline="middle";
  const btx=String(st.badge||def.badge||"Studio").toUpperCase(),bw=g.measureText(btx).width+16*u;
  sdRR(g,cx+pad,y,bw,bH,bH/2);g.fillStyle="rgba(100,85,219,.11)";g.fill();g.fillStyle=SDC.vio;g.fillText(btx,cx+pad+8*u,y+bH/2+.5);
  if(def.note){let nt=def.note.toUpperCase();g.font=`600 ${8.6*u}px ${SDF.m}`;if(g.measureText(nt).width>inW-bw-14*u)nt=String(def.noteShort||"").toUpperCase();
    if(nt){g.fillStyle=SDC.coral;g.textAlign="right";g.fillText(nt,cx+cw-pad,y+bH/2+.5);g.textAlign="left";}}
  y+=bH+(por?14:8);
  /* title with one highlighted word */
  let ts=por?31:20.5;const items=sdRich(st.title||def.title);let lines;
  for(;;){g.font=`800 ${ts}px ${SDF.d}`;lines=sdWrap(g,items,inW);if(lines.length<=(por?2:1)||ts<(por?22:14.5))break;ts-=1;}
  if(lines.length>(por?2:1)&&!por){ /* still too long in landscape: allow two lines */ g.font=`800 ${ts}px ${SDF.d}`;}
  g.textBaseline="alphabetic";const tlh=ts*1.16;
  lines.forEach((L,li)=>{let x=cx+pad;const by=y+ts*.86+li*tlh;L.items.forEach(it=>{if(it.em&&!/^\s+$/.test(it.w)){g.fillStyle="rgba(100,85,219,.16)";sdRR(g,x-2,by-ts*.34,it.ww+4,ts*.42,3);g.fill();}
    g.font=`800 ${ts}px ${SDF.d}`;g.fillStyle=it.em?SDC.vio:SDC.ink;g.fillText(it.w,x,by);x+=it.ww;});});
  y+=lines.length*tlh+(por?14:8);
  /* caption band (fixed height so the chart never jumps) */
  const capF=por?22.5:14.2,clh=capF*1.36,maxL=por?3:2,bandH=maxL*clh+(por?10:6);
  const capTop=cy+chh-(por?20:10)-bandH;
  const cr={x:cx+pad*.55,y:y,w:cw-pad*1.1,h:capTop-y-(por?12:6)};
  /* camera between timeframe panels */
  const c1=cams[k],c0=k>0?cams[k-1]:c1,ct=sdEase(clamp01(tf/.12)),cam={x:lerp(c0.x,c1.x,ct),y:lerp(c0.y,c1.y,ct),w:lerp(c0.w,c1.w,ct),h:lerp(c0.h,c1.h,ct)};
  const SX=wx=>cr.x+(wx-cam.x)/cam.w*cr.w,SY=wy=>cr.y+(wy-cam.y)/cam.h*cr.h;
  const PX=(pid,i)=>{const P=def.panels[pid];return SX(P.x+(i+.5)/P.slots*P.w);},PY=(pid,v)=>{const P=def.panels[pid];return SY(P.y+P.h*(.1+.9*(P.hi-v)/(P.hi-P.lo)));};
  const slotW=pid=>{const P=def.panels[pid];return P.w/P.slots/cam.w*cr.w;};
  g.save();sdRR(g,cr.x,cr.y,cr.w,cr.h,por?14:10);g.clip();
  const lf=10*(por?1.75:1),LF=(wt=600,s=1)=>`${wt} ${lf*s}px ${SDF.m}`;
  const bd={x1:cr.x,x2:cr.x+cr.w,y1:cr.y,y2:cr.y+cr.h};const clampX=(x,tw)=>Math.max(bd.x1+4,Math.min(bd.x2-4-tw,x));
  const pill=(t,x,y,{c=SDC.ink2,bgc="rgba(255,255,255,.92)",align="left",size=1,wt=600,border=null}={})=>{g.font=LF(wt,size);const tw=g.measureText(t).width,ph=lf*size*1.55,pw=tw+lf*size*.9;
    let x0=align==="center"?x-pw/2:align==="right"?x-pw:x;x0=clampX(x0,pw);const y0=Math.max(bd.y1+3,Math.min(bd.y2-3-ph,y-ph/2));
    if(bgc){sdRR(g,x0,y0,pw,ph,ph/2);g.fillStyle=bgc;g.fill();if(border){g.strokeStyle=border;g.lineWidth=1;g.stroke();}}g.fillStyle=c;g.textBaseline="middle";g.fillText(t,x0+lf*size*.45,y0+ph/2+.5);g.textBaseline="alphabetic";return {x:x0,y:y0,w:pw,h:ph};};
  /* panels */
  Object.entries(def.panels).forEach(([id,P])=>{const x1=SX(P.x),x2=SX(P.x+P.w),y1=SY(P.y),y2=SY(P.y+P.h);if(x2<cr.x-2||x1>cr.x+cr.w+2)return;
    sdRR(g,x1,y1,x2-x1,y2-y1,10);g.fillStyle=SDC.panel;g.fill();g.strokeStyle=SDC.line;g.lineWidth=1;g.stroke();
    if(P.label&&x2-x1>40){g.font=LF(600,.92);g.fillStyle=SDC.mute;g.textBaseline="top";g.fillText(P.label.toUpperCase(),x1+8*u,y1+7*u);g.textBaseline="alphabetic";}});
  /* objects */
  const fade=st.focus?lerp(1,.2,clamp01(tf/.08)):1;
  const vis=ob=>{if(st.quiet&&!ob.keep&&/^(text|lead|mark|ruler|arrow|brace)$/.test(ob.k))return 0;if(k<ob._at)return 0;if(ob.out!=null&&k>=ob.out)return 0;if(st.hide&&st.hide.includes(ob.id))return 0;return k>ob._at?1:clamp01((r-ob._f)/(ob.dur||.06));};
  objs.forEach(ob=>{const a=vis(ob);if(a<=0)return;const PP=def.panels[ob.p];if(PP){const x1=SX(PP.x),x2=SX(PP.x+PP.w),y1=SY(PP.y),y2=SY(PP.y+PP.h);if(x2<cr.x||x1>cr.x+cr.w||y2<cr.y||y1>cr.y+cr.h)return;
    bd.x1=Math.max(cr.x,x1);bd.x2=Math.min(cr.x+cr.w,x2);bd.y1=Math.max(cr.y,y1);bd.y2=Math.min(cr.y+cr.h,y2);}const e=sdEase(a);g.save();g.globalAlpha=Math.min(1,a*1.6)*(ob.al??1)*(st.focus&&!st.focus.includes(ob.id)?fade:1);
    try{SD_DRAW[ob.k](g,st.quiet&&!ob.keep?{...ob,label:null}:ob,e,{PX,PY,slotW,u,lf,LF,pill,cr,clampX,def,SX,SY,a,r,k,por});}catch(err){console.error(err);}g.restore();});
  g.restore();
  /* karaoke captions: words light up as they are read */
  if(o.cc!==false){g.font=`500 ${capF}px ${SDF.b}`;const P=st._p,its=[];P.words.forEach((w,i)=>{if(i)its.push({w:" ",i:-1});its.push({w,i});});
    const L=sdWrap(g,its,inW-(por?8:20));let cur=-1;for(let i=0;i<P.words.length;i++)if(r>0&&P.at[i]<=r+1e-6)cur=i;
    let li=0;if(cur>=0)L.forEach((ln,n)=>{if(ln.items.some(x=>x.i===cur))li=n;});const s0=Math.max(0,Math.min(li-maxL+1,L.length-maxL)),show=L.slice(s0,s0+maxL);
    const top=capTop+(bandH-show.length*clh)/2;g.textBaseline="middle";
    show.forEach((ln,n)=>{let x=cx+(cw-ln.w)/2;const yy=top+clh*(n+.5);ln.items.forEach(it=>{g.fillStyle=it.i<0?SDC.ink:it.i<=cur?SDC.ink:"#bcc1ce";if(it.i===cur&&tf<.97){g.fillStyle=SDC.vio;}g.fillText(it.w,x,yy);x+=it.ww;});});
    g.textBaseline="alphabetic";}
  g.restore();}
const SD_DRAW={
  candle(g,o,e,X){const x=X.PX(o.p,o.i),sw=X.slotW(o.p),bw=Math.max(3,Math.min(sw*(o.wf||.56),(o.big?44:24)*X.u));const [O,Hh,Lw,Cc]=o.v;
    const c=O+(Cc-O)*e,hi=Math.max(O,c)+(Hh-Math.max(O,Cc))*e,lo=Math.min(O,c)-(Math.min(O,Cc)-Lw)*e,doji=Math.abs(Cc-O)<(Hh-Lw)*.06;
    const col=o.col?sdCol(o.col):doji?SDC.ink2:Cc>=O?SDC.up:SDC.down;
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(1.2,Math.min(2.2,bw/10));
    if(o.ghost){g.setLineDash([4,3]);g.beginPath();g.moveTo(x,X.PY(o.p,Hh));g.lineTo(x,X.PY(o.p,Lw));g.stroke();const y1=X.PY(o.p,Math.max(O,Cc)),bh=Math.max(2,Math.abs(X.PY(o.p,O)-X.PY(o.p,Cc)));
      sdRR(g,x-bw/2,y1,bw,bh,2.5);g.fillStyle="#fff";g.fill();g.stroke();g.setLineDash([]);}
    else{g.beginPath();g.moveTo(x,X.PY(o.p,hi));g.lineTo(x,X.PY(o.p,lo));g.stroke();const y1=X.PY(o.p,Math.max(O,c)),bh=Math.max(2,Math.abs(X.PY(o.p,O)-X.PY(o.p,c)));sdRR(g,x-bw/2,y1,bw,bh,Math.min(2.5,bw/4));g.fill();}
    if(o.n&&e>.6){const y1=X.PY(o.p,Math.max(O,Cc)),bh=Math.abs(X.PY(o.p,O)-X.PY(o.p,Cc));g.font=X.LF(700,.95);g.textAlign="center";g.textBaseline="middle";
      if(bh>=X.lf*1.7&&bw>=X.lf*1.2&&!o.ghost){g.fillStyle="#fff";g.fillText(o.n,x,y1+bh/2+.5);}else{g.fillStyle=o.ghost?SDC.mute:SDC.ink2;const top=X.PY(o.p,Hh);g.fillText(o.n,x,top-X.lf*.9);}
      g.textAlign="left";g.textBaseline="alphabetic";}},
  line(g,o,e,X){const P=X.def.panels[o.p],x1=X.PX(o.p,o.i1??-.5),x2=X.PX(o.p,o.i2??P.slots-.5),y=X.PY(o.p,o.y),xe=x1+(x2-x1)*e;
    const sty=o.st||"dash",col=o.c?sdCol(o.c):sty==="key"?SDC.gold:sty==="eq"?SDC.eq:sty==="blue"?SDC.blue:SDC.ink2;
    g.strokeStyle=col;g.lineWidth=sty==="key"?1.8:sty==="solid"?1.5:1.2;g.setLineDash(sty==="key"||sty==="solid"?[]:sty==="dot"?[2,3]:[5,4]);
    g.beginPath();g.moveTo(x1,y);g.lineTo(xe,y);g.stroke();g.setLineDash([]);
    if(o.label&&e>.5){const bgc=sty==="key"?"rgba(195,149,43,.15)":sty==="eq"?"rgba(133,128,184,.14)":"rgba(255,255,255,.94)";g.font=X.LF(600,.92);const tw=g.measureText(o.label).width+X.lf*.9;
      const lx=o.lpos==="l"?x1+2:o.lpos==="m"?(x1+x2)/2-tw/2:x2-tw-2,ly=o.below?y+X.lf*1.05:y-X.lf*1.05;X.pill(o.label,lx,ly,{c:col,bgc,size:.92});}},
  zone(g,o,e,X){const P=X.def.panels[o.p],x1=X.PX(o.p,o.i1??-.5),x2=X.PX(o.p,o.i2??P.slots-.5),y1=X.PY(o.p,Math.max(o.y1,o.y2)),y2=X.PY(o.p,Math.min(o.y1,o.y2));
    g.fillStyle=SDS[o.c||"gray"]||o.c;g.fillRect(x1,y1,(x2-x1)*e,y2-y1);if(o.stroke){g.strokeStyle=sdCol(o.sc||o.c||"ink2");g.setLineDash([4,3]);g.lineWidth=1.3;g.strokeRect(x1,y1,(x2-x1),y2-y1);g.setLineDash([]);}
    if(o.label&&e>.5&&(g.font=X.LF(600,.86),g.measureText(o.label).width<(x2-x1)*.66)){g.fillStyle=sdCol(o.lc||({up:"up",down:"coral",vio:"vio",gold:"gold",blue:"blue"}[o.c]||"mute"));g.textBaseline=o.lpos==="b"?"bottom":"top";
      const tw=g.measureText(o.label).width;g.fillText(o.label,X.clampX(o.lpos==="r"?x2-tw-6:x1+6,tw),o.lpos==="b"?y2-4:y1+4);g.textBaseline="alphabetic";}},
  path(g,o,e,X){const pts=o.pts.map(([i,v])=>[X.PX(o.p,i),X.PY(o.p,v)]);g.strokeStyle=sdCol(o.c||"mute");g.lineWidth=o.w||1.4;if(o.dash)g.setLineDash([4,4]);
    const n=(pts.length-1)*e;g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){if(i-1>n)break;const f=Math.min(1,n-(i-1));g.lineTo(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f);}g.stroke();g.setLineDash([]);},
  brace(g,o,e,X){const x=X.PX(o.p,o.i),y1=X.PY(o.p,o.y1),y2=X.PY(o.p,o.y2),d=o.side==="l"?-1:1,t=6*X.u;g.strokeStyle=sdCol(o.c||"ink2");g.lineWidth=1.3;
    g.beginPath();g.moveTo(x-d*t,y1);g.lineTo(x,y1);g.lineTo(x,y1+(y2-y1)*e);g.lineTo(x-d*t,y1+(y2-y1)*e);g.stroke();
    if(o.t&&e>.6){g.font=X.LF(600);const tw=g.measureText(o.t).width;g.fillStyle=sdCol(o.c||"ink2");g.textBaseline="middle";g.fillText(o.t,X.clampX(d<0?x-tw-6*X.u:x+6*X.u,tw),o.tpos==="top"?y1+X.lf*.2:(y1+y2)/2);g.textBaseline="alphabetic";}},
  arrow(g,o,e,X){const [a,b]=[[X.PX(o.p,o.from[0]),X.PY(o.p,o.from[1])],[X.PX(o.p,o.to[0]),X.PY(o.p,o.to[1])]];const bend=o.bend??.18;
    const mx=(a[0]+b[0])/2-(b[1]-a[1])*bend,my=(a[1]+b[1])/2+(b[0]-a[0])*bend,Q=t=>[(1-t)**2*a[0]+2*(1-t)*t*mx+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*my+t*t*b[1]];
    const col=sdCol(o.c||"ink2");g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.8;g.lineCap="round";g.beginPath();g.moveTo(...a);const n=24;let pt=a,pv=a;for(let i=1;i<=n*e;i++){pv=pt;pt=Q(i/n);g.lineTo(...pt);}g.stroke();
    if(e>.95){const ang=Math.atan2(pt[1]-pv[1],pt[0]-pv[0]),s=7*X.u;g.beginPath();g.moveTo(pt[0],pt[1]);g.lineTo(pt[0]-s*Math.cos(ang-.45),pt[1]-s*Math.sin(ang-.45));g.lineTo(pt[0]-s*Math.cos(ang+.45),pt[1]-s*Math.sin(ang+.45));g.closePath();g.fill();}
    if(o.label&&e>.7){const [lx,ly]=Q(.5);X.pill(o.label,lx+(o.lx||0)*X.u,ly+(o.ly||-12)*X.u,{c:col,align:"center",bgc:"rgba(255,255,255,.94)"});}},
  mark(g,o,e,X){const x=X.PX(o.p,o.i),y=X.PY(o.p,o.y),col=sdCol(o.c||"vio"),R=(o.r||7)*X.u*(.6+.4*e);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.6;
    if(o.shape==="dot"){g.beginPath();g.arc(x,y,R*.5,0,7);g.fill();}else if(o.shape==="x"){g.beginPath();g.moveTo(x-R*.6,y-R*.6);g.lineTo(x+R*.6,y+R*.6);g.moveTo(x+R*.6,y-R*.6);g.lineTo(x-R*.6,y+R*.6);g.stroke();}
    else{g.beginPath();g.arc(x,y,R,0,7);g.stroke();g.fillStyle=col.replace(/^#(..)(..)(..)$/,(m,r,gg,b)=>`rgba(${parseInt(r,16)},${parseInt(gg,16)},${parseInt(b,16)},.12)`);g.fill();}
    if(o.label&&e>.5){const pos=o.pos||"b",off=R+X.lf*1.05;X.pill(o.label,pos==="l"?x-R-4:pos==="r"?x+R+4:x,pos==="t"?y-off:pos==="b"?y+off:y,{c:col,align:pos==="l"?"right":pos==="r"?"left":"center"});}},
  lead(g,o,e,X){const a=[X.PX(o.p,o.from[0]),X.PY(o.p,o.from[1])],b=[X.PX(o.p,o.to[0]),X.PY(o.p,o.to[1])],col=sdCol(o.c||"ink2");
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1.1;g.beginPath();g.arc(a[0],a[1],2.4*X.u,0,7);g.fill();g.beginPath();g.moveTo(...a);g.lineTo(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e);g.stroke();
    if(e>.7){const right=b[0]>=a[0];X.pill(o.t,right?b[0]+3:b[0]-3,b[1],{c:col,align:right?"left":"right",bgc:o.bg||"rgba(255,255,255,.95)",wt:o.wt||600,border:"rgba(30,35,50,.08)"});}},
  text(g,o,e,X){const x=X.PX(o.p,o.i),y=X.PY(o.p,o.y);if(o.pill){X.pill(o.t,x,y,{c:sdCol(o.c||"ink2"),align:o.align||"center",bgc:o.bg||"rgba(255,255,255,.95)",size:o.size||1,wt:o.wt||600});return;}
    g.font=`${o.wt||600} ${X.lf*(o.size||1)}px ${o.sans?SDF.b:SDF.m}`;const tw=g.measureText(o.t).width;g.fillStyle=sdCol(o.c||"ink2");g.textBaseline="middle";
    const x0=o.align==="left"?x:o.align==="right"?x-tw:x-tw/2;g.fillText(o.t,X.clampX(x0,tw),y);g.textBaseline="alphabetic";},
  ruler(g,o,e,X){const x=X.PX(o.p,o.i),R=o.entry-o.stop;g.strokeStyle=SDC.ink2;g.lineWidth=1.2;const top=X.PY(o.p,o.entry+Math.max(...o.levels.map(l=>l[0]))*R),bot=X.PY(o.p,o.entry+Math.min(...o.levels.map(l=>l[0]))*R);
    g.beginPath();g.moveTo(x,bot);g.lineTo(x,bot+(top-bot)*e);g.stroke();
    o.levels.forEach(([rv,lb,side],n)=>{if(e<(n+1)/o.levels.length*.9)return;const y=X.PY(o.p,o.entry+rv*R),col=rv<0?SDC.coral:rv===0?SDC.ink:SDC.up;g.strokeStyle=col;g.lineWidth=1.6;g.beginPath();g.moveTo(x-5*X.u,y);g.lineTo(x+5*X.u,y);g.stroke();
      X.pill(lb||((rv>0?"+":rv<0?"−":"")+Math.abs(rv)+"R"),side==="l"?x-8*X.u:x+8*X.u,y,{c:col,bgc:"rgba(255,255,255,.95)",size:.9,align:side==="l"?"right":"left"});});},
  row(g,o,e,X){const P=X.def.panels[o.p],x1=X.SX(P.x)+14*X.u,x2=X.SX(P.x+P.w)-14*X.u,y1=X.SY(P.y)+30*X.u,y2=X.SY(P.y+P.h)-10*X.u,rh=(y2-y1)/o.of,y=y1+rh*o.n;
    const R=11*X.u,cxn=x1+R;g.globalAlpha*=Math.min(1,e*1.3);g.translate(0,(1-e)*8);
    g.beginPath();g.arc(cxn,y+R+2,R,0,7);g.fillStyle="rgba(100,85,219,.12)";g.fill();g.fillStyle=SDC.vio;g.font=`700 ${11*X.u}px ${SDF.m}`;g.textAlign="center";g.textBaseline="middle";g.fillText(String(o.n+1),cxn,y+R+2.5);g.textAlign="left";
    const tx=cxn+R+10*X.u,tw=x2-tx;let fs=12.5*X.u;g.textBaseline="top";
    for(;;){g.font=`700 ${fs}px ${SDF.b}`;const hL=sdWrap(g,sdRich(o.h),tw);g.font=`500 ${fs*.92}px ${SDF.b}`;const bL=sdWrap(g,sdRich(o.t),tw);const need=(hL.length+bL.length)*fs*1.3;
      if(need<=rh-4||fs<8){g.font=`700 ${fs}px ${SDF.b}`;g.fillStyle=SDC.ink;let yy=y+2;hL.forEach(L=>{g.fillText(L.items.map(x=>x.w).join(""),tx,yy);yy+=fs*1.3;});
        g.font=`500 ${fs*.92}px ${SDF.b}`;g.fillStyle=SDC.ink2;bL.forEach(L=>{g.fillText(L.items.map(x=>x.w).join(""),tx,yy);yy+=fs*1.3;});break;}fs-=.5;}
    g.textBaseline="alphabetic";}
};

/* ---------- 4. the Studio series lessons (all prices are made up for teaching) ---------- */
const sdK=(id,p,i,v,at,x={})=>({k:"candle",id,p,i,v,at,...x});
SCENES["w-st-anatomy"]=sdLesson({id:"w-st-anatomy",title:"Candle anatomy, the clean way",badge:"Anatomy",thumb:5,
  panels:{A:{x:0,y:0,w:100,h:100,lo:95,hi:115,slots:5,label:"One candle"},B:{x:112,y:0,w:100,h:100,lo:93,hi:115,slots:5,label:"Long bodies"},
    C:{x:224,y:0,w:100,h:100,lo:93,hi:115,slots:5,label:"Indecision and rejection"},D:{x:336,y:0,w:100,h:100,lo:93,hi:115,slots:7,label:"Engulfing"},
    E:{x:448,y:0,w:100,h:100,lo:93,hi:115,slots:6,label:"Morning star"},F:{x:560,y:0,w:100,h:100,lo:96,hi:116,slots:5,label:"The story"}},
  objs:[sdK("a1","A",1.6,[100,112,98,109],"c",{big:true}),
    {k:"brace",p:"A",i:1.25,y1:100,y2:109,t:"Body",side:"l",c:"vio",at:"body"},
    {k:"lead",p:"A",from:[1.85,100],to:[2.6,100],t:"Open",at:"open"},{k:"lead",p:"A",from:[1.85,109],to:[2.6,109],t:"Close",at:"close"},
    {k:"lead",p:"A",from:[1.6,110.6],to:[2.6,111.8],t:"Upper wick",c:"mute",at:"wick"},{k:"lead",p:"A",from:[1.6,99],to:[2.6,97.6],t:"Lower wick",c:"mute",at:"wick"},
    {k:"lead",p:"A",from:[1.6,112],to:[0.6,113.3],t:"High",c:"up",at:"high"},{k:"lead",p:"A",from:[1.6,98],to:[0.6,96.7],t:"Low",c:"coral",at:"low"},
    sdK("lg","B",1,[99,112.5,98.4,112],"lg"),{k:"text",p:"B",i:1,y:95.4,t:"Buyers in control",c:"up",at:"lg"},
    sdK("lr","B",3,[112,112.8,98.8,99.4],"lr"),{k:"text",p:"B",i:3,y:95.4,t:"Sellers in control",c:"down",at:"lr"},
    sdK("dj","C",1,[104,108.5,99.5,104.1],"doji"),{k:"text",p:"C",i:1,y:95.4,t:"Doji",at:"doji"},
    sdK("ss","C",3,[102.6,112,101.4,101.8],"ss"),{k:"text",p:"C",i:3,y:95.4,t:"Shooting star",at:"ss"},
    {k:"lead",p:"C",from:[3,110.4],to:[3.5,112.6],t:"Rejected",c:"coral",at:"rej"},
    sdK("e1","D",1,[106,106.6,102.4,103],5),sdK("e2","D",2,[102.6,108.8,102,108.4],"be"),{k:"zone",p:"D",i1:.62,i2:2.38,y1:103,y2:106,c:"gold",stroke:true,sc:"gold",at:"sw"},
    {k:"text",p:"D",i:1.5,y:95.4,t:"Bullish engulfing",c:"up",at:"be"},
    sdK("e3","D",4,[100,103.6,99.4,103],"se"),sdK("e4","D",5,[103.4,104,97.4,98.2],"se"),{k:"zone",p:"D",i1:3.62,i2:5.38,y1:100,y2:103,c:"gold",stroke:true,sc:"gold",at:"se"},
    {k:"text",p:"D",i:4.5,y:95.4,t:"Bearish engulfing",c:"down",at:"se"},
    sdK("m0","E",0,[111,111.6,107.6,108],6),sdK("m1","E",1,[108,108.4,104.6,105],6),sdK("ms1","E",2,[105,105.4,98.8,99.4],"m1",{n:"1"}),
    sdK("ms2","E",3,[99.2,99.9,97.6,98.7],"m2",{n:"2"}),sdK("ms3","E",4,[98.8,106.8,98.4,106.2],"m3",{n:"3"}),
    {k:"line",p:"E",y:102.2,i1:1.6,i2:5.4,st:"eq",label:"0.5 of candle 1",at:"half"},{k:"text",p:"E",i:3,y:95.4,t:"Morning star",c:"up",at:"m3"},
    sdK("st","F",1.4,[102.6,112.5,101.8,101.9],7,{big:true}),
    {k:"lead",p:"F",from:[1.4,112.3],to:[2.35,113.6],t:"1  Who pushed? Buyers",c:"up",at:"q1"},
    {k:"lead",p:"F",from:[1.4,107],to:[2.35,107],t:"2  Who got rejected? Buyers",c:"coral",at:"q2"},
    {k:"lead",p:"F",from:[1.62,102.2],to:[2.35,100],t:"3  Who won the close? Sellers",c:"ink",at:"q3"}],
  steps:[
    {label:"Meet the candle",badge:"Part 1 · Anatomy",title:"Meet the <em>candle</em>",cam:"A",cap:"Every candle is a summary of one period, with four prices in one shape. {c}Here's a single green candle, drawn clean."},
    {label:"The body",badge:"Part 2 · Anatomy",title:"The <em>body</em>",cam:"A",cap:"The thick part is the {body}body. On a green candle, price {open}opened at the bottom and {close}closed at the top. Buyers won this period."},
    {label:"The wicks",badge:"Part 3 · Anatomy",title:"The <em>wicks</em>",cam:"A",cap:"The thin lines are the {wick}wicks. The top tip is the {high}high, and the bottom tip is the {low}low. Wicks show where price went, but couldn't stay."},
    {label:"Long green, long red",badge:"Part 4 · Shapes",title:"Long green, long <em>red</em>",cam:"B",cap:"A {lg}long green body with small wicks means buyers were in control the whole time. A {lr}long red body means sellers were."},
    {label:"Doji and shooting star",badge:"Part 5 · Shapes",title:"Doji and <em>shooting star</em>",cam:"C",cap:"A {doji}doji opens and closes at almost the same price. That's indecision. A {ss}shooting star has a small body and a long upper wick. Buyers pushed up, then sellers {rej}slammed it back down."},
    {label:"Engulfing",badge:"Part 6 · Two candles",title:"Engulfing: <em>swallowed</em> whole",cam:"D",cap:"In a {be}bullish engulfing, the green body covers the whole red body before it. {sw}Swallowed whole. The {se}bearish engulfing is the mirror image."},
    {label:"Morning star",badge:"Part 7 · Three candles",title:"The morning <em>star</em>",cam:"E",cap:"After a fall, {m1}a long red candle, {m2}then a small pause candle, {m3}then a strong green candle that closes {half}above the middle of candle one. Sellers are running out of steam."},
    {label:"Read the story",badge:"Part 8 · The habit",title:"Read the <em>story</em> behind the wicks",cam:"F",cap:"Don't just memorise names. Ask three questions. {q1}Who pushed? {q2}Who got rejected? {q3}And who won the close? That's the story behind the wicks."}]});

SCENES["w-st-c2"]=sdLesson({id:"w-st-c2",title:"Candle 2 closure: continuation vs reversal",badge:"Candle 2",thumb:7,
  panels:{Q:{x:0,y:0,w:100,h:100,lo:96,hi:110.5,slots:5,label:"Candle 1 and 2"},K:{x:112,y:0,w:100,h:100,lo:100,hi:116,slots:6,label:"Close outside"},
    U:{x:224,y:0,w:100,h:100,lo:95.4,hi:110,slots:7,label:"Bullish"},R:{x:336,y:0,w:100,h:100,lo:109.6,hi:124.2,slots:7,label:"Bearish"},S:{x:448,y:0,w:100,h:100,lo:0,hi:100,slots:4,label:"The rules"}},
  objs:[sdK("q1","Q",1.3,[107,108,100,101],"c1",{n:"1"}),{k:"line",p:"Q",y:108,i1:.8,i2:4.4,st:"dash",label:"C1 high",at:"hi"},{k:"line",p:"Q",y:100,i1:.8,i2:4.4,st:"dash",label:"C1 low",below:true,at:"lo"},
    sdK("q2","Q",2.6,[101,103.4,99.2,102.6],"c2",{n:"2",ghost:true}),{k:"text",p:"Q",i:2.6,y:105.6,t:"?",size:2,c:"vio",at:"c2"},
    sdK("k1","K",1,[113,114,108,108.6],1,{n:"1"}),{k:"line",p:"K",y:108,i1:.5,i2:5.4,st:"dash",label:"C1 low",at:1},
    sdK("k2","K",2,[108.6,109,105,105.6],"k2",{n:"2"}),{k:"lead",p:"K",from:[2.2,105.6],to:[3,106.8],t:"Closed outside",c:"coral",at:"k2"},
    sdK("k3","K",3.2,[105.6,106,103,103.4],"ar",{al:.45}),sdK("k4","K",4.2,[103.4,103.8,101,101.4],"ar",{al:.3}),
    {k:"arrow",p:"K",from:[2.3,104.4],to:[4.6,101.2],c:"coral",label:"Continuation",lx:24,ly:-10,at:"ar"},
    sdK("u1","U",1,[104,105,100,101],2,{n:"1"}),{k:"line",p:"U",y:105,i1:.5,i2:6.5,st:"dash",label:"C1 high",at:2,out:6},{k:"line",p:"U",y:100,i1:.5,i2:6.5,st:"dash",label:"C1 low",at:2,out:6},
    sdK("u2","U",2,[101,101.8,97.5,100.6],"u2",{n:"2"}),{k:"mark",p:"U",i:2,y:97.5,label:"Wick through",pos:"r",c:"coral",at:"u2",out:6},
    {k:"lead",p:"U",from:[2.2,100.7],to:[3.1,102.6],t:"Body back inside",c:"up",at:"sw",out:4},
    {k:"line",p:"U",y:97.5,i1:-.4,i2:6.5,st:"key",label:"HTF key level",lpos:"r",below:true,at:"key"},
    sdK("u3","U",3,[100.6,106.2,100.2,105.8],"u3",{n:"3"}),{k:"lead",p:"U",from:[3.2,105.9],to:[3.9,107.6],t:"Strong close",c:"up",at:"ar3",out:6},
    sdK("u4","U",4,[105.8,108.6,105.2,108.2],"u4",{n:"4"}),
    {k:"zone",p:"U",i1:1.6,i2:6.5,y1:101.85,y2:106.2,c:"gray",label:"Premium",at:"eq"},{k:"zone",p:"U",i1:1.6,i2:6.5,y1:97.5,y2:101.85,c:"up",label:"Discount · entry zone",lpos:"b",lc:"up",at:"dz"},
    {k:"line",p:"U",y:101.85,i1:1.6,i2:6.5,st:"eq",label:"0.5",at:"eq"},{k:"brace",p:"U",i:5.5,y1:106.2,y2:97.5,t:"C2 to C3",tpos:"top",side:"r",c:"eq",at:"eq",out:7},
    sdK("r1","R",1,[116,120,115,119],7,{n:"1"}),sdK("r2","R",2,[119,122.5,118.6,119.4],"r2",{n:"2"}),{k:"line",p:"R",y:122.5,i1:-.4,i2:6.5,st:"key",label:"HTF key level",at:"r2"},
    sdK("r3","R",3,[119.4,119.8,113.8,114.2],"r3",{n:"3"}),sdK("r4","R",4,[114.2,114.8,111.4,111.8],"r4",{n:"4"}),
    {k:"zone",p:"R",i1:1.6,i2:6.5,y1:118.15,y2:122.5,c:"down",label:"Premium · entry zone",lc:"coral",at:"req"},{k:"zone",p:"R",i1:1.6,i2:6.5,y1:113.8,y2:118.15,c:"gray",label:"Discount",lpos:"b",at:"req"},
    {k:"line",p:"R",y:118.15,i1:1.6,i2:6.5,st:"eq",label:"0.5",at:"req"},
    {k:"row",p:"S",n:0,of:4,h:"Close outside C1",t:"Expect continuation.",at:"s1"},{k:"row",p:"S",n:1,of:4,h:"Wick through, close back inside",t:"Possible reversal, only at a higher timeframe key level.",at:"s2"},
    {k:"row",p:"S",n:2,of:4,h:"Candle 3 confirms",t:"A strong close away from the level. Candle 4 can follow.",at:"s3"},{k:"row",p:"S",n:3,of:4,h:"Enter on the pullback",t:"Measure C2 to C3. Plan entries around the 0.5 line.",at:"s4"}],
  steps:[
    {label:"Two candles",badge:"The idea",title:"Two candles, one <em>question</em>",cam:"Q",cap:"{c1}Candle one sets a range, {hi}with its high {lo}and its low. {c2}Candle two answers one question. Where does it close?"},
    {label:"Close outside",badge:"Case 1",title:"Close outside: <em>continuation</em>",cam:"K",cap:"If {k2}candle two closes outside candle one's range, the move is still alive. {ar}Expect continuation, not a reversal."},
    {label:"Close back inside",badge:"Case 2 · Bullish",title:"Wick through, close <em>inside</em>",cam:"U",cap:"Now the other case. {u2}Candle two wicks below candle one's low, {sw}but its body closes back inside the range. Sellers tried and failed. That's a possible reversal."},
    {label:"Key level",badge:"Case 2 · Bullish",title:"Pair it with a <em>key level</em>",cap:"On its own, that's just a candle. It matters when the wick taps a {key}higher timeframe key level, like a daily or weekly low."},
    {label:"Candle 3",badge:"Case 2 · Bullish",title:"Candle 3 <em>confirms</em>",cap:"{u3}Candle three should continue the reversal and close strongly, {ar3}ideally above candle one's high."},
    {label:"Candle 4",badge:"Case 2 · Bullish",title:"Candle 4 can <em>follow</em>",cap:"After a strong candle three close, {u4}candle four often keeps going. A weak, wicky candle three is a warning sign."},
    {label:"The 0.5 zone",badge:"Entries",title:"The 0.5 <em>pullback</em> zone",cap:"Measure from candle two's low to candle three's high. {eq}The 0.5 line is equilibrium. {dz}A pullback into the lower half is where entries are planned."},
    {label:"Side by side",badge:"Bullish vs bearish",title:"Bullish and bearish, <em>side by side</em>",cam:["U","R"],cap:"The bearish version is a mirror. {r2}Candle two wicks above a key level and closes back inside. {r3}Candle three drops, {r4}candle four follows, {req}and the 0.5 pullback sits in the upper half."},
    {label:"The rules",badge:"Cheat sheet",title:"The <em>rules</em> in one place",cam:"S",cap:"{s1}Close outside means continuation. {s2}Close back inside at a key level means possible reversal. {s3}Candle three confirms. {s4}Plan entries on the pullback to 0.5."}]});

SCENES["w-st-topdown"]=sdLesson({id:"w-st-topdown",title:"Three-candle top-down: Daily, 1 hour, 5 minute",badge:"Top-down",thumb:7,
  panels:{D:{x:0,y:0,w:100,h:100,lo:96.2,hi:113.6,slots:6,label:"Daily"},H:{x:112,y:0,w:100,h:100,lo:97.3,hi:104.6,slots:11,label:"1 hour"},
    M:{x:224,y:0,w:100,h:100,lo:100.75,hi:104,slots:12,label:"5 minute"},S:{x:336,y:0,w:100,h:100,lo:0,hi:100,slots:4,label:"Cheat sheet"}},
  objs:[sdK("d0","D",.8,[106,109.2,105,108.5],0),sdK("d1","D",1.8,[108.5,110.6,107.2,110.5],0),sdK("pd","D",2.8,[110.5,112,100,103.4],0,{n:"1"}),
    {k:"text",p:"D",i:2.8,y:113,t:"Previous day",c:"mute",at:"pd"},
    {k:"line",p:"D",y:112,i1:2.4,i2:5.5,st:"key",label:"PDH",at:"pdh"},{k:"line",p:"D",y:100,i1:2.4,i2:5.5,st:"key",label:"PDL",at:"pdl"},
    sdK("td","D",3.9,[103.4,106,98.6,105.2],"td",{n:"2"}),{k:"text",p:"D",i:3.9,y:107.4,t:"Today",c:"mute",at:"td"},
    {k:"mark",p:"D",i:3.9,y:98.6,label:"Sweep",pos:"l",c:"coral",at:"sw"},
    {k:"arrow",p:"D",from:[4.4,101.5],to:[5.15,108.6],c:"up",bend:-.2,label:"Bias: long",lx:-6,ly:-4,at:"bias"},
    sdK("h0","H",0,[103.4,103.9,102.2,102.5],0),sdK("h1","H",1,[102.5,102.8,101,101.3],0),{k:"line",p:"H",y:100,i1:-.4,i2:10.5,st:"key",label:"PDL",at:3},
    sdK("h2","H",2,[101.3,101.6,99.6,99.9],"hd"),sdK("h3","H",3,[99.9,101.95,98.6,101.9],"rj"),{k:"mark",p:"H",i:3,y:98.6,label:"Swept and rejected",pos:"r",c:"coral",at:"rj",out:5},
    sdK("h4","H",4,[101.9,103.6,101.7,103.2],"hr"),sdK("h5","H",5,[103.2,103.55,102.3,102.6],"hr"),sdK("h6","H",6,[102.6,103.3,101.9,102.2],"hr"),
    sdK("h7","H",7,[102.2,103.4,101.75,103],"hr"),sdK("h8","H",8,[103,103.5,102.1,102.4],"hr"),
    {k:"zone",p:"H",i1:3.6,i2:10.5,y1:101.7,y2:103.6,c:"blue",at:"rh"},{k:"line",p:"H",y:103.6,i1:3.6,i2:10.5,st:"blue",label:"Range high",at:"rh"},{k:"line",p:"H",y:101.7,i1:3.6,i2:10.5,st:"blue",label:"Range low",below:true,at:"rl"},
    sdK("m0","M",0,[102.6,102.8,102.2,102.3],0),sdK("m1","M",1,[102.3,102.5,101.9,102],0),
    {k:"line",p:"M",y:101.7,i1:-.4,i2:11.5,st:"blue",label:"1H range low",lpos:"l",below:true,at:"mrl",out:7},
    sdK("m2","M",2,[102,102.2,101.6,101.75],"md"),sdK("m3","M",3,[101.75,101.85,101.3,101.45],"mt"),{k:"mark",p:"M",i:3,y:101.3,label:"Range low taken",pos:"r",c:"coral",at:"mt",out:7},
    sdK("m4","M",4,[101.45,101.6,101.25,101.35],6,{n:"OB"}),sdK("m5","M",5,[101.35,102.4,101.3,102.3],"disp"),sdK("m6","M",6,[102.3,102.9,102.2,102.8],"disp"),
    {k:"zone",p:"M",i1:3.6,i2:11.5,y1:101.25,y2:101.6,c:"vio",label:"Order block",lpos:"r",at:"ob"},
    sdK("m7","M",7,[102.8,102.85,101.55,101.8],"en"),{k:"line",p:"M",y:101.6,i1:6.6,i2:11.5,st:"solid",c:"ink",label:"Entry",at:"en"},
    {k:"zone",p:"M",i1:7.4,i2:11.5,y1:101.6,y2:103.6,c:"up",at:"tg"},{k:"zone",p:"M",i1:7.4,i2:11.5,y1:101.1,y2:101.6,c:"down",at:"st"},
    {k:"line",p:"M",y:101.1,i1:6.6,i2:11.5,st:"solid",c:"coral",label:"Stop",below:true,at:"st"},{k:"line",p:"M",y:103.6,i1:-.4,i2:11.5,st:"solid",c:"up",label:"T1 · 1H range high",at:"tg"},
    sdK("m8","M",8,[101.8,102.7,101.7,102.6],"run"),sdK("m9","M",9,[102.6,103.3,102.5,103.2],"r2"),sdK("m10","M",10,[103.2,103.7,103,103.6],"r3"),
    {k:"row",p:"S",n:0,of:3,h:"Daily",t:"Mark PDH and PDL. A sweep that closes back inside sets the bias.",at:"s1"},
    {k:"row",p:"S",n:1,of:3,h:"1 hour",t:"The rejection builds a range. Mark its high and low.",at:"s2"},
    {k:"row",p:"S",n:2,of:3,h:"5 minute",t:"Range low taken, order block, entry. Stop under the low, target the range high.",at:"s3"}],
  steps:[
    {label:"Overview",badge:"Overview",title:"Three timeframes, <em>one</em> plan",cam:["D","H","M"],cap:"Three charts, one plan. {d}The daily gives the bias, {h}the 1 hour builds the range, {m}and the 5 minute times the entry."},
    {label:"PDH and PDL",badge:"Step 1 · Daily",title:"Mark <em>PDH and PDL</em>",cam:"D",cap:"On the daily chart, take {pd}the previous day's candle. Mark {pdh}its high, the PDH, {pdl}and its low, the PDL. These are your key levels."},
    {label:"Sweep and close inside",badge:"Step 1 · Daily",title:"Sweep, then close back <em>inside</em>",cam:"D",cap:"Today, {td}price dips below the PDL {sw}and grabs the stops underneath, then closes back inside. Sellers failed, {bias}so the bias is long."},
    {label:"The rejection",badge:"Step 2 · 1 hour",title:"The <em>rejection</em>",cam:"H",cap:"Zoom into the 1 hour. {hd}Price drifts down into the PDL, {rj}sweeps it, and gets rejected hard. That's the daily wick, seen up close."},
    {label:"Mark the range",badge:"Step 2 · 1 hour",title:"Mark the <em>range</em>",cam:"H",cap:"After the rejection, {hr}price builds a small range. Mark {rh}the range high {rl}and the range low. The 5 minute plays out inside this box."},
    {label:"Range low taken",badge:"Step 3 · 5 minute",title:"Take the <em>range low</em>",cam:"M",cap:"On the 5 minute, {mrl}keep the 1 hour range low on screen. {md}Price drifts down {mt}and takes out the range low, collecting the stops below it."},
    {label:"Order block",badge:"Step 3 · 5 minute",title:"The <em>order block</em>",cam:"M",cap:"Then {disp}a strong push up. {ob}The last down candle before that push is the order block. Price often comes back to it."},
    {label:"Entry, stop, target",badge:"Step 3 · 5 minute",title:"Entry, stop, <em>target</em>",cam:"M",cap:"{en}Enter as price returns to the block. {st}The stop goes under the sweep low. {tg}The target is the 1 hour range high, T1, {run}and price {r2}works {r3}into it."},
    {label:"Cheat sheet",badge:"Cheat sheet",title:"Cheat <em>sheet</em>",cam:"S",cap:"{s1}Daily: mark PDH and PDL, then wait for a sweep that closes back inside. {s2}1 hour: the rejection builds a range. {s3}5 minute: range low taken, order block, entry, stop under the low, target the range high."}]});

SCENES["w-st-nq"]=sdLesson({id:"w-st-nq",title:"NQ top-down: 4H to 1M execution",badge:"Top-down",thumb:7,note:"Illustrated example · made-up prices",noteShort:"Made-up prices",
  panels:{F:{x:0,y:0,w:100,h:100,lo:20740,hi:21320,slots:10,label:"4 hour"},H:{x:112,y:0,w:100,h:100,lo:20800,hi:21215,slots:10,label:"1 hour"},
    M:{x:0,y:112,w:100,h:100,lo:21012,hi:21196,slots:15,label:"5 minute"},O:{x:112,y:112,w:100,h:100,lo:21056,hi:21178,slots:14,label:"1 minute"}},
  objs:[sdK("f0","F",0,[21180,21280,21140,21200],0),sdK("f1","F",1,[21200,21220,21000,21020],0),sdK("f2","F",2,[21020,21040,20860,20880],0),sdK("f3","F",3,[20880,20910,20780,20850],0),
    sdK("f4","F",4,[20850,21130,20840,21110],"ex"),{k:"text",p:"F",i:4,y:20770,t:"Expansion",c:"up",at:"ex"},
    sdK("f5","F",5,[21110,21150,21050,21070],"ir"),sdK("f6","F",6,[21070,21120,21030,21095],"ir"),sdK("f7","F",7,[21095,21140,21040,21060],"ir"),
    {k:"zone",p:"F",i1:4.6,i2:7.5,y1:21030,y2:21150,c:"blue",label:"Internal range",lpos:"b",at:"ir"},
    {k:"line",p:"F",y:21280,i1:-.4,i2:9.5,st:"key",label:"Previous high · external",at:"ph"},
    {k:"arrow",p:"F",from:[7.6,21160],to:[9,21268],c:"up",bend:.1,label:"Next draw",lx:-34,ly:-2,at:"ar"},
    sdK("h0","H",0,[20850,20880,20830,20870],0),sdK("h1","H",1,[20870,21000,20860,20990],"hx"),sdK("h2","H",2,[20990,21110,20980,21100],"hx"),
    {k:"text",p:"H",i:1.5,y:20815,t:"Large expansion",c:"up",at:"hx"},
    sdK("h3","H",3,[21100,21150,21070,21090],"hc"),sdK("h4","H",4,[21090,21140,21062,21120],"hc"),sdK("h5","H",5,[21120,21150,21065,21080],"hc"),
    sdK("h6","H",6,[21080,21130,21063,21110],"lq"),sdK("h7","H",7,[21110,21145,21066,21095],"lq"),
    {k:"line",p:"H",y:21180,i1:-.4,i2:9.5,st:"key",label:"PDH 21,180",at:"pdh"},{k:"line",p:"H",y:21062,i1:2.6,i2:9.5,st:"dot",c:"coral",label:"Lows stacked: liquidity",below:true,at:"lq"},
    sdK("m0","M",0,[21095,21100,21078,21082],0),sdK("m1","M",1,[21082,21088,21064,21068],0),
    {k:"line",p:"M",y:21058,i1:-.4,i2:14.5,st:"dash",c:"coral",label:"PM low",lpos:"l",below:true,at:"pm"},
    sdK("m2","M",2,[21068,21072,21046,21052],"s1"),{k:"mark",p:"M",i:2,y:21046,label:"Sweep",pos:"b",c:"coral",at:"s1",out:5},
    sdK("m3","M",3,[21052,21070,21048,21066],"s2"),sdK("m4","M",4,[21066,21070,21040,21044],"dl"),sdK("m5","M",5,[21044,21048,21028,21034],"dl"),
    {k:"mark",p:"M",i:5,y:21028,label:"Deeper low",pos:"r",c:"coral",at:"dl",out:5},
    {k:"line",p:"M",y:21085,i1:-.4,i2:14.5,st:"dash",c:"vio",label:"18:00 open",at:"op"},
    sdK("m6","M",6,[21034,21060,21030,21056],"dp"),sdK("m7","M",7,[21056,21098,21054,21094],"dp"),sdK("m8","M",8,[21094,21118,21090,21114],"dp"),
    {k:"arrow",p:"M",from:[6.3,21036],to:[8.4,21122],c:"up",bend:-.15,label:"Displacement",lx:46,ly:20,at:"dp",out:5},
    {k:"line",p:"M",y:21180,i1:-.4,i2:14.5,st:"key",label:"PDH · target",at:"tg"},
    sdK("m9","M",9,[21114,21120,21100,21104],"run"),sdK("m10","M",10,[21104,21140,21102,21136],"run"),sdK("m11","M",11,[21136,21160,21130,21152],"run"),sdK("m12","M",12,[21152,21182,21148,21176],"run"),
    sdK("o0","O",0,[21058,21070,21057,21068],0),sdK("o1","O",1,[21068,21094,21066,21092],0),sdK("o2","O",2,[21092,21098,21086,21090],0),
    {k:"line",p:"O",y:21085,i1:-.4,i2:11.5,st:"dash",c:"vio",label:"18:00 open",lpos:"m",below:true,at:6},
    sdK("o3","O",3,[21090,21093,21084,21088],"e1"),{k:"mark",p:"O",i:3,y:21088,shape:"dot",r:8,label:"E1",pos:"b",c:"ink",at:"e1"},
    sdK("o4","O",4,[21088,21104,21087,21102],"e2"),sdK("o5","O",5,[21102,21106,21095,21098],"e2"),sdK("o6","O",6,[21098,21112,21097,21110],"e2"),
    {k:"mark",p:"O",i:6,y:21107,shape:"dot",r:8,label:"E2 add",pos:"r",c:"ink",at:"e2"},
    {k:"line",p:"O",y:21068,i1:2.6,i2:11.5,st:"solid",c:"coral",label:"Stop",below:true,at:"sl"},
    {k:"ruler",p:"O",i:12.6,entry:21088,stop:21068,levels:[[-1,"−1R"],[0,"0"],[2,"+2R"],[2.5,"+2.5R","l"],[4,"+4R"]],at:"ru"},
    sdK("o7","O",7,[21110,21130,21108,21128],"p1"),{k:"mark",p:"O",i:7,y:21128,shape:"dot",r:7,label:"Partial +2R",pos:"l",c:"up",at:"p1"},
    sdK("o8","O",8,[21128,21140,21122,21138],"p2"),{k:"mark",p:"O",i:8,y:21138,shape:"dot",r:7,label:"+2.5R",pos:"t",c:"up",at:"p2"},
    sdK("o9","O",9,[21138,21142,21130,21134],"p3"),sdK("o10","O",10,[21134,21156,21132,21154],"p3"),sdK("o11","O",11,[21154,21170,21150,21168],"p3"),
    {k:"mark",p:"O",i:11,y:21168,shape:"dot",r:7,label:"Runner +4R",pos:"l",c:"up",at:"p3"},
    {k:"text",p:"F",i:5,y:20800,t:"The draw",pill:true,c:"vio",keep:true,at:"c1"},{k:"text",p:"H",i:5,y:20850,t:"Liquidity",pill:true,c:"vio",keep:true,at:"c2"},
    {k:"text",p:"M",i:7.5,y:21180,t:"Sweep + displacement",pill:true,c:"vio",keep:true,at:"c3"},{k:"text",p:"O",i:6.5,y:21170,t:"Precise risk",pill:true,c:"vio",keep:true,at:"c4"}],
  steps:[
    {label:"The setup",badge:"Overview",title:"NQ top-down: <em>4H to 1M</em>",cam:["F","H","M","O"],cap:"This is an illustrated example with made-up prices. It shows a process, not a trade signal. {f}Four charts, from the 4 hour down to the 1 minute."},
    {label:"4H internal to external",badge:"Step 1 · 4 hour",title:"Internal to <em>external</em>",cam:"F",cap:"On the 4 hour, {ex}price expands up in one big candle, {ir}then pauses in a small consolidation. {ph}The previous high above is external liquidity, {ar}so that's the next draw."},
    {label:"1H under PDH",badge:"Step 2 · 1 hour",title:"Coiling under <em>PDH</em>",cam:"H",cap:"On the 1 hour, {hx}after a large expansion, {hc}price coils just under {pdh}the previous day's high. {lq}Lows keep stacking at the same price. That's liquidity building below."},
    {label:"5m sweep",badge:"Step 3 · 5 minute",title:"Sweep the <em>PM low</em>",cam:"M",cap:"On the 5 minute, {pm}mark the PM session low. {s1}Price sweeps it, {s2}bounces, {dl}then runs to a deeper low. The stops below get taken."},
    {label:"5m displacement",badge:"Step 3 · 5 minute",title:"Through the <em>18:00 open</em>",cam:"M",cap:"Now mark {op}the 18:00 open. {dp}Price displaces hard, straight up through it. That shift is the signal to look for longs."},
    {label:"Target PDH",badge:"Step 3 · 5 minute",title:"Target: <em>PDH</em>",cam:"M",cap:"{tg}The target is the previous day's high, where the 1 hour liquidity sits. {run}Price works its way up toward it."},
    {label:"1m scaling in",badge:"Step 4 · 1 minute",title:"Scale in on <em>confirmation</em>",cam:"O",cap:"On the 1 minute, {e1}a small first entry goes in on the retest of the open. {e2}More is added only after price confirms by breaking the last high. {sl}One stop protects the plan."},
    {label:"R levels",badge:"Step 4 · 1 minute",title:"Measure it in <em>R</em>",cam:"O",cap:"{ru}Measure everything in R. The stop is minus 1R. {p1}Take partials at +2R {p2}and +2.5R, {p3}with a runner aimed at +4R, near the PDH."},
    {label:"Recap",badge:"Recap",title:"One story, <em>four</em> charts",cam:["F","H","M","O"],quiet:true,cap:"{c1}4H gives the draw. {c2}1H shows the liquidity. {c3}5 minute gives the sweep and displacement. {c4}1M gives precise risk. Made-up prices, so practise this on replay before risking money."}]});

LESSONS.push(
 {id:"w-st-anatomy",t:"Candle anatomy, the clean way",d:"Body, open, close, high, low and wicks, then the shapes that matter: long bodies, doji, shooting star, engulfing and the morning star.",tag:"Studio series"},
 {id:"w-st-c2",t:"Candle 2 closure: continuation vs reversal",d:"Where candle 2 closes against candle 1 tells you continuation or possible reversal. Add a key level, candle 3 confirmation and the 0.5 pullback.",tag:"Studio series"},
 {id:"w-st-topdown",t:"Three-candle top-down: Daily, 1 hour, 5 minute",d:"Daily bias from a PDL sweep, a 1 hour range, then a 5 minute order block entry with stop and target.",tag:"Studio series"},
 {id:"w-st-nq",t:"NQ top-down: 4H to 1M execution",d:"An illustrated example with made-up prices: 4 hour draw, 1 hour liquidity, 5 minute sweep and displacement, 1 minute entries measured in R.",tag:"Studio series"});
Object.assign(QUIZ,{
 "w-st-anatomy":[{q:"On a green candle, where is the open?",a:["At the top of the body","At the bottom of the body","At the tip of the upper wick"],c:1,why:"Green means it closed higher than it opened, so the open is the bottom of the body and the close is the top."},
  {q:"A shooting star after a rise shows that…",a:["Buyers pushed up, then sellers rejected the highs","Buyers were in control all period","Nothing traded"],c:0,why:"The long upper wick is where buyers got to, and the small low body shows sellers pushed it back before the close."},
  {q:"A bullish engulfing candle is…",a:["Any big green candle","A green body that covers the whole red body before it","Two dojis in a row"],c:1,why:"Engulfing means the second body swallows the first body whole."}],
 "w-st-c2":[{q:"Candle 2 closes below candle 1's low. What's the default read?",a:["Possible reversal up","Continuation lower","No information"],c:1,why:"Closing outside candle 1's range means the move is still alive."},
  {q:"Candle 2 wicks below candle 1's low but closes back inside. What makes it worth acting on?",a:["It happens at a higher timeframe key level","The wick is long","It's a Monday"],c:0,why:"The failed close only matters when it lines up with a higher timeframe key level."},
  {q:"Candle 2's low is 97.5 and candle 3's high is 106.2. Where is the 0.5 line?",a:["101.85","102.50","100.00"],c:0,why:"(97.5 + 106.2) ÷ 2 = 101.85."}],
 "w-st-topdown":[{q:"Price sweeps the PDL and closes back inside the previous day's range. What's the daily bias?",a:["Short","Long","No bias"],c:1,why:"Sellers took the low but couldn't hold it, so the bias flips long."},
  {q:"What do you mark on the 1 hour after the rejection?",a:["The range high and range low","Every candle's open","A trendline from last year"],c:0,why:"The rejection builds a range; its low is the liquidity and its high is the target."},
  {q:"Where does the stop go on the 5 minute entry?",a:["At the order block top","Under the sweep low","Above the range high"],c:1,why:"The idea is wrong if price trades back under the low that was just swept."}],
 "w-st-nq":[{q:"In this example, what is the 4 hour draw on liquidity?",a:["The 18:00 open","The previous high above the consolidation","The 1 minute low"],c:1,why:"Price moves from the internal range toward external liquidity: the previous high."},
  {q:"What shifted the 5 minute toward longs?",a:["A doji at the PM low","Displacement up through the 18:00 open after the sweep","The PM low holding without a sweep"],c:1,why:"Sweep first, then a strong move through the open level shows buyers taking control."},
  {q:"Entry 21,088 and stop 21,068. Where is +2R?",a:["21,108","21,128","21,168"],c:1,why:"1R is 20 points, so +2R is 21,088 + 40 = 21,128. +4R would be 21,168."}]});

/* ---------- 5. a Studio series shelf at the top of Lessons ---------- */
SHELVES.unshift(["Studio series","Studio series","Clean step-by-step chart walkthroughs, one idea at a time"]);
WF.splice(1,0,["Studio series","Studio series"]);
