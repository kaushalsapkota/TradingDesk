/* =====================================================================
   v7 R : an animated video lesson for every reading unit.
   Every topic, concept, playbook, reading and practice unit that was text
   only now opens with a Studio-style video (same Player: chapters,
   captions, narration, mini player, full screen). The unit's reading sits
   below it under "Notes", then the video's quiz. Watching the video to the
   end (or Mark done) completes the unit.
   Built on the Studio DSL in v6v.js, used read-only: this file only adds
   new drawing kinds (prefixed "vr") and new scenes.
   ===================================================================== */

/* ---------- 1. extra drawing kinds for diagrams, maths and timelines (panel-fraction coordinates) ---------- */
const vrF=(X,p,fx,fy)=>{const P=X.def.panels[p];return [X.SX(P.x+fx*P.w),X.SY(P.y+fy*P.h)];};
const VR_SOFT={vio:"rgba(100,85,219,.10)",up:"rgba(43,168,138,.12)",coral:"rgba(226,104,90,.12)",down:"rgba(226,104,90,.12)",gold:"rgba(195,149,43,.14)",blue:"rgba(61,116,232,.10)",gray:"rgba(120,128,152,.09)",ink:"rgba(120,128,152,.09)"};
const vrA=(hex,a)=>{const m=String(hex).match(/^#(..)(..)(..)$/);return m?`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${a})`:hex;};
function vrFit(g,txt,maxW,maxH,size,wt,fam,min){for(;;){g.font=`${wt} ${size}px ${fam}`;const L=sdWrap(g,sdRich(txt),maxW),lh=size*1.24;
  if((L.length*lh<=maxH&&L.every(l=>l.w<=maxW+.5))||size<=min)return {L,size,lh,h:L.length*lh};size-=.5;}}
function vrLines(g,F,x,y,align,col,em){g.textBaseline="top";F.L.forEach((ln,i)=>{let xx=align==="center"?x-ln.w/2:align==="right"?x-ln.w:x;ln.items.forEach(it=>{g.fillStyle=it.em?em:col;g.fillText(it.w,xx,y+i*F.lh+F.size*.06);xx+=it.ww;});});g.textBaseline="alphabetic";}
Object.assign(SD_ORDER,{vrbox:0.5,vrbar:0.6,vrline:1.5,vrdot:6.5,vrtext:8.4,vrnum:8.5});
Object.assign(SD_DRAW,{
  /* a rounded box with a title and an optional second line, auto-fitted */
  vrbox(g,o,e,X){const [x1,y1]=vrF(X,o.p,o.x,o.y),[x2,y2]=vrF(X,o.p,o.x+o.w,o.y+o.h),w=x2-x1,h=y2-y1,cx=(x1+x2)/2,cy=(y1+y2)/2,col=sdCol(o.c||"vio");
    g.translate(cx,cy);const s=.93+.07*e;g.scale(s,s);g.translate(-cx,-cy);
    sdRR(g,x1,y1,w,h,Math.min(9*X.u,h/2,w/2));g.fillStyle=o.solid?col:o.white?"#fff":(VR_SOFT[o.c||"vio"]||VR_SOFT.gray);g.fill();
    if(!o.solid){g.strokeStyle=vrA(col,o.strong?.9:.4);g.lineWidth=o.strong?1.8:1.1;if(o.dash)g.setLineDash([4,3]);g.stroke();g.setLineDash([]);}
    const pad=Math.min(7*X.u,w*.08),pv=Math.min(6*X.u,h*.12),tw=w-2*pad;let top=y1+pv,avail=h-2*pv;
    const fam=SDF.b,tc=o.solid?"#fff":o.tc?sdCol(o.tc):SDC.ink,sc=o.solid?"rgba(255,255,255,.92)":SDC.ink2,em=o.solid?"#fff":col;
    let tag=null;if(o.tag){g.font=X.LF(700,.82);tag=o.tag.toUpperCase();const th=X.lf*.82*1.3;if(avail>th*2.2){g.fillStyle=o.solid?"rgba(255,255,255,.85)":col;g.textBaseline="top";
      const tw2=g.measureText(tag).width;g.fillText(tag,o.align==="left"?x1+pad:cx-tw2/2,top);g.textBaseline="alphabetic";top+=th;avail-=th;}}
    const T=o.t?vrFit(g,o.t,tw,o.s?avail*.56:avail,X.lf*1.08*(o.ts||1),o.wt||700,fam,X.lf*.62):null;
    const Sb=o.s?vrFit(g,o.s,tw,avail-(T?T.h:0)-2,X.lf*.92*(o.ss||1),500,fam,X.lf*.56):null;
    const tot=(T?T.h:0)+(Sb?Sb.h+2:0);let y=o.valign==="top"?top:top+Math.max(0,(avail-tot)/2);const ax=o.align==="left"?x1+pad:cx,al=o.align==="left"?"left":"center";
    if(T){g.font=`${o.wt||700} ${T.size}px ${fam}`;vrLines(g,T,ax,y,al,tc,em);y+=T.h+2;}
    if(Sb){g.font=`500 ${Sb.size}px ${fam}`;vrLines(g,Sb,ax,y,al,sc,em);}},
  /* a vertical bar that grows from its baseline, with a label under it and a value above it */
  vrbar(g,o,e,X){const [xa,yb]=vrF(X,o.p,o.x,o.y0),[xb,yt]=vrF(X,o.p,o.x+o.w,o.y1),col=sdCol(o.c||"vio"),yy=yb+(yt-yb)*e;
    g.fillStyle=vrA(col,o.al2??.85);sdRR(g,xa,Math.min(yy,yb),xb-xa,Math.abs(yb-yy),Math.min(4*X.u,(xb-xa)/3));g.fill();
    g.textAlign="center";g.textBaseline="middle";const cx=(xa+xb)/2;
    if(o.n&&e>.4){g.font=X.LF(700,o.ns||.95);g.fillStyle=col;g.fillText(o.n,cx,(yt<yb?Math.min(yy,yb):Math.max(yy,yb))+(yt<yb?-1:1)*X.lf*.85);}
    if(o.t){g.font=X.LF(600,o.tsz||.86);g.fillStyle=SDC.ink2;g.fillText(o.t,cx,yb+X.lf*.95);}
    g.textAlign="left";g.textBaseline="alphabetic";},
  /* a straight connector, optionally with an arrow head and a label */
  vrline(g,o,e,X){const [ax,ay]=vrF(X,o.p,o.x1,o.y1),[bx,by]=vrF(X,o.p,o.x2,o.y2),col=sdCol(o.c||"ink2"),ex=ax+(bx-ax)*e,ey=ay+(by-ay)*e;
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=o.w||1.6;g.lineCap="round";if(o.dash)g.setLineDash(o.dash===true?[5,4]:o.dash);g.beginPath();g.moveTo(ax,ay);g.lineTo(ex,ey);g.stroke();g.setLineDash([]);
    if(o.arrow&&e>.92){const an=Math.atan2(by-ay,bx-ax),s=6.5*X.u;g.beginPath();g.moveTo(bx,by);g.lineTo(bx-s*Math.cos(an-.45),by-s*Math.sin(an-.45));g.lineTo(bx-s*Math.cos(an+.45),by-s*Math.sin(an+.45));g.closePath();g.fill();}
    if(o.label&&e>.6)X.pill(o.label,(ax+bx)/2+(o.lx||0)*X.u,(ay+by)/2+(o.ly??-10)*X.u,{c:col,align:"center",size:o.ls||.9});},
  /* a dot or ring with an optional label */
  vrdot(g,o,e,X){const [x,y]=vrF(X,o.p,o.x,o.y),col=sdCol(o.c||"vio"),R=(o.r||5)*X.u*(.5+.5*e);g.fillStyle=col;g.strokeStyle=col;g.lineWidth=1.6;
    g.beginPath();g.arc(x,y,R,0,7);if(o.ring){g.fillStyle=vrA(col,.14);g.fill();g.stroke();}else g.fill();
    if(o.label&&e>.5){const pos=o.pos||"r",off=R+X.lf*.9;X.pill(o.label,pos==="l"?x-R-4:pos==="r"?x+R+4:x,pos==="t"?y-off:pos==="b"?y+off:y,{c:col,align:pos==="l"?"right":pos==="r"?"left":"center",size:o.ls||.9});}},
  /* wrapped text in a column; top-anchored */
  vrtext(g,o,e,X){const [x1,y1]=vrF(X,o.p,o.x,o.y),[x2,y2]=vrF(X,o.p,o.x+(o.w||.9),o.y+(o.h||.3)),fam=o.fam==="m"?SDF.m:o.fam==="d"?SDF.d:SDF.b,wt=o.wt||600;
    const F=vrFit(g,o.t,x2-x1,y2-y1,X.lf*(o.size||1),wt,fam,X.lf*.6);g.font=`${wt} ${F.size}px ${fam}`;
    const al=o.align||"left",ax=al==="center"?(x1+x2)/2:al==="right"?x2:x1;vrLines(g,F,ax,o.mid?y1+Math.max(0,(y2-y1-F.h)/2):y1,al,sdCol(o.c||"ink"),sdCol(o.em||"vio"));},
  /* a big number that counts up as it appears */
  vrnum(g,o,e,X){const [x,y]=vrF(X,o.p,o.x,o.y),v=o.a+(o.b-o.a)*e,d=o.dec||0;const s=(o.pre||"")+(v<0?"−":"")+Math.abs(v).toLocaleString("en-AU",{minimumFractionDigits:d,maximumFractionDigits:d})+(o.suf||"");
    g.font=`800 ${X.lf*2*(o.size||1)}px ${SDF.d}`;g.fillStyle=sdCol(o.c||"ink");g.textAlign=o.align||"center";g.textBaseline="middle";g.fillText(s,x,y);
    if(o.t){g.font=X.LF(600,.86);g.fillStyle=SDC.mute;g.fillText(o.t.toUpperCase(),x,y-X.lf*2*(o.size||1)*.82);}g.textAlign="left";g.textBaseline="alphabetic";}
});

/* ---------- 2. the lesson builder: one camera panel (or a stack) per chapter, cues made unique per chapter ---------- */
const VR={list:[],byUnit:{},byVid:{},err:[]};
const VR_TAG={1:"How markets work",2:"Candlesticks",3:"Risk first",4:"Market structure",5:"Levels and zones",6:"Core strategies",7:"Liquidity and advanced price action",8:"Multi-timeframe and execution",9:"Indicators and context",10:"Psychology and process",11:"The prop firm path"};
function vrMake(L){try{
  const panels={},objs=[],steps=[],N=L.ch.length;
  L.ch.forEach((c,ci)=>{const X0=ci*112,pn=c.pn||[{id:"a"}];let y=0,x=0;
    pn.forEach(p=>{const id=ci+p.id;const h=c.row?100:(p.h||1)*100,w=c.row?(p.w||1/pn.length)*100-(pn.length>1?2:0):100;
      panels[id]={x:X0+x,y,w,h,lo:p.lo??0,hi:p.hi??100,slots:p.slots||10,label:p.label};if(c.row)x+=w+4;else y+=h+4;});
    const cap=c.cap.replace(/\{([\w-]+)\}/g,(m,k)=>`{c${ci}_${k}}`);
    (c.ob||[]).forEach(o=>{const q={...o,p:ci+(o.p||"a")};if(q.at==null)q.at=ci;else if(typeof q.at==="string")q.at=`c${ci}_${q.at}`;else q.at=ci+q.at;if(q.id)q.id=ci+"_"+q.id;objs.push(q);});
    steps.push({label:c.lb,badge:c.b||(ci===0?`Unit ${L.n}`:ci===N-1?"Recap":`Part ${ci}`),title:c.ti,cap,cam:pn.map(p=>ci+p.id),...(c.x||{})});});
  const mk=sdLesson({id:L.id,title:L.t,badge:"Lesson",thumb:L.thumb??Math.min(2,N-1),note:L.note,noteShort:L.noteShort,panels,objs,steps});
  /* __v7: these lessons already carry their own title and key-takeaways chapters, so v7v's upgrade must not add a second pair */
  SCENES[L.id]=()=>{const s=mk();s.badge=`Unit ${L.n}`;s.__v7=true;return s;};
  const u=typeof syByN==="function"?syByN(L.n):null,tag=u?VR_TAG[u.m.m]||u.m.t:"Lessons";
  LESSONS.push({id:L.id,t:L.t,d:L.d,tag,unit:L.n});if(L.quiz)QUIZ[L.id]=L.quiz;
  VR.list.push(L.id);VR.byUnit[L.n]=L.id;VR.byVid[L.id]=L.n;
 }catch(e){VR.err.push(L.id+": "+e.message);console.error("v7r lesson",L.id,e);}}

/* chart helpers: candles from [o,h,l,c] rows, simple OHLC from closes, and indicators computed from those candles */
function vrK(p,rows,at,o={}){return rows.map((v,i)=>({k:"candle",id:(o.id||"k")+i,p,i:(o.i0||0)+i,v,at:Array.isArray(at)?at[i]:typeof at==="function"?at(i):at,...(o.x||{}),...((o.each||{})[i]||{})}));}
function vrOHLC(cl,o0,wk=.35){let pv=o0;return cl.map((c,i)=>{const o=pv;pv=c;const r=Math.abs(c-o),a=wk*(.6+((i*7)%5)/6)*Math.max(.6,r*.6+.4),b=wk*(.5+((i*3)%4)/6)*Math.max(.6,r*.5+.4);
  return [o,+(Math.max(o,c)+a).toFixed(2),+(Math.min(o,c)-b).toFixed(2),c];});}
function vrRSI(rows,n=6){const c=rows.map(r=>r[3]);let ag=0,al=0;const out=[];for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],g=Math.max(0,d),l=Math.max(0,-d);
  if(i<=n){ag+=g/n;al+=l/n;}else{ag=(ag*(n-1)+g)/n;al=(al*(n-1)+l)/n;}out[i]=i>=n?(al===0?100:100-100/(1+ag/al)):null;}return out;}
function vrATR(rows,n=5){const out=[];let a=null;rows.forEach((r,i)=>{const pc=i?rows[i-1][3]:r[0],tr=Math.max(r[1]-r[2],Math.abs(r[1]-pc),Math.abs(r[2]-pc));a=a==null?tr:(a*(n-1)+tr)/n;out.push(i>=n-1?a:null);});return out;}
function vrVWAP(rows,vol){let pv=0,v=0;return rows.map((r,i)=>{const tp=(r[1]+r[2]+r[3])/3;pv+=tp*vol[i];v+=vol[i];return pv/v;});}
function vrPath(p,vals,o={}){const pts=[];vals.forEach((v,i)=>{if(v!=null&&isFinite(v))pts.push([(o.i0||0)+i,+v.toFixed(3)]);});return {k:"path",p,pts,c:o.c||"vio",w:o.w||2,at:o.at,dash:o.dash};}
const vrRows=(p,items,cues)=>items.map(([h,t],n)=>({k:"row",p,n,of:items.length,h,t:t||"",at:cues?cues[n]:undefined}));

/* ---------- 3. page integration: video at the top of the unit, the reading below under "Notes", then the quiz ---------- */
function vrUnitFor(){let u=null;try{u=syUnitHere();}catch(e){}if(u)return u;
  const h=decodeURIComponent((location.hash||"#home").slice(1)),c=SYU.filter(x=>x.hash===h);if(!c.length)return null;
  if(c.length===1&&c[0].ty!=="practice")return c[0];
  if(c.every(x=>x.tab)){const t=c.find(x=>syTabNow(x)===x.tab[1]);if(t)return t;}return null;}
const VR_SYNC_K="td_vrsync";
const vrSynced=()=>{try{return JSON.parse(localStorage.getItem(VR_SYNC_K)||"[]");}catch(e){return [];}};
function vrSyncMark(vid){try{const a=vrSynced();if(!a.includes(vid)){a.push(vid);localStorage.setItem(VR_SYNC_K,JSON.stringify(a));}}catch(e){}}
/* a watched video completes its unit once; un-marking the unit afterwards is respected */
function vrSyncDone(){let ch=false;if(!Array.isArray(S.done))S.done=[];const done=vrSynced();
  Object.entries(VR.byUnit).forEach(([n,vid])=>{const u=syByN(n);if(!u||done.includes(vid)||!lDone(vid))return;if(!S.done.includes(u.key)){S.done.push(u.key);ch=true;}vrSyncMark(vid);});
  if(ch)try{save();}catch(e){}return ch;}
function vrQuizHTML(vid){const Q=QUIZ[vid];if(!Q)return "";
  return `<section class="card quizbox vr-quiz" data-vq="${vid}" aria-label="Video quiz"><h3 style="margin:0">Check your understanding</h3><p class="small muted" style="margin:0">Three quick questions on the video. Each answer explains why.</p>
   ${Q.map((q,n)=>`<div class="qq" data-q="${n}"><p>${n+1}. ${esc(q.q)}</p>${q.a.map((a,m)=>`<button type="button" data-m="${m}">${esc(a)}</button>`).join("")}<div class="why" hidden></div></div>`).join("")}</section>`;}
function vrDecorate(){const app=$("#app");if(!app)return;app.querySelectorAll(".vr-sec,.vr-notes,.vr-quiz").forEach(x=>x.remove());
  const p=parseHash();if(p.page==="watch")return;const u=vrUnitFor();if(!u)return;const vid=VR.byUnit[u.n];if(!vid||!SCENES[vid])return;
  ["#paPlayer","#sPlayer","#pPlayer"].forEach(s=>{const e=app.querySelector(s);if(e&&!e.firstChild)e.remove();});
  const L=LESSONS.find(l=>l.id===vid),nx=syAfter(u),len=lLen(vid),done=lDone(vid);
  const html=`<section class="vr-sec" aria-label="Video lesson"><div class="vr-h"><span class="vr-k">${ix("play",14)}Video lesson · ${esc(len)}${done?` · <span class="up-t">Watched</span>`:""}</span><a class="vr-w" href="#${vid}">Open on the watch page${ix("chev",12)}</a></div>
   <div id="vrPlayer"></div><p class="vr-tip small muted">Watch the video first. The notes below go into more detail.</p></section>
   <div class="vr-notes" role="heading" aria-level="2"><span>Notes</span><em>Unit ${esc(u.n)} · ${esc(u.title)}</em></div>`;
  const bar=app.querySelector(".sy-ubar"),nb=app.querySelector(".nowbar");
  if(bar)bar.insertAdjacentHTML("afterend",html);else if(nb)nb.insertAdjacentHTML("afterend",html);else app.insertAdjacentHTML("afterbegin",html);
  const qh=vrQuizHTML(vid),ft=app.querySelector(".sy-ufoot");if(qh){if(ft)ft.insertAdjacentHTML("beforebegin",qh);else app.insertAdjacentHTML("beforeend",qh);}
  const qz=app.querySelector(".vr-quiz");if(qz)qz.onclick=e=>{const b=e.target.closest("[data-m]");if(!b)return;const box=b.closest(".qq"),q=QUIZ[vid][+box.dataset.q],m=+b.dataset.m;
    box.querySelectorAll("button").forEach((x,n)=>{x.disabled=true;if(n===q.c)x.classList.add("ok");else if(n===m)x.classList.add("no");});const w=box.querySelector(".why");w.hidden=false;w.innerHTML=(m===q.c?"<b class='up-t'>Correct.</b> ":"<b class='down-t'>Not quite.</b> ")+esc(q.why);};
  mountPlayer("#vrPlayer",vid,{title:L?L.t:"",next:nx?{t:`${nx.n} ${nx.title}`,href:"#"+nx.hash}:null,
    onEnd:()=>{try{if(!S.done.includes(u.key)){S.done=[...S.done,u.key];save();}vrSyncMark(vid);
      app.querySelectorAll("[data-udone]").forEach(b=>{b.setAttribute("aria-pressed","true");b.classList.remove("gold");const s=b.querySelector("span");if(s)s.textContent="Done";});
      const k=app.querySelector(".vr-k");if(k&&!/Watched/.test(k.textContent))k.insertAdjacentHTML("beforeend",` · <span class="up-t">Watched</span>`);toast(`Video watched: unit ${u.n} is done`);}catch(e){console.error(e);}}});
  if(nx)SY.endNext=nx;}
/* pages whose old player showed a different lesson: our video replaces it */
{const wrap=(k,pre)=>{const f=AFTER[k];if(!f)return;AFTER[k]=function(sub){if(sub&&VR.byUnit&&Object.values(VR.byUnit).length){const u=SYU.find(x=>x.hash===pre+sub);if(u&&VR.byUnit[u.n]){try{bindChecks();}catch(e){}return;}}return f.apply(this,arguments);};};
 wrap("pa","p-");wrap("strategies","s-");wrap("candles","c-");}
/* the watch page of a unit video links back to its unit */
{const _w=VIEWS.watch;VIEWS.watch=function(sub){let h=_w.apply(this,arguments);try{if(!sub)return h;const id=LESSONS.some(l=>l.id===sub)?sub:"w-"+sub,n=VR.byVid[id],u=n&&syByN(n);if(!u)return h;
  const eb=`<div class="sy-eb"><a href="#watch" data-mod="${u.m.m}">Module ${u.m.m} · ${esc(u.m.t)}</a><a href="#${u.hash}" data-un="${u.n}">Unit ${u.n} · ${esc(u.title)}</a></div>`;
  h=h.includes('<div class="w-head">')?h.replace('<div class="w-head">','<div class="w-head">'+eb):h.replace(/(<h1[^>]*>)/,eb+"$1");}catch(e){console.error(e);}return h;};}
{const _r=render;render=function(){try{vrSyncDone();}catch(e){}const r=_r.apply(this,arguments);try{vrDecorate();}catch(e){console.error(e);}return r;};}

/* ---------- 4. the lessons (all prices are made up for teaching; all money in US dollars) ---------- */
/* title chapter and key-takeaways chapter: rows appear on cues {t0}, {t1}... in the caption */
const vrT=(title,pts,cap)=>({lb:"In this video",b:"Video lesson",ti:title,cap,pn:[{id:"a",label:"In this video"}],ob:vrRows("a",pts,pts.map((_,i)=>"t"+i))});
const vrEnd=(pts,cap)=>({lb:"Key takeaways",b:"Key takeaways",ti:"Key <em>takeaways</em>",cap,pn:[{id:"a",label:"Key takeaways"}],ob:vrRows("a",pts,pts.map((_,i)=>"t"+i))});

