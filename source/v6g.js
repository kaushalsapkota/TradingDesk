/* =====================================================================
   v6 G — final design pass: no bottom tab bar, clearer phone menu,
   lesson objectives keep their casing, tidy long tables and market rows.
   ===================================================================== */

/* 1. bottom tab bar retired: the slide-over menu and the search in the top bar cover navigation */
tabbar=function(){const t=document.getElementById("tabbar");if(t)t.remove();};
tabbar();

/* 2. phone menu: labelled button, close button inside the menu, Esc and nav taps close it */
function v6gMenu(){
  const mb=document.getElementById("menuBtn");
  if(mb&&!mb.querySelector(".mb-l")){const s=document.createElement("span");s.className="mb-l";s.textContent="Menu";mb.appendChild(s);mb.setAttribute("aria-controls","side");}
  const br=document.querySelector("#side .brand");
  if(br&&!br.querySelector(".mclose")){const b=document.createElement("button");b.type="button";b.className="mclose";b.setAttribute("aria-label","Close menu");
    b.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>';
    b.onclick=()=>{closeMenu();mb&&mb.focus({preventScroll:true});};br.appendChild(b);}
  if(mb)mb.setAttribute("aria-expanded",String(!!document.querySelector("#side.open")));
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.querySelector("#side.open"))closeMenu();});
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("#side a.nav");if(a&&document.querySelector("#side.open"))setTimeout(closeMenu,0);
  if(e.target.closest&&e.target.closest("#menuBtn,.mclose,#scrim"))setTimeout(v6gMenu,0);});

/* 3. lesson objectives: use the chapter label with its own casing (was "Explain pdh and pdl") */
{const _w=VIEWS.watch;VIEWS.watch=function(sub){let h=_w.apply(this,arguments);try{
  const cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0];let sc=null;try{sc=sceneFor(cur.id);}catch(e){}
  if(!sc||!sc.steps)return h;
  const cap1=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
  const lab=(s,i)=>s.label||((s.cap||"").match(/<b>([^<]{2,28})<\/b>/)||[])[1]||"Part "+(i+1);
  const seen=new Set(),items=[];sc.steps.forEach((s,i)=>{const t=cap1(String(lab(s,i)).trim());const k=t.toLowerCase();if(/^(Part \d+|Title|Intro)$/i.test(t))return;if(!seen.has(k)){seen.add(k);items.push(t);}});
  if(items.length<3)sc.steps.forEach(s=>{if(items.length>=4||s.label)return;let x=plain(s.cap||"").split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/,"");if(x.length>70)return;x=cap1(x);if(x&&!seen.has(x.toLowerCase())){seen.add(x.toLowerCase());items.push(x);}});
  h=h.replace(/<b class="small">By the end you can<\/b><ul>[\s\S]*?<\/ul>/g,`<b class="small">By the end you can explain</b><ul>${items.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`);
  h=h.replace(/(<b class="small">Key terms<\/b><ul>)([\s\S]*?)(<\/ul>)/g,(m,a,b,c)=>a+b.replace(/<li>[^<]*<\/li>/g,li=>/^<li>(US\$|A\$|\$|[\d.,%+\-−])/.test(li)?"":li).replace(/<li>([a-z])/g,(x,ch)=>"<li>"+ch.toUpperCase())+c);
}catch(e){}return h;};}

/* 4. tidy-ups applied after every paint */
function v6gTidy(){
  const app=document.getElementById("app");if(!app)return;
  /* long-text tables become labelled rows on phones (CSS does the stacking under 640px) */
  app.querySelectorAll("table:not([data-g])").forEach(t=>{t.dataset.g="1";
    const heads=[...t.querySelectorAll("thead th")].map(th=>th.textContent.trim());if(heads.length<3)return;
    const cells=[...t.querySelectorAll("tbody td")];if(!cells.length)return;
    const longest=Math.max(...cells.map(c=>c.textContent.trim().length));
    if(heads.length<5&&longest<56)return;
    t.classList.add("stk");
    t.querySelectorAll("tbody tr").forEach(tr=>[...tr.children].forEach((td,i)=>{if(heads[i])td.setAttribute("data-l",heads[i]);}));});
  /* exchange rows: group into one list surface */
  app.querySelectorAll(".mrow").forEach(r=>{const p=r.parentElement;if(p&&!p.classList.contains("mrows")&&!p.classList.contains("card"))p.classList.add("mrows");});
}
let v6gQ=0;function v6gSoon(){if(v6gQ)return;v6gQ=requestAnimationFrame(()=>{v6gQ=0;try{v6gTidy();v6gMenu();}catch(e){}});}
{const _r=render;render=function(){_r.apply(this,arguments);v6gSoon();};}
try{new MutationObserver(v6gSoon).observe(document.getElementById("app"),{childList:true,subtree:true});}catch(e){}
v6gSoon();

