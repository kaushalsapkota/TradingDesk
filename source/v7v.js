/* =====================================================================
   v7 V : lesson video review
   1. every lesson gets a title card chapter and a "Key takeaways" chapter
   2. classic candle lessons are drawn by a new premium renderer: labelled pills that never overlap,
      price tags on the axis, overlays that ease in, numbered candles, arrows, braces and notes
   3. thin lessons get extra chapters that explain more (ids, quizzes and syllabus places are unchanged)
   4. "Candle 2 closure" rebuilt from scratch in the Studio style (16 chapters)
   5. YouTube-style full screen (native and the iPhone .pfull fallback)
   Everything is layered on top of v6v: the clock-driven player and its anti-stall rules are untouched.
   ===================================================================== */

/* ---------- 0. small helpers ---------- */
const V7F={d:'"Manrope","Inter",system-ui,-apple-system,"Segoe UI",sans-serif',b:'"Inter",system-ui,-apple-system,"Segoe UI",sans-serif',m:'"IBM Plex Mono","JetBrains Mono",ui-monospace,"SF Mono",Menlo,monospace'};
const v7E=t=>t<=0?0:t>=1?1:t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;   /* ease in-out (cubic) */
const v7C=t=>Math.max(0,Math.min(1,t));
function v7RR(g,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
const V7P={ink:"#1D232B",ink2:"#3B4452",mute:"#6B7480",faint:"#9AA3AF",line:"#E6EAF0",grid:"#F0F2F6",up:"#1E9E78",down:"#E0515F",gold:"#B8862F",blue:"#3B78C4",vio:"#6455DB",
  upS:"rgba(30,158,120,.12)",downS:"rgba(224,81,95,.11)",goldS:"rgba(184,134,47,.14)",blueS:"rgba(59,120,196,.11)",vioS:"rgba(100,85,219,.10)",grayS:"rgba(120,128,152,.08)"};
const v7Col=c=>c==="up"?V7P.up:c==="down"?V7P.down:c==="blue"?V7P.blue:c==="muted"||c==="mute"?V7P.mute:c==="violet"||c==="vio"?V7P.vio:c==="ink"?V7P.ink:c==="gold"||!c?V7P.gold:c;
const v7Soft=c=>c==="up"?V7P.upS:c==="down"?V7P.downS:c==="blue"?V7P.blueS:c==="violet"||c==="vio"?V7P.vioS:c==="muted"||c==="gray"?V7P.grayS:V7P.goldS;
function v7Wrap(g,text,maxW){const words=String(text).split(/\s+/).filter(Boolean),out=[];let cur="";
  words.forEach(w=>{const t=cur?cur+" "+w:w;if(g.measureText(t).width>maxW&&cur){out.push(cur);cur=w;}else cur=t;});if(cur)out.push(cur);return out;}
const v7Fmt=v=>Math.abs(v)>=1000?Math.round(v).toLocaleString("en-US"):v.toFixed(2);

/* ---------- 1. premium chart renderer for classic candle lessons ----------
   Same data as before (candles, steps[].to, steps[].ov), drawn on the canvas the player hands over.
   Overlay types: h, zone, hl, pos, line, mark, pt (as before) plus arrow, note, num, box, brace, hseg, tag. */
function v7ClassicDur(sc,i){const s=sc.steps[i],words=plain(s.cap).split(/\s+/).length,from=i>0?sc.steps[i-1].to:(sc.start??-1),n=s.to-from;
  return n*(s.slow?1500:520)+Math.max(2600,words*330+900);}
function v7OvUpTo(sc,i){let o=[];for(let j=0;j<=i;j++){if(sc.steps[j].clear)o=[];o=o.concat(sc.steps[j].ov||[]);}return o;}
function v7FormFrac(sc,j){const s=sc.steps[j],from=j>0?sc.steps[j-1].to:(sc.start??-1),n=s.to-from;if(n<=0)return 0;return n*(s.slow?1500:520)/(s._d0||v7ClassicDur(sc,j));}
function v7Classic(g,w,h,sc,j,f,X){
  const st=sc.steps[j],from=j>0?sc.steps[j-1].to:(sc.start??-1),n=st.to-from,ff=v7FormFrac(sc,j),all=sc.candles;
  let shown=st.to,partial=null;
  if(n>0&&f<ff){const per=ff/n,idx=Math.min(n-1,Math.floor(f/per)),q=v7C((f-idx*per)/per);shown=from+1+idx;
    const [o,hh,l,cl]=all[shown],upFirst=cl<o,path=upFirst?[o,hh,l,cl]:[o,l,hh,cl],seg=Math.min(2,Math.floor(q*3)),sf=q*3-seg,price=path[seg]+(path[seg+1]-path[seg])*sf;
    const seen=[o,price,...(seg>=1?[path[1]]:[]),...(seg>=2?[path[2]]:[])];partial=[o,Math.max(...seen),Math.min(...seen),price];}
  const ovs=v7OvUpTo(sc,j),prev=new Set(j>0?v7OvUpTo(sc,j-1):[]),fa=v7E(v7C((f-ff)/.12));
  const alpha=o=>prev.has(o)?1:fa;
  /* layout */
  const fs=Math.max(9.5,Math.min(17,w/62,h/32)),R=Math.round(fs*5.4),hdr=Math.round(fs*2.1),T=hdr+16,B=Math.max(14,fs*1.4),L=8,CR=w-R;
  const N=sc.view||all.length,first=Math.max(0,sc.view?shown-N+1:0);
  let lo=Infinity,hi=-Infinity;all.slice(first,Math.max(shown+1,first+1)).concat(sc.fit?all:[]).forEach(c=>{lo=Math.min(lo,c[2]);hi=Math.max(hi,c[1]);});
  sc.steps.forEach((s,i)=>{if(i>j)return;(s.ov||[]).forEach(o=>["y","y1","y2","p1","p2","entry","stop","target"].forEach(k=>{if(Number.isFinite(o[k])){lo=Math.min(lo,o[k]);hi=Math.max(hi,o[k]);}}));});
  const pad=(hi-lo)*.09||1;lo-=pad;hi+=pad*1.25;
  const slots=sc.fit?all.length:Math.max(N,shown-first+1),cw=(CR-L-6)/slots,Xc=i=>L+(i-first)*cw+cw/2,Y=v=>T+(hi-v)/(hi-lo)*(h-T-B);
  const bw=Math.max(2.5,Math.min(cw*.64,26)),M=s=>`600 ${fs*s}px ${V7F.m}`,S=(s,wt=600)=>`${wt} ${fs*s}px ${V7F.b}`;
  /* grid + axis */
  g.lineWidth=1;g.font=M(.86);g.textBaseline="middle";const nt=5;
  for(let k=0;k<=nt;k++){const v=lo+(hi-lo)*k/nt,y=Math.round(Y(v))+.5;g.strokeStyle=V7P.grid;g.beginPath();g.moveTo(L,y);g.lineTo(CR,y);g.stroke();g.fillStyle=V7P.faint;g.fillText(v.toFixed(v>=100?1:2),CR+8,y);}
  g.strokeStyle=V7P.line;g.beginPath();g.moveTo(CR+.5,T-6);g.lineTo(CR+.5,h-B+4);g.stroke();
  /* label manager: pills never overlap each other, and avoid candles when they can */
  const placed=[],obst=[],axisTags=[];const hit=(r,arr)=>arr.some(p=>r.x<p.x+p.w&&r.x+r.w>p.x&&r.y<p.y+p.h&&r.y+r.h>p.y);
  const inside=r=>r.x>=L&&r.x+r.w<=CR-2&&r.y>=T-4&&r.y+r.h<=h-2;
  const labels=[];const pillSize=(t,s=.92)=>{g.font=S(s);const tw=g.measureText(t).width;return [tw+fs*1.1,fs*s*1.75];};
  const label=(t,c,cands,a,o={})=>{if(!t)return;labels.push({t,c,cands,a,o});};
  const placeLabels=()=>{labels.forEach(Lb=>{const [pw,ph]=pillSize(Lb.t,Lb.o.s||.92);let best=null;
      const cs=Lb.cands.map(fn=>{const [x,y]=fn(pw,ph);return {x:Math.max(L+2,Math.min(CR-4-pw,x)),y:Math.max(T-4,Math.min(h-2-ph,y)),w:pw,h:ph};});
      for(const r of cs)if(!hit(r,placed)&&!hit(r,obst)){best=r;break;}
      if(!best)for(const r of cs)if(!hit(r,placed)){best=r;break;}
      if(!best){best=cs[0];for(let t=0;t<8&&hit(best,placed);t++)best={...best,y:best.y-ph-2};}
      placed.push(best);Lb.r=best;});
    labels.forEach(Lb=>{const r=Lb.r;g.save();g.globalAlpha=Lb.a;v7RR(g,r.x,r.y,r.w,r.h,r.h/2);g.fillStyle=Lb.o.bg||"rgba(255,255,255,.95)";g.fill();g.strokeStyle=Lb.o.bd||"rgba(29,35,43,.10)";g.lineWidth=1;g.stroke();
      g.fillStyle=Lb.c;g.font=S(Lb.o.s||.92);g.textBaseline="middle";g.textAlign="left";g.fillText(Lb.t,r.x+fs*.55,r.y+r.h/2+.5);g.restore();});};
  const axisTag=(v,c,a)=>axisTags.push({v,c,a});
  /* candles as obstacles */
  for(let i=first;i<=shown;i++){const c=(partial&&i===shown)?partial:all[i];if(!c)continue;const x=Xc(i);obst.push({x:x-bw/2-2,y:Y(c[1])-2,w:bw+4,h:Y(c[2])-Y(c[1])+4});}
  /* back layers: highlights, zones, boxes, positions */
  ovs.forEach(o=>{const a=alpha(o);if(a<=0)return;g.save();g.globalAlpha=a;
    if(o.t==="hl"&&o.i1<=shown){const x1=Xc(o.i1)-cw/2,x2=Xc(Math.min(o.i2,shown))+cw/2;v7RR(g,x1,T-4,x2-x1,h-T-B+8,6);g.fillStyle="rgba(184,134,47,.10)";g.fill();g.strokeStyle="rgba(184,134,47,.35)";g.setLineDash([4,3]);g.stroke();g.setLineDash([]);}
    if(o.t==="zone"){const y1=Y(Math.max(o.y1,o.y2)),y2=Y(Math.min(o.y1,o.y2)),x1=o.i1!=null?Xc(o.i1)-cw/2:L,x2=(o.i2!=null?Xc(o.i2)+cw/2:CR)*1;const xe=x1+(x2-x1)*a;
      g.fillStyle=v7Soft(o.c);g.fillRect(x1,y1,xe-x1,y2-y1);g.strokeStyle=v7Col(o.c);g.globalAlpha=a*.55;g.setLineDash([5,4]);g.beginPath();g.moveTo(x1,y1+.5);g.lineTo(xe,y1+.5);g.moveTo(x1,y2-.5);g.lineTo(xe,y2-.5);g.stroke();g.setLineDash([]);
      label(o.label,v7Col(o.c),[(pw,ph)=>[x1+6,y1+4],(pw,ph)=>[x1+6,y2-ph-4],(pw,ph)=>[x2-pw-6,y1+4],(pw,ph)=>[x2-pw-6,y2-ph-4],(pw,ph)=>[x1+6,y1-ph-3],(pw,ph)=>[x1+6,y2+3]],a);}
    if(o.t==="box"){const y1=Y(Math.max(o.y1,o.y2)),y2=Y(Math.min(o.y1,o.y2)),x1=Xc(o.i1)-cw*.5,x2=Xc(o.i2)+cw*.5;v7RR(g,x1,y1,x2-x1,y2-y1,4);g.fillStyle=v7Soft(o.c);g.fill();g.strokeStyle=v7Col(o.c);g.setLineDash([4,3]);g.lineWidth=1.2;g.stroke();g.setLineDash([]);
      label(o.label,v7Col(o.c),[(pw,ph)=>[(x1+x2)/2-pw/2,y1-ph-4],(pw,ph)=>[(x1+x2)/2-pw/2,y2+4],(pw,ph)=>[x2+4,(y1+y2)/2-ph/2],(pw,ph)=>[x1-pw-4,(y1+y2)/2-ph/2]],a);}
    if(o.t==="pos"&&o.i<=shown){const x1=Xc(o.i),x2=CR,Lg=o.entry<o.target,yT=Y(o.target),yE=Y(o.entry),yS=Y(o.stop),xe=x1+(x2-x1)*a;
      g.fillStyle=V7P.upS;g.fillRect(x1,Math.min(yT,yE),xe-x1,Math.abs(yT-yE));g.fillStyle=V7P.downS;g.fillRect(x1,Math.min(yS,yE),xe-x1,Math.abs(yS-yE));
      [[o.target,V7P.up,"Target "+(o.tl||"+2R")],[o.entry,V7P.ink,"Entry"],[o.stop,V7P.down,"Stop −1R"]].forEach(([v,c,t])=>{const y=Math.round(Y(v))+.5;g.strokeStyle=c;g.lineWidth=1.4;g.beginPath();g.moveTo(x1,y);g.lineTo(xe,y);g.stroke();
        const up=v===o.target?Lg:v===o.stop?!Lg:true;label(t+" · "+v7Fmt(v),c,[(pw,ph)=>[x2-pw-6,up?y-ph-3:y+3],(pw,ph)=>[x2-pw-6,up?y+3:y-ph-3],(pw,ph)=>[x1+6,up?y-ph-3:y+3],(pw,ph)=>[x2-pw*1.6-12,up?y-ph-3:y+3]],a);axisTag(v,c,a);});}
    g.restore();});
  /* moving averages */
  if(sc.ema){[[20,V7P.blue],[50,V7P.gold]].forEach(([nn,cl])=>{const e=ema(all,nn);g.strokeStyle=cl;g.lineWidth=1.7;g.globalAlpha=.9;g.beginPath();for(let i=first;i<=shown;i++){i===first?g.moveTo(Xc(i),Y(e[i])):g.lineTo(Xc(i),Y(e[i]));}g.stroke();g.globalAlpha=1;});
    if(shown>=Math.min(all.length-1,25)){const e2=ema(all,20),e5=ema(all,50);label("20 average",V7P.blue,[(pw,ph)=>[Xc(shown)-pw-8,Y(e2[shown])-ph-6]],1,{s:.84});label("50 average",V7P.gold,[(pw,ph)=>[Xc(shown)-pw-8,Y(e5[shown])+6]],1,{s:.84});}}
  /* candles */
  for(let i=first;i<=shown;i++){const c=(partial&&i===shown)?partial:all[i];if(!c)continue;const [o,hh,l,cl]=c,up=cl>=o,dim=sc.dimTo!=null&&i<=sc.dimTo,col=dim?"#C3C9D3":up?V7P.up:V7P.down,x=Xc(i);
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(1.1,Math.min(2,bw/9));g.beginPath();g.moveTo(Math.round(x)+.5,Y(hh));g.lineTo(Math.round(x)+.5,Y(l));g.stroke();
    const y1=Y(Math.max(o,cl)),bh=Math.max(1.6,Math.abs(Y(o)-Y(cl)));v7RR(g,x-bw/2,y1,bw,bh,Math.min(2.2,bw/5));g.fill();}
  if(partial){const x=Xc(shown),y=Y(partial[3]),col=partial[3]>=partial[0]?V7P.up:V7P.down;g.strokeStyle=col;g.globalAlpha=.7;g.setLineDash([3,3]);g.beginPath();g.moveTo(x+bw/2+3,y);g.lineTo(CR,y);g.stroke();g.setLineDash([]);g.globalAlpha=1;
    g.beginPath();g.arc(x,y,2.6,0,7);g.fillStyle=col;g.fill();axisTag(partial[3],col,1);}
  /* front layers: levels, lines, marks, points, arrows, notes */
  const posV=[];ovs.forEach(o=>{if(o.t==="pos"&&o.i<=shown)posV.push(o.entry,o.stop,o.target);});
  ovs.forEach(o=>{const a=alpha(o);if(a<=0)return;g.save();g.globalAlpha=a;
    if(o.t==="h"&&posV.some(v=>Math.abs(v-o.y)<1e-6)){g.restore();return;}
    if(o.t==="h"){const y=Math.round(Y(o.y))+.5,c=v7Col(o.c),x1=o.i1!=null?Xc(o.i1)-cw/2:L,xe=x1+(CR-x1)*a;g.strokeStyle=c;g.lineWidth=o.solid?1.6:1.3;g.setLineDash(o.solid?[]:[6,4]);g.beginPath();g.moveTo(x1,y);g.lineTo(xe,y);g.stroke();g.setLineDash([]);
      label(o.label,c,[(pw,ph)=>[CR-pw-6,y-ph-3],(pw,ph)=>[CR-pw-6,y+3],(pw,ph)=>[(x1+CR)/2-pw/2,y-ph-3],(pw,ph)=>[x1+6,y-ph-3],(pw,ph)=>[x1+6,y+3],(pw,ph)=>[(x1+CR)/2-pw/2,y+3]],a);axisTag(o.y,c,a);}
    if(o.t==="hseg"){const y=Math.round(Y(o.y))+.5,c=v7Col(o.c),x1=Xc(o.i1)-cw*.4,x2=Xc(o.i2)+cw*.4;g.strokeStyle=c;g.lineWidth=1.6;g.setLineDash(o.solid?[]:[5,3]);g.beginPath();g.moveTo(x1,y);g.lineTo(x1+(x2-x1)*a,y);g.stroke();g.setLineDash([]);
      label(o.label,c,[(pw,ph)=>[x2+6,y-ph/2],(pw,ph)=>[(x1+x2)/2-pw/2,y-ph-4],(pw,ph)=>[(x1+x2)/2-pw/2,y+4],(pw,ph)=>[x1-pw-6,y-ph/2]],a);}
    if(o.t==="line"&&o.i1<=shown){const c=v7Col(o.c);g.strokeStyle=c;g.lineWidth=1.7;g.setLineDash([7,4]);const x1=Xc(o.i1),y1=Y(o.p1),x2=Xc(o.i2),y2=Y(o.p2);g.beginPath();g.moveTo(x1,y1);g.lineTo(x1+(x2-x1)*a,y1+(y2-y1)*a);g.stroke();g.setLineDash([]);
      label(o.label,c,[(pw,ph)=>[x2-pw-4,y2-ph-8],(pw,ph)=>[x2-pw-4,y2+8],(pw,ph)=>[(x1+x2)/2-pw/2,(y1+y2)/2+8]],a);}
    if(o.t==="mark"&&o.i<=shown){const c=all[o.i],above=o.pos!=="below",x=Xc(o.i),y=above?Y(c[1])-7:Y(c[2])+7,col=v7Col(o.c),s=fs*.42;g.fillStyle=col;g.beginPath();
      if(above){g.moveTo(x,y+2);g.lineTo(x-s,y-s*1.5);g.lineTo(x+s,y-s*1.5);}else{g.moveTo(x,y-2);g.lineTo(x-s,y+s*1.5);g.lineTo(x+s,y+s*1.5);}g.closePath();g.fill();
      label(o.label,col,above?[(pw,ph)=>[x-pw/2,y-s*1.5-ph-3],(pw,ph)=>[x+6,y-s*1.5-ph-3],(pw,ph)=>[x-pw-6,y-s*1.5-ph-3],(pw,ph)=>[x-pw/2,y-s*1.5-ph*2-6]]:[(pw,ph)=>[x-pw/2,y+s*1.5+3],(pw,ph)=>[x+6,y+s*1.5+3],(pw,ph)=>[x-pw-6,y+s*1.5+3],(pw,ph)=>[x-pw/2,y+s*1.5+ph+6]],a,{bd:col+"55"});}
    if(o.t==="pt"&&o.i<=shown){const c=all[o.i],top=o.hi!==false,x=Xc(o.i),y=top?Y(c[1]):Y(c[2]),col=v7Col(o.c);g.beginPath();g.arc(x,y,3.6,0,7);g.fillStyle=col;g.fill();g.strokeStyle="#fff";g.lineWidth=1.2;g.stroke();
      label(o.label,col,top?[(pw,ph)=>[x-pw/2,y-ph-6],(pw,ph)=>[x+5,y-ph-4],(pw,ph)=>[x-pw-5,y-ph-4]]:[(pw,ph)=>[x-pw/2,y+6],(pw,ph)=>[x+5,y+4],(pw,ph)=>[x-pw-5,y+4]],a,{s:.86});}
    if(o.t==="arrow"){const c=v7Col(o.c),x1=Xc(o.i1),y1=Y(o.p1),x2=Xc(o.i2),y2=Y(o.p2),bend=o.bend??.15,mx=(x1+x2)/2-(y2-y1)*bend,my=(y1+y2)/2+(x2-x1)*bend,Q=t=>[(1-t)**2*x1+2*(1-t)*t*mx+t*t*x2,(1-t)**2*y1+2*(1-t)*t*my+t*t*y2];
      g.strokeStyle=c;g.fillStyle=c;g.lineWidth=2;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);let pt=[x1,y1],pv=pt;for(let i=1;i<=24*a;i++){pv=pt;pt=Q(i/24);g.lineTo(...pt);}g.stroke();
      if(a>.9){const an=Math.atan2(pt[1]-pv[1],pt[0]-pv[0]),s=fs*.7;g.beginPath();g.moveTo(...pt);g.lineTo(pt[0]-s*Math.cos(an-.45),pt[1]-s*Math.sin(an-.45));g.lineTo(pt[0]-s*Math.cos(an+.45),pt[1]-s*Math.sin(an+.45));g.closePath();g.fill();}
      const [lx,ly]=Q(.5);label(o.label,c,[(pw,ph)=>[lx-pw/2,ly-ph-6],(pw,ph)=>[lx-pw/2,ly+6],(pw,ph)=>[lx+8,ly-ph/2],(pw,ph)=>[lx-pw-8,ly-ph/2]],a);}
    if(o.t==="brace"){const c=v7Col(o.c),x=Xc(o.i)+(o.side==="l"?-1:1)*(bw/2+6),y1=Y(o.y1),y2=Y(o.y2),d=o.side==="l"?-1:1,t=5;g.strokeStyle=c;g.lineWidth=1.4;g.beginPath();g.moveTo(x-d*t,y1);g.lineTo(x,y1);g.lineTo(x,y1+(y2-y1)*a);g.lineTo(x-d*t,y1+(y2-y1)*a);g.stroke();
      label(o.label,c,[(pw,ph)=>[d>0?x+6:x-pw-6,(y1+y2)/2-ph/2],(pw,ph)=>[d>0?x+6:x-pw-6,Math.min(y1,y2)-ph-2]],a);}
    if(o.t==="num"&&o.i<=shown){const c=all[o.i],x=Xc(o.i),yb=(Y(c[0])+Y(c[3]))/2,bh=Math.abs(Y(c[0])-Y(c[3]));g.font=`700 ${fs*.9}px ${V7F.m}`;g.textAlign="center";g.textBaseline="middle";
      if(bh>fs*1.4&&bw>fs*1.1){g.fillStyle="#fff";g.fillText(o.n,x,yb+.5);}else{const r=fs*.72;g.beginPath();g.arc(x,yb,r,0,7);g.fillStyle=c[3]>=c[0]?V7P.up:V7P.down;g.fill();g.strokeStyle="#fff";g.lineWidth=1.5;g.stroke();g.fillStyle="#fff";g.fillText(o.n,x,yb+.5);}
      g.textAlign="left";}
    if(o.t==="tag"){const c=v7Col(o.c);axisTag(o.y,c,a);}
    g.restore();});
  /* the note card: a short rule in the top corner, shown with the chapter that adds it */
  ovs.filter(o=>o.t==="note").slice(-1).forEach(o=>{const a=alpha(o);if(a<=0)return;g.save();g.globalAlpha=a;g.font=S(.9,600);const maxW=Math.min(w*.46,fs*26),lines=v7Wrap(g,o.text,maxW-fs*1.6),lh=fs*1.3,bwN=Math.max(...lines.map(t=>g.measureText(t).width))+fs*1.6,bh=lines.length*lh+fs*1.1;
    const x=o.pos==="r"?CR-bwN-8:L+4,y=T+2+(1-a)*6;v7RR(g,x,y,bwN,bh,8);g.fillStyle="rgba(255,255,255,.97)";g.fill();g.strokeStyle=v7Col(o.c||"violet");g.lineWidth=1;g.stroke();
    g.fillStyle=v7Col(o.c||"violet");g.fillRect(x,y+6,3,bh-12);g.fillStyle=V7P.ink;g.textBaseline="middle";lines.forEach((t,i)=>g.fillText(t,x+fs*.95,y+fs*.55+lh*(i+.5)));g.restore();placed.push({x,y,w:bwN,h:bh});});
  placeLabels();
  /* price tags on the axis (spread so they never sit on top of each other) */
  axisTags.sort((p,q)=>Y(p.v)-Y(q.v));let lastY=-1e9;const th=fs*1.55;
  axisTags.forEach(t=>{let y=Y(t.v)-th/2;if(y<lastY+th+1)y=lastY+th+1;lastY=y;g.save();g.fillStyle="#fff";g.fillRect(CR+1,y-fs*.45,R,th+fs*.9);g.globalAlpha=t.a;v7RR(g,CR+2,y,R-4,th,3);g.fillStyle=t.c;g.fill();g.fillStyle="#fff";g.font=M(.84);g.textBaseline="middle";g.fillText(v7Fmt(t.v),CR+6,y+th/2+.5);g.restore();});
  /* chapter pill */
  const lab=String(st.label||"").toUpperCase();if(lab){g.font=`700 ${fs*.8}px ${V7F.m}`;const tw=g.measureText(lab).width,ph=hdr*.82,pw=tw+fs*1.4;v7RR(g,L+2,8,pw,ph,ph/2);g.fillStyle="rgba(100,85,219,.10)";g.fill();g.fillStyle=V7P.vio;g.textBaseline="middle";g.fillText(lab,L+2+fs*.7,8+ph/2+.5);
    if(X&&X.badge){g.font=`600 ${fs*.78}px ${V7F.m}`;const bt=X.badge.toUpperCase(),bw2=g.measureText(bt).width;if(bw2<CR-L-pw-30){g.fillStyle=V7P.faint;g.fillText(bt,CR-bw2-4,8+ph/2+.5);}}}
  g.textBaseline="alphabetic";g.textAlign="left";
}