/* 9.4 VWAP */
{const R=[[21000,21022,20994,21018],[21018,21046,21012,21042],[21042,21072,21036,21068],[21068,21100,21062,21096],[21096,21120,21088,21110],
  [21110,21114,21086,21090],[21090,21094,21066,21072],[21072,21078,21058,21064],[21064,21084,21060,21082],[21082,21100,21078,21096],[21096,21112,21092,21108],[21108,21124,21102,21120]],
  V=[12,10,9,8,7,4,4,4,6,5,5,6],VW=vrVWAP(R,V);
 const d1=vrOHLC([101,102.4,101.8,103.2,102.6,101.4,100.6,101.2],100.4,.5),d2=vrOHLC([99.6,100.8,99.8,98.6,99.2,100.4,99.4,100.2],100.6,.5);
 const up=vrOHLC([100.8,101.6,101.2,102.4,103.2,102.8,103.8,104.6],100,.35),dn=vrOHLC([103.2,102.4,102.8,101.6,100.8,101.2,100.2,99.4],104,.35);
 const tr=vrOHLC([101,102.2,103.6,104.6,106,107.2,108.6,109.8,111.2,112.6],100,.3),tv=[14,12,10,9,8,7,7,6,6,5];
 vrMake({id:"w-u-vwap",n:"9.4",t:"VWAP: the day's fair price",d:"What VWAP is, how it's worked out from price and volume, why it resets each session, and how day traders use it on NQ and ES.",thumb:5,ch:[
  vrT("VWAP: the day's <em>fair price</em>",[["What VWAP is","The average price everyone has paid today"],["How it's worked out","Price times volume, divided by volume"],["How day traders use it","Above it, below it, and pullbacks to it"]],
   "In this video: {t0}what VWAP is, {t1}how it's worked out from price and volume, {t2}and how day traders use it on NQ and ES."),
  {lb:"What VWAP is",ti:"What is <em>VWAP</em>?",pn:[{id:"a",h:.66,slots:12,lo:20985,hi:21135,label:"NQ · 5 minute · made-up prices"},{id:"b",h:.30,slots:12,lo:0,hi:16,label:"Volume"}],
   cap:"VWAP means volume-weighted average price. {vol}Volume is how much traded in each candle. {line}The purple line is the average price everyone has paid today, and busier candles count for more.",
   ob:[...vrK("a",R,0),...V.map((v,i)=>({k:"zone",p:"b",i1:i-.32,i2:i+.32,y1:0,y2:v,c:"gray",at:"vol"})),{...vrPath("a",VW,{at:"line",w:2.4})},
    {k:"lead",p:"a",from:[10,VW[10]],to:[10.6,21020],t:"VWAP",c:"vio",at:"line"}]},
  {lb:"How it's worked out",ti:"How it's <em>worked out</em>",pn:[{id:"a",label:"Three candles"}],
   cap:"Each candle's typical price is its high, low and close averaged. {mul}Multiply it by the volume, {add}add them up, {div}then divide by the total volume: 1,028 divided by 10 gives 102.8. {plain}The busy candle at 104 pulls it above the plain average of 102.",
   ob:[...["Typical price","Volume","Price × volume"].map((t,j)=>({k:"vrtext",p:"a",x:.06+j*.31,y:.13,w:.28,h:.08,t,size:.85,c:"mute",fam:"m",align:"center"})),
    ...[["100","2","200"],["104","6","624"],["102","2","204"]].flatMap((r,i)=>r.map((t,j)=>({k:"vrbox",p:"a",x:.06+j*.31,y:.23+i*.14,w:.28,h:.11,t,c:j===2?"vio":"gray",at:j===2?"mul":undefined,ts:.95}))),
    {k:"vrbox",p:"a",x:.37,y:.66,w:.28,h:.11,t:"Total 10",c:"blue",at:"add",ts:.95},{k:"vrbox",p:"a",x:.68,y:.66,w:.28,h:.11,t:"Total 1,028",c:"blue",at:"add",ts:.95},
    {k:"vrtext",p:"a",x:.06,y:.83,w:.6,h:.1,t:"VWAP = 1,028 ÷ 10 = <em>102.8</em>",size:1.15,wt:800,at:"div"},
    {k:"vrtext",p:"a",x:.62,y:.84,w:.34,h:.1,t:"Plain average: 102",size:.9,c:"mute",align:"right",at:"plain"}]},
  {lb:"It resets every session",ti:"It <em>resets</em> every session",pn:[{id:"a",slots:16,lo:97.2,hi:104.6,label:"Two sessions · made-up prices"}],
   cap:"VWAP {reset}starts again at the start of every session, so it's a one-day tool. {daily}On daily and weekly charts it tells you very little, so leave it off there.",
   ob:[...vrK("a",d1,0),...vrK("a",d2,"reset",{i0:8,id:"j"}),vrPath("a",vrVWAP(d1,[9,7,6,6,5,5,4,5]),{w:2.2}),{...vrPath("a",vrVWAP(d2,[9,7,6,6,5,5,4,5]),{i0:8,w:2.2}),at:"reset"},
    {k:"vrline",p:"a",x1:.5,y1:.1,x2:.5,y2:.97,c:"mute",dash:true,w:1.2},{k:"text",p:"a",i:3.5,y:104,t:"Day 1",c:"mute"},{k:"text",p:"a",i:11.5,y:104,t:"Day 2",c:"mute"},
    {k:"lead",p:"a",from:[8,100.3],to:[10.4,97.9],t:"VWAP starts again",c:"vio",at:"reset"},
    {k:"vrbox",p:"a",x:.03,y:.8,w:.3,h:.13,t:"Daily chart: leave it off",c:"coral",at:"daily",ts:.85}]},
  {lb:"Above or below",ti:"Above it or <em>below</em> it",row:true,pn:[{id:"a",slots:8,lo:99,hi:105.6,label:"Buyers in control"},{id:"b",slots:8,lo:98.4,hi:105,label:"Sellers in control"}],
   cap:"{up}When price holds above a rising VWAP, buyers have been paying up all day. {dn}Below a falling VWAP, sellers are in control. {rule}So favour longs above it and shorts below it.",
   ob:[...vrK("a",up,"up"),{...vrPath("a",vrVWAP(up,[8,7,6,6,5,5,5,5])),at:"up"},...vrK("b",dn,"dn",{id:"d"}),{...vrPath("b",vrVWAP(dn,[8,7,6,6,5,5,5,5])),at:"dn"},
    {k:"text",p:"a",i:3.5,y:99.6,t:"Favour longs",c:"up",pill:true,at:"rule"},{k:"text",p:"b",i:3.5,y:104.3,t:"Favour shorts",c:"coral",pill:true,at:"rule"}]},
  {lb:"A pullback to VWAP",ti:"A pullback to <em>VWAP</em>",pn:[{id:"a",slots:12,lo:20985,hi:21140,label:"NQ · 5 minute · made-up prices"}],
   cap:"Here NQ opens at 21,000 and rallies. {pb}Then it pulls back to VWAP and holds. {eng}A bullish engulfing candle closes at 21,082. {plan}Enter there, with the stop under the pullback low {tg}and the target at the morning high, 21,120.",
   ob:[...vrK("a",R.slice(0,8),0),...vrK("a",R.slice(8,9),"eng",{i0:8,id:"e"}),...vrK("a",R.slice(9),"tg",{i0:9,id:"f",x:{al:.55}}),vrPath("a",VW,{w:2.4}),
    {k:"mark",p:"a",i:7,y:21058,label:"Holds VWAP",pos:"b",c:"vio",at:"pb"},{k:"lead",p:"a",from:[8.2,21082],to:[7.2,21112],t:"Engulfing",c:"up",at:"eng"},
    {k:"line",p:"a",y:21082,i1:7.6,i2:11.5,st:"solid",c:"ink",label:"Entry 21,082",at:"plan"},{k:"line",p:"a",y:21055,i1:6.6,i2:11.5,st:"solid",c:"coral",label:"Stop",below:true,at:"plan"},
    {k:"line",p:"a",y:21120,i1:3.6,i2:11.5,st:"solid",c:"up",label:"Target 21,120",at:"tg"}]},
  {lb:"Trend days",ti:"Strong trend days <em>don't wait</em>",pn:[{id:"a",slots:10,lo:98.8,hi:114,label:"A strong trend day · made-up prices"}],
   cap:"On a strong trend day, price may never come back to VWAP. {wait}If you only buy touches of the line, you miss the whole move. {magic}And VWAP isn't a magic line. It's a location, so you still need your trigger candle.",
   ob:[...vrK("a",tr,0),vrPath("a",vrVWAP(tr,tv),{w:2.4}),{k:"arrow",p:"a",from:[6,108],to:[7.4,102.6],c:"mute",bend:.2,label:"Waiting for a touch…",lx:-30,ly:8,at:"wait"},
    {k:"vrbox",p:"a",x:.05,y:.14,w:.42,h:.14,t:"A location, not a signal",c:"gold",at:"magic",ts:.85}]},
  vrEnd([["VWAP is today's average price","Weighted by volume, and it resets every session"],["Above a rising VWAP, favour longs","Below a falling VWAP, favour shorts"],["A pullback to VWAP is a location","Still wait for your trigger candle"],["Trend days may never come back","Don't wait forever for a touch"]],
   "{t0}VWAP is today's volume-weighted average price, and it resets every session. {t1}Favour longs above a rising VWAP and shorts below a falling one. {t2}A pullback to it is a location, not a signal. {t3}And on strong trend days, price may never come back to it."),
 ],quiz:[{q:"Three candles have typical prices of 100, 104 and 102, with volumes of 2, 6 and 2. What's the VWAP?",a:["102","102.8","104"],c:1,why:"(200 + 624 + 204) ÷ 10 = 102.8. The busy candle at 104 pulls it above the plain average of 102."},
  {q:"When does VWAP start again?",a:["At the start of every session","Every Monday","It never resets"],c:0,why:"It's a one-session tool, so it restarts at each session open."},
  {q:"NQ has held above a rising VWAP all morning. What does that favour?",a:["Shorts","Longs, after a trigger candle","No trades at all"],c:1,why:"Buyers have been in control, so longs fit, but VWAP is a location: you still wait for your trigger."}]});}

/* timeline helpers: hours on a fraction axis */
const vrHx=(h,h0,span,x0=.04,w=.92)=>x0+w*(h-h0)/span;
const vrHbar=(p,h1,h2,y,t,c,at,o={})=>({k:"vrbox",p,x:vrHx(h1,o.h0??6,o.span??28),y,w:vrHx(h2,o.h0??6,o.span??28)-vrHx(h1,o.h0??6,o.span??28),h:o.h||.1,t,c,at,ts:o.ts||.82,solid:o.solid,align:o.align});
const vrAxis=(p,labels,h0,span,y=.86,at)=>[...labels.map(([h,t])=>({k:"vrtext",p,x:vrHx(h,h0,span)-.06,y,w:.12,h:.07,t,size:.78,c:"mute",fam:"m",align:"center",at})),
  ...labels.map(([h])=>({k:"vrline",p,x1:vrHx(h,h0,span),y1:.12,x2:vrHx(h,h0,span),y2:y-.01,c:"faint",w:1,dash:[2,4],at}))];

/* 1.2 Trading sessions and market hours */
{const AX=[[6,"6am"],[10,"10am"],[14,"2pm"],[18,"6pm"],[22,"10pm"],[26,"2am"],[30,"6am"],[34,"10am"]];
 const sess=(p,cues)=>[vrHbar(p,11,20,.2,"Asia (Tokyo) 11am–8pm","blue",cues[0]),vrHbar(p,19,28,.36,"London 7pm–4am","vio",cues[1]),vrHbar(p,24,33,.52,"New York 12am–9am","up",cues[2])];
 const wk=(d,h)=>.04+.92*(d*24+h)/168;
 vrMake({id:"w-u-sessions",n:"1.2",t:"Trading sessions and market hours",d:"Forex, gold and futures trade in sessions around the world. See when each one opens in Sydney time, the busy London and New York overlap, and how daylight saving shifts it.",thumb:3,ch:[
  vrT("Trading <em>sessions</em> in Sydney time",[["Markets open in sessions","Forex and gold trade around the clock on weekdays"],["Each session in Sydney time","Asia, London and New York"],["When to watch","The busiest hours for NQ and gold"]],
   "In this video: {t0}why markets run in sessions, {t1}what time each one opens in Sydney, {t2}and the busiest hours for NQ and gold."),
  {lb:"Around the clock",ti:"Open around the <em>clock</em>",pn:[{id:"a",label:"One week in Sydney time · our summer"}],
   cap:"Forex and gold trade around the clock on weekdays. {fx}In our summer that's from about 9 am Monday to 9 am Saturday, Sydney time. {cr}Crypto never closes. {wkd}On the weekend, forex, gold and futures are shut.",
   ob:[...["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((t,d)=>({k:"vrtext",p:"a",x:wk(d,0),y:.15,w:.92/7,h:.07,t,size:.85,c:"mute",fam:"m",align:"center"})),
    ...[1,2,3,4,5,6].map(d=>({k:"vrline",p:"a",x1:wk(d,0),y1:.24,x2:wk(d,0),y2:.86,c:"line",w:1})),
    {k:"vrbox",p:"a",x:wk(0,9),y:.3,w:wk(5,9)-wk(0,9),h:.16,t:"Forex and gold: Mon 9am to Sat 9am",c:"gold",at:"fx",ts:.9},
    {k:"vrbox",p:"a",x:wk(0,0),y:.52,w:wk(7,0)-wk(0,0),h:.13,t:"Crypto: 24/7",c:"blue",at:"cr",ts:.85},
    {k:"vrbox",p:"a",x:wk(5,9),y:.71,w:wk(7,0)-wk(5,9),h:.13,t:"Weekend: closed",c:"coral",at:"wkd",ts:.8}]},
  {lb:"The three sessions",ti:"The three <em>sessions</em>",pn:[{id:"a",label:"Sydney time · our summer"}],
   cap:"The trading day moves around the world in three sessions. {s0}Asia, led by Tokyo, runs from 11 am to 8 pm. {s1}London opens at 7 pm, {s2}and New York at midnight, Sydney time.",
   ob:[...vrAxis("a",AX,6,28,.72),...sess("a",["s0","s1","s2"])]},
  {lb:"The overlap",ti:"The London–New York <em>overlap</em>",pn:[{id:"a",label:"Sydney time · our summer"}],
   cap:"{ov}From midnight to 4 am, London and New York are both open. {busy}That overlap is the busiest window of the day, when the biggest moves in forex and gold usually happen.",
   ob:[...vrAxis("a",AX,6,28,.72),...sess("a",[0,0,0]),{k:"vrbox",p:"a",x:vrHx(24,6,28),y:.32,w:vrHx(28,6,28)-vrHx(24,6,28),h:.32,c:"gold",dash:true,strong:true,at:"ov"},
    {k:"vrbox",p:"a",x:vrHx(17.5,6,28),y:.8,w:vrHx(34,6,28)-vrHx(17.5,6,28),h:.13,t:"Overlap 12am–4am: the busiest hours",c:"gold",solid:true,at:"busy",ts:.85}]},
  {lb:"CME futures hours",ti:"NQ, ES and gold: <em>CME</em> hours",pn:[{id:"a",label:"Sydney time · our summer"}],
   cap:"NQ, ES and gold futures trade on CME Globex. {gx}Globex opens at 10 am Sydney time and runs almost all day, until 9 am. {us}The US stock market opens at 1:30 am and closes at 8 am Sydney time. {nq}Most NQ and ES volume arrives around that US open.",
   ob:[...vrAxis("a",AX,6,28,.72),{k:"vrbox",p:"a",x:vrHx(10,6,28),y:.2,w:vrHx(33,6,28)-vrHx(10,6,28),h:.12,t:"CME Globex: 10am to 9am next day",c:"vio",at:"gx",ts:.8},
    vrHbar("a",25.5,32,.4,"US stock market 1:30–8am","up","us"),
    {k:"vrdot",p:"a",x:vrHx(25.5,6,28),y:.6,r:6,c:"vio",ring:true,label:"Most volume",pos:"l",at:"nq"}]},
  {lb:"Daylight saving",ti:"Daylight saving <em>shifts</em> it",pn:[{id:"a",label:"Same sessions, two seasons"}],
   cap:"Clocks change twice a year. {sum}In our summer, London opens at 7 pm and US stocks at 1:30 am. {win}In our winter, London and New York move two hours earlier, so the US open is 11:30 pm. {pg}The Markets page always shows today's exact times.",
   ob:[{k:"vrbox",p:"a",x:.05,y:.16,w:.42,h:.5,tag:"Our summer",t:"London 7 pm",s:"New York midnight · US stocks 1:30 am",c:"gold",at:"sum"},
    {k:"vrbox",p:"a",x:.53,y:.16,w:.42,h:.5,tag:"Our winter",t:"London 5 pm",s:"New York 10 pm · US stocks 11:30 pm",c:"blue",at:"win"},
    {k:"vrline",p:"a",x1:.45,y1:.41,x2:.55,y2:.41,c:"ink2",arrow:true,at:"win"},
    {k:"vrbox",p:"a",x:.2,y:.75,w:.6,h:.13,t:"Markets page: today's exact times",c:"vio",solid:true,at:"pg",ts:.85}]},
  {lb:"Pick your window",ti:"Pick <em>one</em> window",pn:[{id:"a",label:"Choose one and stick to it"}],
   cap:"Pick one window you can trade with a clear head, and stick to it. {o1}The US open suits NQ. {o2}The London open at 7 pm suits gold and forex. {o3}And if late nights don't work for you, swing trade on daily charts instead.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.29,h:.6,tag:"1:30 am",t:"US open",s:"The most NQ volume",c:"up",at:"o1"},
    {k:"vrbox",p:"a",x:.355,y:.2,w:.29,h:.6,tag:"7 pm",t:"London open",s:"Gold and forex wake up",c:"vio",at:"o2"},
    {k:"vrbox",p:"a",x:.67,y:.2,w:.29,h:.6,tag:"Any time",t:"Swing trade",s:"Daily charts, no late nights",c:"gold",at:"o3"}]},
  vrEnd([["Forex and gold: Monday to Saturday morning","Sydney time, closed on weekends"],["The overlap is midnight to 4 am","London and New York, the busiest hours"],["US stocks open at 1:30 am","11:30 pm in our winter"],["Trade one window, rested","Or swing trade instead"]],
   "{t0}Forex and gold trade from Monday morning to Saturday morning, Sydney time. {t1}The London and New York overlap, midnight to 4 am, is the busiest window. {t2}US stocks open at 1:30 am, or 11:30 pm in winter. {t3}Pick one window you can trade rested.")
 ],quiz:[{q:"In our summer, when are London and New York both open, in Sydney time?",a:["Midnight to 4 am","9 am to 1 pm","4 pm to 8 pm"],c:0,why:"London is open 7 pm to 4 am and New York from midnight, so they overlap from midnight to 4 am."},
  {q:"In our winter, what time do US stocks open in Sydney?",a:["1:30 am","11:30 pm","10 am"],c:1,why:"London and New York move two hours earlier in our winter, so the 9:30 am New York open is 11:30 pm in Sydney."},
  {q:"Which of these never closes?",a:["Gold","Crypto","NQ futures"],c:1,why:"Crypto trades 24/7. Gold, forex and futures close on the weekend."}]});}

/* 1.4 Futures basics */
{const TK=[0,1,2,3,4];
 vrMake({id:"w-u-futures",n:"1.4",t:"Futures basics: NQ, ES and gold",d:"What a futures contract is, ticks and points, what a point is worth on NQ, ES and gold and their micros, and how to turn a stop into dollars.",thumb:4,ch:[
  vrT("Futures <em>basics</em>",[["What a futures contract is","A deal on a price, traded on an exchange"],["Ticks and points","The smallest move, and what it's worth"],["NQ, ES, gold and the micros","Dollars per point for each one"]],
   "In this video: {t0}what a futures contract is, {t1}how ticks and points work, {t2}and what each point is worth on NQ, ES, gold and their micro versions."),
  {lb:"A futures contract",ti:"What is a <em>futures</em> contract?",pn:[{id:"a",label:"How it works"}],
   cap:"A futures contract is a deal on the future price of something, like the Nasdaq 100 or gold. {cme}It trades on an exchange, CME Group. {pl}You can buy or sell, and you make or lose money as the price moves, {usd}always in US dollars.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.18,w:.26,h:.24,t:"You",s:"Buy or sell",c:"vio"},{k:"vrbox",p:"a",x:.37,y:.18,w:.26,h:.24,t:"CME Group",s:"The exchange",c:"gold",solid:true,at:"cme"},
    {k:"vrbox",p:"a",x:.7,y:.18,w:.26,h:.24,t:"Another trader",s:"Takes the other side",c:"vio",at:"cme"},
    {k:"vrline",p:"a",x1:.3,y1:.3,x2:.37,y2:.3,arrow:true,at:"cme"},{k:"vrline",p:"a",x1:.7,y1:.3,x2:.63,y2:.3,arrow:true,at:"cme"},
    {k:"vrbox",p:"a",x:.04,y:.52,w:.44,h:.18,t:"Price up: buyers make money",c:"up",at:"pl",ts:.85},{k:"vrbox",p:"a",x:.52,y:.52,w:.44,h:.18,t:"Price down: sellers make money",c:"coral",at:"pl",ts:.85},
    {k:"vrbox",p:"a",x:.3,y:.78,w:.4,h:.12,t:"Always in US dollars",c:"gray",at:"usd",ts:.85}]},
  {lb:"Ticks and points",ti:"Ticks and <em>points</em>",pn:[{id:"a",label:"NQ, one point up close"}],
   cap:"Prices move in small steps called ticks. {tick}On NQ, one tick is a quarter of a point, worth US$5. {pt}Four ticks make one point, so each point is worth US$20.",
   ob:[{k:"vrline",p:"a",x1:.1,y1:.42,x2:.9,y2:.42,c:"ink",w:2},...TK.map(j=>({k:"vrline",p:"a",x1:.1+.2*j,y1:.36,x2:.1+.2*j,y2:.48,c:"ink",w:2})),
    ...["21,000.00","21,000.25","21,000.50","21,000.75","21,001.00"].map((t,j)=>({k:"vrtext",p:"a",x:.1+.2*j-.1,y:.52,w:.2,h:.07,t,size:.78,fam:"m",c:"ink2",align:"center"})),
    {k:"vrbox",p:"a",x:.1,y:.16,w:.2,h:.14,t:"1 tick = US$5",c:"vio",at:"tick",ts:.85},{k:"vrline",p:"a",x1:.1,y1:.31,x2:.3,y2:.31,c:"vio",w:2.4,at:"tick"},
    {k:"vrbox",p:"a",x:.1,y:.68,w:.8,h:.16,t:"4 ticks = 1 point = US$20",c:"gold",solid:true,at:"pt"}]},
  {lb:"The big three",ti:"The big <em>three</em>",pn:[{id:"a",label:"Value of a move, per contract"}],
   cap:"Three contracts matter most for funded traders. {nq}NQ, the Nasdaq 100, is US$20 a point. {es}ES, the S&P 500, is US$50 a point. {gc}And GC, gold, is US$100 for every one-dollar move in the gold price.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.29,h:.56,tag:"NQ · Nasdaq 100",t:"US$20",s:"per point",c:"vio",at:"nq",ts:1.6},
    {k:"vrbox",p:"a",x:.355,y:.2,w:.29,h:.56,tag:"ES · S&P 500",t:"US$50",s:"per point",c:"blue",at:"es",ts:1.6},
    {k:"vrbox",p:"a",x:.67,y:.2,w:.29,h:.56,tag:"GC · Gold",t:"US$100",s:"per US$1 move",c:"gold",at:"gc",ts:1.6}]},
  {lb:"The micros",ti:"Micros are <em>one tenth</em>",pn:[{id:"a",label:"Full size vs micro, per point"}],
   cap:"Each one has a micro version, one tenth the size. {mnq}MNQ is US$2 a point, {mes}MES is US$5, {mgc}and MGC is US$10 per dollar. Learn on micros first.",
   ob:[...[["NQ","US$20",.6,"vio","MNQ","US$2","mnq"],["ES","US$50",.6,"blue","MES","US$5","mes"],["GC","US$100",.6,"gold","MGC","US$10","mgc"]].flatMap(([a,av,hh,c,m,mv,cue],j)=>[
     {k:"vrbar",p:"a",x:.08+j*.31,w:.1,y0:.8,y1:.8-hh,c,t:a,n:av},{k:"vrbar",p:"a",x:.2+j*.31,w:.1,y0:.8,y1:.8-hh/10,c,t:m,n:mv,at:cue}])]},
  {lb:"Your stop in dollars",ti:"Your stop in <em>dollars</em>",pn:[{id:"a",label:"A 25-point stop"}],
   cap:"Turn every stop into dollars before you trade. {nq}A 25-point stop on one NQ risks US$500. {mnq}On one MNQ it's just US$50. {sz}So with US$200 to risk, you could trade four MNQ.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.16,w:.44,h:.3,tag:"1 NQ",t:"25 × US$20 = <em>US$500</em>",c:"coral",at:"nq"},
    {k:"vrbox",p:"a",x:.52,y:.16,w:.44,h:.3,tag:"1 MNQ",t:"25 × US$2 = <em>US$50</em>",c:"up",at:"mnq"},
    {k:"vrbox",p:"a",x:.14,y:.58,w:.72,h:.3,tag:"Risk US$200",t:"US$200 ÷ US$50 = <em>4 MNQ</em>",c:"gold",at:"sz"}]},
  {lb:"Big contracts move big money",ti:"Big contracts move <em>big money</em>",pn:[{id:"a",label:"What a move costs"}],
   cap:"Big contracts move big money. {gc}A stop ten dollars away on one gold contract is a US$1,000 loss. {mgc}On one micro gold, it's US$100. {nq}And NQ often moves over 100 points a day, which is more than US$2,000 on one contract.",
   ob:[{k:"vrnum",p:"a",x:.2,y:.42,a:0,b:1000,pre:"US$",t:"GC · US$10 stop",c:"coral",at:"gc",size:1.1},{k:"vrnum",p:"a",x:.5,y:.42,a:0,b:100,pre:"US$",t:"MGC · US$10 stop",c:"up",at:"mgc",size:1.1},
    {k:"vrnum",p:"a",x:.8,y:.42,a:0,b:2000,pre:"US$",suf:"+",t:"NQ · 100 points",c:"vio",at:"nq",size:1.1},
    {k:"vrtext",p:"a",x:.05,y:.66,w:.9,h:.2,t:"Know the dollars <em>before</em> you place the trade.",size:1.05,wt:700,align:"center",at:"nq"}]},
  {lb:"When futures trade",ti:"When <em>CME futures</em> trade",pn:[{id:"a",label:"Sydney time · our summer"}],
   cap:"CME futures trade almost all week. {wk}In our summer that's from 10 am Monday to 9 am Saturday, Sydney time, {br}with a one-hour break each morning, from 9 to 10.",
   ob:[...["Mon","Tue","Wed","Thu","Fri","Sat"].map((t,d)=>({k:"vrtext",p:"a",x:.04+.92*d/6,y:.16,w:.92/6,h:.07,t,size:.85,c:"mute",fam:"m",align:"center"})),
    ...[0,1,2,3,4].map(d=>({k:"vrbox",p:"a",x:.04+.92*(d*24+10)/144,y:.32,w:.92*23/144,h:.2,c:"vio",solid:true,at:"wk"})),
    ...[1,2,3,4].map(d=>({k:"vrdot",p:"a",x:.04+.92*(d*24+9.5)/144,y:.6,r:4,c:"coral",at:"br"})),
    {k:"vrbox",p:"a",x:.2,y:.7,w:.6,h:.14,t:"Summer break: 9–10am Sydney",c:"coral",at:"br",ts:.85}]},
  vrEnd([["A tick is the smallest step","On NQ, 0.25 points = US$5"],["Know your dollars per point","NQ US$20 · ES US$50 · GC US$100 per US$1"],["Micros are one tenth","MNQ US$2 · MES US$5 · MGC US$10"],["Turn your stop into dollars first","Then pick how many contracts"]],
   "{t0}A tick is the smallest price step. {t1}Know the dollars per point for every contract you trade. {t2}Micros are one tenth the size, so start there. {t3}And always turn your stop into dollars before you pick a size.")
 ],quiz:[{q:"What is one point on NQ worth?",a:["US$2","US$20","US$50"],c:1,why:"One NQ tick is 0.25 points and worth US$5, so a full point is US$20. MNQ is US$2."},
  {q:"You risk US$200 with a 25-point stop on MNQ. How many contracts?",a:["2","4","8"],c:1,why:"25 points × US$2 = US$50 per contract, and US$200 ÷ US$50 = 4."},
  {q:"Gold falls from 2,650 to 2,640 against one GC contract. What's the loss?",a:["US$100","US$1,000","US$10"],c:1,why:"A US$10 move × US$100 per dollar = US$1,000. On MGC it would be US$100."}]});}