/* 5. notes: edit as well as delete */
let v6gNoteEdit=null;
window.addEventListener("hashchange",()=>{v6gNoteEdit=null;});
function v6gNotesUI(){
  document.querySelectorAll("#nList .note-item").forEach(it=>{const d=it.querySelector("[data-nd]");if(!d||it.querySelector("[data-ne]"))return;
    const b=document.createElement("button");b.className="btn sm ghost";b.type="button";b.dataset.ne=d.dataset.nd;b.textContent="Edit";d.before(b);});
  const sv=document.getElementById("nSave");if(sv&&v6gNoteEdit){sv.textContent="Update note";
    if(!document.getElementById("nCancel")){const c=document.createElement("button");c.className="btn ghost";c.id="nCancel";c.type="button";c.textContent="Cancel";c.style.marginLeft="8px";sv.after(c);}}
}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-ne],#nSave,#nCancel");if(!t)return;
  if(t.dataset.ne){const n=S.notes.find(x=>x.id===t.dataset.ne);if(!n)return;v6gNoteEdit=n.id;
    $("#nT").value=n.t||"";$("#nX").value=n.x||"";$("#nG").value=n.g||"Lesson";v6gNotesUI();$("#nT").scrollIntoView({block:"center",behavior:"smooth"});$("#nX").focus({preventScroll:true});return;}
  if(t.id==="nCancel"){v6gNoteEdit=null;render();return;}
  if(t.id==="nSave"&&v6gNoteEdit){const n=S.notes.find(x=>x.id===v6gNoteEdit);if(!n){v6gNoteEdit=null;return;}e.preventDefault();e.stopPropagation();v6gNoteEdit=null;
    if(n){const tt=$("#nT").value.trim(),x=$("#nX").value.trim();if(!tt&&!x){toast("Write something first");v6gNoteEdit=n.id;return;}n.t=tt;n.x=x;n.g=$("#nG").value;n.u=Date.now();save();}
    render();toast("Note updated");}},true);

/* 6. selects with long option text take the full row on phones so the choice isn't cut off */
function v6gSelects(){document.querySelectorAll("#app label:not([data-gw])").forEach(l=>{l.dataset.gw="1";const s=l.querySelector("select");if(!s)return;
  const m=Math.max(0,...[...s.options].map(o=>o.textContent.length));if(m>13)l.classList.add("gwide");});}
{const _t=v6gTidy;v6gTidy=function(){_t();v6gNotesUI();v6gSelects();};}

/* 7. trainer: "New chart" now refreshes the per-chart stats (the candle counter used to keep the old chart's number) */
{const _g=genChart;genChart=function(){_g.apply(this,arguments);setTimeout(()=>{try{tStats();}catch(e){}},0);};}

/* 8. journal: the empty equity-curve hint no longer runs off the edge on phones */
{const _de=drawEquity;drawEquity=function(L){_de.apply(this,arguments);try{if(L&&L.length)return;const cv=$("#jcv");if(!cv)return;const g=cv.getContext("2d"),w=cv.clientWidth,h=cv.clientHeight;
  g.save();g.clearRect(38,h/2-16,w-38,26);g.font="12px Inter, system-ui, sans-serif";g.fillStyle=colors().faint;g.textAlign="center";
  const msgs=["Your equity curve appears after your first trade","Your curve appears after your first trade","Log a trade to see your curve"];
  const m=msgs.find(x=>g.measureText(x).width<w-60)||msgs[2];g.fillText(m,36+(w-36)/2,h/2+1);g.restore();}catch(e){}};}