/* ---------- 2. title card, key takeaways and info cards (one design for every lesson) ---------- */
function v7Back(g,w,h){const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#eef1fd");bg.addColorStop(1,"#e9e4f9");g.fillStyle=bg;g.fillRect(0,0,w,h);}
function v7Card(g,x,y,w,h,r){g.save();g.shadowColor="rgba(70,70,140,.14)";g.shadowBlur=16;g.shadowOffsetY=4;v7RR(g,x,y,w,h,r);g.fillStyle="#fff";g.fill();g.restore();}
const v7Rev=(f,a,b)=>v7E(v7C((f-a)/(b-a)));
function v7Fit(g,text,font,maxW,maxLines,size,minSize){let s=size,lines;for(;;){g.font=font(s);lines=v7Wrap(g,text,maxW);if(lines.length<=maxLines||s<=minSize)break;s-=1;}
  if(lines.length>maxLines){lines=lines.slice(0,maxLines);let t=lines[maxLines-1];while(t.length>3&&g.measureText(t+"…").width>maxW)t=t.slice(0,-1);lines[maxLines-1]=t.replace(/[\s,.;:]+$/,"")+"…";}return {s,lines};}
function v7Title(g,w,h,M,f){v7Back(g,w,h);const por=h/w>.78,m=Math.max(8,Math.min(w,h)*.045),cw=w-2*m,ch=h-2*m;v7Card(g,m,m,cw,ch,por?20:14);
  const U=Math.min(w/640,h/360)*(por?1.25:1),pad=Math.max(14,22*U),x=m+pad,inW=cw-2*pad;let y=m+pad;
  const a1=v7Rev(f,0,.14),a2=v7Rev(f,.06,.22),a3=v7Rev(f,.14,.3),a4=v7Rev(f,.22,.38);
  g.textBaseline="middle";g.save();g.globalAlpha=a1;const pill=String(M.unit||M.badge||"Lesson").toUpperCase();g.font=`700 ${Math.max(8.5,10*U)}px ${V7F.m}`;const pw=g.measureText(pill).width+18*U,ph=Math.max(16,20*U);
  v7RR(g,x,y,pw,ph,ph/2);g.fillStyle="rgba(100,85,219,.11)";g.fill();g.fillStyle=V7P.vio;g.fillText(pill,x+9*U,y+ph/2+.5);
  if(M.module){g.font=`600 ${Math.max(8,9.4*U)}px ${V7F.m}`;let mt=String(M.module).toUpperCase();const room=inW-pw-12;while(mt.length>4&&g.measureText(mt).width>room)mt=mt.slice(0,-2);if(g.measureText(mt).width<=room&&room>40){g.fillStyle=V7P.mute;g.fillText(mt,x+pw+10,y+ph/2+.5);}}
  g.restore();y+=ph+Math.max(10,16*U);
  /* title */
  const T=v7Fit(g,M.title,s=>`800 ${s}px ${V7F.d}`,inW,por?4:2,Math.max(18,(por?34:31)*U),Math.max(14,15*U));g.save();g.globalAlpha=a2;g.translate(0,(1-a2)*10);g.fillStyle=V7P.ink;g.textBaseline="alphabetic";
  T.lines.forEach((t,i)=>g.fillText(t,x,y+T.s*(.9+i*1.14)));g.restore();y+=T.s*(.9+(T.lines.length-1)*1.14)+Math.max(10,14*U);
  g.save();g.globalAlpha=a3;g.fillStyle=V7P.gold;g.fillRect(x,y,Math.max(36,56*U)*a3,3);g.restore();y+=Math.max(10,16*U);
  /* description */
  const foot=Math.max(18,26*U),room=m+ch-pad-foot-y;const ds=Math.max(10.5,(por?15.5:14)*U),dl=Math.max(1,Math.floor(room/(ds*1.38)));
  const D=v7Fit(g,M.desc||"",s=>`500 ${s}px ${V7F.b}`,inW,Math.min(dl,por?6:3),ds,Math.max(10,11*U));g.save();g.globalAlpha=a3;g.fillStyle=V7P.ink2;g.textBaseline="alphabetic";D.lines.forEach((t,i)=>g.fillText(t,x,y+D.s*(1+i*1.38)));g.restore();
  /* footer */
  g.save();g.globalAlpha=a4;const fy=m+ch-pad-foot/2;g.font=`600 ${Math.max(9,10.5*U)}px ${V7F.m}`;g.fillStyle=V7P.mute;g.textBaseline="middle";g.fillText(M.meta||"",x,fy);
  const kind=String(M.kind||"").toUpperCase();if(kind){const kw=g.measureText(kind).width;if(kw+g.measureText(M.meta||"").width+30<inW){g.fillStyle=V7P.gold;g.fillText(kind,m+cw-pad-kw,fy);}}
  g.strokeStyle=V7P.line;g.beginPath();g.moveTo(x,fy-foot/2-2);g.lineTo(m+cw-pad,fy-foot/2-2);g.stroke();g.restore();g.textBaseline="alphabetic";}
/* rows that appear as the narration reaches them */
function v7Rows(g,x,y,inW,room,items,f,U,opt={}){const n=items.length;if(!n)return;const L=items.reduce((a,t)=>a+t.length+1,0)||1;let acc=0;const at=items.map(t=>{const s=acc/L;acc+=t.length+1;return s*.9;});
  let fs=Math.max(10.5,(opt.por?19:16.5)*U),lines,rh;for(;;){g.font=`600 ${fs}px ${V7F.b}`;lines=items.map(t=>v7Wrap(g,t,inW-fs*2.6));const need=lines.reduce((a,l)=>a+l.length*fs*1.3+fs*.95,0);if(need<=room||fs<9.5)break;fs-=.5;}
  let yy=y;items.forEach((t,i)=>{const a=opt.all?1:v7E(v7C((f-at[i])/.07));const r=fs*.85,h=lines[i].length*fs*1.3;g.save();g.globalAlpha=Math.max(.0,a);g.translate((1-a)*12,0);
    g.beginPath();g.arc(x+r,yy+fs*.68,r,0,7);g.fillStyle=opt.ring||"rgba(100,85,219,.12)";g.fill();g.fillStyle=opt.col||V7P.vio;g.font=`700 ${fs*.78}px ${V7F.m}`;g.textAlign="center";g.textBaseline="middle";g.fillText(opt.mark?opt.mark(i):String(i+1),x+r,yy+fs*.7);g.textAlign="left";
    g.fillStyle=V7P.ink;g.font=`600 ${fs}px ${V7F.b}`;g.textBaseline="alphabetic";lines[i].forEach((l,li)=>g.fillText(l,x+r*2+fs*.6,yy+fs*(1+li*1.3)));g.restore();yy+=h+fs*.95;});}
function v7Take(g,w,h,M,items,f,head){v7Back(g,w,h);const por=h/w>.78,m=Math.max(8,Math.min(w,h)*.045),cw=w-2*m,ch=h-2*m;v7Card(g,m,m,cw,ch,por?20:14);
  const U=Math.min(w/640,h/360)*(por?1.2:1),pad=Math.max(12,20*U),x=m+pad,inW=cw-2*pad;let y=m+pad;g.textBaseline="middle";
  const pill=(head&&head.pill)||"KEY TAKEAWAYS";g.font=`700 ${Math.max(8.5,10*U)}px ${V7F.m}`;const pw=g.measureText(pill).width+18*U,ph=Math.max(16,20*U);
  v7RR(g,x,y,pw,ph,ph/2);g.fillStyle=(head&&head.bg)||"rgba(184,134,47,.16)";g.fill();g.fillStyle=(head&&head.c)||"#8A6420";g.fillText(pill,x+9*U,y+ph/2+.5);y+=ph+Math.max(8,12*U);
  const T=v7Fit(g,(head&&head.title)||M.title,s=>`800 ${s}px ${V7F.d}`,inW,por?2:1,Math.max(15,(por?26:22)*U),Math.max(12,13*U));g.fillStyle=V7P.ink;g.textBaseline="alphabetic";T.lines.forEach((t,i)=>g.fillText(t,x,y+T.s*(.9+i*1.14)));
  y+=T.s*(.9+(T.lines.length-1)*1.14)+Math.max(10,16*U);
  v7Rows(g,x,y,inW,m+ch-pad-y,items,f,U,{por,col:head&&head.rc,ring:head&&head.ring,mark:head&&head.mark});}
/* an extra explainer chapter: the lesson picture, softened, with a card of points on top */
function v7Info(g,w,h,card,f,under){if(under){g.save();under();g.restore();g.fillStyle="rgba(246,247,252,.80)";g.fillRect(0,0,w,h);}else v7Back(g,w,h);
  const por=h/w>.78,U=Math.min(w/640,h/360)*(por?1.2:1),cw=Math.min(w-24,Math.max(300*U,w*(por?.92:.72))),items=card.rows||[];
  g.font=`600 ${Math.max(10.5,14*U)}px ${V7F.b}`;const ch=Math.min(h-20,Math.max(h*.62,0));const x0=(w-cw)/2,y0=(h-ch)/2,a=v7Rev(f,0,.1);g.save();g.globalAlpha=a;g.translate(0,(1-a)*10);v7Card(g,x0,y0,cw,ch,14);
  const pad=Math.max(12,18*U),x=x0+pad,inW=cw-2*pad;let y=y0+pad;g.textBaseline="middle";const pill=String(card.pill||"Worked example").toUpperCase();g.font=`700 ${Math.max(8.5,9.6*U)}px ${V7F.m}`;const pw=g.measureText(pill).width+16*U,ph=Math.max(15,19*U);
  const pc=card.c==="down"?[V7P.down,"rgba(224,81,95,.12)"]:card.c==="up"?[V7P.up,"rgba(30,158,120,.12)"]:[V7P.vio,"rgba(100,85,219,.11)"];v7RR(g,x,y,pw,ph,ph/2);g.fillStyle=pc[1];g.fill();g.fillStyle=pc[0];g.fillText(pill,x+8*U,y+ph/2+.5);y+=ph+Math.max(7,10*U);
  const T=v7Fit(g,card.title||"",s=>`800 ${s}px ${V7F.d}`,inW,2,Math.max(14,(por?23:20)*U),Math.max(12,12*U));g.fillStyle=V7P.ink;g.textBaseline="alphabetic";T.lines.forEach((t,i)=>g.fillText(t,x,y+T.s*(.9+i*1.14)));y+=T.s*(.9+(T.lines.length-1)*1.14)+Math.max(8,12*U);
  v7Rows(g,x,y,inW,y0+ch-pad-y,items,f,U,{por,col:pc[0],ring:pc[1],mark:card.mark});g.restore();}

/* ---------- 3. the upgrade: title card + content (+ extra chapters) + key takeaways ---------- */
const V7X={};
/* illustrated lessons write text with TX(): keep every label inside the picture (it used to run off the right edge on phones) */
let v7TXc=null;{const _tx=TX;TX=function(g,s,x,y,o){o=o||{};if(v7TXc){if(v7TXc.skip&&v7TXc.skip.test(String(s)))return;try{g.font=o.f||"600 13px Public Sans, system-ui, sans-serif";const tw=g.measureText(String(s)).width,al=o.a||"left";
  let x0=al==="center"?x-tw/2:al==="right"?x-tw:x;const lo=(v7TXc.x0||0)+4,hi=v7TXc.w-4;if(x0+tw>hi)x0=hi-tw;if(x0<lo)x0=lo;x=al==="center"?x0+tw/2:al==="right"?x0+tw:x0;if(v7TXc.h&&(!o.b||o.b==="alphabetic"))y=Math.max(14,Math.min(v7TXc.h-5,y));}catch(e){}}return _tx(g,s,x,y,o);};}        /* per lesson: take:[...], edit(sc) to add or reword chapters, cards:[{after,card}] for illustrated lessons */
const V7_SF=sceneFor;
let v7IdSet=null,v7IdN=-1;
const v7Ids=()=>{if(!v7IdSet||v7IdN!==LESSONS.length){v7IdSet=new Set(LESSONS.map(l=>l.id));v7IdN=LESSONS.length;}return v7IdSet;};
const v7Words=t=>plain(t).split(/\s+/).filter(Boolean).length;
const v7DrawDur=s=>s.d||Math.max(4200,v7Words(s.cap)*330+1400);
function v7SubText(cap,f){const ws=plain(cap).split(/\s+/).filter(Boolean);if(!ws.length)return "";const r=v7C(f/.9),tot=ws.reduce((a,w)=>a+w.length+1,0);let acc=0,cur=0;
  for(let i=0;i<ws.length;i++){if(acc/tot<=r)cur=i;acc+=ws[i].length+1;}const c0=Math.floor(cur/14)*14;return ws.slice(c0,c0+14).join(" ");}
function v7Up(id,sc0){
  const X=V7X[id]||{};let base=sc0;if(X.edit){try{base=X.edit(sc0)||sc0;}catch(e){console.error("v7 edit "+id,e);base=sc0;}}
  const studio=!!base.studio,classic=!base.draw,L=LESSONS.find(l=>l.id===id)||{};
  const inner=[];base.steps.forEach((s,i)=>{if(classic){const d0=v7ClassicDur(base,i);s._d0=d0;inner.push({...s,d:d0,_oi:i});}else inner.push({...s,d:sceneDur(base,i),_oi:i});});
  (X.cards||[]).slice().sort((a,b)=>b.after-a.after).forEach(c=>{const at=Math.max(0,Math.min(inner.length,c.after+1));inner.splice(at,0,{label:c.label||c.card.title,cap:c.cap,v7card:c.card,_base:c.base??c.after});});
  inner.forEach(s=>{if(s.v7card)s.d=Math.max(5200,v7Words(s.cap)*330+1600);});
  const desc=String(L.d||base.title||"").split(/(?<=[.!?])\s+/)[0];
  const title=L.t||base.title||"Lesson";
  const tCap=`${title.replace(/[.:!?]+$/,"")}. ${desc}`;
  let takes=(X.take||[]).slice();
  if(!takes.length)takes=base.steps.map(s=>plain(s.cap).split(/(?<=[.!?])\s+/)[0]).filter(t=>t&&t.length<110).slice(-3);
  const steps=[{label:"Title",cap:tCap,v7:"title",d:Math.max(5200,v7Words(tCap)*330+1200)},...inner,{label:"Key takeaways",cap:takes.join(" "),v7:"take",d:Math.max(6000,v7Words(takes.join(" "))*330+1800)}];
  const total=steps.reduce((a,s)=>a+s.d,0);
  let u=null;try{u=typeof syByLesson==="function"?syByLesson(id):null;}catch(e){}
  const meta={title,desc:L.d||"",unit:u?"Unit "+u.n:(base.badge||"Lesson"),module:u&&u.m?("Module "+u.m.m+" · "+u.m.t):"",meta:`${steps.length} chapters · ${fmtClock(total)}`,
    kind:studio?"Studio lesson":classic?"Simulated chart":"Illustration",badge:base.badge};
  const N=steps.length;
  const innerDraw=(g,w,h,C,j,f,p,el,o)=>{if(classic){v7Classic(g,w,h,base,j,f,{badge:L.tag});return;}const ov=X.over&&X.over[j];if(ov){ov(g,w,h,C,f);return;}
    v7TXc={w,h,skip:X.txSkip||null};try{if(X.dx&&w>560){g.save();g.fillStyle="#fff";g.fillRect(0,0,w,h);g.translate(-X.dx*w,0);v7TXc.w=w+X.dx*w;v7TXc.x0=X.dx*w;base.draw(g,w+X.dx*w,h,C,j,p,el,o);g.restore();}else base.draw(g,w,h,C,j,p,el,o);}finally{v7TXc=null;}
    if(X.after&&X.after[j])X.after[j](g,w,h,f);};
  const draw=function(g,w,h,C,k,p,el,o){o=o||{};const f=o.f!=null?o.f:p,st=steps[k]||steps[0],cv=g.canvas,fs=!!(cv&&cv._v7fs);
    if(st.v7==="title")v7Title(g,w,h,meta,f);
    else if(st.v7==="take")v7Take(g,w,h,meta,takes,f);
    else if(st.v7card)v7Info(g,w,h,st.v7card,f,st._base!=null?()=>innerDraw(g,w,h,C,st._base,1,1,1e9,{f:1,cc:false,playing:false}):null);
    else innerDraw(g,w,h,C,st._oi,f,p,el,studio?{...o,cc:o.cc!==false&&!fs}:o);
    if(studio&&fs&&cv._v7sub){const t=v7SubText(st.cap,f);if(cv._v7sub.data!==t)cv._v7sub.data=t;}};
  const vt=k=>{const st=steps[k];if(!st)return 1;if(st.v7==="title")return .42;if(st.v7==="take")return .97;if(st.v7card)return .95;if(studio)return 1;
    if(classic)return Math.min(1,v7FormFrac(base,st._oi)+.14);return base.draw.length>=7?1:.82;};
  const out={...base,steps,draw,vt,sim:classic,studio,__v7:true,__base:base,title:base.title||title,
    thumb:classic?Math.max(1,N-2):Math.min(N-2,(base.thumb??1)+1)};
  return out;}
sceneFor=function(key){const sc=V7_SF.apply(this,arguments);try{if(sc&&!sc.__v7&&v7Ids().has(key))return v7Up(key,sc);}catch(e){console.error("v7 upgrade "+key,e);}return sc;};
/* the layout studio (split / mirror / replay views) works on the raw candles, so it keeps the original scene */
if(typeof stScene==="function"){stScene=function(id){let sc=null;try{sc=V7_SF(id);}catch(e){}if(sc&&!sc.draw&&sc.candles&&sc.candles.length>3)return {sc,id,borrowed:false};
  const alt=(typeof ST_BORROW!=="undefined"&&ST_BORROW[id])||"w-structure";return {sc:V7_SF(alt),id:alt,borrowed:true};};}

/* ---------- 4. Studio DSL additions (new kinds only; existing kinds unchanged) ----------
   c7:   a candle with its number inside the body; live:true forms it tick by tick along o.path with a live price tag
   tick: a round yes / no badge with a label */
SD_DRAW.c7=function(g,o,e,X){const P=X.def.panels[o.p],x=X.PX(o.p,o.i),sw=X.slotW(o.p),bw=Math.max(5,Math.min(sw*(o.wf||.5),(o.big?40:26)*X.u)),[O,H,L,C]=o.v;
  let c,hi,lo,done;
  if(o.live){const q=v7C(X.a),path=o.path||(C>=O?[O,L,H,C]:[O,H,L,C]),n=path.length-1,pos=q*n,si=Math.min(n-1,Math.floor(pos)),sf=v7E(pos-si);done=q>=1;
    c=done?C:path[si]+(path[si+1]-path[si])*sf;const seen=path.slice(0,si+1).concat([c]);hi=done?H:Math.max(...seen);lo=done?L:Math.min(...seen);}
  else{c=O+(C-O)*e;hi=Math.max(O,c)+(H-Math.max(O,C))*e;lo=Math.min(O,c)-(Math.min(O,C)-L)*e;done=e>=.999;}
  const col=o.col?sdCol(o.col):c>=O?SDC.up:SDC.coral;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(1.3,Math.min(2.2,bw/10));
  g.beginPath();g.moveTo(x,X.PY(o.p,hi));g.lineTo(x,X.PY(o.p,lo));g.stroke();const y1=X.PY(o.p,Math.max(O,c)),bh=Math.max(2,Math.abs(X.PY(o.p,O)-X.PY(o.p,c)));sdRR(g,x-bw/2,y1,bw,bh,Math.min(3,bw/5));g.fill();
  if(o.n&&(done||e>.6)){const fz=X.lf*.95;g.font=`700 ${fz}px ${SDF.m}`;g.textAlign="center";g.textBaseline="middle";const yb=y1+bh/2;
    if(bh>=fz*1.45&&bw>=fz*1.05){g.fillStyle="#fff";g.fillText(o.n,x,yb+.5);}
    else{const r=Math.max(fz*.78,bw*.42);g.beginPath();g.arc(x,yb,r,0,7);g.fillStyle=col;g.fill();g.lineWidth=1.6;g.strokeStyle="#fff";g.stroke();g.fillStyle="#fff";g.fillText(o.n,x,yb+.5);}
    g.textAlign="left";g.textBaseline="alphabetic";}
  if(o.live&&!done&&X.a>0){const y=X.PY(o.p,c);g.setLineDash([3,3]);g.lineWidth=1;g.beginPath();g.moveTo(x+bw/2+2,y);g.lineTo(x+bw/2+14*X.u,y);g.stroke();g.setLineDash([]);
    X.pill((o.tag||"Price")+" "+c.toFixed(2),x+bw/2+14*X.u,y,{c:"#fff",bgc:col,size:.88,wt:700});}};
SD_DRAW.tick=function(g,o,e,X){const x=X.PX(o.p,o.i),y=X.PY(o.p,o.y),R=7.5*X.u*(o.s||1)*(.7+.3*e),ok=o.ok!==false,col=ok?SDC.up:SDC.coral;
  g.beginPath();g.arc(x,y,R,0,7);g.fillStyle=col;g.fill();g.strokeStyle="#fff";g.lineWidth=1.8*X.u/(X.por?1.3:1);g.lineCap="round";g.beginPath();
  if(ok){g.moveTo(x-R*.45,y+R*.02);g.lineTo(x-R*.1,y+R*.38);g.lineTo(x+R*.48,y-R*.35);}else{g.moveTo(x-R*.38,y-R*.38);g.lineTo(x+R*.38,y+R*.38);g.moveTo(x+R*.38,y-R*.38);g.lineTo(x-R*.38,y+R*.38);}g.stroke();g.lineCap="butt";
  if(o.label&&e>.5){const pos=o.pos||"r";X.pill(o.label,pos==="l"?x-R-4:x+R+4,y,{c:col,align:pos==="l"?"right":"left",border:col+"55"});}};

/* ---------- 5. Candle 2 closure, rebuilt (unit 7.11). All prices are made up for teaching. ----------
   One candle 1 (high 108.40, low 100.00) on every chart, so the two outcomes are easy to compare.
   Bullish case B numbers: C2 98.60-101.60 closes 101.20; C3 100.80-104.80 closes 104.50; C4 102.70-108.60 closes 108.20.
   0.5 of C3 = 102.80 (entry), 0.5 of C2 = 100.10, stop 98.40 (below the C2 wick), risk 4.40,
   T1 = C1 high 108.40 (+1.3R), T2 = daily level 111.60 (+2R). The bearish case is the exact mirror (211 - price). */
{const m=v=>Math.round((211-v)*100)/100,mv=([o,h,l,c])=>[m(o),m(l),m(h),m(c)];
 const X0=[110.6,111,108.6,109],X1=[109,110,107.6,108],C1=[108,108.4,100,100.6],
  B2=[100.6,101.6,98.6,101.2],B3=[101.2,104.8,100.8,104.5],B4=[104.5,108.6,102.7,108.2],
  A2=[100.6,101.2,96.4,96.9],A3=[96.9,97.4,94,94.4],A4=[94.4,95,92,92.5],V3=[101.2,101.8,96.8,97.2];
 const K=(id,p,i,v,at,x={})=>({k:"c7",id,p,i,v,at,...x});
 const Ln=(p,y,at,label,x={})=>({k:"line",p,y,i1:x.i1??1.55,i2:x.i2??9.5,st:x.st||"dash",label,lpos:x.lpos||"r",at,...x});
 SCENES["w-st-c2"]=sdLesson({id:"w-st-c2",title:"Candle 2 closure: continuation vs reversal",badge:"Candle 2",thumb:9,note:"1 hour chart · made-up prices",noteShort:"Made-up prices",
  panels:{A:{x:0,y:0,w:100,h:100,lo:91,hi:112.5,slots:10,label:"Case A · 1 hour"},H:{x:112,y:0,w:100,h:100,lo:96,hi:114,slots:8,label:"Daily chart"},
    B:{x:224,y:0,w:100,h:100,lo:95.6,hi:113,slots:10,label:"Case B · bullish · 1 hour"},V:{x:448,y:0,w:100,h:100,lo:95.5,hi:113,slots:10,label:"When it fails · 1 hour"},
    R:{x:336,y:0,w:100,h:100,lo:98,hi:114.5,slots:10,label:"Case B · bearish · 1 hour"},M:{x:560,y:0,w:100,h:100,lo:0,hi:100,slots:4,label:"Common mistakes"}},
  objs:[
   /* case A: close outside */
   K("ax0","A",0,X0,"a1"),K("ax1","A",1,X1,"a1"),K("a1","A",2,C1,"a1",{n:"1"}),
   Ln("A",108.4,"ah","C1 high 108.40"),Ln("A",100,"al","C1 low 100.00",{below:true}),
   {k:"brace",p:"A",i:1.55,y1:108.4,y2:100,t:"C1 range",side:"l",c:"vio",at:"ar",out:2},
   K("a2","A",3,A2,"a2",{n:"2",live:true,dur:.42,path:[100.6,101.2,99.8,100.4,98.9,99.5,97.6,96.4,97.4,96.9]}),
   {k:"text",p:"A",i:7.4,y:104.6,t:"Wait for the close",pill:true,c:"vio",at:"ac",out:2},
   {k:"line",p:"A",y:96.9,i1:2.75,i2:3,st:"dot",c:"coral",at:"ax"},{k:"tick",p:"A",i:2.62,y:96.9,label:"Closed outside C1 low",pos:"l",at:"ax"},
   K("a3","A",4,A3,"a4",{n:"3"}),K("a4","A",5,A4,"a4b",{n:"4"}),
   {k:"arrow",p:"A",from:[4.7,100.6],to:[6.8,93.2],c:"coral",bend:-.12,label:"Continuation",lx:30,ly:2,at:"a3"},
   /* case B bullish */
   K("bx0","B",0,X0,"b1"),K("bx1","B",1,X1,"b1"),K("b1","B",2,C1,"b1",{n:"1"}),
   Ln("B",108.4,"b1","C1 high 108.40",{out:9}),Ln("B",100,"b1","C1 low 100.00",{below:true,out:8}),
   K("b2","B",3,B2,"b2",{n:"2",live:true,dur:.34,path:[100.6,101.1,99.9,100.5,99.2,98.6,99.4,100.3,101.6,100.9,101.2]}),
   {k:"mark",p:"B",i:3,y:98.6,label:"Wick through",pos:"r",c:"coral",r:6,at:"bw",out:8},
   {k:"tick",p:"B",i:3.52,y:101.2,label:"Closed inside",pos:"r",at:"bc",out:6},
   Ln("B",98.6,"kl","Higher timeframe level 98.60",{i1:-.45,st:"key",lpos:"l",below:true}),
   Ln("B",101.6,"c3h","C2 high 101.60",{i1:2.6,st:"dot",c:"ink2",out:8}),
   K("b3","B",4,B3,"c3",{n:"3",live:true,dur:.3,path:[101.2,100.8,101.9,101.5,102.9,102.4,104.1,104.8,104.5]}),
   {k:"tick",p:"B",i:4.62,y:104.5,label:"C3 closed above C2 high",pos:"r",at:"c3k",out:7},
   K("b4","B",5,B4,"c4",{n:"4",live:true,dur:.34,path:[104.5,104.9,103.6,104.1,102.7,103.8,105.6,106.9,108.6,108.2]}),
   {k:"arrow",p:"B",from:[5.75,103.4],to:[7.1,106.9],c:"up",bend:.12,at:"c4c",out:8},
   {k:"zone",p:"B",i1:3.6,i2:9.5,y1:100.8,y2:102.8,c:"up",at:"ez"},
   Ln("B",102.8,"e5","0.5 of C3 · 102.80",{i1:3.6,st:"eq",out:9}),Ln("B",100.1,"e2","0.5 of C2 · 100.10",{i1:2.6,st:"eq",below:true}),
   {k:"mark",p:"B",i:5,y:102.7,shape:"dot",c:"up",r:7,at:"e4"},
   Ln("B",102.8,"en","Entry 102.80",{i1:5.55,st:"solid",c:"ink"}),Ln("B",98.4,"sl","Stop 98.40 · 1R = 4.40",{i1:3.6,st:"solid",c:"coral",below:true}),
   Ln("B",108.4,"t1","T1 · C1 high 108.40 · +1.3R",{i1:5.55,st:"solid",c:"up"}),Ln("B",111.6,"t2","T2 · daily level 111.60 · +2R",{i1:5.55,st:"solid",c:"up"}),
   /* the daily chart the level comes from */
   K("d0","H",0,[101,103.4,98.6,102.6],"d1"),K("d1","H",1,[102.6,108,102.2,107.4],"d1"),K("d2","H",2,[107.4,111.6,106.8,108],"d1"),
   K("d3","H",3,[108,109.4,105.6,106.4],"d1"),K("d4","H",4,[106.4,111,106,110.6],"d1"),
   {k:"mark",p:"H",i:0,y:98.6,label:"Swing low",pos:"r",c:"gold",r:6,at:"dl"},
   Ln("H",98.6,"dl","Daily low 98.60",{i1:-.45,i2:7.5,st:"key"}),Ln("H",111.6,"dh","Daily level 111.60",{i1:1.6,i2:7.5,st:"key"}),
   K("d5","H",5,[110.6,111,98.6,101.2],"dz",{col:"coral"}),{k:"text",p:"H",i:5,y:97.1,t:"Today",pill:true,c:"vio",at:"dz"},
   /* when it fails */
   K("vx0","V",0,X0,0),K("vx1","V",1,X1,0),K("v1","V",2,C1,0,{n:"1"}),K("v2","V",3,B2,0,{n:"2"}),
   Ln("V",98.6,"v3","C2 low 98.60",{i1:2.6}),
   K("v3","V",4,V3,"v3",{n:"3",live:true,dur:.3,path:[101.2,101.8,100.6,101,99.4,98.2,96.8,97.4,97.2]}),
   {k:"tick",p:"V",i:4.62,y:97.2,ok:false,label:"C3 closed below C2 low",pos:"r",at:"vx"},
   Ln("V",98.4,"vs","Stop 98.40 hit",{i1:-.45,i2:3.4,st:"solid",c:"coral",lpos:"l",below:true}),
   {k:"text",p:"V",i:7.2,y:106,t:"No confirmation, no trade",pill:true,c:"coral",at:"vn"},
   /* case B bearish (mirror) */
   K("rx0","R",0,mv(X0),"r1"),K("rx1","R",1,mv(X1),"r1"),K("r1","R",2,mv(C1),"r1",{n:"1"}),
   Ln("R",m(100),"r1","C1 high 111.00"),Ln("R",m(108.4),"r1","C1 low 102.60",{below:true}),
   Ln("R",m(98.6),"r2","Higher timeframe level 112.40",{i1:-.45,st:"key",lpos:"l"}),
   K("r2","R",3,mv(B2),"r2",{n:"2",live:true,dur:.16,path:[110.4,109.9,111.1,110.5,111.8,112.4,111.6,110.7,109.4,110.1,109.8]}),
   {k:"tick",p:"R",i:3.52,y:109.8,at:"r2c"},
   Ln("R",m(101.6),"r3","C2 low 109.40",{i1:2.6,st:"dot",c:"ink2",below:true,out:13}),
   K("r3","R",4,mv(B3),"r3",{n:"3"}),K("r4","R",5,mv(B4),"r4",{n:"4"}),
   {k:"zone",p:"R",i1:3.6,i2:9.5,y1:m(102.8),y2:m(100.8),c:"down",at:"rz"},
   Ln("R",m(102.8),"rz","Entry 0.5 of C3 · 108.20",{i1:3.6,st:"solid",c:"ink",below:true}),Ln("R",m(98.4),"rs","Stop 112.60",{i1:3.6,st:"solid",c:"coral"}),
   /* common mistakes */
   {k:"row",p:"M",n:0,of:4,h:"Acting before candle 2 closes",t:"A wick through C1 is only a test until the close.",at:"m1"},
   {k:"row",p:"M",n:1,of:4,h:"Ignoring location",t:"A close back inside means little away from a higher timeframe level.",at:"m2"},
   {k:"row",p:"M",n:2,of:4,h:"Entering before candle 3 confirms",t:"Wait for C3 to close beyond the C2 high (or low).",at:"m3"},
   {k:"row",p:"M",n:3,of:4,h:"Stop inside the wick",t:"The stop goes beyond the C2 extreme, never inside it.",at:"m4"}],
  steps:[
   {label:"Candle 1 range",badge:"Step 1 · The range",title:"Candle 1 sets the <em>range</em>",cam:"A",cap:"{a1}Start with candle one, fully formed. Its range runs from {ah}the C1 high, 108.40, {al}to the C1 low, 100.00. {ar}Candle two is judged against this range."},
   {label:"Candle 2 forms",badge:"Step 2 · Candle 2",title:"Candle 2 forms, <em>tick by tick</em>",cam:"A",cap:"{a2}Candle two opens at 100.60 and trades tick by tick. A dip under the C1 low decides nothing yet. {ac}Only the close counts."},
   {label:"Case A: close outside",badge:"Case A · Continuation",title:"Closed outside: <em>continuation</em>",cam:"A",cap:"{ax}Case A. Candle two closed at 96.90, outside the C1 low. {a3}That's continuation: {a4}candle three {a4b}and candle four keep falling."},
   {label:"Case B: close inside",badge:"Case B · Bullish",title:"Wick through, close <em>inside</em>",cam:"B",cap:"{b1}Case B, same candle one. {b2}Candle two drops through the C1 low to 98.60, {bw}but sellers can't hold it. {bc}It closes back inside, at 101.20."},
   {label:"Where the level comes from",badge:"Case B · Location",title:"Where the <em>level</em> comes from",cam:"H",cap:"{d1}On the daily chart, {dl}an old swing low sits at 98.60. That's a higher timeframe level, marked before the session. {dh}The next level up is 111.60. {dz}Today, price fell into 98.60."},
   {label:"Wick taps the level",badge:"Case B · Location",title:"The wick taps the <em>level</em>",cam:"B",cap:"Back on the 1 hour. {kl}The candle two wick stopped exactly at that daily level. A failed breakdown at a higher timeframe level makes this a possible reversal."},
   {label:"Candle 3 confirms",badge:"Case B · Candle 3",title:"Candle 3 <em>confirms</em>",cam:"B",cap:"{c3}Candle three must carry the reversal. {c3h}The line to beat is the C2 high, 101.60. {c3k}It closes at 104.50, well above. That's the confirmation."},
   {label:"Candle 4 continues",badge:"Case B · Candle 4",title:"Candle 4 <em>continues</em>",cam:"B",cap:"{c4}After a strong candle three, candle four often continues. It dips first, {c4c}then closes at 108.20, at the C1 high."},
   {label:"The 0.5 zone",badge:"Case B · Entries",title:"Equilibrium: the 0.5 <em>pullback</em>",cam:"B",cap:"{e3}Candle three ran from 100.80 to 104.80, {e5}so its 0.5 is 102.80. {ez}Below it is the pullback zone. {e4}Candle four dipped into it. {e2}Candle two's 0.5, 100.10, is the deeper option."},
   {label:"Entry, stop, targets",badge:"Case B · The trade",title:"Entry, stop, <em>targets</em>",cam:"B",cap:"{en}Entry: a limit at 102.80. {sl}Stop below the C2 wick, 98.40, so one R is 4.40. {t1}Target one, the C1 high, is about +1.3R. {t2}Target two, the daily level, is +2R."},
   {label:"Invalidation",badge:"When it fails",title:"What <em>kills</em> the setup",cam:"V",cap:"{v3}Same candles one and two, but candle three closes back below the C2 low. {vx}The reversal has failed. {vs}An early entry is stopped at 98.40. {vn}No confirmation, no trade."},
   {label:"Bearish version",badge:"Case B · Bearish",title:"The bearish <em>mirror</em>",cam:"R",cap:"{r1}The bearish version is a mirror. {r2}Candle two wicks above the C1 high into a level at 112.40, {r2c}then closes inside. {r3}Candle three closes below the C2 low, {r4}candle four follows. {rz}Enter at its 0.5, {rs}stop above the wick."},
   {label:"Side by side",badge:"Recap",title:"Bullish and bearish, <em>side by side</em>",cam:["B","R"],quiet:true,cap:"Side by side. Bullish: wick below C1 into support, close inside, candle three closes higher. Bearish: the same, flipped, at resistance."},
   {label:"Common mistakes",badge:"Avoid these",title:"Common <em>mistakes</em>",cam:"M",cap:"{m1}Acting before candle two closes. {m2}Ignoring location. {m3}Entering before candle three confirms. {m4}And a stop inside the C2 wick."}]});
 V7X["w-st-c2"]={take:["Only candle 2's close, against the C1 range, decides.","Close outside: continuation. Close back inside at a higher timeframe level: possible reversal.",
   "Candle 3 must close beyond the C2 high or low. A close back past the C2 extreme kills it.","Enter at the 0.5, stop beyond the C2 wick, target the far side of C1 or the next level."]};
 QUIZ["w-st-c2"]=[{q:"Candle 2 closes below candle 1's low. What's the default read?",a:["Possible reversal up","Continuation lower","No information"],c:1,why:"A close outside candle 1's range means the move is still alive."},
  {q:"Candle 2 wicks below candle 1's low but closes back inside. What makes it worth acting on?",a:["It happens at a higher timeframe key level","The wick is long","It happens on a Monday"],c:0,why:"The failed breakdown only matters when it lines up with a higher timeframe level, like a daily swing low."},
  {q:"Candle 3 runs from 100.80 to 104.80. Where is its 0.5 pullback level?",a:["102.80","103.50","101.60"],c:0,why:"(100.80 + 104.80) ÷ 2 = 102.80."},
  {q:"In the bullish case, what invalidates the setup?",a:["Candle 4 is smaller than candle 3","Candle 3 closes back below the candle 2 low","Price touches the 0.5 level"],c:1,why:"Candle 3 must confirm. A close back beyond the candle 2 extreme means the reversal failed."}];}

/* ---------- 6. YouTube-style full screen (native, and the iPhone .pfull fallback) ----------
   Only the picture and captions stay; the control bar floats over the bottom and hides 2.5 s after the last
   tap or mouse move while playing (v6v's own "act" timer). Captions lift while the controls show. */
const V7_EXIT='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 1.5V5H1.5M12.5 5H9V1.5M9 12.5V9h3.5M1.5 9H5v3.5"/></svg>';
const v7FsEl=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
function v7FsSync(P){if(!P)return;const on=P.classList.contains("pfull")||v7FsEl()===P;const was=P.classList.contains("v7fs");P.classList.toggle("v7fs",on);
  document.documentElement.classList.toggle("v7fsx",!!document.querySelector(".player.pfull"));
  const cv=P.querySelector(".screen canvas");if(cv){cv._v7fs=on;if(!cv._v7sub){const s=P.querySelector(".subs");if(s){cv._v7sub=document.createTextNode("");s.appendChild(cv._v7sub);}}if(!on&&cv._v7sub)cv._v7sub.data="";}
  const b=P.querySelector('.bar [data-a="full"]');if(b){b.setAttribute("aria-label",on?"Exit full screen":"Full screen");b.title=on?"Exit full screen (Esc)":"Full screen";b.innerHTML=on?V7_EXIT:IC.full;}
  if(on&&!was){try{P.dispatchEvent(new MouseEvent("mousemove",{bubbles:true}));}catch(e){}
    if(v7FsEl()===P&&screen.orientation&&screen.orientation.lock&&matchMedia("(pointer:coarse)").matches)try{screen.orientation.lock("landscape").catch(()=>{});}catch(e){}}
  v7CcSync(P);}
function v7CcSync(P){const b=P&&P.querySelector(".v7cc");if(b)b.setAttribute("aria-pressed",String(!P.classList.contains("nocc")));}
{const _Pl=Player;Player=function(host){const off=_Pl.apply(this,arguments);try{const P=host.querySelector(".player"),row=P&&P.querySelector(".bar .row"),gear=row&&row.querySelector('[data-a="gear"]');
    if(gear&&!row.querySelector(".v7cc")){const b=document.createElement("button");b.type="button";b.className="pbtn v7cc";b.dataset.a="v7cc";b.setAttribute("aria-label","Subtitles");b.title="Subtitles (c)";b.textContent="CC";row.insertBefore(b,gear);v7CcSync(P);}}catch(e){}
  return off;};}
document.addEventListener("click",e=>{const t=e.target&&e.target.closest?e.target:null;if(!t)return;
  const f=t.closest('.player .bar [data-a="full"]');if(f){const P=f.closest(".player");setTimeout(()=>v7FsSync(P),0);setTimeout(()=>v7FsSync(P),400);return;}
  const c=t.closest('.player .bar [data-a="v7cc"]');if(c){const P=c.closest(".player"),cc=P.querySelector('.pset [data-a="cc"]');if(cc)cc.click();v7CcSync(P);return;}
  const c2=t.closest('.player .bar [data-a="cc"]');if(c2){const P=c2.closest(".player");setTimeout(()=>v7CcSync(P),0);}},true);
window.addEventListener("click",e=>{const f=e.target&&e.target.closest&&e.target.closest('.player .bar [data-a="full"]');if(f){const P=f.closest(".player");setTimeout(()=>v7FsSync(P),0);setTimeout(()=>v7FsSync(P),400);}},true);  /* v5a swallows this click at window level on iPhones */
["fullscreenchange","webkitfullscreenchange"].forEach(n=>document.addEventListener(n,()=>{document.querySelectorAll(".player").forEach(P=>{if(P.classList.contains("v7fs")||v7FsEl()===P)v7FsSync(P);});}));
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;const P=document.querySelector(".player.pfull");if(!P)return;const b=P.querySelector('.bar [data-a="full"]');if(b){e.preventDefault();b.click();}});
window.addEventListener("hashchange",()=>setTimeout(()=>{if(!document.querySelector(".player.pfull")){document.documentElement.classList.remove("v7fsx");document.documentElement.classList.remove("noscroll");}},50));