/* 3.6 ATR */
{const calm=vrOHLC([100.2,100.5,100.3,100.6,100.4,100.7,100.5,100.8],100,.22),wild=vrOHLC([102.4,100.2,103,100.4,103.6,101,104.2,101.8],100.8,.8),all=[...calm,...wild],A=vrATR(all,5);
 const TR=[14,20,17,22,16,19,15,21,18,17,23,16,18,16],tY=v=>.82-v/30*.6;
 const noise=[[21050,21058,21044,21046],[21046,21060,21042,21056],[21056,21058,21038,21041],[21041,21054,21036,21052],[21052,21064,21049,21060],[21060,21062,21043,21047],[21047,21050,21035,21038],[21038,21053,21036,21050],[21050,21061,21047,21058]];
 vrMake({id:"w-u-atr",n:"3.6",t:"ATR: sizing for how much the market moves",d:"Average True Range measures how far price usually moves. Work out a true range, set a stop from ATR, and size MNQ so the dollar risk stays the same on busy and calm days.",thumb:5,ch:[
  vrT("ATR: size for how much it <em>moves</em>",[["What ATR measures","How far price usually moves, not which way"],["True range, step by step","The biggest of three distances"],["Sizing with ATR","Same dollar risk on busy and calm days"]],
   "In this video: {t0}what ATR measures, {t1}how a true range is worked out, {t2}and how to size a trade with it so your dollar risk stays the same."),
  {lb:"How much, not which way",ti:"How much, not <em>which way</em>",pn:[{id:"a",h:.62,slots:16,lo:98.6,hi:106.4,label:"Calm, then busy · made-up prices"},{id:"b",h:.34,slots:16,lo:0,hi:Math.max(...A.filter(Boolean))*1.45,label:"ATR"}],
   cap:"ATR stands for average true range. It measures how much price moves, not which way. {calm}When candles are small, ATR is low. {wild}When they get big, ATR rises.",
   ob:[...vrK("a",calm,0),...vrK("a",wild,"wild",{i0:8,id:"w"}),{...vrPath("b",A.slice(0,8),{c:"gold",w:2.4}),at:"calm"},{...vrPath("b",A.slice(7),{i0:7,c:"gold",w:2.4}),at:"wild"},
    {k:"text",p:"a",i:3.5,y:105.6,t:"Small candles",c:"mute",at:"calm"},{k:"text",p:"a",i:11.5,y:105.6,t:"Big candles",c:"mute",at:"wild"},
    {k:"lead",p:"b",from:[14,A[14]],to:[12.6,A[14]*.35],t:"ATR rising",c:"gold",at:"wild"}]},
  {lb:"True range",ti:"The <em>true range</em> of a candle",pn:[{id:"a",slots:8,lo:97.6,hi:104.2,label:"Previous candle, then a gap up"}],
   cap:"For each candle, the true range is the biggest of three distances. {hl}High minus low is 2. {hc}High minus the previous close is 3. {lc}Low minus the previous close is 1. {tr}The biggest is 3, so the true range is 3. It counts gaps too.",
   ob:[...vrK("a",[[99,100.6,98.6,100]],0,{i0:1}),...vrK("a",[[101.2,103,101,102.6]],0,{i0:2,id:"c"}),{k:"line",p:"a",y:100,i1:.6,i2:4.2,st:"dash",label:"Previous close 100",lpos:"r",below:true},
    {k:"line",p:"a",y:103,i1:1.6,i2:3.8,st:"dot",c:"mute",label:"High 103",lpos:"l"},{k:"line",p:"a",y:101,i1:1.6,i2:3.8,st:"dot",c:"mute"},
    {k:"brace",p:"a",i:2.55,y1:103,y2:101,c:"vio",at:"hl"},{k:"brace",p:"a",i:3.05,y1:103,y2:100,c:"gold",at:"hc"},{k:"brace",p:"a",i:3.55,y1:101,y2:100,c:"blue",at:"lc"},
    {k:"vrbox",p:"a",x:.55,y:.16,w:.42,h:.13,t:"High − low = 2",c:"vio",at:"hl",ts:.85},{k:"vrbox",p:"a",x:.55,y:.33,w:.42,h:.13,t:"High − previous close = 3",c:"gold",at:"hc",ts:.85},
    {k:"vrbox",p:"a",x:.55,y:.5,w:.42,h:.13,t:"Low − previous close = 1",c:"blue",at:"lc",ts:.85},{k:"vrbox",p:"a",x:.55,y:.72,w:.42,h:.15,t:"True range = 3",c:"vio",solid:true,at:"tr"}]},
  {lb:"The average",ti:"Average them: <em>ATR(14)</em>",pn:[{id:"a",label:"14 true ranges, in points"}],
   cap:"ATR averages the true range, usually over the last 14 candles. {bars}Here are 14 true ranges on a 5 minute NQ chart. {avg}They add up to 252 points, and 252 divided by 14 is 18. So ATR(14) is 18 points.",
   ob:[...TR.map((v,j)=>({k:"vrbar",p:"a",x:.06+j*.064,w:.044,y0:.82,y1:tY(v),c:"gold",n:String(v),ns:.78,at:"bars"})),
    {k:"vrline",p:"a",x1:.04,y1:tY(18),x2:.96,y2:tY(18),c:"vio",w:2,dash:true,at:"avg"},{k:"vrbox",p:"a",x:.3,y:.86,w:.4,h:.1,t:"Average = 18 points",c:"vio",solid:true,at:"avg",ts:.85}]},
  {lb:"A stop from ATR",ti:"Set the stop <em>outside the noise</em>",pn:[{id:"a",slots:14,lo:21012,hi:21082,label:"NQ · 5 minute · made-up prices"}],
   cap:"A common rule is to set the stop a multiple of ATR away. {x}With ATR at 18 points and a multiplier of 1.5, the stop goes 27 points from entry. {noise}That keeps it outside the normal noise.",
   ob:[...vrK("a",noise,0),{k:"line",p:"a",y:21050,i1:-.4,i2:13.5,st:"solid",c:"ink",label:"Entry 21,050",lpos:"r"},
    {k:"zone",p:"a",i1:-.4,i2:13.5,y1:21032,y2:21068,c:"gray",label:"Normal noise: 1 ATR each way",lpos:"r",at:"noise"},
    {k:"line",p:"a",y:21023,i1:-.4,i2:13.5,st:"solid",c:"coral",label:"Stop 21,023",below:true,at:"x"},{k:"brace",p:"a",i:9.4,y1:21050,y2:21023,t:"1.5 × 18 = 27",side:"r",c:"coral",at:"x"}]},
  {lb:"Size from the stop",ti:"Size from the <em>stop</em>",pn:[{id:"a",label:"Risk US$200 on MNQ (US$2 a point)"}],
   cap:"Now size the trade. {per}27 points times US$2 a point is US$54 per MNQ contract. {n}US$200 divided by 54 is 3.7, so round down to 3 contracts. {act}That's US$162 of risk.",
   ob:[{k:"vrbox",p:"a",x:.06,y:.16,w:.88,h:.18,t:"27 points × US$2 = <em>US$54</em> per contract",c:"vio",at:"per"},
    {k:"vrbox",p:"a",x:.06,y:.4,w:.88,h:.18,t:"US$200 ÷ US$54 = 3.7 → <em>3 contracts</em>",c:"gold",at:"n"},
    {k:"vrbox",p:"a",x:.06,y:.64,w:.88,h:.18,t:"3 × US$54 = <em>US$162</em> at risk",c:"up",at:"act"}]},
  {lb:"A calmer day",ti:"A calmer day, the <em>same risk</em>",pn:[{id:"a",label:"Same US$200, two different days"}],
   cap:"On a calmer day, ATR is only 8. {st}The stop is 12 points, {per}which is US$24 per contract, {n}so you can trade 8 MNQ for US$192 of risk. {same}The dollar risk barely changes. Only the number of contracts does.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.14,w:.44,h:.56,tag:"Busy day · ATR 18",t:"27-point stop",s:"US$54 each · 3 MNQ · US$162",c:"coral"},
    {k:"vrbox",p:"a",x:.52,y:.14,w:.44,h:.56,tag:"Calm day · ATR 8",t:"12-point stop",s:"US$24 each · 8 MNQ · US$192",c:"up",at:"st"},
    {k:"vrbox",p:"a",x:.14,y:.77,w:.72,h:.13,t:"Same dollar risk, different size",c:"gold",solid:true,at:"same",ts:.85}]},
  {lb:"Mistakes",ti:"Three ATR <em>mistakes</em>",pn:[{id:"a",label:"Avoid these"}],
   cap:"Three mistakes to avoid. {m1}A high ATR doesn't mean price will go up. It has no direction. {m2}Don't use the same point stop every day. {m3}And don't size up just because the candles look exciting.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.29,h:.6,tag:"Mistake 1",t:"Reading direction",s:"ATR only measures size",c:"coral",at:"m1"},
    {k:"vrbox",p:"a",x:.355,y:.2,w:.29,h:.6,tag:"Mistake 2",t:"One stop size forever",s:"Volatility changes daily",c:"coral",at:"m2"},
    {k:"vrbox",p:"a",x:.67,y:.2,w:.29,h:.6,tag:"Mistake 3",t:"Sizing up on wild days",s:"Keep the dollar risk fixed",c:"coral",at:"m3"}]},
  vrEnd([["ATR measures how far price moves","Not which way"],["True range: the biggest of three","Counts gaps from the previous close"],["Stop = ATR × a multiplier","Often 1.5 to 3"],["Contracts = risk ÷ (stop × US$ per point)","Round down, keep the dollar risk fixed"]],
   "{t0}ATR measures how far price moves, not which way. {t1}The true range is the biggest of three distances, so it counts gaps. {t2}Set the stop a multiple of ATR away. {t3}Then size so the dollar risk stays the same, and round down.")
 ],quiz:[{q:"The previous close is 100. The next candle's high is 103 and its low is 101. What's the true range?",a:["2","3","1"],c:1,why:"The biggest of high − low (2), high − previous close (3) and low − previous close (1) is 3."},
  {q:"ATR is 18 points and you use 1.5 × ATR. How far away is the stop?",a:["18 points","27 points","12 points"],c:1,why:"1.5 × 18 = 27 points."},
  {q:"You risk US$200 on MNQ (US$2 a point) with a 27-point stop. How many contracts?",a:["3","4","7"],c:0,why:"27 × US$2 = US$54 per contract. US$200 ÷ 54 = 3.7, rounded down to 3 (US$162 of risk)."}]});}

/* 3.7 Drawdown maths and risk of ruin */
{const seq="WLWLLWLLLLLLWWLWLLWW",p1=[...Array(11)].map((_,i)=>100*.99**i),p5=[...Array(11)].map((_,i)=>100*.95**i);
 vrMake({id:"w-u-ruin",n:"3.7",t:"Drawdown maths and risk of ruin",d:"Why a 50% loss needs a 100% gain, why losing streaks are normal, and how your risk per trade decides whether a streak ends your account.",thumb:4,ch:[
  vrT("Drawdown maths and <em>risk of ruin</em>",[["Losses and gains aren't equal","A 50% loss needs a 100% gain"],["Losing streaks happen","Even with a good strategy"],["Risk per trade decides survival","Count the losses until you're out"]],
   "In this video: {t0}why losses and gains aren't equal, {t1}why losing streaks are normal, {t2}and how your risk per trade decides whether you survive one."),
  {lb:"The climb back",ti:"The climb <em>back</em>",pn:[{id:"a",label:"Loss, and the gain needed to recover"}],
   cap:"Losses and gains aren't equal. {l10}After losing 10%, you need 11% to get back. {l20}After 20%, you need 25%. {l50}And after losing half, you need to double what's left: a 100% gain.",
   ob:[...[["−10%",10,"+11%",11,"l10"],["−20%",20,"+25%",25,"l20"],["−50%",50,"+100%",100,"l50"]].flatMap(([a,av,b,bv,cue],j)=>[
     {k:"vrbar",p:"a",x:.08+j*.31,w:.1,y0:.82,y1:.82-av/100*.62,c:"coral",n:a,t:"Loss",at:cue},{k:"vrbar",p:"a",x:.2+j*.31,w:.1,y0:.82,y1:.82-bv/100*.62,c:"up",n:b,t:"Needed",at:cue}])]},
  {lb:"Why",ti:"Why half needs <em>double</em>",pn:[{id:"a",label:"A US$10,000 account"}],
   cap:"Here's why. {a}Start with US$10,000. {b}Lose half and you have US$5,000. {c}A 50% gain only gets you to US$7,500. {d}You need another US$5,000, which is 100% of what's left.",
   ob:[{k:"vrnum",p:"a",x:.2,y:.36,a:0,b:10000,pre:"US$",t:"Start",at:"a"},{k:"vrnum",p:"a",x:.5,y:.36,a:10000,b:5000,pre:"US$",t:"After −50%",c:"coral",at:"b"},
    {k:"vrnum",p:"a",x:.8,y:.36,a:5000,b:7500,pre:"US$",t:"After +50%",c:"gold",at:"c"},
    {k:"vrbox",p:"a",x:.12,y:.62,w:.76,h:.2,t:"Back to US$10,000 needs <em>+100%</em>",c:"up",at:"d"}]},
  {lb:"Streaks are normal",ti:"Losing streaks are <em>normal</em>",pn:[{id:"a",label:"20 trades at a 40% win rate"}],
   cap:"Even good strategies have losing streaks. {s}Here are 20 trades at a 40% win rate, with six losses in a row in the middle. {ten}Over enough trades, ten in a row will happen too.",
   ob:[...seq.split("").map((c,j)=>({k:"vrdot",p:"a",x:.05+j*.0473,y:.4,r:6,c:c==="W"?"up":"coral",at:"s"})),
    {k:"vrbox",p:"a",x:.05+6*.0473-.022,y:.3,w:.0473*5+.044,h:.2,c:"coral",dash:true,strong:true,at:"s"},
    {k:"vrtext",p:"a",x:.2,y:.53,w:.6,h:.08,t:"6 losses in a row",c:"coral",wt:700,align:"center",at:"s"},
    {k:"vrbox",p:"a",x:.18,y:.74,w:.64,h:.13,t:"8 wins, 12 losses · a streak is normal",c:"gray",at:"ten",ts:.85}]},
  {lb:"Risk per trade",ti:"Ten losses at <em>1% vs 5%</em>",pn:[{id:"a",slots:11,lo:54,hi:104,label:"Account value, % of start"}],
   cap:"Now take ten losses in a row. {r1}Risking 1% a trade, you're down about 10%. {r5}Risking 5%, you're down about 40%, and you'd need a 67% gain to recover. {edge}Same strategy, same edge. Only the size changed.",
   ob:[{k:"line",p:"a",y:100,i1:-.4,i2:10.5,st:"dot",c:"mute",label:"Start 100%",lpos:"l"},{...vrPath("a",p1,{c:"up",w:2.6}),at:"r1"},{...vrPath("a",p5,{c:"coral",w:2.6}),at:"r5"},
    {k:"lead",p:"a",from:[10,p1[10]],to:[8.2,84],t:"1% risk: −10%",c:"up",at:"r1"},{k:"lead",p:"a",from:[10,p5[10]],to:[7.8,64],t:"5% risk: −40%",c:"coral",at:"r5"},
    {k:"vrbox",p:"a",x:.06,y:.78,w:.42,h:.13,t:"Same edge, different size",c:"gold",at:"edge",ts:.85}]},
  {lb:"Prop firm maths",ti:"On a funded account, the line is <em>closer</em>",pn:[{id:"a",label:"US$50,000 account · US$2,000 drawdown"}],
   cap:"On a funded account, the line is much closer than zero. {acct}A US$50,000 account might allow only a US$2,000 drawdown. {r4}Risking US$400 a trade, five losses in a row ends it. {r2}Risking US$200, you get ten.",
   ob:[{k:"vrbox",p:"a",x:.06,y:.14,w:.88,h:.14,t:"Drawdown limit: US$2,000",c:"gold",solid:true,at:"acct",ts:.9},
    ...[0,1,2,3,4].map(j=>({k:"vrbox",p:"a",x:.06+j*.176,y:.38,w:.166,h:.16,t:"US$400",c:"coral",at:"r4",ts:.8})),{k:"vrtext",p:"a",x:.06,y:.55,w:.88,h:.07,t:"5 losses and it's over",c:"coral",size:.85,wt:700,at:"r4"},
    ...[...Array(10)].map((_,j)=>({k:"vrbox",p:"a",x:.06+j*.088,y:.66,w:.08,h:.16,t:"200",c:"up",at:"r2",ts:.72})),{k:"vrtext",p:"a",x:.06,y:.83,w:.88,h:.07,t:"10 losses before it's over",c:"up",size:.85,wt:700,at:"r2"}]},
  {lb:"Three rules",ti:"Three rules that keep you <em>alive</em>",pn:[{id:"a",label:"Put these in your plan"}],
   cap:"{s1}Size so that ten losses in a row still leaves you trading. {s2}On funded accounts, count how many losses until you breach. {s3}And after a 5% drawdown, halve your size until you recover.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.29,h:.6,tag:"Rule 1",t:"Survive ten losses",s:"Size for the streak",c:"up",at:"s1"},
    {k:"vrbox",p:"a",x:.355,y:.2,w:.29,h:.6,tag:"Rule 2",t:"Count to breach",s:"Limit ÷ risk per trade",c:"gold",at:"s2"},
    {k:"vrbox",p:"a",x:.67,y:.2,w:.29,h:.6,tag:"Rule 3",t:"Halve size at −5%",s:"Rebuild after recovering",c:"vio",at:"s3"}]},
  vrEnd([["Losses need bigger gains to recover","−50% needs +100%"],["Losing streaks are normal","Plan for ten in a row"],["Risk per trade decides survival","1% vs 5%: −10% vs −40% after ten losses"],["On funded accounts, count to breach","US$2,000 ÷ US$200 = 10 losses"]],
   "{t0}Losses need bigger gains to recover. {t1}Losing streaks are normal, so plan for ten in a row. {t2}Your risk per trade decides whether you survive one. {t3}And on a funded account, count the losses until you breach.")
 ],quiz:[{q:"After a 20% loss, what gain gets you back to even?",a:["20%","25%","40%"],c:1,why:"You have 80% left, and 80 × 1.25 = 100."},
  {q:"You risk 5% per trade and lose ten in a row. Roughly how far down are you?",a:["10%","40%","50%"],c:1,why:"0.95 multiplied by itself ten times is about 0.60, so you're down about 40%."},
  {q:"Your drawdown limit is US$2,000 and you risk US$400 per trade. How many losses in a row breach it?",a:["4","5","10"],c:1,why:"5 × US$400 = US$2,000."}]});}

