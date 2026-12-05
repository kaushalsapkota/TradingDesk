/* =====================================================================
   v8 G: finishing pass
   1. "How forex works": the price, the pair label and the two buy/sell cards no longer overlap on phones
   2. motion that answers what you do: the sidebar highlight glides to the page you open, the new
      page's heading settles in once, and buttons give a small press (all off with reduced motion)
   ===================================================================== */
(function(){
  if(typeof V7X==="undefined"||!V7X["w-forex"])return;
  const P=V7P,F=V7F;
  const txt=(g,s,x,y,font,color,align="center",base="middle")=>{g.font=font;g.fillStyle=color;g.textAlign=align;g.textBaseline=base;g.fillText(s,x,y);};
  /* chapters 1 and 2: the pair on a balance */
  const pair=k=>(g,w,h,C,f)=>{gridBG(g,w,h,C);const U=Math.max(.55,Math.min(w/640,h/360)),cx=w/2,e=v7E(v7C(f/.7));
    const px=k===0?1.085:1.085+.01*e,fz=Math.max(28,50*U),top=h*.1;
    txt(g,"EUR/USD",cx,top+8*U,`600 ${Math.max(10,13*U)}px ${F.m}`,P.mute);
    txt(g,px.toFixed(4),cx,top+18*U+fz*.55,`800 ${fz}px ${F.d}`,k===1?P.up:P.ink);
    if(k===1)txt(g,"+100 pips",cx,top+26*U+fz*1.15,`700 ${Math.max(10,13*U)}px ${F.m}`,P.up);
    const by=h*.74,L=Math.min(w*.32,230*U),r=Math.max(18,30*U),tilt=k===0?0:-.12*e;
    g.save();g.translate(cx,by);g.rotate(tilt);g.fillStyle=P.line;g.fillRect(-L,-2.5,L*2,5);
    [[-L,"EUR","€",C.blue||"#4C7BD9"],[L,"USD","$",P.up]].forEach(([x,n,s,c])=>{g.beginPath();g.arc(x,-r-6,r,0,7);g.globalAlpha=.16;g.fillStyle=c;g.fill();g.globalAlpha=1;g.strokeStyle=c;g.lineWidth=2;g.stroke();
      txt(g,s,x,-r-6,`800 ${r*1.05}px ${F.d}`,c);txt(g,n,x,16*U,`600 ${Math.max(10,12*U)}px ${F.m}`,P.mute);});
    g.restore();g.beginPath();g.moveTo(cx-12*U,by+26*U);g.lineTo(cx+12*U,by+26*U);g.lineTo(cx,by+4);g.closePath();g.fillStyle=P.mute;g.globalAlpha=.6;g.fill();g.globalAlpha=1;
    g.textAlign="left";g.textBaseline="alphabetic";};
  /* chapter 3: buy or sell the pair, side by side on wide screens, stacked on phones */
  const buySell=(g,w,h,C,f)=>{gridBG(g,w,h,C);const U=Math.max(.6,Math.min(w/640,h/360)),narrow=w<520;
    const cards=[["BUY EUR/USD","Buy €, pay with $","Profit if the price rises",P.up],["SELL EUR/USD","Sell €, receive $","Profit if the price falls",P.down]];
    const gap=12*U,cw=narrow?Math.min(w*.78,300):Math.min(300,(w-48-gap)/2),ch=narrow?Math.min((h*.84-gap)/2,120):Math.min(h*.5,130*U);
    cards.forEach(([a,b,c2,col],i)=>{const al=v7C(f*2.2-i*.45),rise=(1-v7E(al))*18*U;
      const x=narrow?(w-cw)/2:w/2+(i?gap/2:-gap/2-cw),y=(narrow?h/2+(i?gap/2:-gap/2-ch):(h-ch)/2)+rise;
      g.save();g.globalAlpha=al;v7RR(g,x,y,cw,ch,14);g.fillStyle="#fff";g.fill();g.strokeStyle=col;g.lineWidth=1.5;g.stroke();
      const s=Math.min(1,ch/120);txt(g,a,x+cw/2,y+ch*.27,`800 ${Math.max(14,20*U*s+2)}px ${F.d}`,col);
      txt(g,b,x+cw/2,y+ch*.55,`600 ${Math.max(11,14*U)}px ${F.b}`,P.ink);txt(g,c2,x+cw/2,y+ch*.79,`600 ${Math.max(10,12*U)}px ${F.m}`,P.mute);g.restore();});
    g.textAlign="left";g.textBaseline="alphabetic";};
  V7X["w-forex"].over=Object.assign(V7X["w-forex"].over||{},{0:pair(0),1:pair(1),2:buySell});
})();

/* ---------- motion that answers what you do ---------- */
(function(){
  const reduce=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* sliding highlight behind the current sidebar item */
  function glide(){const nav=document.getElementById("nav");if(!nav)return;let pill=nav.querySelector(".nav-glide");
    if(!pill){pill=document.createElement("i");pill.className="nav-glide";pill.setAttribute("aria-hidden","true");nav.prepend(pill);}
    const a=nav.querySelector('.nav[aria-current="page"]');if(!a){pill.style.opacity="0";return;}
    const nr=nav.getBoundingClientRect(),ar=a.getBoundingClientRect();
    pill.style.transform=`translate(${ar.left-nr.left+nav.scrollLeft}px,${ar.top-nr.top+nav.scrollTop}px)`;pill.style.width=ar.width+"px";pill.style.height=ar.height+"px";pill.style.opacity="1";
    if(!pill.dataset.ready){pill.style.transition="none";void pill.offsetWidth;pill.style.transition="";pill.dataset.ready="1";}}
  const _mark=markNav;markNav=function(){_mark.apply(this,arguments);try{requestAnimationFrame(glide);}catch(e){}};
  window.addEventListener("resize",()=>requestAnimationFrame(glide));
  /* the new page's heading settles in once per navigation */
  window.addEventListener("hashchange",()=>{if(reduce())return;requestAnimationFrame(()=>{const app=document.getElementById("app");if(!app)return;
    app.classList.remove("pg-in");void app.offsetWidth;app.classList.add("pg-in");});});
})();