/* ---------- 7. per-lesson review: takeaways, extra chapters, fixes (see VIDEO_REVIEW.md) ---------- */
{const st=sc=>sc.steps,last=sc=>sc.steps[sc.steps.length-1].to,ins=(sc,at,s)=>sc.steps.splice(at,0,s),note=(text,c,pos)=>({t:"note",text,c,pos});
 const num=(i,n)=>({t:"num",i,n:String(n)});
 const T=(id,take,o={})=>{V7X[id]=Object.assign(V7X[id]||{},{take},o);};
 T("w-buyers",["Buyers wait below price with bids; sellers wait above with offers.","When buyers pay the offer, each level is used up and price has to climb.","The candle sums up the fight: the body shows who won, the wick shows where the other side pushed back."],
  {cards:[{after:3,label:"Worked example",cap:"A worked example. The period opens at 1.0850. Buyers pay the offers up to about 1.0853, the high. Sellers push it back, leaving the upper wick, and it closes near 1.0852: a green candle.",
    card:{pill:"Worked example",title:"From orders to one candle",rows:["Open 1.0850: the first trade of the period.","Buyers pay the offers up to about 1.0853: the high.","Sellers hit the bids and push price back: the upper wick.","Close near 1.0852, above the open: a green candle."]}}]});
 T("w-forex",["EUR/USD at 1.0850 means one euro costs 1.0850 US dollars.","A pip is 0.0001. One standard lot is worth about US$10 a pip, a mini lot US$1, a micro lot US$0.10.","Buy the pair if you expect the first currency to strengthen; sell it if you expect it to weaken."],
  {cards:[{after:3,label:"Worked example",cap:"A worked example. You buy 0.1 lot of EUR/USD at 1.0850. Price rises to 1.0875, which is 25 pips. At about one US dollar a pip, that's plus 25 dollars. A 25 pip fall would lose the same.",
    card:{pill:"Worked example",title:"25 pips on 0.1 lot",rows:["Buy 0.1 lot of EUR/USD at 1.0850.","Price rises to 1.0875: +25 pips.","0.1 lot is about US$1 a pip, so +US$25.","A 25 pip fall would lose US$25 instead."]}}]});
 T("w-bullbear",["A bull market makes higher highs and higher lows, and dips get bought.","A bear market is roughly 20% or more off the peak, with lower highs and lower lows.","Trade with the main trend: longs on pullbacks in a bull market, shorts on rallies (or stand aside) in a bear market."],
  {cards:[{after:1,label:"Spotting the turn",cap:"How do you spot the turn? The last rally fails below the previous high. Then price breaks the last higher low. After that, rallies get sold instead of dips getting bought.",
    card:{pill:"Checklist",title:"Signs the bull market is ending",rows:["The last rally fails below the previous high.","Price breaks the last higher low.","Rallies start getting sold instead of dips getting bought."]}}]});
 T("w-candle",["Open and close make the body; the high and low are the tips of the wicks.","Close above open is a green candle; close below open is red.","A big body shows conviction; a long wick shows rejection."]);
 T("w-st-anatomy",["The body runs from open to close; the wicks reach the high and the low.","A doji is indecision; a long upper wick after a rise is rejection.","Read every candle with three questions: who pushed, who got rejected, who won the close?"]);
 T("w-bc-cm",["Big bodies and small wicks closing near the high mean strong momentum.","Shrinking bodies and growing wicks mean momentum is fading.","Score each candle: body size, wick size, and where it closed in its range."],
  {edit:sc=>{st(sc)[0].ov=(st(sc)[0].ov||[]).concat([num(0,1),num(1,2)]);
    ins(sc,2,{to:4,label:"Wicks tell you",cap:"Look at candles 3, 4 and 5. Buyers push up, but the wicks show they're pushed back before each close. Rejection is building.",ov:[num(2,3),num(3,4),num(4,5),note("Smaller bodies + longer wicks = momentum fading")]});
    st(sc)[3].ov=(st(sc)[3].ov||[]).concat([num(5,6),num(6,7)]);
    sc.steps.push({to:6,label:"Read every candle",cap:"Score every candle on three things: body size, wick size, and where it closed. Candles 6 and 7 close near their lows, so sellers are in control now.",ov:[note("Body size · wick size · where it closed")]});return sc;}});
 T("w-stop",["Decide where you're wrong before you enter, and put the stop there.","A stop turns a bad trade into a small, planned loss of 1R.","Without a stop, one loss can grow to 4R or more and erase weeks of wins."]);
 T("w-risk",["Stop first: it goes where the idea is wrong, below the swing low.","Position size = money at risk ÷ stop distance.","1R is what you can lose; aim for targets of 2R or more."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"The habit",cap:"Do it in this order before every trade: stop first, then size, then target. If the stop is too wide for 1%, the position gets smaller, or you skip the trade.",ov:[note("1. Stop   2. Size = risk ÷ distance   3. Target of 2R or more")]});return sc;}});
 T("w-riskmath",["At 1% risk, ten losses in a row cost about 10%; at 10% risk they cost about 65%.","Losses need bigger gains to recover: −50% needs +100%.","Small risk per trade is what lets you survive losing streaks."],
  {cards:[{after:1,label:"The recovery maths",cap:"The recovery maths. Lose 10 percent and you need 11 percent to get back. Lose 25 and you need 33. Lose half and you need to double what's left.",
    card:{pill:"The maths",title:"Gain needed to get back to even",rows:["Lose 10%: you need +11%.","Lose 25%: you need +33%.","Lose 50%: you need +100%.","At 1% risk, ten losses in a row is about −9.6%."]}}]});
 T("w-leverage",["Leverage lets a small deposit control a much bigger position.","At 30:1, a 1% move is 30% of your money, either way.","Size from your stop and risk 1%, not from the leverage on offer."],
  {cards:[{after:4,label:"Using leverage safely",cap:"Use leverage safely. Size from your stop, not from the leverage available. Risk 1 percent per trade, whatever the leverage. Leverage only decides how much margin is locked.",
    card:{pill:"Rules",title:"Leverage done safely",rows:["Size from your stop, not from the leverage available.","Risk 1% per trade, whatever the leverage.","On A$1,000, 1% risk is A$10 lost at the stop.","Leverage only decides how much margin is locked."]}}]});
 T("w-margin",["Margin is a deposit the broker locks while a trade is open.","Margin level = equity ÷ used margin. 100% brings a margin call, 50% a stop-out.","Your own stop-loss should close the trade long before the broker does."]);
 T("w-phases",["Name the phase first: uptrend, range or downtrend.","In a range, the default is no trade.","Uptrends: buy higher lows. Downtrends: sell lower highs."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"A plan for each phase",cap:"One chart, three plans. Uptrend: buy pullbacks to higher lows. Range: wait, or trade only the edges. Downtrend: sell rallies to lower highs.",ov:[note("Up: buy dips · Range: wait · Down: sell rallies")]});return sc;}});
 T("w-impulse",["Impulses move with the trend; corrections move against it, slower.","A high is confirmed once price pulls back from it.","Breaking a confirmed high is a break of structure; the correction low becomes the higher low to protect."]);
 T("w-structure",["Uptrend: higher highs and higher lows. Downtrend: lower highs and lower lows.","A break of structure (BOS) continues the trend.","A change of character (CHoCH), breaking the last higher low, is the first warning of a turn."]);
 T("w-bc-mcm",["Judge the whole leg, not one candle.","Fast legs with the trend and slow legs against it mean a healthy trend.","When the counter-trend legs become the fast ones, the trend is in danger."],
  {edit:sc=>{const c=sc.candles,e0=st(sc)[0].to,e1=st(sc)[1].to,h0=highOf(c,0,e0),l1=lowOf(c,e0+1,e1);
    ins(sc,1,{to:e0,label:"Measure the leg",cap:"Measure it. The impulse covers about four points in four candles: fast, one-sided, big bodies.",ov:[{t:"brace",i:e0,y1:h0,y2:c[0][0],side:"r",label:"Impulse leg",c:"up"}]});
    ins(sc,3,{to:e1,label:"Compare the legs",cap:"Now compare. The correction takes seven slow, overlapping candles to give back less than half. Weak sellers, strong trend.",ov:[{t:"brace",i:e1,y1:h0,y2:l1,side:"r",label:"Slow correction",c:"down"}]});return sc;}});
 T("w-bc-tf",["The higher timeframe gives direction and the key zones.","The lower timeframe times the entry inside that zone, with a tight stop.","Pick one pair of timeframes and stick to it."],
  {edit:sc=>{const c=sc.candles,e3=st(sc)[1].to,k=e3+1,en=c[k][3],sl=lowOf(c,e3-2,k)-.15,tg=en+2*(en-sl);
    ins(sc,2,{to:k,slow:true,label:"Lower timeframe trigger",cap:`Inside the area of value, a strong candle closes above the small pullback high. Enter at ${en.toFixed(2)}, stop under the pullback low at ${sl.toFixed(2)}, target 2R.`,ov:[{t:"pos",i:k,entry:en,stop:sl,target:tg}]});
    sc.steps.push({to:last(sc),label:"Timeframe pairs",cap:"Common pairs are daily with 1 hour, 4 hour with 15 minute, and 1 hour with 5 minute. About four to six times apart.",ov:[note("Daily → 1H · 4H → 15m · 1H → 5m")]});return sc;}});
 T("w-sr",["Resistance is where sellers stopped price more than once.","After a clean breakout, old resistance often holds as new support.","Waiting for the retest gives a better entry and a tighter stop."]);
 T("w-bc-sd",["A demand zone is a tight base that price left fast.","Zones that broke structure matter most.","First returns react best: enter on a reaction, stop below the zone."]);
 T("w-bc-fail",["Zones that never broke structure are weak.","A weak bounce on the return is a warning.","Exit at your stop when a zone fails; it often flips to the other side."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"Zone checklist",cap:"Before trusting a zone, ask three things. Did it break structure? Is this the first test? Does it agree with the higher timeframe trend? Two no's means skip it.",ov:[note("Broke structure? · First test? · With the HTF trend?")]});return sc;}});
 T("w-fakeout",["A spike above a level is not a breakout until a candle closes there.","A close back below leaves trapped buyers, and their stops fuel the drop.","Wait for the close before trusting any breakout."],
  {edit:sc=>{const c=sc.candles,k=st(sc)[2].to,en=c[k][3],sl=c[k][1]+.2,tg=en-2*(sl-en);
    ins(sc,3,{to:k,label:"The short",cap:`Aggressive traders sell the close back under resistance at ${en.toFixed(2)}. The stop goes above the fakeout wick, ${sl.toFixed(2)}. The target is 2R, ${tg.toFixed(2)}.`,ov:[{t:"pos",i:k,entry:en,stop:sl,target:tg}]});return sc;}});
 T("w-pullback",["Check the trend first: price above the 20 and 50 averages, 20 above 50.","Wait for a pullback to the 20 average and a trigger candle.","Stop below the 5-candle low, target 2R; 40% winners still make money."]);
 T("w-retest",["Mark resistance before price gets there.","Don't buy the breakout candle; wait for the retest to hold.","Stop under the retest low, target 2R; a close back below the level ends the idea."]);
 T("w-sweep",["Equal lows are where stops pile up.","A sweep wicks through them and closes back above.","Enter after confirmation, stop beyond the sweep wick, target the other side."]);
 T("w-bc-eq",["Equal highs and lows are liquidity, not walls.","A sweep spikes through and closes back inside.","Never park your stop exactly at an obvious equal high or low."],
  {edit:sc=>{const c=sc.candles,k=st(sc)[1].to,en=c[k][3],sl=c[k][1]+.2,tg=en-2*(sl-en);
    ins(sc,2,{to:k,label:"The trade",cap:`Short after the sweep candle closes back below the highs, at ${en.toFixed(2)}. The stop sits above the sweep wick, ${sl.toFixed(2)}. Target 2R, ${tg.toFixed(2)}.`,ov:[{t:"pos",i:k,entry:en,stop:sl,target:tg}]});return sc;}});
 T("w-bc-tl",["A neat trendline with many touches is a pool of stops.","When it breaks, those stops fuel the move through it.","Expect the sweep; don't trust the line itself as the entry."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"Trading it",cap:"So don't place your stop just under an obvious trendline. Wait for the break, then for price to close back above the line before looking for longs.",ov:[note("Wait for the sweep, then a close back above the line")]});return sc;}});
 T("w-bc-bos",["A wick through a high is a sweep.","A body close through a high is a break of structure.","Wait for the close before calling a break."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"The rule",cap:"The rule in one line. A wick through the level is a sweep: stops taken, no acceptance. A full body close through it is a genuine break.",ov:[note("Wick through = sweep · Body close through = break")]});return sc;}});
 T("w-bc-ind",["The first obvious minor low in a pullback is often bait: the inducement.","Price sweeps it to reach the real zone underneath.","Wait for the inducement to be taken before trusting the zone."],
  {edit:sc=>{st(sc)[2].clear=true;sc.steps.push({to:last(sc),label:"The rule",cap:"The rule: when a pullback leaves an obvious minor low above your zone, expect it to be swept first. Enter after the sweep, not before.",ov:[note("Inducement first, then the real zone")]});return sc;}});
 T("w-ob",["The last opposite candle before a structure-breaking impulse is the order block.","Price often returns to it once.","Enter on a reaction at the block, stop below it."]);
 T("w-fvg",["A fair value gap is the space between candle 1's high and candle 3's low.","Price often returns to fill it.","Enter on a reaction inside the gap, stop below it, with the higher timeframe trend."],
  {edit:sc=>{const s=st(sc);[[0,1],[1,2],[2,3]].forEach(([j,n])=>{s[j].ov=(s[j].ov||[]).concat([num(s[j].to,n)]);});return sc;}});
 T("w-bc-eff",["Fast one-way legs are inefficient and act like magnets.","Ranges where both sides traded are accepted value.","Don't chase fast moves; plan entries for the revisit."]);
 T("w-bc-pd",["Measure the latest swing from low to high; 50% splits premium from discount.","In an uptrend, buy in discount; in a downtrend, sell in premium.","50% and 61.8% Fibonacci both sit in discount."],
  {edit:sc=>{const c=sc.candles,e0=st(sc)[0].to,k=e0+1+((st(sc)[2].to>e0)?0:0);const k2=sc.steps[2].to;const ks=c.findIndex((x,i)=>i>e0&&x[2]===lowOf(c,e0+1,k2-4));const kk=Math.max(e0+2,ks);
    const en=c[kk][3],sl=lowOf(c,e0+1,kk)-.2,tg=en+2*(en-sl);
    ins(sc,2,{to:kk,label:"Buy in discount",cap:`Price pulls back below 50% into discount and holds. Buy at ${en.toFixed(2)}, stop under the pullback low at ${sl.toFixed(2)}, target 2R.`,ov:[{t:"pos",i:kk,entry:en,stop:sl,target:tg}]});return sc;}});
 T("w-bc-ad",["Accumulation is a sideways range after a downtrend.","A spring below the range grabs stops, then closes back inside.","A sign of strength, a higher low and a breakout start the markup; distribution is the mirror."]);
 T("w-st-c2",V7X["w-st-c2"].take);
 T("w-bc-sess",["Asia often builds a tight range and liquidity on both sides.","London often sweeps one side of that range first.","New York brings the volume; for NQ and ES, focus on the 9:30 am New York open."],
  {edit:sc=>{sc.steps.push({to:last(sc),label:"Sessions in Sydney time",cap:"In Sydney time in November: London opens around 7 pm, and the New York cash open is 1:30 am. Plan your trading around the session with the most volume.",ov:[note("London ~7 pm · New York 9:30 am = 1:30 am Sydney (Nov)")]});return sc;}});
 T("w-st-topdown",["Daily: mark PDH and PDL, and wait for a sweep that closes back inside.","1 hour: the rejection builds a range; mark its high and low.","5 minute: range low taken, order block, entry; stop under the low, target the range high."]);
 T("w-st-nq",["4 hour: price moves from internal to external liquidity.","5 minute: a sweep, then displacement through the 18:00 open.","1 minute: scale in on confirmation, one stop, targets in R."]);
 T("w-rsi",["RSI compares recent up moves with down moves on a 0 to 100 scale.","Above 70 or below 30 means stretched, not a signal on its own.","Use RSI as a filter with structure and levels."],
  {cards:[{after:3,label:"An RSI routine",cap:"A simple RSI routine. Find the trend on price first. In an uptrend, look for RSI dips toward 40 or 30 at support. Ignore overbought readings while the trend is strong.",
    card:{pill:"Routine",title:"Using RSI with structure",rows:["Find the trend on price first.","In an uptrend, look for RSI dips toward 40 to 30 at support.","Ignore 'overbought' readings while the trend is strong.","Treat divergence as a warning, not an entry."]}}]});
 T("w-macd",["MACD is the gap between a fast and a slow average.","The histogram shows momentum speeding up or slowing down.","Take crosses only in the direction of the trend."],
  {cards:[{after:3,label:"How MACD is built",cap:"How MACD is built. The MACD line is the 12 average minus the 26 average. The signal line is a 9 average of that. The histogram is the gap between them.",
    card:{pill:"Inside MACD",title:"Three parts, one idea",rows:["MACD line = 12 EMA minus 26 EMA.","Signal line = 9 EMA of the MACD line.","Histogram = MACD minus signal: momentum speeding up or slowing.","Use crosses in the trend direction only."]}}]});
 T("w-news",["High-impact news brings wider spreads, fast spikes and slippage.","Check the calendar every day and know the times in Sydney time.","Be flat before the release, and trade the reaction after it settles."],
  {cards:[{after:3,label:"News day checklist",cap:"A news day checklist. Check the calendar every morning. Don't open new trades just before high impact news. Expect wider spreads, and trade the reaction once things settle.",
    card:{pill:"Checklist",title:"Before a high-impact release",rows:["Check the calendar every morning, in Sydney time.","No new trades in the minutes before the release.","Expect wider spreads and slippage.","Trade the reaction after it settles, not the release."]}}]});
 T("w-psych",["Euphoria after wins and denial after losses are where rules get broken.","Risk is highest when you feel most confident.","Written rules (fixed risk, a daily loss limit, never widening stops) protect you from yourself."],
  {cards:[{after:3,label:"Rules that protect you",cap:"Rules that protect you. Fixed risk per trade, written before you enter. A daily loss limit. Never move a stop further away. And journal every trade, including how you felt.",
    card:{pill:"Your rules",title:"Rules that protect you",rows:["Fixed risk per trade, written before you enter.","A daily loss limit: stop at −2R or −3R.","Never move a stop further away.","Journal every trade, including your emotions."]}}]});
}