/* 5.9 Classic chart patterns and confirmation */
{const pole=vrOHLC([101.6,103.2,104.8,106.4,108],100,.3),flag=vrOHLC([107.6,107.8,107.2,107.4,106.8],108,.22),brk=vrOHLC([109.6],106.8,.3);
 const HS=[[0,100],[2,106],[3.2,103],[5,110],[6.8,103.2],[8.5,106.4],[9.6,103],[11,100.6]];
 vrMake({id:"w-u-patterns",n:"5.9",t:"Classic chart patterns and confirmation",d:"Head and shoulders, double tops, flags and triangles, and why a pattern only counts once a candle closes beyond its neckline or boundary.",thumb:3,ch:[
  vrT("Chart patterns and <em>confirmation</em>",[["Patterns are structure with names","Tops, bottoms, flags and triangles"],["Confirmation is the close","Beyond the neckline or boundary"],["Many never confirm","So don't trade the shape early"]],
   "In this video: {t0}the classic chart patterns, {t1}why the candle close is what confirms them, {t2}and why trading the shape early is close to a coin toss."),
  {lb:"Head and shoulders",ti:"Head and <em>shoulders</em>",pn:[{id:"a",slots:12,lo:97.5,hi:112.5,label:"A top pattern · made-up prices"}],
   cap:"A head and shoulders top is {ls}a high, {hd}a higher high, {rs}then a lower high. {nk}The neckline runs under the two dips between them.",
   ob:[{k:"path",p:"a",pts:HS,c:"ink2",w:2.4},{k:"text",p:"a",i:2,y:107.4,t:"Left shoulder",c:"vio",pill:true,at:"ls"},{k:"text",p:"a",i:5,y:111.4,t:"Head",c:"vio",pill:true,at:"hd"},
    {k:"text",p:"a",i:8.5,y:107.8,t:"Right shoulder",c:"vio",pill:true,at:"rs"},{k:"line",p:"a",y:103,i1:2.4,i2:11.5,st:"key",label:"Neckline",lpos:"r",below:true,at:"nk"}]},
  {lb:"Confirmation",ti:"Confirmed only on the <em>close</em>",row:true,pn:[{id:"a",slots:4,lo:97.6,hi:103.4,label:"Wick through"},{id:"b",slots:4,lo:97.6,hi:103.4,label:"Close below"}],
   cap:"It only counts once price {cl}closes below the neckline. {wick}A wick through it isn't enough. Until that close, the uptrend is still intact.",
   ob:[{k:"line",p:"a",y:100,i1:-.4,i2:3.5,st:"key",label:"Neckline",lpos:"l"},{k:"line",p:"b",y:100,i1:-.4,i2:3.5,st:"key",label:"Neckline",lpos:"l"},
    ...vrK("a",[[101.6,102.2,100.8,101],[101,101.4,98.8,100.6]],0,{i0:1}),...vrK("b",[[101.6,102.2,100.8,101],[101,101.2,98.6,99]],0,{i0:1,id:"q"}),
    {k:"text",p:"b",i:2,y:102.9,t:"Confirmed",c:"coral",pill:true,at:"cl"},{k:"text",p:"a",i:2,y:102.9,t:"Not confirmed",c:"mute",pill:true,at:"wick"}]},
  {lb:"Double top",ti:"The double <em>top</em>",pn:[{id:"a",slots:12,lo:20950,hi:21600,label:"NQ · daily · made-up prices"}],
   cap:"A double top is {tops}two highs at about the same price. Here NQ tops near 21,500 twice, {low}with a low of 21,200 between them. {conf}It only becomes a short idea after a candle closes below 21,200.",
   ob:[{k:"path",p:"a",pts:[[0,21000],[3,21500],[5.2,21200],[8,21490],[10,21260],[11,21150]],c:"ink2",w:2.4},
    {k:"line",p:"a",y:21500,i1:2,i2:11.5,st:"eq",label:"Two highs near 21,500",lpos:"r",at:"tops"},{k:"mark",p:"a",i:3,y:21500,c:"vio",at:"tops"},{k:"mark",p:"a",i:8,y:21490,c:"vio",at:"tops"},
    {k:"line",p:"a",y:21200,i1:4,i2:11.5,st:"key",label:"Low 21,200",lpos:"l",below:true,at:"low"},{k:"mark",p:"a",i:11,y:21150,label:"Close below",pos:"l",c:"coral",at:"conf"}]},
  {lb:"Flags",ti:"The <em>flag</em>",pn:[{id:"a",slots:12,lo:99,hi:110.8,label:"A pause after a strong move"}],
   cap:"A flag is a short, tight pause {pole}after a strong move. {flag}Price drifts sideways or slightly against the move, {brk}then usually breaks out in the same direction.",
   ob:[...vrK("a",pole,"pole"),...vrK("a",flag,"flag",{i0:5,id:"f"}),...vrK("a",brk,"brk",{i0:10,id:"b"}),
    {k:"path",p:"a",pts:[[4.6,108.5],[9.4,107.9]],c:"blue",w:1.6,dash:true,at:"flag"},{k:"path",p:"a",pts:[[4.6,106.9],[9.4,106.3]],c:"blue",w:1.6,dash:true,at:"flag"},
    {k:"text",p:"a",i:2,y:109.6,t:"The pole",c:"up",pill:true,at:"pole"},{k:"text",p:"a",i:7,y:110,t:"The flag",c:"blue",pill:true,at:"flag"},{k:"lead",p:"a",from:[10,109.8],to:[10.2,101.5],t:"Breakout",c:"up",at:"brk"}]},
  {lb:"Triangles",ti:"The <em>triangle</em>",pn:[{id:"a",slots:12,lo:98.5,hi:110,label:"Swings squeezing together"}],
   cap:"In a triangle, {sq}the swings get smaller and squeeze together. {out}Don't guess which way it breaks. Trade the close outside it.",
   ob:[{k:"path",p:"a",pts:[[0,100],[1.5,108],[3,101.5],[4.5,107],[6,102.6],[7.5,106],[8.6,103.6],[9.6,105.2]],c:"ink2",w:2.4},
    {k:"path",p:"a",pts:[[1.5,108],[10,105.4]],c:"vio",w:1.6,dash:true,at:"sq"},{k:"path",p:"a",pts:[[0,100],[10,104.6]],c:"vio",w:1.6,dash:true,at:"sq"},
    {k:"path",p:"a",pts:[[9.6,105.2],[11,108.6]],c:"up",w:2.6,at:"out"},{k:"mark",p:"a",i:10.4,y:106.4,label:"Close outside",pos:"l",c:"up",at:"out"}]},
  {lb:"Most never confirm",ti:"Most tops <em>never confirm</em>",pn:[{id:"a",label:"Tops in bull markets (Bulkowski)"}],
   cap:"Thomas Bulkowski studied thousands of stock charts. {third}In bull markets, only about a third of tops ever confirmed. {coin}So trading the shape before the close is close to a coin toss.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.29,h:.5,t:"Confirmed",s:"About 1 in 3",c:"up",solid:true,at:"third"},{k:"vrbox",p:"a",x:.355,y:.2,w:.29,h:.5,t:"Never confirmed",c:"gray",at:"third"},
    {k:"vrbox",p:"a",x:.67,y:.2,w:.29,h:.5,t:"Never confirmed",c:"gray",at:"third"},{k:"vrbox",p:"a",x:.2,y:.78,w:.6,h:.12,t:"Wait for the close",c:"gold",solid:true,at:"coin",ts:.85}]},
  {lb:"Retest and stop",ti:"The retest and the <em>stop</em>",pn:[{id:"a",slots:15,lo:96.5,hi:112.5,label:"After the break · made-up prices"}],
   cap:"After the break, {rt}price often comes back to retest the neckline from below. That's often a better entry. {stp}The stop goes above the right shoulder, the last swing inside the pattern.",
   ob:[{k:"path",p:"a",pts:HS,c:"ink2",w:2.4},{k:"line",p:"a",y:103,i1:2.4,i2:14.5,st:"key",label:"Neckline",lpos:"l",below:true},
    {k:"path",p:"a",pts:[[11,100.6],[12.2,102.8],[13.8,97.6]],c:"ink2",w:2.4,at:"rt"},{k:"mark",p:"a",i:12.2,y:102.8,label:"Retest",pos:"t",c:"vio",at:"rt"},
    {k:"line",p:"a",y:107,i1:7.6,i2:14.5,st:"solid",c:"coral",label:"Stop above right shoulder",lpos:"r",at:"stp"}]},
  vrEnd([["Patterns are structure with names","Head and shoulders, double tops, flags, triangles"],["Confirmation is a candle close","Beyond the neckline or boundary, not a wick"],["About a third of tops confirm","Trading the shape early is a coin toss"],["Stop beyond the last swing inside","Retests often give a better entry"]],
   "{t0}Chart patterns are just structure with names. {t1}They're confirmed by a candle close beyond the neckline, not a wick. {t2}Many never confirm, so don't trade the shape early. {t3}Put the stop beyond the last swing inside the pattern.")
 ],quiz:[{q:"NQ has two highs near 21,500 with a low of 21,200 between them. When is the double top confirmed?",a:["When the second high forms","When a candle closes below 21,200","When a wick touches 21,200"],c:1,why:"Confirmation is a close beyond the pattern's boundary, here the 21,200 low."},
  {q:"Where does the stop go on a confirmed head and shoulders top?",a:["Just below the neckline","Above the right shoulder","At the head's high"],c:1,why:"The right shoulder is the last swing inside the pattern; price back above it means the idea is wrong."},
  {q:"In Bulkowski's bull-market data, about how many tops confirmed?",a:["Almost all","About a third","None"],c:1,why:"Only around a third confirmed, which is why you wait for the close."}]});}

/* 9.2 RSI divergence */
{const G=[2640,2632,2644,2636,2630,2638,2632,2646,2662,2680,2690,2680,2670,2678,2686,2680,2690,2684,2694,2700,2690,2678,2668,2660];
 const GR=G.map((c,i)=>{const o=i?G[i-1]:c-4;return [o,Math.max(o,c)+2,Math.min(o,c)-2,c];}),RG=vrRSI(GR,6);
 const MR=GR.map(([o,h,l,c])=>[5320-o,5320-l,5320-h,5320-c]),RM=vrRSI(MR,6),r=v=>Math.round(v);
 const rsiPn=(lab)=>({id:"b",h:.34,slots:24,lo:5,hi:112,label:lab||"RSI"}),lvls=p=>[{k:"line",p,y:70,i1:-.4,i2:23.5,st:"dot",c:"mute"},{k:"line",p,y:30,i1:-.4,i2:23.5,st:"dot",c:"mute"}];
 vrMake({id:"w-u-diverge",n:"9.2",t:"RSI divergence",d:"When price makes a new high but RSI doesn't, momentum is fading. Bearish, bullish and hidden divergence, and how a structure break turns it into a setup.",thumb:4,ch:[
  vrT("RSI <em>divergence</em>",[["What divergence is","Price and RSI disagree"],["Bearish, bullish and hidden","Which swing to compare"],["Turning it into a setup","Wait for structure to confirm"]],
   "In this video: {t0}what divergence is, {t1}the bearish, bullish and hidden kinds, {t2}and how to turn it into a setup instead of a guess."),
  {lb:"Bearish divergence",ti:"Bearish <em>divergence</em>",pn:[{id:"a",h:.62,slots:24,lo:2622,hi:2712,label:"Gold · 1 hour · made-up prices"},rsiPn()],
   cap:"Divergence is when price and RSI disagree. {hh}Here gold makes a higher high, {lh}but RSI makes a lower high, {nums}"+r(RG[19])+" against "+r(RG[10])+". {weak}The second push up has less force behind it. That's bearish divergence.",
   ob:[...vrK("a",GR.slice(0,20),0),vrPath("b",RG.slice(0,20),{c:"vio"}),...lvls("b"),
    {k:"path",p:"a",pts:[[10,2692],[19,2702]],c:"up",w:2.2,at:"hh"},{k:"text",p:"a",i:14.5,y:2708,t:"Higher high",c:"up",pill:true,at:"hh"},
    {k:"path",p:"b",pts:[[10,RG[10]],[19,RG[19]]],c:"coral",w:2.2,at:"lh"},{k:"text",p:"b",i:10,y:RG[10]+14,t:String(r(RG[10])),c:"vio",at:"nums"},{k:"text",p:"b",i:19,y:RG[19]+14,t:String(r(RG[19])),c:"coral",at:"nums"},
    {k:"text",p:"b",i:14.5,y:95,t:"Lower high",c:"coral",pill:true,at:"lh"}]},
  {lb:"Bullish divergence",ti:"Bullish <em>divergence</em>",pn:[{id:"a",h:.62,slots:24,lo:2608,hi:2698,label:"Gold · 1 hour · made-up prices"},rsiPn()],
   cap:"The mirror is bullish divergence. {ll}Price makes a lower low, {hl}but RSI makes a higher low, "+r(RM[19])+" against "+r(RM[10])+". {tired}Sellers are running out of steam.",
   ob:[...vrK("a",MR.slice(0,20),0),vrPath("b",RM.slice(0,20),{c:"vio"}),...lvls("b"),
    {k:"path",p:"a",pts:[[10,MR[10][2]],[19,MR[19][2]]],c:"coral",w:2.2,at:"ll"},{k:"text",p:"a",i:14.5,y:2612,t:"Lower low",c:"coral",pill:true,at:"ll"},
    {k:"path",p:"b",pts:[[10,RM[10]],[19,RM[19]]],c:"up",w:2.2,at:"hl"},{k:"text",p:"b",i:14.5,y:12,t:"Higher low",c:"up",pill:true,at:"hl"},
    {k:"text",p:"a",i:4,y:2610,t:"Compare lows with lows",c:"mute",at:"tired"}]},
  {lb:"A warning, not a signal",ti:"A warning, not a <em>signal</em>",pn:[{id:"a",h:.62,slots:12,lo:98,hi:113,label:"A strong uptrend"},{id:"b",h:.34,slots:12,lo:30,hi:98,label:"RSI"}],
   cap:"Divergence can last a long time in a strong trend. {again}Here RSI makes lower highs again and again, {up}and price keeps climbing. {warn}It tells you momentum is fading, not that price will turn now.",
   ob:[{k:"path",p:"a",pts:[[0,100],[2,104],[3,102.5],[5,107],[6,105.5],[8,109],[9,107.5],[11,111.5]],c:"ink2",w:2.4},{k:"path",p:"b",pts:[[0,50],[2,80],[3,62],[5,74],[6,60],[8,68],[9,56],[11,63]],c:"vio",w:2},
    {k:"path",p:"b",pts:[[2,80],[5,74],[8,68]],c:"coral",w:2,dash:true,at:"again"},{k:"path",p:"a",pts:[[2,104],[5,107],[8,109],[11,111.5]],c:"up",w:2,dash:true,at:"up"},
    {k:"vrbox",p:"a",x:.05,y:.16,w:.42,h:.2,t:"Momentum fading",s:"Not a sell signal",c:"gold",at:"warn"}]},
  {lb:"Make it a setup",ti:"Divergence plus a <em>structure break</em>",pn:[{id:"a",h:.62,slots:24,lo:2622,hi:2712,label:"Gold · 1 hour · made-up prices"},rsiPn()],
   cap:"Gold closes at a new high of 2,700, with RSI at "+r(RG[19])+", below the earlier "+r(RG[10])+". {wait}Don't short yet. {hl}Mark the last higher low, at 2,682. {brk}When a candle closes below it, the divergence plus the structure break becomes a short idea.",
   ob:[...vrK("a",GR.slice(0,20),0),...vrK("a",GR.slice(20,22),"brk",{i0:20,id:"z"}),vrPath("b",RG.slice(0,20),{c:"vio"}),{...vrPath("b",RG.slice(19,22),{i0:19,c:"vio"}),at:"brk"},...lvls("b"),
    {k:"path",p:"b",pts:[[10,RG[10]],[19,RG[19]]],c:"coral",w:2.2},{k:"text",p:"a",i:12,y:2632,t:"Wait",c:"gold",pill:true,at:"wait"},
    {k:"line",p:"a",y:2682,i1:12.6,i2:23.5,st:"key",label:"Last higher low 2,682",lpos:"l",below:true,at:"hl"},{k:"mark",p:"a",i:21,y:2678,label:"Close below",pos:"b",c:"coral",at:"brk"}]},
  {lb:"Hidden divergence",ti:"<em>Hidden</em> divergence",pn:[{id:"a",h:.62,slots:10,lo:99,hi:114,label:"An uptrend"},{id:"b",h:.34,slots:10,lo:20,hi:85,label:"RSI"}],
   cap:"Hidden divergence points the other way. {hl}In an uptrend, price makes a higher low {ll}while RSI makes a lower low. {cont}That's read as the trend likely carrying on.",
   ob:[{k:"path",p:"a",pts:[[0,100],[2,106],[3.5,102],[5.5,109],[7,104],[9,112]],c:"ink2",w:2.4},{k:"path",p:"b",pts:[[0,45],[2,70],[3.5,38],[5.5,66],[7,32],[9,64]],c:"vio",w:2},
    {k:"path",p:"a",pts:[[3.5,102],[7,104]],c:"up",w:2.2,at:"hl"},{k:"text",p:"a",i:5.3,y:101,t:"Higher low",c:"up",pill:true,at:"hl"},
    {k:"path",p:"b",pts:[[3.5,38],[7,32]],c:"coral",w:2.2,at:"ll"},{k:"text",p:"b",i:5.3,y:27,t:"Lower low",c:"coral",pill:true,at:"ll"},
    {k:"vrbox",p:"a",x:.04,y:.14,w:.42,h:.18,t:"Trend likely continues",c:"up",at:"cont",ts:.85}]},
  vrEnd([["Divergence: price and RSI disagree","Higher high with a lower RSI high is bearish"],["Compare like with like","Highs with highs, lows with lows"],["It's a warning, not a signal","It can last for a long time in a trend"],["Divergence plus a structure break","That's when it becomes a setup"]],
   "{t0}Divergence is price and RSI disagreeing. {t1}Compare highs with highs and lows with lows. {t2}It's a warning that momentum is fading, not a signal. {t3}Divergence plus a structure break is what turns it into a setup.")
 ],quiz:[{q:"Price makes a higher high but RSI makes a lower high. What is that?",a:["Bullish divergence","Bearish divergence","Hidden bullish divergence"],c:1,why:"Weaker momentum on a higher price high is bearish divergence."},
  {q:"You see bearish divergence on gold. What do you do first?",a:["Short straight away","Mark the last higher low and wait for a close below it","Buy more"],c:1,why:"Divergence alone is a warning; a structure break confirms it."},
  {q:"In an uptrend, price makes a higher low while RSI makes a lower low. That's read as…",a:["The trend likely continuing","An instant reversal","Meaningless"],c:0,why:"That's hidden bullish divergence, a sign of continuation."}]});}

/* shared little builders */
const vrB3=(cue,items,c)=>items.map(([tag,t,s,cc],j)=>({k:"vrbox",p:"a",x:.04+j*.315,y:.2,w:.29,h:.6,tag,t,s,c:cc||c||"vio",at:Array.isArray(cue)?cue[j]:cue}));
const vrStack=(items)=>items.map(([t,c,at,o],j)=>({k:"vrbox",p:"a",x:.06,y:.14+j*(.78/items.length),w:.88,h:.78/items.length-.04,t,c,at,ts:.9,...(o||{})}));

/* 8.4 Order types, brackets and slippage */
vrMake({id:"w-u-orders",n:"8.4",t:"Order types, brackets and slippage",d:"Market, limit and stop orders, why a stop can fill worse than planned, and how a bracket with one-cancels-other protects every trade.",thumb:2,ch:[
  vrT("Order types and <em>brackets</em>",[["Market, limit and stop orders","What each one guarantees"],["Slippage","Why a stop can fill worse than planned"],["Brackets","A stop and a target on every trade"]],
   "In this video: {t0}the three main order types, {t1}what slippage is, {t2}and how a bracket order puts a stop on every trade."),
  {lb:"Three order types",ti:"Three order <em>types</em>",pn:[{id:"a",label:"What each one guarantees"}],
   cap:"{mk}A market order seeks a fill now, at the best prices available. The price isn't guaranteed, and a large order can fill in parts. {lm}A limit order fills only at your price or better. The price is guaranteed, the fill isn't. {st}A stop order waits until your price trades, then becomes a market order.",
   ob:vrB3(["mk","lm","st"],[["Market","Fills now","Price not guaranteed","up"],["Limit","Your price or better","May never fill","blue"],["Stop","Triggers at your price","Then fills at market","coral"]])},
  {lb:"Slippage",ti:"What is <em>slippage</em>?",pn:[{id:"a",slots:8,lo:2634,hi:2652,label:"Gold (MGC) · CPI release · made-up prices"}],
   cap:"Slippage is the gap between the price you expected and the price you got. {st}You're long micro gold with a stop at 2,640. {cpi}Hot inflation data comes out and gold drops through your level in one second. {fill}The stop fills at 2,638.50. That's 1.5 points, or US$15 per contract, worse than planned.",
   ob:[...vrK("a",[[2646,2648,2644,2647],[2647,2649,2645,2646],[2646,2648,2644.5,2645.5]],0),...vrK("a",[[2645.5,2646,2636.5,2637.5]],"cpi",{i0:3,id:"x"}),
    {k:"line",p:"a",y:2640,i1:-.4,i2:7.5,st:"solid",c:"coral",label:"Stop 2,640",lpos:"r",at:"st"},{k:"text",p:"a",i:3,y:2650,t:"CPI release",c:"coral",pill:true,at:"cpi"},
    {k:"line",p:"a",y:2638.5,i1:2.6,i2:7.5,st:"dash",c:"ink",label:"Filled 2,638.50",lpos:"r",below:true,at:"fill"},{k:"brace",p:"a",i:5.2,y1:2640,y2:2638.5,t:"US$15",side:"r",c:"coral",at:"fill"}]},
  {lb:"When it's worst",ti:"When slippage is <em>worst</em>",pn:[{id:"a",label:"Fast, thin markets"}],
   cap:"Slippage is worst {n}around big news like CPI, jobs data and Fed decisions, {t}in thin hours, {g}and after gaps when the market reopens. {lim}A limit order can't slip past your price, but in a fast move it may never fill.",
   ob:[...vrB3(["n","t","g"],[["News","CPI, jobs, Fed","Prices jump","coral"],["Thin hours","Few traders","Wide gaps","gold"],["Gaps","After a reopen","Skips your level","vio"]]).map(o=>({...o,h:.48})),
    {k:"vrbox",p:"a",x:.14,y:.76,w:.72,h:.13,t:"A limit can't slip, but may not fill",c:"blue",at:"lim",ts:.85}]},
  {lb:"The bracket",ti:"The <em>bracket</em> order",pn:[{id:"a",slots:10,lo:21020,hi:21110,label:"NQ · made-up prices"}],
   cap:"A bracket is an entry with a stop and a target attached. {en}You buy at 21,050. {sl}The stop at 21,030 {tp}and the target at 21,090 go in at the same moment. {oco}They're linked: when one fills, the other is cancelled. That's called one-cancels-other, or OCO.",
   ob:[...vrK("a",[[21040,21052,21036,21048],[21048,21056,21044,21050]],0),{k:"line",p:"a",y:21050,i1:1.6,i2:9.5,st:"solid",c:"ink",label:"Buy 21,050",at:"en"},
    {k:"line",p:"a",y:21030,i1:1.6,i2:9.5,st:"solid",c:"coral",label:"Stop 21,030",below:true,at:"sl"},{k:"line",p:"a",y:21090,i1:1.6,i2:9.5,st:"solid",c:"up",label:"Target 21,090",at:"tp"},
    {k:"zone",p:"a",i1:1.6,i2:9.5,y1:21050,y2:21090,c:"up",at:"tp"},{k:"zone",p:"a",i1:1.6,i2:9.5,y1:21030,y2:21050,c:"down",at:"sl"},
    {k:"vrbox",p:"a",x:.06,y:.14,w:.4,h:.14,t:"One cancels the other",c:"vio",solid:true,at:"oco",ts:.85}]},
  {lb:"Rules",ti:"Rules for your <em>orders</em>",pn:[{id:"a",label:"Put these in your plan"}],
   cap:"{r1}Always enter with a bracket, so the stop exists the moment you're in. {r2}Allow a few ticks of slippage in your risk maths, more around news. {r3}And never move a stop further away because price is getting close.",
   ob:vrB3(["r1","r2","r3"],[["Rule 1","Bracket every trade","Stop in from the start","up"],["Rule 2","Allow for slippage","A few ticks, more at news","gold"],["Rule 3","Never widen a stop","Accept the planned loss","coral"]])},
  vrEnd([["Market: fills fast, price not guaranteed","Limit: price guaranteed, fill not"],["A stop becomes a market order","So it can slip (a stop-limit may not fill)"],["Slippage is worst at news and gaps","Allow for it in your risk"],["Use a bracket on every trade","OCO: one exit cancels the other"]],
   "{t0}Market orders seek a fill now, limit orders fill at your price or better. {t1}A stop becomes a market order, so it can slip. {t2}Slippage is worst at news and gaps. {t3}Enter with a bracket every time.")
 ],quiz:[{q:"Which order can fill worse than your price?",a:["A limit order","A stop order","Neither"],c:1,why:"Once triggered, a plain stop becomes a market order and fills at the next available prices, so it can slip. A stop-limit becomes a limit order instead, which may not fill at all."},
  {q:"Your MGC stop is at 2,640 and fills at 2,638.50. MGC is US$10 per dollar. What's the slippage?",a:["US$1.50","US$15","US$150"],c:1,why:"1.5 × US$10 = US$15 per contract."},
  {q:"What does OCO mean in a bracket?",a:["One cancels the other","Open, close, open","Only close once"],c:0,why:"When the stop or target fills, the other order is cancelled automatically."}]});

/* 8.5 Futures expiry and the roll */
{const mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],mx=i=>.04+.92*(i+.5)/12;
 vrMake({id:"w-u-roll",n:"8.5",t:"Futures expiry and the quarterly roll",d:"Why NQ and ES switch contracts four times a year, when they expire, how to follow the volume to the next contract, and why continuous charts show fake gaps.",thumb:2,ch:[
  vrT("Expiry and the <em>quarterly roll</em>",[["Futures have an end date","NQ and ES expire four times a year"],["The roll","Move to the next contract with the volume"],["Charts and prop rules","Redraw levels, check your firm"]],
   "In this video: {t0}why futures have an end date, {t1}what the roll is and when to do it, {t2}and what it means for your charts and your prop account."),
  {lb:"Four expiries a year",ti:"Four expiries a <em>year</em>",pn:[{id:"a",label:"Equity index futures: NQ, MNQ, ES, MES"}],
   cap:"A futures contract has an end date. {q}NQ and ES expire in March, June, September and December, {fri}on the third Friday of the month. {cash}They settle in cash, so if you don't close or roll, the position closes at a price you didn't choose.",
   ob:[...mo.map((t,i)=>({k:"vrbox",p:"a",x:mx(i)-.035,y:.24,w:.07,h:.16,t,c:[2,5,8,11].includes(i)?"vio":"gray",solid:[2,5,8,11].includes(i),ts:.72,at:[2,5,8,11].includes(i)?"q":undefined})),
    {k:"vrbox",p:"a",x:.2,y:.5,w:.6,h:.13,t:"Third Friday of the month",c:"gold",at:"fri",ts:.85},{k:"vrbox",p:"a",x:.14,y:.72,w:.72,h:.13,t:"Settles in cash at expiry",c:"coral",at:"cash",ts:.85}]},
  {lb:"Contract codes",ti:"Each contract has a <em>code</em>",pn:[{id:"a",label:"Month letters"}],
   cap:"Each contract has a month letter. {h}H is March, {m}M is June, {u}U is September {z}and Z is December. So NQZ is the December Nasdaq contract.",
   ob:[["H","March","h"],["M","June","m"],["U","September","u"],["Z","December","z"]].map(([a,b,c],j)=>({k:"vrbox",p:"a",x:.04+j*.24,y:.25,w:.2,h:.45,tag:b,t:a,c:"vio",at:c,ts:2.2}))},
  {lb:"The roll",ti:"Follow the <em>volume</em>",pn:[{id:"a",slots:12,lo:0,hi:110,label:"Daily volume, two contracts · made-up"}],
   cap:"About a week before expiry, traders move to the next contract. That's the roll. {old}Volume in the old contract falls away {new}while the new one takes over. {x}Once the new contract trades more, switch your chart and your orders to it.",
   ob:[{...vrPath("a",[100,98,97,96,92,80,55,30,15,8,5,3],{c:"mute",w:2.6}),at:"old"},{...vrPath("a",[3,4,5,6,10,24,50,76,90,96,98,100],{c:"vio",w:2.6}),at:"new"},
    {k:"text",p:"a",i:1.5,y:90,t:"Old: NQU",c:"mute",pill:true,at:"old"},{k:"text",p:"a",i:10,y:88,t:"New: NQZ",c:"vio",pill:true,at:"new"},
    {k:"mark",p:"a",i:6,y:52,label:"Switch here",pos:"t",c:"gold",at:"x"}]},
  {lb:"Fake gaps",ti:"Fake gaps on <em>continuous</em> charts",pn:[{id:"a",slots:12,lo:20900,hi:21140,label:"Continuous NQ chart · made-up prices"}],
   cap:"The two contracts trade at slightly different prices. {jump}So a continuous chart that stitches them together can show a sudden jump on roll day. {fake}It isn't a real move. {redraw}After the roll, redraw your levels on the new contract.",
   ob:[{k:"path",p:"a",pts:[[0,20960],[2,20980],[4,20950],[5.6,20975]],c:"ink2",w:2.4},{k:"path",p:"a",pts:[[6,21060],[8,21080],[10,21050],[11,21070]],c:"ink2",w:2.4,at:"jump"},
    {k:"vrline",p:"a",x1:.47,y1:.6,x2:.5,y2:.3,c:"coral",dash:true,at:"jump"},{k:"text",p:"a",i:5.8,y:21120,t:"Not a real move",c:"coral",pill:true,at:"fake"},
    {k:"vrbox",p:"a",x:.55,y:.72,w:.4,h:.14,t:"Redraw levels",c:"vio",at:"redraw",ts:.85}]},
  {lb:"Gold and prop rules",ti:"Gold and your <em>prop firm</em>",pn:[{id:"a",label:"Two things to check"}],
   cap:"{gc}Gold has its own cycle, with active months in February, April, June, August, October and December. Most traders roll before first notice day near the end of the previous month. {pf}And many prop firms make you leave an expiring contract before a set day. Read your firm's rule.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.2,w:.44,h:.6,tag:"Gold (GC, MGC)",t:"Feb, Apr, Jun, Aug, Oct, Dec",s:"Roll before first notice day",c:"gold",at:"gc"},
    {k:"vrbox",p:"a",x:.52,y:.2,w:.44,h:.6,tag:"Prop firms",t:"Out before a set day",s:"Check your firm's rules page",c:"coral",at:"pf"}]},
  vrEnd([["NQ and ES expire four times a year","Third Friday of Mar, Jun, Sep, Dec"],["Roll about a week before","Follow the volume to the next contract"],["Continuous charts show fake gaps","Redraw levels after the roll"],["Gold rolls before first notice day","And check your prop firm's rule"]],
   "{t0}NQ and ES expire on the third Friday of March, June, September and December. {t1}Roll about a week before, following the volume. {t2}Continuous charts show fake gaps, so redraw your levels. {t3}Gold has its own cycle, and your prop firm has its own rule.")
 ],quiz:[{q:"When do NQ and ES expire?",a:["The first Monday of every month","The third Friday of March, June, September and December","Every Friday"],c:1,why:"Equity index futures follow a quarterly cycle and expire on the third Friday."},
  {q:"What does the Z in NQZ mean?",a:["December","Zero fees","A micro contract"],c:0,why:"H is March, M June, U September and Z December."},
  {q:"A continuous chart jumps 85 points on roll day. That's most likely…",a:["A crash","Two contracts stitched together at different prices","A news event"],c:1,why:"Unless the chart is back-adjusted, joining two contracts creates a fake gap."}]});}

/* 8.7 Trade management */
{const MR=[[21050,21058,21046,21056],[21056,21066,21052,21064],[21064,21072,21058,21070],[21070,21074,21062,21065],[21065,21078,21063,21076],[21076,21088,21073,21085],[21085,21088,21084,21086],[21086,21091,21085,21089],[21089,21092,21080,21082]];
 vrMake({id:"w-u-manage",n:"8.7",t:"Trade management: breakeven, partials and trailing",d:"What to do once you're in: breakeven stops, taking partials and trailing behind structure, with a worked example in R.",thumb:5,ch:[
  vrT("Managing the trade <em>after</em> entry",[["Four choices","Leave it, move the stop, take some off, or close"],["Breakeven, partials, trailing","What each one costs and gives you"],["Pick rules in advance","Then test them in your journal"]],
   "In this video: {t0}the four choices you have once you're in a trade, {t1}how breakeven, partials and trailing work, {t2}and why you decide the rules before you enter."),
  {lb:"Four choices",ti:"Only four <em>choices</em>",pn:[{id:"a",label:"Once you're in a trade"}],
   cap:"Once you're in a trade, there are only four choices. {a}Leave it alone, {b}move the stop, {c}take part of it off, {d}or close it. Each one changes your results, so decide in advance.",
   ob:["Leave it","Move the stop","Take some off","Close it"].map((t,j)=>({k:"vrbox",p:"a",x:.04+j*.24,y:.3,w:.2,h:.36,t,c:["gray","vio","gold","coral"][j],at:"abcd"[j]}))},
  {lb:"Breakeven",ti:"The <em>breakeven</em> stop",pn:[{id:"a",slots:10,lo:21020,hi:21075,label:"NQ · 5 minute · made-up prices"}],
   cap:"A breakeven stop means moving the stop up to your entry once price moves your way. {be}You avoid some losses. {cost}But more trades get stopped out for zero just before they work. {when}Only move it after a new swing forms, not after a set number of ticks.",
   ob:[...vrK("a",[[21050,21058,21046,21056],[21056,21066,21052,21064],[21064,21066,21048,21051],[21051,21070,21049,21068]],0),{k:"line",p:"a",y:21050,i1:-.4,i2:9.5,st:"solid",c:"ink",label:"Entry 21,050",lpos:"r"},
    {k:"line",p:"a",y:21030,i1:-.4,i2:9.5,st:"dash",c:"coral",label:"Original stop",lpos:"r",below:true},{k:"line",p:"a",y:21050.4,i1:.6,i2:9.5,st:"solid",c:"vio",label:"Stop to breakeven",lpos:"m",at:"be"},
    {k:"mark",p:"a",i:2,y:21048,label:"Stopped for zero",pos:"b",c:"coral",at:"cost"},{k:"vrbox",p:"a",x:.55,y:.14,w:.42,h:.14,t:"Wait for a new swing",c:"gold",at:"when",ts:.85}]},
  {lb:"Partials",ti:"Taking <em>partials</em>",pn:[{id:"a",label:"Long 2 MNQ · risk 20 points (1R)"}],
   cap:"A partial means taking some profit early. {half}At +20 points, that's 1R, you take half off. {rest}The rest runs. {trade}It smooths your results, but your average winner gets smaller.",
   ob:[{k:"vrbox",p:"a",x:.06,y:.2,w:.42,h:.5,tag:"Half 1",t:"Out at +1R",s:"+20 points",c:"up",at:"half"},{k:"vrbox",p:"a",x:.52,y:.2,w:.42,h:.5,tag:"Half 2",t:"Runner",s:"Trails for more",c:"vio",at:"rest"},
    {k:"vrbox",p:"a",x:.14,y:.77,w:.72,h:.13,t:"Smoother, but smaller average wins",c:"gray",at:"trade",ts:.85}]},
  {lb:"Trailing",ti:"Trail behind <em>structure</em>",pn:[{id:"a",slots:11,lo:21025,hi:21098,label:"NQ · 5 minute · made-up prices"}],
   cap:"A trailing stop follows price up. {sw}Trail it under each new swing low, so normal pullbacks have room. {out}Here the runner exits at +34 points when price breaks the last swing low. {tight}Trailing one tick behind price mostly catches noise.",
   ob:[...vrK("a",MR,0),{k:"line",p:"a",y:21050,i1:-.4,i2:10.5,st:"solid",c:"ink",label:"Entry 21,050",lpos:"r",below:true},
    {k:"path",p:"a",pts:[[0,21030],[3,21030],[3,21062],[6,21062],[6,21084],[8.6,21084]],c:"coral",w:2,at:"sw"},
    {k:"mark",p:"a",i:3,y:21062,c:"coral",shape:"dot",r:6,at:"sw"},{k:"mark",p:"a",i:6,y:21084,c:"coral",shape:"dot",r:6,at:"sw"},
    {k:"mark",p:"a",i:8.6,y:21084,label:"Exit 21,084 (+34)",pos:"b",c:"up",at:"out"},{k:"vrbox",p:"a",x:.04,y:.14,w:.42,h:.13,t:"One tick behind: noise",c:"coral",at:"tight",ts:.82}]},
  {lb:"The maths",ti:"Add it up in <em>R</em>",pn:[{id:"a",label:"Half at +1R, half at +1.7R"}],
   cap:"Now add it up. {h1}Half came off at +1R. {h2}The runner made 34 points, which is +1.7R. {tot}Half of 1 plus half of 1.7 is +1.35R for the whole trade. {cmp}Compare that with holding to the 2R target over 50 trades before you pick a rule.",
   ob:vrStack([["Half at +1R → 0.5 × 1 = <em>0.5R</em>","up","h1"],["Half at +1.7R → 0.5 × 1.7 = <em>0.85R</em>","vio","h2"],["Total: 0.5 + 0.85 = <em>+1.35R</em>","gold","tot",{solid:true}],["Test it over 50 trades","gray","cmp"]])},
  vrEnd([["Decide management before you enter","Four choices, one written rule"],["Breakeven cuts losses and winners","Move it only after a new swing"],["Partials smooth results","But shrink your average win"],["Trail behind swings, not ticks","Never move a stop further away"]],
   "{t0}Decide how you'll manage the trade before you enter. {t1}Breakeven stops cut some losses but also some winners. {t2}Partials smooth your results but shrink your average win. {t3}Trail behind swings, and never move a stop further away.")
 ],quiz:[{q:"Half comes off at +1R and the rest exits at +1.7R. What's the whole trade worth?",a:["+1.35R","+2.7R","+1R"],c:0,why:"0.5 × 1 + 0.5 × 1.7 = 0.5 + 0.85 = 1.35R."},
  {q:"What's the downside of moving to breakeven early?",a:["Nothing","More trades stopped out for zero just before they work","It doubles your risk"],c:1,why:"You avoid some losses but cut many winners short."},
  {q:"A sensible way to trail a stop is…",a:["One tick behind price","Under each new swing low","Further away when price gets close"],c:1,why:"Swing-based trails give normal pullbacks room to breathe."}]});}

/* 9.5 Volume profile */
{const PV=[2,3,5,8,12,16,20,24,22,17,12,9,6,10,14,9,5,3,2],P0=2636,step=1;
 const vx=v=>.08+v/24*.5,py=i=>.88-(i+.5)/PV.length*.78;
 const bars=(at,hl)=>PV.map((v,i)=>({k:"vrbox",p:"a",x:.08,y:py(i)-.016,w:Math.max(.006,vx(v)-.08),h:.032,c:hl?hl(i):"gray",solid:hl?["vio","gold"].includes(hl(i)):false,at}));
 vrMake({id:"w-u-vprofile",n:"9.5",t:"Volume profile: POC and value area",d:"Volume turned sideways: where the most trading happened, the point of control, the value area, and why price speeds up through thin areas.",thumb:3,ch:[
  vrT("Volume profile: <em>POC</em> and value area",[["Volume, turned sideways","At which prices trading happened"],["Point of control and value area","The busiest price and the 70% band"],["How day traders use it","Yesterday's levels for today"]],
   "In this video: {t0}what a volume profile shows, {t1}the point of control and the value area, {t2}and how day traders use yesterday's levels."),
  {lb:"Volume sideways",ti:"Volume, turned <em>sideways</em>",pn:[{id:"a",label:"Gold · yesterday's session · made-up"}],
   cap:"A normal volume bar shows when trading happened. {pr}A volume profile turns it sideways and shows at which prices it happened. {long}The longer the bar, the more traded at that price.",
   ob:[...bars("pr"),...[0,6,12,18].map(i=>({k:"vrtext",p:"a",x:.66,y:py(i)-.03,w:.3,h:.06,t:(P0+i*step).toLocaleString("en-AU"),size:.8,fam:"m",c:"mute"})),
    {k:"vrbox",p:"a",x:.66,y:.4,w:.3,h:.16,t:"Longer bar = more traded",c:"vio",at:"long",ts:.8}]},
  {lb:"Point of control",ti:"The point of <em>control</em>",pn:[{id:"a",label:"Gold · yesterday's session · made-up"}],
   cap:"{poc}The single price with the most volume is the point of control, or POC. Here it's 2,643. {agree}It's where buyers and sellers agreed the most.",
   ob:[...bars(0,i=>i===7?"vio":"gray"),{k:"vrline",p:"a",x1:.08,y1:py(7),x2:.62,y2:py(7),c:"vio",w:2,at:"poc"},{k:"vrbox",p:"a",x:.66,y:py(7)-.06,w:.3,h:.12,t:"POC 2,643",c:"vio",solid:true,at:"poc",ts:.85},
    {k:"vrbox",p:"a",x:.66,y:.7,w:.3,h:.14,t:"Most agreement",c:"gray",at:"agree",ts:.8}]},
  {lb:"Value area",ti:"The value <em>area</em>",pn:[{id:"a",label:"Gold · yesterday's session · made-up"}],
   cap:"{va}The value area is the band holding about 70% of the volume. {hi}Its top is the value area high, 2,647, {lo}and its bottom is the value area low, 2,640.",
   ob:[...bars(0,i=>i===7?"vio":i>=4&&i<=11?"gold":"gray"),{k:"vrbox",p:"a",x:.06,y:py(11)-.025,w:.6,h:py(4)-py(11)+.05,c:"gold",dash:true,strong:true,at:"va"},
    {k:"vrbox",p:"a",x:.68,y:py(11)-.06,w:.28,h:.12,t:"VAH 2,647",c:"gold",at:"hi",ts:.85},{k:"vrbox",p:"a",x:.68,y:py(4)-.06,w:.28,h:.12,t:"VAL 2,640",c:"gold",at:"lo",ts:.85},
    {k:"vrtext",p:"a",x:.66,y:.52,w:.32,h:.08,t:"About 70% of volume",size:.85,c:"gold",wt:700,at:"va"}]},
  {lb:"Thick and thin",ti:"Sticky prices and <em>thin</em> prices",pn:[{id:"a",label:"High and low volume nodes"}],
   cap:"{hv}Thick parts of the profile are high-volume nodes. Price tends to slow down there. {lv}Thin parts are low-volume nodes. Price often moves through them quickly, to the next thick area.",
   ob:[...bars(0,i=>i>=5&&i<=9?"up":i===12?"coral":"gray"),{k:"vrbox",p:"a",x:.66,y:py(7)-.07,w:.3,h:.14,t:"Slows down here",c:"up",at:"hv",ts:.8},
    {k:"vrbox",p:"a",x:.66,y:py(12)-.07,w:.3,h:.14,t:"Moves fast here",c:"coral",at:"lv",ts:.8}]},
  {lb:"Using it today",ti:"Yesterday's levels, <em>today</em>",pn:[{id:"a",slots:10,lo:2636,hi:2665,label:"Gold · today · made-up prices"}],
   cap:"Mark yesterday's POC, value area high and low before the open. {open}Today gold opens at 2,660, above value. {dip}It dips to 2,656 and holds. {plan}Buyers are defending above yesterday's value, so a long above the reaction candle, with the stop back inside value, makes sense.",
   ob:[{k:"zone",p:"a",i1:-.4,i2:9.5,y1:2640,y2:2647,c:"gold",label:"Yesterday's value 2,640–2,647",lpos:"b"},{k:"line",p:"a",y:2643,i1:-.4,i2:9.5,st:"dash",c:"vio",label:"POC 2,643",lpos:"m"},
    ...vrK("a",[[2660,2662,2657,2658]],"open",{i0:1}),...vrK("a",[[2658,2659,2656,2657],[2657,2661,2656,2660]],"dip",{i0:2,id:"d"}),
    {k:"line",p:"a",y:2661,i1:2.6,i2:9.5,st:"solid",c:"ink",label:"Long above 2,661",lpos:"r",at:"plan"},{k:"line",p:"a",y:2646,i1:2.6,i2:9.5,st:"solid",c:"coral",label:"Stop inside value",lpos:"r",below:true,at:"plan"}]},
  vrEnd([["A profile shows volume by price","Longer bar, more traded"],["POC: the busiest price","Value area: about 70% of volume"],["Thick areas slow price","Thin areas let it move fast"],["Mark yesterday's POC, VAH, VAL","Wait for a reaction before acting"]],
   "{t0}A volume profile shows how much traded at each price. {t1}The POC is the busiest price, and the value area holds about 70% of the volume. {t2}Price slows in thick areas and speeds through thin ones. {t3}Mark yesterday's levels before the open, and wait for a reaction.")
 ],quiz:[{q:"What is the point of control?",a:["The day's highest price","The price with the most volume traded","The opening price"],c:1,why:"The POC is the most actively traded price in the profile."},
  {q:"About how much volume sits inside the value area?",a:["About 70%","Exactly 50%","100%"],c:0,why:"The value area is usually the band holding roughly 70% of the volume."},
  {q:"Price often moves quickly through…",a:["High-volume nodes","Low-volume nodes","The POC"],c:1,why:"Thin, low-volume prices have little to slow price down."}]});}

/* 9.7 What moves gold and the Nasdaq */
vrMake({id:"w-u-intermarket",n:"9.7",t:"What moves gold and the Nasdaq",d:"The US dollar, real yields, fear and interest rates: the big forces behind gold and NQ, and how to use them as context rather than signals.",thumb:2,ch:[
  vrT("What moves gold and the <em>Nasdaq</em>",[["Gold and the US dollar","Often move in opposite directions"],["Yields and the Nasdaq","Higher rates often weigh on both"],["Context, not signals","Use it to choose which setups to trust"]],
   "In this video: {t0}how gold and the US dollar are linked, {t1}why interest rates matter for gold and the Nasdaq, {t2}and how to use all this as context, not as a signal."),
  {lb:"Gold and the dollar",ti:"Gold and the <em>US dollar</em>",row:true,pn:[{id:"a",slots:10,lo:100,hi:106,label:"US dollar index"},{id:"b",slots:10,lo:2600,hi:2700,label:"Gold"}],
   cap:"Gold is priced in US dollars. {d}When the dollar strengthens, {g}gold often weakens, and the other way round. {tend}The World Gold Council found this mostly negative link over decades, but not every day.",
   ob:[{...vrPath("a",[101,101.6,102.2,102,103,103.8,104.2,104.8,105.2,105.6],{c:"blue",w:2.6}),at:"d"},{...vrPath("b",[2690,2682,2670,2674,2656,2644,2640,2628,2620,2614],{c:"gold",w:2.6}),at:"g"},
    {k:"text",p:"a",i:4.5,y:100.6,t:"Dollar up",c:"blue",pill:true,at:"d"},{k:"text",p:"b",i:4.5,y:2606,t:"Gold down",c:"gold",pill:true,at:"g"},
    {k:"text",p:"a",i:4.5,y:105.6,t:"A tendency, not a law",c:"mute",at:"tend"}]},
  {lb:"Real yields",ti:"Gold pays no <em>interest</em>",pn:[{id:"a",label:"Why yields matter for gold"}],
   cap:"Gold pays no interest. {y}When real yields, the interest rate after inflation, go up, {cost}holding gold costs you more, because you could earn that interest instead. {not}So higher real yields often weigh on gold, though this hasn't always held.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.22,w:.28,h:.4,t:"Real yields rise",s:"Interest after inflation",c:"blue",at:"y"},{k:"vrline",p:"a",x1:.33,y1:.42,x2:.37,y2:.42,arrow:true,at:"cost"},
    {k:"vrbox",p:"a",x:.38,y:.22,w:.28,h:.4,t:"Holding gold costs more",s:"No interest paid",c:"gold",at:"cost"},{k:"vrline",p:"a",x1:.67,y1:.42,x2:.71,y2:.42,arrow:true,at:"not"},
    {k:"vrbox",p:"a",x:.72,y:.22,w:.24,h:.4,t:"Gold often weaker",c:"coral",at:"not"},{k:"vrbox",p:"a",x:.2,y:.74,w:.6,h:.13,t:"Often, not always",c:"gray",at:"not",ts:.85}]},
  {lb:"Safe haven",ti:"Gold as a <em>safe haven</em>",pn:[{id:"a",label:"What can lift gold anyway"}],
   cap:"Gold can rise even when the dollar is strong. {f}Fear and conflict, {c}central banks buying gold, {i}and worries about inflation can all push it up.",
   ob:vrB3(["f","c","i"],[["Fear","Conflict and crises","People want safety","coral"],["Central banks","Buying gold reserves","Steady demand","gold"],["Inflation worries","Money losing value","Gold holds value","vio"]])},
  {lb:"Nasdaq and rates",ti:"The Nasdaq and <em>rates</em>",row:true,pn:[{id:"a",slots:10,lo:3.8,hi:4.8,label:"US 10-year yield %"},{id:"b",slots:10,lo:20400,hi:21300,label:"NQ"}],
   cap:"Big tech companies are valued on profits far in the future. {y}So when interest rates rise, {n}the Nasdaq is often hit harder than other indices. {v}And when the VIX, the fear gauge, jumps, stocks usually fall.",
   ob:[{...vrPath("a",[3.9,3.95,4.05,4.1,4.2,4.3,4.35,4.45,4.55,4.6],{c:"blue",w:2.6}),at:"y"},{...vrPath("b",[21200,21180,21100,21060,20950,20880,20860,20720,20620,20560],{c:"vio",w:2.6}),at:"n"},
    {k:"text",p:"a",i:4.5,y:3.86,t:"Yields up",c:"blue",pill:true,at:"y"},{k:"text",p:"b",i:4.5,y:20460,t:"NQ down",c:"vio",pill:true,at:"n"},
    {k:"text",p:"b",i:6,y:21250,t:"VIX rising",c:"coral",pill:true,at:"v"}]},
  {lb:"Use it as context",ti:"Context, not a <em>trigger</em>",pn:[{id:"a",label:"Gold breaks resistance · two different days"}],
   cap:"Here's how to use it. {good}Gold breaks resistance while the dollar falls and yields slip. The backdrop supports the breakout. {bad}The same breakout on a day the dollar is surging has less going for it. {pick}So use the backdrop to pick which setups to trust.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.16,w:.44,h:.56,tag:"Day 1",t:"Dollar down, yields down",s:"The breakout has support",c:"up",at:"good"},
    {k:"vrbox",p:"a",x:.52,y:.16,w:.44,h:.56,tag:"Day 2",t:"Dollar surging",s:"Same pattern, less support",c:"coral",at:"bad"},
    {k:"vrbox",p:"a",x:.14,y:.78,w:.72,h:.12,t:"Use it to choose, not to enter",c:"gold",solid:true,at:"pick",ts:.85}]},
  vrEnd([["Gold and the US dollar","Often move in opposite directions"],["Higher real yields weigh on gold","Gold pays no interest"],["Rising rates often hit the Nasdaq","Watch the 10-year yield and the VIX"],["These are tendencies","Use them as context, not entries"]],
   "{t0}Gold and the US dollar often move in opposite directions. {t1}Higher real yields often weigh on gold, because it pays no interest. {t2}Rising rates often hit the Nasdaq hardest. {t3}These are tendencies, so use them as context, not entries.")
 ],quiz:[{q:"Over the long run, gold and the US dollar have mostly moved…",a:["The same way","In opposite directions","Independently every day"],c:1,why:"The World Gold Council found a broadly negative relationship, though not every day."},
  {q:"Why can higher real yields weigh on gold?",a:["Gold pays no interest, so holding it costs more","Gold is a stock","Yields set the gold price by law"],c:0,why:"Higher inflation-adjusted yields raise the cost of holding something that pays nothing."},
  {q:"How should you use these links?",a:["As exact entry signals","As context for which setups to trust","Ignore them"],c:1,why:"They're tendencies that describe the backdrop, not triggers."}]});