/* w-buyers: the candle notes ran off the right edge; w-forex: the pip counter printed "1.08100" at +50 pips */
V7X["w-buyers"].dx=.07;V7X["w-buyers"].txSkip=/^(wick = sellers defended|body = buyers won)$/;
V7X["w-buyers"].after={3:(g,w,h,f)=>{const a=v7E(v7C((f-.15)/.2));if(a<=0)return;const U=Math.max(.62,Math.min(1,w/640)),fs=11*U,X=w*.82-(w>560?w*.07:0)-24*U;
  [["Wick: sellers defended the top",V7P.gold,h*.5-18*U],["Body: buyers won the period",V7P.up,h*.5+14*U]].forEach(([s,c,y])=>{g.save();g.globalAlpha=a;g.font=`700 ${fs}px ${V7F.b}`;const tw=g.measureText(s).width,pw=tw+fs*1.2,ph=fs*1.9,x=Math.max(4,X-pw);
    v7RR(g,x,y-ph/2,pw,ph,ph/2);g.fillStyle="rgba(255,255,255,.96)";g.fill();g.strokeStyle=c;g.lineWidth=1;g.stroke();g.fillStyle=c;g.textBaseline="middle";g.fillText(s,x+fs*.6,y+.5);g.restore();});}};
V7X["w-forex"].over={3:(g,w,h,C,f)=>{gridBG(g,w,h,C);const e=v7E(v7C(f/.8)),pips=Math.round(e*50),px=1.085+pips/10000,s=px.toFixed(4),U=Math.min(w/640,h/360),cx=w*.36,cy=h*.46,fz=Math.max(30,58*U);
  g.textBaseline="alphabetic";g.font=`800 ${fz}px ${V7F.d}`;const a=s.slice(0,4),d=s.slice(4),wa=g.measureText(a).width,wd=g.measureText(d).width,x0=cx-(wa+wd)/2;
  g.fillStyle=V7P.mute;g.fillText(a,x0,cy);g.fillStyle=V7P.gold;g.fillText(d.slice(0,1),x0+wa,cy);g.fillStyle=V7P.mute;g.fillText(d.slice(1),x0+wa+g.measureText(d.slice(0,1)).width,cy);
  g.font=`700 ${Math.max(10,12*U)}px ${V7F.m}`;g.fillStyle=V7P.gold;g.textAlign="center";g.fillText("4th decimal = the pip",x0+wa+g.measureText("0").width*0+fz*.3,cy+fz*.45);g.textAlign="left";
  g.font=`600 ${Math.max(10,12*U)}px ${V7F.m}`;g.fillStyle=V7P.mute;g.fillText("from 1.0850",x0,cy-fz*.95);
  const bx=w*.6,by=h*.24,bw=Math.min(w*.38,260*U),bh=Math.max(120,150*U);v7RR(g,bx,by,bw,bh,12);g.fillStyle="#fff";g.fill();g.strokeStyle=V7P.line;g.lineWidth=1;g.stroke();
  const rs=[[`+${pips} pips`,V7P.up,15],[`1 lot: +US$${(pips*10).toLocaleString("en-US")}`,V7P.ink,12.5],[`0.1 lot: +US$${pips}`,V7P.ink,12.5],[`0.01 lot: +US$${(pips/10).toFixed(2)}`,V7P.ink,12.5]];
  rs.forEach(([t,c,z],i)=>{g.font=`${i?600:700} ${Math.max(10,z*U)}px ${V7F.m}`;g.fillStyle=c;g.fillText(t,bx+16*U,by+bh*(.24+i*.2));});}};