/* 9.8 Commitments of Traders */
{const NL=[40,55,70,88,110,135,160,185,205,215,212,198],cx=i=>.06+i*.08,ny=v=>.8-v/230*.62;
 vrMake({id:"w-u-cot",n:"9.8",t:"The Commitments of Traders report",d:"Who holds gold and Nasdaq futures, when the CFTC publishes it each week, and how to read extremes as slow background.",thumb:3,ch:[
  vrT("The <em>Commitments of Traders</em> report",[["What it is","Who holds futures positions"],["When it comes out","Friday in New York, Saturday morning in Sydney"],["How to read it","Extremes are background, not signals"]],
   "In this video: {t0}what the Commitments of Traders report shows, {t1}when it comes out, {t2}and how to read it without turning it into a trade signal."),
  {lb:"What it shows",ti:"Who holds the <em>positions</em>?",pn:[{id:"a",label:"Three groups in the report"}],
   cap:"Every week the CFTC, the US futures regulator, publishes who holds futures positions. {c}Commercials are businesses hedging, like gold miners. {s}Large speculators include funds betting on price. {r}Small traders are everyone else.",
   ob:vrB3(["c","s","r"],[["Commercials","Hedgers","Miners, banks","blue"],["Large speculators","Funds","Managed money","vio"],["Small traders","Everyone else","Non-reportable","gray"]])},
  {lb:"The timing",ti:"Data from <em>Tuesday</em>, out on Friday",pn:[{id:"a",label:"One week"}],
   cap:"{tue}The data is collected on Tuesday. {fri}It's published on Friday at 3:30 pm New York time, {syd}which is early Saturday morning in Sydney. {old}So it's already three days old when you see it.",
   ob:[...["Tue","Wed","Thu","Fri","Sat"].map((t,j)=>({k:"vrbox",p:"a",x:.04+j*.19,y:.24,w:.16,h:.2,t,c:j===0?"vio":j===3?"gold":j===4?"blue":"gray",solid:[0,3].includes(j),at:j===0?"tue":j===3?"fri":j===4?"syd":undefined,ts:1})),
    {k:"vrtext",p:"a",x:.02,y:.47,w:.2,h:.1,t:"Data taken",size:.8,c:"vio",align:"center",at:"tue"},{k:"vrtext",p:"a",x:.6,y:.47,w:.2,h:.1,t:"Published 3:30 pm NY",size:.8,c:"gold",align:"center",at:"fri"},
    {k:"vrtext",p:"a",x:.79,y:.47,w:.2,h:.1,t:"Sydney morning",size:.8,c:"blue",align:"center",at:"syd"},{k:"vrbox",p:"a",x:.2,y:.7,w:.6,h:.13,t:"Three days old when released",c:"coral",at:"old",ts:.85}]},
  {lb:"Net position",ti:"The <em>net</em> position",pn:[{id:"a",label:"Speculators' net long in gold · made-up"}],
   cap:"Traders chart each group's net position: longs minus shorts. {bars}Here large speculators keep adding to their gold longs, week after week. {hi}It reaches its highest level in three years.",
   ob:[...NL.map((v,i)=>({k:"vrbar",p:"a",x:cx(i),w:.055,y0:.8,y1:ny(v),c:i===9?"coral":"vio",at:"bars"})),{k:"vrdot",p:"a",x:cx(9)+.027,y:ny(215)-.04,r:6,c:"coral",ring:true,label:"3-year high",pos:"l",at:"hi"}]},
  {lb:"Crowded trade",ti:"An extreme is a <em>warning</em>",pn:[{id:"a",label:"How to read an extreme"}],
   cap:"An extreme reading can mean a crowded trade. {cr}If almost every fund is already long, there are fewer buyers left. {no}That doesn't mean sell. {pick}It means be pickier with new longs, and quicker to respect a break in structure.",
   ob:vrStack([["Everyone is already long","vio","cr"],["That's not a sell signal","coral","no"],["Be pickier with longs, respect structure breaks","gold","pick",{solid:true}]])},
  {lb:"Slow data",ti:"It's <em>slow</em> data",pn:[{id:"a",label:"Use it this way"}],
   cap:"{w}Check it once a week for gold and Nasdaq futures. {ext}Compare with the last one to three years, not the absolute number. {pa}And let price structure decide your timing. It's weeks of context, not a day trading trigger.",
   ob:vrB3(["w","ext","pa"],[["Weekly","Once a week","Gold and NQ","vio"],["Compare","1 to 3 years","Look for extremes","gold"],["Timing","Price structure","Not the report","up"]])},
  vrEnd([["The CFTC publishes it weekly","Who holds futures positions"],["Data from Tuesday, out Friday","Saturday morning in Sydney"],["Watch net positions for extremes","Crowded trades are a warning"],["It's slow background","Price structure decides timing"]],
   "{t0}The CFTC publishes the report every week. {t1}The data is from Tuesday and comes out on Friday, New York time. {t2}Watch the net positions for extremes. {t3}It's slow background, so let price structure decide your timing.")
 ],quiz:[{q:"The COT data is as of…",a:["The previous Tuesday","The same Friday","The end of the month"],c:0,why:"It's collected on Tuesday and published on Friday afternoon New York time."},
  {q:"Who publishes the report?",a:["The CFTC","CME Group","The Federal Reserve"],c:0,why:"The US Commodity Futures Trading Commission."},
  {q:"Large speculators hold a record net long in gold. That's best read as…",a:["An instant buy signal","A sign the trade may be crowded","Meaningless"],c:1,why:"Extremes are a warning about positioning, not timing."}]});}

/* 10.3 Backtesting */
vrMake({id:"w-u-backtest",n:"10.3",t:"Backtesting without fooling yourself",d:"Test one playbook on past charts so the results mean something: written rules, every setup recorded, expectancy, out-of-sample data and the traps that fake an edge.",thumb:4,ch:[
  vrT("Backtesting without <em>fooling yourself</em>",[["What backtesting is","Fixed rules on past charts"],["Expectancy","What a trade is worth on average"],["Three traps","Overfitting, look-ahead, small samples"]],
   "In this video: {t0}what backtesting is, {t1}how to work out expectancy from your results, {t2}and the three traps that make a bad strategy look good."),
  {lb:"Write the rules first",ti:"Write the rules <em>first</em>",pn:[{id:"a",label:"Before you scroll the chart"}],
   cap:"Backtesting means applying fixed rules to past charts and recording every trade. {w}Write the rules down before you scroll. {all}Record every valid setup, including the ugly ones. {n}And aim for at least 100 trades before trusting the numbers.",
   ob:vrB3(["w","all","n"],[["Step 1","Write the rules","If you can't write it, you can't test it","vio"],["Step 2","Log every setup","Even the ugly ones","gold"],["Step 3","100+ trades","Before trusting it","up"]])},
  {lb:"Expectancy",ti:"Work out the <em>expectancy</em>",pn:[{id:"a",label:"58 trades · 41% wins · average win 2.1R"}],
   cap:"Expectancy is what one trade is worth on average. {w}41% of trades win 2.1R: that's 0.86R. {l}59% lose 1R: that's 0.59R. {e}0.86 minus 0.59 is about +0.27R per trade. Positive means an edge, before costs.",
   ob:vrStack([["Wins: 0.41 × 2.1R = <em>0.86R</em>","up","w"],["Losses: 0.59 × 1R = <em>0.59R</em>","coral","l"],["Expectancy: 0.86 − 0.59 ≈ <em>+0.27R</em> per trade","gold","e",{solid:true}]])},
  {lb:"Overfitting",ti:"Trap 1: <em>overfitting</em>",pn:[{id:"a",slots:14,lo:96,hi:116,label:"Tuned on 2023, tested on 2024 · made-up"}],
   cap:"Overfitting means tuning the rules until they fit the past perfectly. {fit}The results on the old data look amazing. {new}Then on new data they fall apart, because the rules learned noise, not an edge.",
   ob:[{...vrPath("a",[100,102,104,105,107,109,111,113.5],{c:"up",w:2.6}),at:"fit"},{k:"vrline",p:"a",x1:.535,y1:.12,x2:.535,y2:.94,c:"mute",dash:true,w:1.2},
    {...vrPath("a",[113.5,111,112,109,107,108,105],{i0:7,c:"coral",w:2.6}),at:"new"},{k:"text",p:"a",i:3,y:114.5,t:"2023: tuned",c:"up",pill:true,at:"fit"},{k:"text",p:"a",i:10.5,y:114.5,t:"2024: falls apart",c:"coral",pill:true,at:"new"}]},
  {lb:"Look-ahead",ti:"Trap 2: <em>look-ahead</em> bias",pn:[{id:"a",slots:8,lo:98,hi:106,label:"A candle that hasn't closed yet"}],
   cap:"Look-ahead bias is using information you couldn't have had at the time. {k}Like deciding on a candle before it closed. {cov}When you backtest, cover the chart to the right and step forward one candle at a time, like the trainer does.",
   ob:[...vrK("a",[[100,101.4,99.6,101],[101,102.4,100.6,102]],0,{i0:1}),...vrK("a",[[102,104.6,101.6,104.2]],"k",{i0:3,id:"g",x:{ghost:true}}),
    {k:"text",p:"a",i:3,y:105.4,t:"Not closed yet",c:"coral",pill:true,at:"k"},{k:"zone",p:"a",i1:3.5,i2:7.5,y1:98,y2:106,c:"gray",label:"Covered",at:"cov"}]},
  {lb:"Out of sample",ti:"Test once on <em>unseen</em> data",pn:[{id:"a",label:"Split your data"}],
   cap:"Split your data. {in}Build and tune on one part. {out}Then test once, unchanged, on data you haven't looked at. {cost}Include costs: commission and a few ticks of slippage on every stop. If it's still positive, paper trade it.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.22,w:.58,h:.34,tag:"In sample",t:"Build and tune",c:"vio",at:"in"},{k:"vrbox",p:"a",x:.64,y:.22,w:.32,h:.34,tag:"Out of sample",t:"Test once",c:"gold",solid:true,at:"out"},
    {k:"vrbox",p:"a",x:.14,y:.68,w:.72,h:.14,t:"Include commission and slippage",c:"coral",at:"cost",ts:.85}]},
  vrEnd([["Write rules before you test","Record every valid setup"],["Expectancy = win% × avg win − loss% × avg loss","In R: positive after costs means an edge"],["Beware overfitting and look-ahead","Step forward one candle at a time"],["Test once on unseen data","Then paper trade before going live"]],
   "{t0}Write the rules before you test, and record every setup. {t1}Work out expectancy from your win rate and average win. {t2}Beware overfitting and look-ahead bias. {t3}Test once on unseen data, then paper trade it.")
 ],quiz:[{q:"40% wins at an average of 2R, losses of 1R. What's the expectancy?",a:["+0.2R","−0.2R","+1R"],c:0,why:"0.4 × 2 − 0.6 × 1 = 0.8 − 0.6 = +0.2R per trade."},
  {q:"What is overfitting?",a:["Rules tuned so closely to the past they fail on new data","Testing too many years","Using a stop"],c:0,why:"Perfect past results usually mean the rules learned noise."},
  {q:"Out-of-sample data should be…",a:["Used to tune the rules","Kept unseen and tested once at the end","Thrown away"],c:1,why:"It's your honest check, so you can only use it once."}]});

/* 10.1 Mindset */
vrMake({id:"w-u-mindset",n:"10.1",t:"Mindset: three nos and three habits",d:"No gambling, no signals, no strategy hopping. Journal every trade, collect data and review your mistakes every week.",thumb:2,ch:[
  vrT("Three nos and three <em>habits</em>",[["Three things you never do","Gamble, follow signals, hop strategies"],["Three things you always do","Journal, collect data, review"],["Why hopping feels right","And why it isn't"]],
   "In this video: {t0}three things you never do, {t1}three habits you always keep, {t2}and why switching strategies after a few losses feels right but isn't."),
  {lb:"No gambling",ti:"Never: <em>gambling</em>",pn:[{id:"a",label:"It's a bet if…"}],
   cap:"Gambling is any trade without a written plan. {s}No stop. {z}Size picked by feel. {b}Trading because you're bored, or doubling up after a loss. {w}If you can't say where you're wrong before you enter, it's a bet.",
   ob:[...["No stop","Size by feel","Bored or chasing"].map((t,j)=>({k:"vrbox",p:"a",x:.04+j*.315,y:.2,w:.29,h:.36,t,c:"coral",at:"szb"[j]})),
    {k:"vrbox",p:"a",x:.1,y:.68,w:.8,h:.16,t:"Can't say where you're wrong? It's a bet.",c:"coral",solid:true,at:"w",ts:.85}]},
  {lb:"No signals",ti:"Never: paid <em>signals</em>",pn:[{id:"a",label:"Why signal groups hurt you"}],
   cap:"Paid signal groups train you to depend on someone else. {h}They hide their losing trades. {sc}They're a common scam route on social media. {z}And when they stop, you're back to zero, because you learned nothing you can repeat.",
   ob:vrB3(["h","sc","z"],[["Hidden","Losses not shown","Only wins posted","coral"],["Scams","Social media groups","Guaranteed results","coral"],["Back to zero","Nothing learned","No skill of your own","coral"]])},
  {lb:"No hopping",ti:"Never: <em>strategy hopping</em>",pn:[{id:"a",label:"18 trades from 100, at a 50% win rate · made-up"}],
   cap:"Every strategy has losing streaks. {st}With a 50% win rate, five losses in a row happen regularly over 100 trades. {sw}If you switch after every bad run, you'll always judge strategies by their worst stretch. {rule}Commit to one playbook for 50 to 100 trades before judging it.",
   ob:[..."WLWWLLLLLWLWWLWLLW".split("").map((c,j)=>({k:"vrdot",p:"a",x:.05+j*.053,y:.32,r:6,c:c==="W"?"up":"coral"})),
    {k:"vrbox",p:"a",x:.05+4*.053-.024,y:.22,w:.053*5+.03,h:.2,c:"coral",dash:true,strong:true,at:"st"},{k:"vrtext",p:"a",x:.2,y:.45,w:.6,h:.08,t:"5 losses in a row",c:"coral",wt:700,align:"center",at:"st"},
    {k:"vrbox",p:"a",x:.06,y:.6,w:.42,h:.16,t:"Switch here? No.",c:"coral",at:"sw",ts:.85},{k:"vrbox",p:"a",x:.52,y:.6,w:.42,h:.16,t:"One playbook, 50–100 trades",c:"up",solid:true,at:"rule",ts:.8}]},
  {lb:"Three habits",ti:"Always: three <em>habits</em>",pn:[{id:"a",label:"Do these every week"}],
   cap:"Now the habits. {j}Journal every trade: the setup, the result in R and whether you followed the plan. {d}Collect data, and look at your numbers after 30, 50 and 100 trades. {r}And review every mistake once a week.",
   ob:vrB3(["j","d","r"],[["Habit 1","Journal every trade","Setup, R, plan followed?","up"],["Habit 2","Collect data","Check at 30, 50, 100","vio"],["Habit 3","Review mistakes","Every week","gold"]])},
  {lb:"Weekly review",ti:"The weekly <em>review</em>",pn:[{id:"a",label:"Every Sunday"}],
   cap:"Once a week, go through every losing and every rule-breaking trade. {q}Ask: did I follow my plan? Which mistake cost the most R? {one}Then change at most one rule, and test it for the next 30 trades.",
   ob:vrStack([["Did I follow my plan on every trade?","vio","q"],["Which mistake cost the most R?","coral","q"],["Change at most one rule, test it for 30 trades","gold","one",{solid:true}]])},
  vrEnd([["No gambling","Every trade has a written plan and a stop"],["No signals, no hopping","Your own skill, one playbook"],["Journal every trade","And collect the numbers"],["Review weekly","Change one rule at most"]],
   "{t0}Never gamble: every trade has a written plan and a stop. {t1}No signals, and no strategy hopping. {t2}Journal every trade and collect your numbers. {t3}Review every week, and change at most one rule.")
 ],quiz:[{q:"Which of these is gambling?",a:["A trade with a written stop and size","Doubling your size to win back a loss","Skipping a trade that doesn't fit your plan"],c:1,why:"Size picked by emotion, not a plan, turns a trade into a bet."},
  {q:"Your strategy loses five in a row. What should you do?",a:["Switch to a new strategy","Keep following it and judge it after 50–100 trades","Double your size"],c:1,why:"Five-loss streaks are normal; you need a big sample to judge."},
  {q:"After a weekly review, how many rules should you change?",a:["As many as possible","At most one","None ever"],c:1,why:"One change at a time lets you test whether it actually helped."}]});

/* 8.1 Trading styles */
vrMake({id:"w-u-styles",n:"8.1",t:"Trading styles: scalping to swing",d:"Scalping, day trading, swing trading and position trading compared: charts, holding time, stop size and prop firm fit, so you can pick one that fits your week.",thumb:2,ch:[
  vrT("Trading <em>styles</em>",[["Four styles","Scalping, day, swing, position"],["What changes","Charts, holding time and stop size"],["Pick one that fits","Your time and your firm's rules"]],
   "In this video: {t0}the four trading styles, {t1}what changes between them, {t2}and how to pick the one that fits your week."),
  {lb:"Holding time",ti:"From seconds to <em>months</em>",pn:[{id:"a",label:"How long a trade lasts"}],
   cap:"The main difference is how long you hold. {s}Scalpers hold for seconds to minutes. {d}Day traders hold for minutes to hours, and are flat by the close. {w}Swing traders hold for days to weeks. {p}Position traders hold for months.",
   ob:[{k:"vrline",p:"a",x1:.05,y1:.62,x2:.95,y2:.62,c:"ink2",w:2,arrow:true},...[["Scalping","Seconds","s","coral"],["Day trading","Hours","d","vio"],["Swing","Days–weeks","w","up"],["Position","Months","p","gold"]].flatMap(([t,s2,c,cc],j)=>[
     {k:"vrbox",p:"a",x:.05+j*.23,y:.24,w:.2,h:.28,t,s:s2,c:cc,at:c},{k:"vrdot",p:"a",x:.15+j*.23,y:.62,r:6,c:cc,at:c}])]},
  {lb:"Stop sizes",ti:"Bigger timeframe, bigger <em>stop</em>",pn:[{id:"a",label:"Typical NQ stop, in points"}],
   cap:"Longer holds need wider stops. {s}A scalp on NQ might use 5 to 15 points. {d}A day trade, 15 to 60. {w}A swing trade, 150 to 600. {mnq}So swing traders size down: a 300-point stop on one MNQ is US$600, and on one NQ it's US$6,000.",
   ob:[{k:"vrbar",p:"a",x:.1,w:.14,y0:.72,y1:.72-15/600*.5-.02,c:"coral",t:"Scalp",n:"5–15",at:"s"},{k:"vrbar",p:"a",x:.32,w:.14,y0:.72,y1:.72-60/600*.5,c:"vio",t:"Day",n:"15–60",at:"d"},
    {k:"vrbar",p:"a",x:.54,w:.14,y0:.72,y1:.72-.5,c:"up",t:"Swing",n:"150–600",at:"w"},
    {k:"vrbox",p:"a",x:.72,y:.2,w:.25,h:.5,tag:"300-pt stop",t:"MNQ US$600",s:"NQ US$6,000",c:"gold",at:"mnq",ts:.85}]},
  {lb:"Day trading",ti:"Day trading and <em>prop firms</em>",pn:[{id:"a",label:"The main prop firm style"}],
   cap:"Day trading is the main style at futures prop firms, {flat}because positions usually must close before the session ends. {gap}There's no overnight gap risk. {time}But it needs screen time during the New York session, which is late at night in Sydney.",
   ob:vrB3(["flat","gap","time"],[["Flat by the close","Prop firm rules","No overnight holds","vio"],["No gap risk","Nothing held overnight","Sleep without a position","up"],["Screen time","New York session","Late night in Sydney","coral"]])},
  {lb:"Swing trading",ti:"Swing trading fits <em>busy</em> weeks",pn:[{id:"a",label:"Little screen time"}],
   cap:"Swing trading uses daily and 4 hour charts, {fit}so it fits around work and study. {gap}But weekend gaps can jump past your stop, so size for that. {firm}And many intraday prop firms don't allow holding overnight, so swing on your own account, or a firm that allows it.",
   ob:vrB3(["fit","gap","firm"],[["Fits your week","Check once a day","Daily and 4 hour","up"],["Gap risk","Weekends and news","Size for it","coral"],["Firm rules","Overnight often banned","Check first","gold"]])},
  {lb:"Pick one",ti:"Pick <em>one</em> style",pn:[{id:"a",label:"Choose by your week"}],
   cap:"Pick the style that fits your time and your account. {day}If you can trade one focused New York session, day trade it. {sw}If you can't, swing trade on daily charts. {one}Then master one setup inside that style.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.18,w:.44,h:.5,tag:"Can do late nights",t:"Day trade one session",c:"vio",at:"day"},{k:"vrbox",p:"a",x:.52,y:.18,w:.44,h:.5,tag:"Busy week",t:"Swing on daily charts",c:"up",at:"sw"},
    {k:"vrbox",p:"a",x:.14,y:.76,w:.72,h:.13,t:"Then master one setup",c:"gold",solid:true,at:"one",ts:.85}]},
  vrEnd([["Styles differ by holding time","Seconds, hours, days or months"],["Longer holds need wider stops","Size down with micros"],["Day trading suits prop firms","Flat by the close"],["Swing trading suits busy weeks","Watch gaps and firm rules"]],
   "{t0}Styles differ mainly by holding time. {t1}Longer holds need wider stops, so size down. {t2}Day trading suits prop firms, because you're flat by the close. {t3}Swing trading suits busy weeks, if you plan for gaps.")
 ],quiz:[{q:"Which style is flat by the end of each session?",a:["Swing trading","Day trading","Position trading"],c:1,why:"Day traders close every position before the session ends."},
  {q:"A 300-point stop on one MNQ (US$2 a point) risks…",a:["US$60","US$600","US$6,000"],c:1,why:"300 × US$2 = US$600. On one NQ it would be US$6,000."},
  {q:"Why might a swing trader avoid an intraday prop firm?",a:["Many don't allow holding overnight","Swing trading is illegal","They only trade gold"],c:0,why:"Many futures prop firms require you to be flat before the session ends."}]});