/* ---------- 8. mini player that never looks stuck ----------
   v5b showed the mini player only while playing, with no controls: a pause (or a narration hiccup) made it vanish,
   and a tap did nothing. Now it stays while the lesson is started, has play/pause and a progress line, and a tap toggles play. */
pipSetup=function(){const host=$("#mainPlayer"),P=host&&host.querySelector(".player");if(!P||!("IntersectionObserver" in window))return;
  const scr=P.querySelector(".screen");if(scr&&!scr.querySelector(".pipx"))scr.insertAdjacentHTML("beforeend",`<button class="pipback" title="Back to the full player"><i class=ix-up></i> Back to video</button><button class="pipx" aria-label="Close mini player"><i class=ix-x></i></button>`);
  if(scr&&!scr.querySelector(".pipplay"))scr.insertAdjacentHTML("beforeend",`<button class="pipplay" type="button" aria-label="Pause"></button><div class="pipline" aria-hidden="true"><i></i></div>`);
  const pb=scr.querySelector(".pipplay"),line=scr.querySelector(".pipline i"),fill=P.querySelector(".bar .fill");
  let closed=false,vis=true,iv=0,lastIcon="";
  const api=()=>P._v6||{};
  const paintPip=()=>{const a=api(),pl=!!a.playing,ic=pl?"p":"y";if(ic!==lastIcon){lastIcon=ic;pb.innerHTML=pl?VV_BIGP:VV_BIG;pb.setAttribute("aria-label",pl?"Pause":"Play");}
    if(fill&&line){const w=fill.style.width||"0%";if(line.style.width!==w)line.style.width=w;}};
  const upd=()=>{const a=api(),want=pipOn()&&!closed&&!vis&&STV.mode==="theatre"&&(a.started||P.classList.contains("isplaying"))&&!a.ended&&!a.dead&&!P.classList.contains("pfull")&&!P.classList.contains("v7fs");
    if(want&&!P.classList.contains("pip")){host.style.minHeight=host.offsetHeight+"px";P.classList.add("pip");}
    if(!want&&P.classList.contains("pip")){P.classList.remove("pip");host.style.minHeight="";}
    const on=P.classList.contains("pip");if(on&&!iv){paintPip();iv=setInterval(paintPip,250);}if(!on&&iv){clearInterval(iv);iv=0;}};
  const io=new IntersectionObserver(es=>{es.forEach(e=>{vis=e.intersectionRatio>.3;if(vis)closed=false;});upd();},{threshold:[0,.3,.6]});io.observe(host);
  const mo=new MutationObserver(upd);mo.observe(P,{attributes:true,attributeFilter:["class"]});
  const toggle=()=>{const a=api();if(a.playing)a.pause&&a.pause();else if(a.started&&!a.ended){const b=P.querySelector('.bar [data-a="play"]');b&&b.click();}paintPip();};
  pb.onclick=e=>{e.stopPropagation();toggle();};
  const cv=P.querySelector(".screen canvas");if(cv)cv.addEventListener("click",e=>{if(!P.classList.contains("pip"))return;e.stopImmediatePropagation();toggle();},true);
  P.querySelector(".pipx").onclick=e=>{e.stopPropagation();closed=true;const a=api();if(a.playing&&a.pause)a.pause();upd();};
  P.querySelector(".pipback").onclick=e=>{e.stopPropagation();host.scrollIntoView({behavior:"smooth",block:"center"});};
  STV.pipUpd=upd;cleanup.push(()=>{io.disconnect();mo.disconnect();clearInterval(iv);iv=0;P.classList.remove("pip");});};