/* 7.12 Narrative */
vrMake({id:"w-u-logic",n:"7.12",t:"Narrative: putting it all together",d:"Combine structure, zones, efficiency, momentum and liquidity into one sentence before every trade, then check which part was right.",thumb:6,ch:[
  vrT("Narrative: <em>one sentence</em>",[["Five pieces of logic","Structure, zones, gaps, momentum, liquidity"],["Build the sentence","Before you look for an entry"],["No sentence, no trade","And check it afterwards"]],
   "In this video: {t0}the five pieces of logic behind a trade, {t1}how to join them into one sentence, {t2}and why no sentence means no trade."),
  {lb:"Five pieces",ti:"Five pieces of <em>logic</em>",pn:[{id:"a",label:"Ask these five questions"}],
   cap:"{s}Structure: which way is the trend? {z}Zones: where did big orders enter before? {e}Efficiency: is there a gap price may come back to fill? {m}Momentum: are moves getting stronger or weaker? {l}Liquidity: where are the stops sitting?",
   ob:[["Structure","Trend?","s","vio"],["Zones","Big orders?","z","up"],["Gaps","Unfilled?","e","blue"],["Momentum","Stronger?","m","gold"],["Liquidity","Stops?","l","coral"]].map(([t,s2,c,cc],j)=>({k:"vrbox",p:"a",x:.03+j*.19,y:.26,w:.17,h:.42,t,s:s2,c:cc,at:c,ts:.85}))},
  {lb:"On a chart",ti:"Read it on the <em>chart</em>",pn:[{id:"a",slots:16,lo:20900,hi:21180,label:"NQ · 15 minute · made-up prices"}],
   cap:"Here's NQ. {up}It's in an uptrend, with higher highs and higher lows. {eq}Two equal lows sit below, with stops under them. {dz}Below those is a demand zone, {sw}and price just swept the equal lows and dipped into it.",
   ob:[{k:"path",p:"a",pts:[[0,20960],[2,21040],[3.5,21000],[6,21120],[8,21020],[10,21020.5],[12,21150],[13.5,21022],[14.4,20990]],c:"ink2",w:2.4,at:"up"},
    {k:"line",p:"a",y:21020,i1:7.4,i2:15.5,st:"eq",label:"Equal lows",lpos:"r",at:"eq"},{k:"zone",p:"a",i1:7.4,i2:15.5,y1:20970,y2:21000,c:"up",label:"Demand",lpos:"b",at:"dz"},
    {k:"mark",p:"a",i:14.4,y:20990,label:"Swept",pos:"l",c:"coral",at:"sw"}]},
  {lb:"The sentence",ti:"Write the <em>sentence</em>",pn:[{id:"a",label:"One sentence, before any entry"}],
   cap:"Now join it into one sentence. {n}Uptrend, price correcting into a demand zone after sweeping the equal lows. {plan}I'll buy when the 5 minute structure turns up.",
   ob:[{k:"vrbox",p:"a",x:.05,y:.18,w:.9,h:.4,t:"“Uptrend, price correcting into demand after sweeping the equal lows…”",c:"vio",at:"n",ts:1.05},
    {k:"vrbox",p:"a",x:.05,y:.64,w:.9,h:.22,t:"“…I'll buy when the 5 minute structure turns up.”",c:"gold",at:"plan"}]},
  {lb:"No sentence, no trade",ti:"No sentence, <em>no trade</em>",pn:[{id:"a",label:"The rule"}],
   cap:"{rule}If you can't write it in one sentence, there's no trade. {mess}A chart where the pieces disagree, like a downtrend with no zone and no sweep, is one to skip.",
   ob:[{k:"vrbox",p:"a",x:.1,y:.2,w:.8,h:.26,t:"Can't write it? Don't trade it.",c:"coral",solid:true,at:"rule",ts:1.1},{k:"vrbox",p:"a",x:.1,y:.56,w:.8,h:.26,t:"Pieces disagree? Skip the chart.",s:"Downtrend, no zone, no sweep",c:"gray",at:"mess"}]},
  {lb:"Check it after",ti:"Check it <em>afterwards</em>",pn:[{id:"a",label:"After every trade"}],
   cap:"After the trade, check each part of the sentence. {r}Which part was right? {w}Which part was wrong? {j}Write it in your journal. Over time you learn which pieces matter most on your market.",
   ob:vrB3(["r","w","j"],[["Right","Which piece worked?","","up"],["Wrong","Which piece failed?","","coral"],["Journal","Write it down","Learn what matters","vio"]])},
  vrEnd([["Five pieces of logic","Structure, zones, gaps, momentum, liquidity"],["Join them into one sentence","Before you look for an entry"],["No sentence, no trade","Skip charts where pieces disagree"],["Check it after the trade","Which part was right or wrong?"]],
   "{t0}Use five pieces of logic. {t1}Join them into one sentence before you look for an entry. {t2}No sentence means no trade. {t3}Afterwards, check which part was right.")
 ],quiz:[{q:"When should you write your narrative?",a:["After the trade closes","Before you look for an entry","Only on winning days"],c:1,why:"The sentence decides whether there's a trade at all."},
  {q:"Which is NOT one of the five pieces?",a:["Liquidity","Your mood","Structure"],c:1,why:"The five are structure, zones, efficiency, momentum and liquidity."},
  {q:"You can't fit the chart into one clear sentence. What do you do?",a:["Trade anyway","Skip it","Use a bigger size"],c:1,why:"No sentence means no trade."}]});

/* 11.1 How funded accounts work */
vrMake({id:"w-u-funded",n:"11.1",t:"How funded accounts work",d:"The challenge, the funded stage and the profit split, the real pass rates, and how prop firms make their money.",thumb:2,ch:[
  vrT("How funded accounts <em>work</em>",[["The four steps","Buy, pass, get funded, get paid"],["The real numbers","Most people don't pass"],["Follow the money","How the firms earn"]],
   "In this video: {t0}the four steps of a funded account, {t1}the real pass rates, {t2}and how prop firms actually make their money."),
  {lb:"The four steps",ti:"Four <em>steps</em>",pn:[{id:"a",label:"From fee to payout"}],
   cap:"{b}First you buy a challenge, for a fee of roughly US$50 to US$1,100. {p}Then you pass the rules: hit a profit target without breaking the loss limits. {f}Then you're funded and trade a bigger account. {s}And you get paid a split of the profits.",
   ob:[["Buy","US$50–1,100 fee","b","gray"],["Pass","Hit the target, keep the limits","p","vio"],["Funded","Trade a bigger account","f","blue"],["Split","Keep 80–90%","s","up"]].flatMap(([t,s2,c,cc],j)=>[
     {k:"vrbox",p:"a",x:.03+j*.245,y:.28,w:.2,h:.42,tag:"Step "+(j+1),t,s:s2,c:cc,at:c,ts:.95},...(j<3?[{k:"vrline",p:"a",x1:.235+j*.245,y1:.49,x2:.27+j*.245,y2:.49,arrow:true,at:"pfs"[j]}]:[])])},
  {lb:"The rules",ti:"The challenge <em>rules</em>",pn:[{id:"a",label:"A typical US$50,000 challenge"}],
   cap:"A typical challenge on a US$50,000 account: {t}make US$3,000, {d}without losing more than US$1,000 in a day, {m}or US$2,000 in total. {one}Break one rule, even once, and the account is gone, even if you were up.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.16,w:.29,h:.44,tag:"Target",t:"+US$3,000",c:"up",at:"t",ts:1.2},{k:"vrbox",p:"a",x:.355,y:.16,w:.29,h:.44,tag:"Daily loss",t:"US$1,000",c:"gold",at:"d",ts:1.2},
    {k:"vrbox",p:"a",x:.67,y:.16,w:.29,h:.44,tag:"Max loss",t:"US$2,000",c:"coral",at:"m",ts:1.2},{k:"vrbox",p:"a",x:.1,y:.7,w:.8,h:.15,t:"One breach ends the account",c:"coral",solid:true,at:"one",ts:.9}]},
  {lb:"Funded and paid",ti:"Funded, then <em>paid</em>",pn:[{id:"a",label:"A US$4,000 profit, 90% split"}],
   cap:"Once funded, you keep most of the profit. {p}Say you make US$4,000. {s}With a 90% split, US$3,600 is yours. {sim}At most retail firms the funded account is still simulated. The firm copies or hedges the trades it likes.",
   ob:[{k:"vrnum",p:"a",x:.25,y:.38,a:0,b:4000,pre:"US$",t:"Profit",at:"p"},{k:"vrnum",p:"a",x:.72,y:.38,a:0,b:3600,pre:"US$",t:"Your 90%",c:"up",at:"s"},
    {k:"vrbox",p:"a",x:.12,y:.66,w:.76,h:.16,t:"Usually still a simulated account",c:"gray",at:"sim",ts:.85}]},
  {lb:"Pass rates",ti:"Most people <em>don't</em> pass",pn:[{id:"a",label:"Reported pass rates"}],
   cap:"The real numbers are sobering. {fp}FunderPro says 7.35% of challenge buyers reach funded. {ft}FTMO's chief executive says about 8 to 10% pass. {ts}Topstep said 16.8% of its futures Combines passed in 2025.",
   ob:[["FunderPro",7.35,"7.35%","fp"],["FTMO",10,"8–10%","ft"],["Topstep",16.8,"16.8%","ts"]].map(([t,v,n,c],j)=>({k:"vrbar",p:"a",x:.12+j*.28,w:.16,y0:.8,y1:.8-v/20*.6,c:"vio",t,n,at:c}))},
  {lb:"Follow the money",ti:"Follow the <em>money</em>",pn:[{id:"a",label:"How most retail firms earn"}],
   cap:"Most retail firms earn mainly from challenge fees, {fail}because most buyers fail. {legal}That's legal, but it means the business does well when you don't. {who}So only consider it after three months or more of profitable, rule-following paper trading.",
   ob:vrStack([["Most income: challenge fees","gold","fail"],["The business does well when you fail","coral","legal"],["Only after 3+ months of profitable paper trading","up","who",{solid:true}]])},
  vrEnd([["Buy, pass, get funded, get paid","Usually an 80–90% split"],["One breach ends the account","Daily loss and max loss"],["Most buyers don't pass","Around 7–17% in reported numbers"],["Firms earn mainly from fees","Paper trade 3+ months first"]],
   "{t0}You buy a challenge, pass the rules, get funded and get paid a split. {t1}One breach ends the account. {t2}Most buyers don't pass. {t3}Firms earn mainly from fees, so paper trade for three months or more first.")
 ],quiz:[{q:"You make US$4,000 on a funded account with a 90% split. What's your share?",a:["US$400","US$3,600","US$4,000"],c:1,why:"90% of US$4,000 is US$3,600."},
  {q:"What happens if you break the daily loss limit once while you're up overall?",a:["Nothing","The account is usually closed","You get a warning"],c:1,why:"One breach ends the account at most firms, even if you were in profit."},
  {q:"Where do most retail prop firms earn most of their money?",a:["Challenge fees","Their trading profits","Advertising"],c:0,why:"Most buyers fail, so fees are the main income."}]});

/* 11.2 How accounts are lost */
vrMake({id:"w-u-lost",n:"11.2",t:"How accounts are lost: the rules",d:"The daily loss limit, the max loss, consistency rules, news bans and the other rules that end funded accounts, with the numbers worked out.",thumb:2,ch:[
  vrT("How accounts are <em>lost</em>",[["The daily loss limit","The most common way to lose"],["Max loss and consistency","The rules people forget"],["News, holds and banned methods","Read the small print"]],
   "In this video: {t0}the daily loss limit, {t1}the max loss and consistency rules, {t2}and the news, holding and strategy rules that end accounts."),
  {lb:"Daily loss",ti:"The daily loss <em>limit</em>",pn:[{id:"a",slots:10,lo:-1250,hi:450,label:"One day's P&L in US$ · made-up"}],
   cap:"The daily loss limit is the most common way to lose. {open}It usually counts open losses too, not just closed trades. {spike}Here the day is down US$700, and one news spike takes the open loss past the US$1,000 limit. {gone}The account is gone, even if the trade would have come back.",
   ob:[{k:"line",p:"a",y:0,i1:-.4,i2:9.5,st:"dot",c:"mute",label:"Start of day",lpos:"r"},{k:"line",p:"a",y:-1000,i1:-.4,i2:9.5,st:"key",c:"coral",label:"Daily limit −US$1,000",lpos:"l",below:true},
    {...vrPath("a",[0,200,-100,-300,-500,-700],{c:"ink2",w:2.4}),at:"open"},{...vrPath("a",[-700,-1080,-600],{i0:5,c:"coral",w:2.4}),at:"spike"},
    {k:"mark",p:"a",i:6,y:-1080,label:"Breached",pos:"r",c:"coral",at:"gone"}]},
  {lb:"Max loss",ti:"The <em>max loss</em>",pn:[{id:"a",label:"Static vs trailing"}],
   cap:"The max loss is the total drawdown limit. {st}A static one is fixed below your starting balance. {tr}A trailing one follows your highest balance up, so profits raise the floor. {more}Trailing drawdowns fail far more accounts. We cover them next.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.18,w:.44,h:.5,tag:"Static",t:"Floor stays put",s:"Easiest to survive",c:"up",at:"st"},{k:"vrbox",p:"a",x:.52,y:.18,w:.44,h:.5,tag:"Trailing",t:"Floor follows your peak",s:"Fails more accounts",c:"coral",at:"tr"},
    {k:"vrbox",p:"a",x:.14,y:.76,w:.72,h:.13,t:"Know which one your firm uses",c:"gold",at:"more",ts:.85}]},
  {lb:"Consistency",ti:"The <em>consistency</em> rule",pn:[{id:"a",label:"US$2,000 profit over 5 days · 30% limit"}],
   cap:"Many firms have a consistency rule. {d}Your best day can't be more than a set share of your total profit, often 30 to 50%. {b}Here the best day is US$1,200 out of US$2,000. That's 60%. {need}With a 30% limit, you'd need US$4,000 of total profit before a payout.",
   ob:[...[1200,300,200,150,150].map((v,j)=>({k:"vrbar",p:"a",x:.08+j*.12,w:.08,y0:.8,y1:.8-v/1300*.58,c:j?"vio":"coral",n:"US$"+v.toLocaleString("en-AU"),ns:.72,t:"Day "+(j+1),tsz:.72,at:"d"})),
    {k:"vrbox",p:"a",x:.7,y:.16,w:.27,h:.28,t:"Best day 60%",s:"1,200 ÷ 2,000",c:"coral",at:"b"},{k:"vrbox",p:"a",x:.7,y:.5,w:.27,h:.28,t:"Need US$4,000",s:"1,200 ÷ 30%",c:"gold",at:"need"}]},
  {lb:"News and holds",ti:"News, holds and <em>banned</em> methods",pn:[{id:"a",label:"Read the small print"}],
   cap:"{n}Many funded accounts ban opening or closing trades within a few minutes of high-impact news. {w}Some must be flat before the weekend. {b}And methods like martingale, high-frequency tricks or copying trades between people are banned.",
   ob:vrB3(["n","w","b"],[["News","2–5 minutes either side","Can cancel profit","coral"],["Holds","Flat before the weekend","At some firms","gold"],["Banned","Martingale, HFT, copying","Check the list","vio"]])},
  {lb:"Your defence",ti:"Your <em>defence</em>",pn:[{id:"a",label:"Put these in your plan"}],
   cap:"{h}Set your own daily stop at half the firm's limit. {n}Stay flat around high-impact news. {r}And read the firm's rules page before you buy, and again before every payout.",
   ob:vrB3(["h","n","r"],[["Daily stop","Half the firm's limit","US$500 of US$1,000","up"],["News","Flat around releases","","gold"],["Rules page","Read it twice","Before buying and payout","vio"]])},
  vrEnd([["The daily limit counts open losses","One spike can end it"],["Trailing max loss is the hardest","Know your firm's type"],["Consistency can block payouts","Best day ÷ total profit"],["News bans and banned methods","Read the rules page"]],
   "{t0}The daily limit usually counts open losses, so one spike can end it. {t1}Trailing max loss is the hardest kind. {t2}Consistency rules can block a payout. {t3}And news bans and banned methods are in the small print.")
 ],quiz:[{q:"Total profit is US$2,000 and your best day was US$1,200. With a 30% consistency limit, what total profit do you need?",a:["US$3,000","US$4,000","US$2,400"],c:1,why:"US$1,200 must be no more than 30% of the total, so the total must reach US$1,200 ÷ 0.3 = US$4,000."},
  {q:"Does the daily loss limit usually include open losses?",a:["Yes","No, only closed trades","Only on Fridays"],c:0,why:"Most firms count floating losses, so a spike can breach it before you close."},
  {q:"A sensible personal daily stop with a US$1,000 firm limit is…",a:["US$1,000","US$500","No stop"],c:1,why:"Half the firm's limit leaves room for slippage and a bad spike."}]});

/* 11.3 Futures drawdown types */
{const BAL=[50000,50600,50300,50900,50500],D=2000;
 vrMake({id:"w-u-dd",n:"11.3",t:"Futures drawdown types and the buffer",d:"Static, end-of-day trailing and intraday trailing drawdown, worked through day by day, and how to build a buffer before you size up.",thumb:3,ch:[
  vrT("Drawdown types and the <em>buffer</em>",[["Static drawdown","The floor never moves"],["End-of-day and intraday trailing","The floor follows your profits"],["The buffer","Distance from your balance to the floor"]],
   "In this video: {t0}static drawdown, {t1}the two kinds of trailing drawdown, {t2}and the buffer that keeps one bad day from ending the account."),
  {lb:"Static",ti:"Static: the floor <em>never moves</em>",pn:[{id:"a",slots:5,lo:47500,hi:51200,label:"US$50,000 account · US$2,000 drawdown"}],
   cap:"With a static drawdown, the floor never moves. {f}A US$50,000 account with a US$2,000 drawdown fails at US$48,000, always. {b}Your balance can go up and down above it. This is the easiest kind to survive.",
   ob:[{k:"line",p:"a",y:48000,i1:-.4,i2:4.5,st:"key",c:"coral",label:"Floor US$48,000",lpos:"l",below:true,at:"f"},{...vrPath("a",BAL,{c:"gold",w:2.6}),at:"b"},{k:"text",p:"a",i:2,y:51000,t:"Balance",c:"gold",pill:true,at:"b"}]},
  {lb:"End of day",ti:"End-of-day <em>trailing</em>",pn:[{id:"a",slots:5,lo:47500,hi:51200,label:"Floor moves up at each daily close"}],
   cap:"With end-of-day trailing, the floor moves up only at the daily close. {d1}Day 1 closes at US$50,600, so the floor rises to US$48,600. {d3}Day 3 closes at US$50,900, so the floor rises to US$48,900. {dn}It never moves back down.",
   ob:[{...vrPath("a",BAL,{c:"gold",w:2.6})},{...vrPath("a",[48000,48600,48600,48900,48900],{c:"blue",w:2.4}),at:"d1"},
    {k:"mark",p:"a",i:1,y:48600,label:"48,600",pos:"b",c:"blue",at:"d1"},{k:"mark",p:"a",i:3,y:48900,label:"48,900",pos:"b",c:"blue",at:"d3"},{k:"text",p:"a",i:3.6,y:47800,t:"Never moves down",c:"blue",at:"dn"}]},
  {lb:"Intraday",ti:"Intraday trailing: the <em>surprise</em>",pn:[{id:"a",slots:8,lo:47500,hi:51600,label:"One trade, live · made-up"}],
   cap:"Intraday trailing follows your highest balance live, including open profit. {up}A trade goes US$1,200 into profit. {fl}The floor moves up US$1,200, to US$49,200. {be}Then the trade comes back to breakeven. {cut}You made nothing, but your buffer shrank from US$2,000 to US$800.",
   ob:[{...vrPath("a",[50000,50400,50800,51200],{c:"gold",w:2.6}),at:"up"},{...vrPath("a",[48000,48400,48800,49200],{c:"coral",w:2.4}),at:"fl"},
    {...vrPath("a",[51200,50800,50300,50000],{i0:3,c:"gold",w:2.6}),at:"be"},{...vrPath("a",[49200,49200,49200,49200,49200],{i0:3,c:"coral",w:2.4}),at:"be"},
    {k:"brace",p:"a",i:6.4,y1:50000,y2:49200,t:"Buffer US$800",side:"r",c:"coral",at:"cut"},{k:"text",p:"a",i:3,y:51450,t:"+US$1,200 open",c:"gold",pill:true,at:"up"}]},
  {lb:"Where it stops",ti:"Where trailing <em>stops</em>",pn:[{id:"a",label:"At many futures firms"}],
   cap:"At many firms, the trailing stops once the floor reaches your starting balance. {lock}On a US$50,000 account, once you've made US$2,000, the floor locks at US$50,000. {after}From then on it behaves like a static drawdown.",
   ob:vrStack([["Floor rises with profits…","coral","lock"],["…until it reaches US$50,000","gold","lock"],["Then it stays put, like static","up","after",{solid:true}]])},
  {lb:"The buffer",ti:"Build a <em>buffer</em>",pn:[{id:"a",label:"Distance from balance to floor"}],
   cap:"Your buffer is the distance between your balance and the floor. {b}At the start it's only your drawdown, US$2,000. {r}A common rule: never risk more than 20 to 25% of your current buffer on one trade. {n}With a US$2,000 buffer, that's US$400 to US$500 at most.",
   ob:[{k:"vrnum",p:"a",x:.3,y:.36,a:0,b:2000,pre:"US$",t:"Buffer",at:"b"},{k:"vrnum",p:"a",x:.72,y:.36,a:0,b:500,pre:"≤ US$",t:"Max risk (25%)",c:"coral",at:"r"},
    {k:"vrbox",p:"a",x:.12,y:.64,w:.76,h:.16,t:"Grow the buffer before you size up",c:"up",at:"n",ts:.85}]},
  vrEnd([["Static: the floor never moves","Easiest to survive"],["End-of-day: moves at the daily close","Based on your closing balance"],["Intraday: follows open profit live","A round trip shrinks your buffer"],["Risk 20–25% of the buffer at most","Grow it before sizing up"]],
   "{t0}A static floor never moves. {t1}An end-of-day floor moves up at each daily close. {t2}An intraday floor follows open profit live, so a round trip shrinks your buffer. {t3}Risk no more than a quarter of your buffer on one trade.")
 ],quiz:[{q:"Static drawdown: US$50,000 account, US$2,000 drawdown. Where is the floor after you make US$1,000?",a:["US$48,000","US$49,000","US$50,000"],c:0,why:"A static floor never moves."},
  {q:"Intraday trailing: a trade reaches +US$1,200 open profit, then closes at breakeven. What happened to your buffer?",a:["Nothing","It shrank by US$1,200","It grew"],c:1,why:"The floor followed the open profit up and doesn't come back down."},
  {q:"Your buffer is US$2,000. Using the 25% rule, what's the most you'd risk on one trade?",a:["US$200","US$500","US$2,000"],c:1,why:"25% of US$2,000 is US$500."}]});}

/* 11.4 Prop firm lab */
vrMake({id:"w-u-proplab",n:"11.4",t:"Prop firm lab: simulate a challenge",d:"How the simulator works: your win rate, reward-to-risk and risk per trade run through thousands of challenges, and how to read the pass rate and expectancy.",thumb:3,ch:[
  vrT("Simulate a <em>challenge</em>",[["Your numbers in","Win rate, R and risk per trade"],["Thousands of challenges","Random order, same odds"],["Read the results","Pass rate, failures, expectancy"]],
   "In this video: {t0}which of your numbers go into the simulator, {t1}how it runs thousands of challenges, {t2}and how to read what comes out."),
  {lb:"Your inputs",ti:"Your <em>numbers</em> go in",pn:[{id:"a",label:"From your journal, not your hopes"}],
   cap:"The simulator needs your real numbers from your journal. {w}A 45% win rate. {r}An average win of 2R. {k}And US$200 of risk per trade, on a US$50,000 account with a US$2,000 drawdown and a US$3,000 target.",
   ob:vrB3(["w","r","k"],[["Win rate","45%","From 50+ trades","vio"],["Average win","2R","Losses are 1R","up"],["Risk per trade","US$200","10% of the drawdown","gold"]])},
  {lb:"Expectancy",ti:"First, the <em>expectancy</em>",pn:[{id:"a",label:"45% wins at 2R, 55% losses at 1R"}],
   cap:"First, work out the expectancy. {w}45% of trades win 2R: that's 0.9R. {l}55% lose 1R: that's 0.55R. {e}0.9 minus 0.55 is +0.35R per trade. Positive, so it's worth simulating.",
   ob:vrStack([["Wins: 0.45 × 2R = <em>0.9R</em>","up","w"],["Losses: 0.55 × 1R = <em>0.55R</em>","coral","l"],["Expectancy: <em>+0.35R</em> per trade","gold","e",{solid:true}]])},
  {lb:"Many runs",ti:"Thousands of <em>challenges</em>",pn:[{id:"a",slots:30,lo:47600,hi:53400,label:"Sample runs · +US$400 wins, −US$200 losses"}],
   cap:"The lab plays out thousands of challenges with your odds, each in a random order. {pass}Some runs climb to the US$53,000 target. {fail}Others hit a losing streak and breach the floor. {same}Same strategy, same odds. Only the order of wins and losses changes.",
   ob:[{k:"line",p:"a",y:53000,i1:-.4,i2:29.5,st:"key",c:"up",label:"Target US$53,000",lpos:"l"},{k:"line",p:"a",y:48000,i1:-.4,i2:29.5,st:"key",c:"coral",label:"Floor US$48,000",lpos:"l",below:true},
    ...[["WLWWLWWLWWLWWLW","up","pass"],["WWLWLWLWWLWWLWW","up","pass"],["LWLLLLLLWLLLLLLL","coral","fail"],["LLWLWWLWLWWWLWW","vio","same"]].map(([q,c,at])=>{let b=50000;const v=[b];for(const x of q){b+=x==="W"?400:-200;v.push(b);}return {...vrPath("a",v,{c,w:2}),at};})]},
  {lb:"Reading results",ti:"Reading the <em>results</em>",pn:[{id:"a",label:"What the lab reports"}],
   cap:"The lab reports how often you pass, {dd}how often you fail on drawdown, {dl}on the daily limit, {to}or by running out of days. {streak}It also tells you how many losses in a row end the challenge. Here, ten losses of US$200 reach the US$2,000 limit.",
   ob:[["Pass","up",0],["Fail: drawdown","coral","dd"],["Fail: daily limit","gold","dl"],["Out of days","gray","to"]].map(([t,c,at],j)=>({k:"vrbox",p:"a",x:.03+j*.245,y:.2,w:.22,h:.34,t,c,at,ts:.9})).concat([{k:"vrbox",p:"a",x:.1,y:.64,w:.8,h:.18,t:"10 × US$200 = US$2,000: ten losses end it",c:"coral",solid:true,at:"streak",ts:.85}])},
  {lb:"What to change",ti:"What to <em>change</em>",pn:[{id:"a",label:"Levers you control"}],
   cap:"If the pass rate is low, {r}lower your risk per trade first. {e}Then improve your edge in the journal, not in the simulator. {m}It's a model of your inputs, not a prediction, and real results are usually a little worse.",
   ob:vrB3(["r","e","m"],[["Lower risk","Survive longer streaks","First lever","up"],["Better edge","Prove it in the journal","Not in the lab","vio"],["It's a model","Real results are worse","Leave a margin","gold"]])},
  vrEnd([["Use real journal numbers","Win rate, average R, risk"],["Check expectancy first","Win% × R − loss% × 1"],["Many runs show the range","Same odds, different order"],["Lower risk is the first lever","It's a model, not a promise"]],
   "{t0}Use your real journal numbers. {t1}Check the expectancy first. {t2}Thousands of runs show how luck changes the result. {t3}Lowering risk is the first lever, and remember it's a model, not a promise.")
 ],quiz:[{q:"45% wins at 2R and 55% losses at 1R. What's the expectancy?",a:["+0.35R","+0.9R","−0.1R"],c:0,why:"0.45 × 2 − 0.55 × 1 = 0.9 − 0.55 = +0.35R."},
  {q:"Risk is US$200 per trade and the drawdown is US$2,000. How many losses in a row end the challenge?",a:["5","10","20"],c:1,why:"10 × US$200 = US$2,000."},
  {q:"Your simulated pass rate is low. What's the first thing to change?",a:["Risk per trade","Your win rate in the settings","Buy two challenges"],c:0,why:"Lower risk lets you survive longer losing streaks; your win rate has to be proven in the journal."}]});

/* 11.5 Tax in Australia */
vrMake({id:"w-u-tax",n:"11.5",t:"Tax in Australia",d:"How prop firm payouts and trading profits are taxed for an Australian resident, the records to keep from day one, and when to see a tax agent. General information, not tax advice.",thumb:2,ch:[
  vrT("Tax on your <em>trading</em>",[["Payouts are income","Taxed at your normal rate"],["Investor or trader","How the ATO decides"],["Records from day one","And a registered tax agent"]],
   "General information, not tax advice. In this video: {t0}how prop firm payouts are taxed, {t1}the difference between an investor and a trader, {t2}and the records to keep from day one."),
  {lb:"Payouts are income",ti:"Payouts are <em>income</em>",pn:[{id:"a",label:"For an Australian resident"}],
   cap:"For an Australian resident, prop firm payouts are assessable income, {w}including money from overseas firms. {rate}They're taxed at your marginal rate, the same as wages. {conv}Payouts arrive in US dollars, so record each one converted on the day you receive it.",
   ob:vrStack([["Prop payouts = assessable income","vio","w"],["Taxed at your marginal rate, like wages","gold","rate"],["Record each US$ payout converted on the day","blue","conv"]])},
  {lb:"Rates",ti:"Marginal <em>rates</em>",pn:[{id:"a",label:"2026–27 resident rates, plus 2% Medicare levy"}],
   cap:"Australia taxes income in steps. {r}The 2026–27 resident rates are 0, 15, 30, 37 and 45%, {m}plus a 2% Medicare levy for most people. {mg}Only the income inside each step is taxed at that step's rate.",
   ob:[["0%",0],["15%",15],["30%",30],["37%",37],["45%",45]].map(([n,v],j)=>({k:"vrbar",p:"a",x:.08+j*.18,w:.12,y0:.8,y1:.8-Math.max(.02,v/50*.6),c:"vio",n,at:"r"})).concat([{k:"vrbox",p:"a",x:.05,y:.14,w:.36,h:.14,t:"+ 2% Medicare levy",c:"gold",at:"m",ts:.85},{k:"vrtext",p:"a",x:.05,y:.86,w:.9,h:.08,t:"Each step only taxes the income inside it",size:.85,align:"center",c:"mute",at:"mg"}])},
  {lb:"Investor or trader",ti:"Investor or <em>trader</em>?",pn:[{id:"a",label:"How the ATO decides"}],
   cap:"{inv}Most hobby share traders are investors, taxed under capital gains rules. {tr}A trader runs a business, so profits are income, and costs and losses may be deductible. {test}The ATO looks at your intent, how often and how much you trade, your records and the time you spend.",
   ob:[{k:"vrbox",p:"a",x:.04,y:.16,w:.44,h:.48,tag:"Investor",t:"Capital gains rules",s:"Most hobby traders",c:"blue",at:"inv"},{k:"vrbox",p:"a",x:.52,y:.16,w:.44,h:.48,tag:"Trader",t:"Business income",s:"Costs may be deductible",c:"vio",at:"tr"},
    {k:"vrbox",p:"a",x:.08,y:.72,w:.84,h:.15,t:"Intent, frequency, volume, records, time",c:"gold",at:"test",ts:.85}]},
  {lb:"Records",ti:"Records from <em>day one</em>",pn:[{id:"a",label:"Keep for five years"}],
   cap:"Keep records from day one. {t}Every trade: date, market, size, price and fees. {p}Prop firm invoices and payout confirmations. {y}Keep them for five years. The tax year runs from 1 July to 30 June.",
   ob:vrB3(["t","p","y"],[["Every trade","Date, size, price, fees","The journal export helps","vio"],["Prop firm","Invoices and payouts","Fees may be deductible","gold"],["Five years","1 July to 30 June","Tax year","up"]])},
  {lb:"Don't do this",ti:"What's <em>not</em> legal",pn:[{id:"a",label:"The ATO gets data from brokers and banks"}],
   cap:"{n}Not declaring payouts or overseas gains is not legal. {f}Neither is trading in a family member's name to use their lower rate, {w}or claiming fake deductions. The ATO gets data from brokers, exchanges and banks. {ag}Once you trade regularly, use a registered tax agent.",
   ob:[...vrB3(["n","f","w"],[["Hiding income","Payouts, overseas gains","","coral"],["Someone else's name","To use a lower rate","","coral"],["Fake deductions","Costs you didn't have","","coral"]]).map(o=>({...o,h:.44})),{k:"vrbox",p:"a",x:.14,y:.72,w:.72,h:.14,t:"Use a registered tax agent",c:"up",solid:true,at:"ag",ts:.85}]},
  vrEnd([["Prop payouts are income","Taxed at your marginal rate"],["Investor or trader changes the rules","The ATO looks at how you trade"],["Keep every record for five years","Convert each payout on the day"],["General information only","Confirm with a registered tax agent"]],
   "{t0}Prop payouts are income, taxed at your marginal rate. {t1}Whether you're an investor or a trader changes the rules. {t2}Keep every record for five years. {t3}This is general information, so confirm your situation with a registered tax agent.")
 ],quiz:[{q:"How are prop firm payouts usually taxed for an Australian resident?",a:["Tax-free because the firm is overseas","As assessable income at your marginal rate","Only if over US$10,000"],c:1,why:"Residents are taxed on worldwide income, and payouts are ordinary income."},
  {q:"How long should you keep trading records?",a:["One year","Five years","Until you stop trading"],c:1,why:"The ATO generally expects records to be kept for five years."},
  {q:"Which of these is NOT legal?",a:["Using a registered tax agent","Trading in a family member's name to use their lower rate","Keeping every payout confirmation"],c:1,why:"Income must be declared by the person who earns it."}]});

/* practice units: a short "how to do this exercise" video (5 chapters, about 40 seconds) */
function vrPractice(n,id,t,d,where,steps,done,quiz){const cue=["a","b","c"];
  vrMake({id,n,t,d,thumb:1,ch:[
   {lb:"The exercise",b:"Practice",ti:(x=>x[0].toUpperCase()+x.slice(1))(t.replace(/^Practice: /,"")).replace(/(\S+)$/,"<em>$1</em>"),pn:[{id:"a",label:"How this practice works"}],
    cap:`This is a practice unit. {w}You'll do it on the ${where} page, {s}in three steps.`,
    ob:[{k:"vrbox",p:"a",x:.1,y:.18,w:.8,h:.28,tag:"Where",t:where,c:"vio",at:"w",ts:1.1},{k:"vrbox",p:"a",x:.1,y:.56,w:.8,h:.26,tag:"How",t:"Three steps, then mark it done",c:"gold",at:"s"}]},
   ...steps.map(([h,s2,cap],j)=>({lb:"Step "+(j+1),b:"Step "+(j+1),ti:h.replace(/(\S+)$/,"<em>$1</em>"),pn:[{id:"a",label:"Step "+(j+1)+" of 3"}],cap:"{x}"+cap,
     ob:[{k:"vrnum",p:"a",x:.5,y:.26,a:0,b:j+1,t:"Step",c:"vio",at:0},{k:"vrbox",p:"a",x:.08,y:.42,w:.84,h:.42,t:h,s:s2,c:["vio","gold","up"][j],at:"x",ts:1.05}]})),
   {lb:"Done when",b:"Done when",ti:"You're done <em>when…</em>",pn:[{id:"a",label:"Finish line"}],cap:"{d}"+done[1]+" {m}Then tap Mark done, or the unit completes when this video ends.",
    ob:[{k:"vrbox",p:"a",x:.08,y:.16,w:.84,h:.42,tag:"Finish line",t:done[0],c:"up",at:"d",ts:1.05},{k:"vrbox",p:"a",x:.2,y:.68,w:.6,h:.14,t:"Then: Mark done",c:"vio",solid:true,at:"m",ts:.9}]}],
   quiz});}
vrPractice("1.6","w-u-p-m1","Check yourself: how markets work","A short guide to the module 1 check: answer five coach questions on auctions, pips, contract values and sessions without notes.","Coach",
 [["Start the coach quiz","Tap Start with the coach","Tap Start with the coach above. It asks five questions, one at a time."],["Answer without notes","Auctions, pips, contracts, sessions","Answer each one without looking anything up. Guessing is fine. It shows you what to review."],["Review what you missed","Rewatch that unit","For any answer you missed, go back to that unit and rewatch its video."]],
 ["Five answers, misses reviewed","You're done when you've answered all five and reviewed anything you missed."],
 [{q:"How many questions does the module 1 check ask?",a:["Three","Five","Ten"],c:1,why:"The coach asks five questions, one at a time."},{q:"Should you use notes?",a:["Yes, always","No, answer from memory","Only for the hard ones"],c:1,why:"Answering from memory shows what you really know."},{q:"You miss a question on pips. What next?",a:["Move on","Rewatch the forex unit","Start module 1 again"],c:1,why:"Go back to the unit that teaches it."}]);
vrPractice("2.9","w-u-p-m2","Practice: read 20 candles in the trainer","How to use the trainer to read 20 candles one at a time and name the core patterns.","Trainer",
 [["Open a fresh chart","Trainer, new chart","Open the Trainer and start a new simulated chart."],["Step one candle at a time","Next candle, then name it","Tap Next candle. Before the next one, say what you see: engulfing, pin bar, inside bar, doji or nothing."],["Write down the ones you saw","Pattern and location","Note each pattern and where it formed: at a level, or in the middle of nowhere."]],
 ["20 candles named","You're done when you've stepped through 20 candles and named each core pattern you saw."],
 [{q:"How should you move through the chart?",a:["Skip to the end","One candle at a time","Zoom out first"],c:1,why:"Stepping one candle at a time stops you from seeing the future."},{q:"Besides the pattern name, what should you note?",a:["Where it formed","The candle colour only","Nothing"],c:0,why:"Location matters more than shape."},{q:"How many candles is the target?",a:["5","20","100"],c:1,why:"Twenty candles, naming each core pattern."}]);
vrPractice("3.8","w-u-p-m3","Practice: size 5 trades by hand","How to use the position size calculator, then repeat the maths on paper for five trades.","Risk",
 [["Pick five trades","Different stops and markets","Choose five made-up trades with different stop distances, for example on MNQ and MGC."],["Use the calculator","Risk ÷ (stop × US$ per point)","Put each one into the calculator: money at risk divided by the stop times the dollars per point."],["Repeat it on paper","Match the calculator","Now work out each size by hand. Your answer should match the calculator."]],
 ["Five sizes that match","You're done when all five hand answers match the calculator."],
 [{q:"US$200 risk, 25-point stop, MNQ at US$2 a point. How many contracts?",a:["2","4","8"],c:1,why:"25 × US$2 = US$50; US$200 ÷ US$50 = 4."},{q:"What's the sizing formula?",a:["Risk ÷ (stop × US$ per point)","Account ÷ 10","Stop × risk"],c:0,why:"Dollar risk divided by the dollar risk of one contract."},{q:"Your hand answer doesn't match the calculator. What do you do?",a:["Ignore it","Find the mistake before moving on","Use the bigger number"],c:1,why:"The point is to be able to size without the tool."}]);
vrPractice("4.8","w-u-p-m4","Practice: name the trend on 3 charts","How to label the phase and the last swing highs and lows on three fresh trainer charts.","Trainer",
 [["Open three fresh charts","One at a time","Open a new trainer chart. You'll do this three times."],["Mark the swings","Last highs and lows","Mark the last three or four swing highs and swing lows."],["Write the phase","UP, DOWN or RANGE","Higher highs and higher lows: UP. Lower highs and lower lows: DOWN. Anything else: RANGE."]],
 ["Three charts labelled","You're done when all three charts have a phase and marked swings."],
 [{q:"Higher highs and higher lows means…",a:["UP","DOWN","RANGE"],c:0,why:"That's an uptrend."},{q:"The swings don't line up either way. What's the phase?",a:["UP","RANGE","DOWN"],c:1,why:"If it's neither clean pattern, call it a range."},{q:"How many charts?",a:["One","Three","Ten"],c:1,why:"Three fresh charts."}]);
vrPractice("5.10","w-u-p-m5","Practice: mark 3 levels on 3 charts","How to mark support, resistance and one zone on three charts without help.","Trainer",
 [["Zoom out first","The bigger picture","On each chart, zoom out so you can see the main turning points."],["Mark support and resistance","Two or more reactions","Mark a support and a resistance where price turned at least twice."],["Add one zone","An area, not a line","Draw one zone that covers the wicks and bodies of a turn."]],
 ["Three levels on three charts","You're done when each of three charts has a support, a resistance and a zone."],
 [{q:"How many reactions make a level worth marking?",a:["One","Two or more","Five or more"],c:1,why:"At least two clear reactions."},{q:"A zone is…",a:["A thin line","A price area","An indicator"],c:1,why:"A zone covers an area, not one exact price."},{q:"Where do you start?",a:["Zoomed out","On the 1 minute chart","On the last candle"],c:0,why:"The main levels show on the bigger picture."}]);
vrPractice("6.8","w-u-p-m6","Practice: 50 trainer trades with one playbook","How to take 50 trainer trades with only the trend pullback rules and track your total R.","Trainer",
 [["Read your rules first","Trend pullback playbook","Before each session, reread the trend pullback rules: trend, pullback, trigger, stop, target."],["Only take valid setups","Skip everything else","Take a trade only when every rule is met. Skipping is part of the practice."],["Log the result in R","Win, loss, total","Write each result in R. After 50 trades, add them up."]],
 ["50 trades, total R positive","You're done after 50 trades. Aim for a positive total R."],
 [{q:"Which trades do you take?",a:["Any that look good","Only ones that meet every trend pullback rule","One of each setup"],c:1,why:"One playbook, every rule."},{q:"How do you record results?",a:["In dollars","In R","Wins only"],c:1,why:"R lets you compare trades fairly."},{q:"What's the goal after 50 trades?",a:["A positive total R","50 wins","No losses"],c:0,why:"Losses are normal; the total is what counts."}]);
vrPractice("7.14","w-u-p-m7","Practice: price action flashcards","How to work through the price action flashcard deck until you know every card.","Flashcards",
 [["Answer before flipping","Say it out loud","Read the question and answer it before you flip the card."],["Sort what you missed","Again pile","Cards you got wrong go back into the deck."],["Repeat until clean","Every card right","Keep going until you get every card right in one pass."]],
 ["Every card right","You're done when you get through the whole deck without a miss."],
 [{q:"When do you flip a card?",a:["Straight away","After you've answered","Never"],c:1,why:"Answering first is what builds memory."},{q:"What happens to cards you miss?",a:["They go back in the deck","They're deleted","Nothing"],c:0,why:"You repeat them until they stick."},{q:"When are you done?",a:["After one pass","When every card is right in one pass","After 10 minutes"],c:1,why:"The goal is the whole deck without a miss."}]);
vrPractice("8.10","w-u-p-m8","Practice: plan one NQ session top-down","How to write a 4 hour, 1 hour and 5 minute plan before a New York open, then check it afterwards.","Live markets",
 [["4 hour: the draw","Where is price heading?","Before the New York open, mark the 4 hour draw: the high or low price is likely heading for."],["1 hour: the levels","Liquidity and ranges","On the 1 hour, mark the levels and any stacked highs or lows."],["5 minute: the trigger","What must happen first","Write what the 5 minute must show before you'd enter, and where the stop goes."]],
 ["Plan written, then checked","You're done when you've written the plan before the open and checked it after the session."],
 [{q:"Which chart gives the draw?",a:["4 hour","1 minute","Weekly only"],c:0,why:"The highest timeframe in the plan sets the direction."},{q:"When do you write the plan?",a:["After the session","Before the New York open","During a trade"],c:1,why:"A plan made in advance can't be bent by emotion."},{q:"What do you do after the session?",a:["Nothing","Check what was right and wrong","Delete the plan"],c:1,why:"Checking it is how you improve."}]);
vrPractice("9.9","w-u-p-m9","Practice: check the week's high-impact news","How to list the week's high-impact releases in Sydney time every Monday and plan to be flat for them.","News",
 [["Open the calendar on Monday","High impact only","Every Monday, open the News page and filter to high-impact US releases."],["Write them in Sydney time","Day and time","List each one with its day and its time in Sydney, like CPI at 11:30 pm."],["Plan to be flat","Before and after","Plan to have no open trades from a few minutes before each release until it settles."]],
 ["Two weeks of lists","You're done after listing the high-impact news for two weeks in a row."],
 [{q:"Which releases do you list?",a:["Every release","High-impact ones","None"],c:1,why:"High-impact releases cause the big spikes."},{q:"Which time zone?",a:["New York","Sydney","London"],c:1,why:"Your own time zone, so you know when to be flat."},{q:"What's the plan around each release?",a:["Double your size","Be flat","Move your stop away"],c:1,why:"Spreads widen and fills slip around big news."}]);
vrPractice("10.4","w-u-p-m10a","Practice: set up your journal","How to set up your journal so every trade has a setup, a result in R and a plan check.","Journal",
 [["Add your first trade","Trainer or paper trade","Open the Journal and add a trade from the trainer or paper trading."],["Fill in the key fields","Setup, R, plan followed?","Write the setup name, the result in R, and whether you followed your plan."],["Add a screenshot and a note","How you felt","Add a chart screenshot and one line on how you felt."]],
 ["Every trade logged","You're done when every trainer and paper trade this week is in the journal."],
 [{q:"What result unit should you log?",a:["R","Dollars only","Pips only"],c:0,why:"R makes trades of any size comparable."},{q:"Which field shows discipline?",a:["Plan followed: yes or no","Account balance","Time of day"],c:0,why:"It shows whether results came from your rules."},{q:"Which trades go in?",a:["Only winners","Every trainer and paper trade","Only big ones"],c:1,why:"Leaving trades out ruins the data."}]);
vrPractice("10.5","w-u-p-m10b","Practice: weekly review with the coach","How to run a weekly review with the coach and change at most one rule.","Coach",
 [["Start the review","Tap Start with the coach","Once a week, tap Start with the coach. It asks the seven review questions one at a time."],["Look at losers and rule breaks","Every one","Go through every losing trade and every rule-breaking trade from the week."],["Change one rule at most","Then test it","Pick at most one rule to change, and test it for the next 30 trades."]],
 ["One review a week","You're done when you've finished a review this week and written down any rule change."],
 [{q:"How often do you review?",a:["Every trade","Once a week","Once a year"],c:1,why:"Weekly is often enough to learn and slow enough to have data."},{q:"Which trades do you look at?",a:["Only winners","Losers and rule breaks","None"],c:1,why:"That's where the lessons are."},{q:"How many rules can you change?",a:["At most one","Three","All of them"],c:0,why:"One at a time, so you can tell if it helped."}]);
vrPractice("10.6","w-u-p-m10c","Practice: 30 paper trades with one strategy","How to paper trade one playbook for 30 or more trades over at least a month, journaling each one.","Journal",
 [["One playbook only","Same rules every time","Use only the playbook you chose. Same rules every trade."],["Paper trade live charts","No real money","Take each valid setup on live charts with paper money."],["Journal every trade","Then review weekly","Log each one, and review every week."]],
 ["30+ trades over a month","You're done at 30 or more journaled paper trades over at least a month."],
 [{q:"How many strategies?",a:["One","Two","As many as possible"],c:0,why:"One playbook gives clean data."},{q:"What's the minimum?",a:["10 trades","30 trades over at least a month","One week"],c:1,why:"You need a real sample and time."},{q:"What money do you use?",a:["Real money","Paper money","A funded account"],c:1,why:"This stage is paper trading."}]);
vrPractice("11.6","w-u-p-m11","The live-readiness gate","How to work through the readiness checklist honestly before real money or a paid challenge.","Learning path",
 [["Open the readiness list","Learning path","Open the Learning path and scroll to the readiness checklist."],["Tick only what's true","With journal proof","Tick each check only if your journal proves it."],["Any gap? Keep paper trading","No exceptions","If any check is unticked, keep paper trading. Then risk 0.5% per trade when you start."]],
 ["Every check passes","You're done when every readiness check is honestly ticked."],
 [{q:"When can you tick a check?",a:["When you feel ready","When your journal proves it","When a friend says so"],c:1,why:"Proof, not feelings."},{q:"One check is still unticked. What now?",a:["Start anyway","Keep paper trading","Buy two challenges"],c:1,why:"Every check must pass first."},{q:"What risk per trade when you start?",a:["0.5%","5%","10%"],c:0,why:"Start small, same strategy, no changes."}]);
vrPractice("2.8","w-u-p-lib","The pattern library (all 24)","How to skim the 24-pattern library: learn the names, keep the core four first.","Candlesticks",
 [["Skim the names","All 24 patterns","Scroll the library once and read each pattern's name and picture."],["Filter to Core","The ones that matter","Use the Core filter. Those are the ones to master first."],["Open one a day","Read its page","Open one extra pattern a day and read its lesson and rules."]],
 ["You know the names","You're done when you've skimmed all 24 and can name the core four on a chart."],
 [{q:"Which patterns do you master first?",a:["All 24 at once","The core ones","The rarest ones"],c:1,why:"The core patterns cover most of what you'll see."},{q:"What matters more than a pattern's shape?",a:["Its location","Its colour","Its name"],c:0,why:"Location beats shape."},{q:"Is this unit required?",a:["Yes","No, it's optional","Only for forex"],c:1,why:"It's an optional reading unit."}]);

/* pattern, concept and playbook pages that already open with a video (2.3–2.6, 4.4, 4.6, 5.2, 5.5, 5.7, 5.8, 6.x, 7.13, 8.2, 8.6):
   finishing that video completes the unit too */
[["candles","c-","#pPlayer",sub=>sub],["pa","p-","#paPlayer",sub=>PA_SCENE[sub]],["strategies","s-","#sPlayer",sub=>PLAY_SCENE[sub]]].forEach(([pg,pre,host,keyOf])=>{const f=AFTER[pg];if(!f)return;
 AFTER[pg]=function(sub){const n0=cleanup.length,r=f.apply(this,arguments);try{if(sub&&cleanup.length===n0+1){const u=SYU.find(x=>x.hash===pre+sub),key=keyOf(sub);if(u&&key&&!VR.byUnit[u.n]&&$(host)){
  /* replace the player the page just mounted (stop it first) with one that reports the end */
  const off=cleanup.pop();if(typeof off==="function")off();
  mountPlayer(host,key,{autoplay:false,onEnd:()=>{if(!S.done.includes(u.key)){S.done=[...S.done,u.key];save();toast(`Video watched: unit ${u.n} is done`);}}});}}}catch(e){console.error(e);}return r;};});