/* ---------- 9. full screen with no buttons at all (YouTube style, picture + captions only) ----------
   keyboard: Space/K play, arrows or J/L chapters, Up/Down volume, M mute, C captions, F/Esc exit, 0/Home restart, > < speed
   touch: tap = play/pause (a centred icon fades), double-tap a side third = previous/next chapter, swipe down or long-press = exit
   a one-time 3 s hint; the cursor hides after 2 s without movement */
let v7Vol=1;try{const v=parseFloat(localStorage.getItem("td_vvol"));if(v>=0&&v<=1)v7Vol=v;}catch(e){}
{const _u=vvUtter;vvUtter=function(){const u=_u.apply(this,arguments);try{u.volume=v7Vol;}catch(e){}return u;};}
function v7SetVol(v){v7Vol=Math.round(Math.max(0,Math.min(1,v))*10)/10;try{localStorage.setItem("td_vvol",String(v7Vol));}catch(e){}
  try{const X=window.XA;if(X&&X.gain&&X.gain.gain)X.gain.gain.value=v7Vol;if(X&&X.ctx&&X.src&&!X.gain){/* recorded narration without a gain node: nothing to set */}}catch(e){}return v7Vol;}
function v7Flash(P,html,txt){const s=P.querySelector(".screen");if(!s)return;let f=s.querySelector(".v7flash");if(!f){f=document.createElement("div");f.className="v7flash";s.appendChild(f);}
  f.innerHTML=html+(txt?`<span>${esc(txt)}</span>`:"");f.classList.remove("on");void f.offsetWidth;f.classList.add("on");}
const v7Click=(P,a)=>{const b=P.querySelector(`.bar [data-a="${a}"]`)||P.querySelector(`.pset [data-a="${a}"]`);if(b)b.click();};
function v7FsHint(P){let seen=false;try{seen=localStorage.getItem("td_fshint")==="1";localStorage.setItem("td_fshint","1");}catch(e){}if(seen)return;
  const s=P.querySelector(".screen");if(!s)return;const h=document.createElement("div");h.className="v7hint";
  h.textContent=matchMedia("(pointer:coarse)").matches?"Tap for controls · Double-tap sides to skip · Swipe down to exit":"Space pause · ← → skip · Esc exit";s.appendChild(h);setTimeout(()=>h.remove(),3200);}
const v7FsOn=P=>P&&P.classList.contains("v7fs");
/* keys the player doesn't handle itself (it already does Space/K, arrows, J/L, F, C, M, >, 0/Home) */
document.addEventListener("keydown",e=>{const P=document.querySelector(".player.v7fs");if(!P||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key;
  if(k==="ArrowUp"||k==="ArrowDown"){e.preventDefault();const v=v7SetVol(v7Vol+(k==="ArrowUp"?.1:-.1));v7Flash(P,"","Volume "+Math.round(v*100)+"%");return;}
  if(k==="<"||k===","){e.preventDefault();e.stopImmediatePropagation();for(let i=0;i<4;i++)v7Click(P,"speed");const a=P._v6;v7Flash(P,"","Speed "+(a?a.speed:1)+"×");return;}
  if(k===">"||k==="."){setTimeout(()=>{const a=P._v6;v7Flash(P,"","Speed "+(a?a.speed:1)+"×");},0);}
  if(k===" "||k==="k"||k==="K")setTimeout(()=>{const a=P._v6;v7Flash(P,a&&a.playing?VV_BIG:VV_BIGP);},0);
  if(k==="ArrowRight"||k==="l"||k==="L")v7Flash(P,"","Next chapter");if(k==="ArrowLeft"||k==="j"||k==="J")v7Flash(P,"","Previous chapter");
  if(k==="c"||k==="C")setTimeout(()=>v7Flash(P,"",P.classList.contains("nocc")?"Captions off":"Captions on"),0);
  if(k==="m"||k==="M")setTimeout(()=>v7Flash(P,"",VOICE.on?"Narration on":"Muted"),0);},true);
/* touch and mouse on the picture while in full screen */
{let tapT=0,tapZ=null,lpT=0,sy=0,sx=0,st=0,moved=false,idleT=0;
 const zoneOf=(P,x)=>{const r=P.getBoundingClientRect(),f=(x-r.left)/Math.max(1,r.width);return f<1/3?-1:f>2/3?1:0;};
 const exitFs=P=>v7Click(P,"full");
 const single=P=>{const a=P._v6;if(!a)return;if(matchMedia("(pointer:coarse)").matches&&a.started&&!a.ended){if(P.__actB){P.classList.remove("act");}else{v7Poke(P);const m=P.querySelector(".pv-mid");if(m){m.classList.add("on");setTimeout(()=>m.classList.remove("on"),3000);}}return;}if(!a.started||a.ended){a.play();}else if(a.playing)a.pause();else a.resume();v7Flash(P,a.playing?VV_BIG:VV_BIGP);};
 document.addEventListener("click",e=>{const P=e.target.closest&&e.target.closest(".player.v7fs");if(!P||!e.target.closest(".screen")||e.target.closest(".endcard,.pv-diag,.pv-mid,.bar"))return;
   e.stopPropagation();e.preventDefault();const z=zoneOf(P,e.clientX);
   if(tapT&&tapZ===z&&z!==0){clearTimeout(tapT);tapT=0;tapZ=null;const a=P._v6;if(a)a.seekStep(a.k+z);v7Flash(P,"",z<0?"Previous chapter":"Next chapter");return;}
   clearTimeout(tapT);tapZ=z;if(z===0){tapT=0;single(P);return;}tapT=setTimeout(()=>{tapT=0;tapZ=null;single(P);},280);},true);
 /* phones: a single tap shows or hides the controls (play/pause is the overlay or centre button); desktop: a click plays or pauses */
 document.addEventListener("touchstart",e=>{const P=e.target.closest&&e.target.closest(".player.v7fs");if(!P)return;P.__actB=P.classList.contains("act");const t=e.touches[0];sy=t.clientY;sx=t.clientX;st=performance.now();moved=false;
   clearTimeout(lpT);lpT=setTimeout(()=>{if(!moved)exitFs(P);},700);},{passive:true,capture:true});
 document.addEventListener("touchmove",e=>{const t=e.touches[0];if(Math.abs(t.clientY-sy)>12||Math.abs(t.clientX-sx)>12){moved=true;clearTimeout(lpT);}},{passive:true,capture:true});
 document.addEventListener("touchend",e=>{clearTimeout(lpT);const P=e.target.closest&&e.target.closest(".player.v7fs");if(!P)return;const t=e.changedTouches[0];
   if(t.clientY-sy>80&&Math.abs(t.clientX-sx)<90&&performance.now()-st<800)exitFs(P);},{passive:true,capture:true});
 document.addEventListener("mousemove",e=>{const P=document.querySelector(".player.v7fs");if(!P)return;P.classList.remove("v7idle");clearTimeout(idleT);idleT=setTimeout(()=>P.classList.add("v7idle"),2000);},true);}
{const _s=v7FsSync;v7FsSync=function(P){const was=P&&P.classList.contains("v7fs");_s(P);if(P&&!was&&P.classList.contains("v7fs")){v7FsHint(P);P.classList.add("v7idle");}if(P&&!P.classList.contains("v7fs"))P.classList.remove("v7idle");};}

/* poke = show the controls overlay for ~3 s (v6v's own timer); any key in full screen also shows it */
function v7Poke(P){try{P.dispatchEvent(new MouseEvent("mousemove",{bubbles:true}));}catch(e){}}
document.addEventListener("keydown",()=>{const P=document.querySelector(".player.v7fs");if(P)v7Poke(P);});
/* female narrator only: the male presets are hidden and the preset is always Female */
try{Object.defineProperty(VOICE,"pk",{get(){return "f";},set(v){try{localStorage.setItem("td_vpreset","f");}catch(e){}},configurable:true});localStorage.setItem("td_vpreset","f");}catch(e){}
document.addEventListener("pointerdown",e=>{const P=e.target.closest&&e.target.closest(".player.v7fs");if(P&&e.pointerType!=="touch")P.__actB=P.classList.contains("act");},true);
