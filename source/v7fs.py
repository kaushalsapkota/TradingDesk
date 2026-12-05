import os
"""v7v full screen check: phone landscape (iPhone fallback .pfull) and desktop (native). usage: v7fs.py OUTDIR"""
import sys, asyncio, json
from playwright.async_api import async_playwright
OUT=sys.argv[1]; LWC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","public","vendor","lightweight-charts.standalone.production.js")
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
PROBE="""()=>{const P=document.querySelector('#mainPlayer .player'),r=P.getBoundingClientRect(),bar=P.querySelector('.bar'),subs=P.querySelector('.subs'),cv=P.querySelector('canvas').getBoundingClientRect();
 const vw=innerWidth,vh=innerHeight;const pts=[[5,5],[vw-5,5],[vw/2,5],[5,vh-5],[vw-5,vh-5],[vw/2,vh/2]];
 const foreign=pts.map(([x,y])=>{const e=document.elementFromPoint(x,y);return e&&!P.contains(e)?(e.tagName+'.'+e.className).slice(0,40):null}).filter(Boolean);
 return {fs:P.classList.contains('v7fs'),pfull:P.classList.contains('pfull'),native:document.fullscreenElement===P,rect:[r.x,r.y,r.width,r.height].map(Math.round),cv:[cv.width,cv.height].map(Math.round),
  barOp:getComputedStyle(bar).opacity,subs:getComputedStyle(subs).display,subsB:getComputedStyle(subs).bottom,subsText:subs.textContent.slice(0,50),foreign,act:P.classList.contains('act'),
  exitLabel:P.querySelector('.bar [data-a=full]').getAttribute('aria-label'),cc:!!P.querySelector('.v7cc')&&getComputedStyle(P.querySelector('.v7cc')).display}}"""
FAILED=[]
async def run(b,name,ctxo,lid,native):
  ctx=await b.new_context(**ctxo)
  async def route(r):
    u=r.request.url
    if "lightweight-charts" in u: await r.fulfill(path=LWC,content_type="application/javascript")
    elif u.startswith("file:"): await r.continue_()
    else: await r.abort()
  await ctx.route("**/*",route)
  if not native: await ctx.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;")
  pg=await ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
  await pg.goto("file://"+os.path.join(os.path.dirname(os.path.abspath(__file__)),"desk.html")+"#"+lid);await pg.wait_for_timeout(1200)
  await pg.click("#mainPlayer .bigplay");await pg.wait_for_timeout(500)
  await pg.evaluate("document.querySelector('#mainPlayer .player')._v6.seekStep(4)");await pg.wait_for_timeout(300)
  await pg.evaluate("document.querySelector('#mainPlayer .player .bar [data-a=full]').click()");await pg.wait_for_timeout(700)
  res={}
  G="(()=>{const P=document.querySelector('#mainPlayer .player'),v=P._v6;return {fs:P.classList.contains('v7fs'),k:v.k,playing:v.playing,bar:getComputedStyle(P.querySelector('.bar')).display,hint:!!P.querySelector('.v7hint'),subs:getComputedStyle(P.querySelector('.subs')).display}})()"
  s=await pg.evaluate(G);res["enter"]=s;await pg.screenshot(path=f"{OUT}/{name}_hint.png")
  vis=await pg.evaluate("""()=>{const P=document.querySelector('#mainPlayer .player');return [...P.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(b).visibility!=='hidden'}).map(b=>b.className||b.dataset.a)}""")
  res["visible_buttons"]=vis
  res["foreign"]=(await pg.evaluate(PROBE))["foreign"]
  W=await pg.evaluate("innerWidth");H=await pg.evaluate("innerHeight")
  OP="getComputedStyle(document.querySelector('#mainPlayer .bar')).opacity"
  await pg.wait_for_timeout(3600);res["bar_fades_while_playing"]=await pg.evaluate(OP)=="0"
  await pg.mouse.move(W/2+40,H/2);await pg.wait_for_timeout(350);res["bar_back_on_move"]=await pg.evaluate(OP)=="1"
  if "phone" in name:
    await pg.wait_for_timeout(3600);await pg.touchscreen.tap(W/2,H/2);await pg.wait_for_timeout(400);a=await pg.evaluate(G);o1=await pg.evaluate(OP)
    res["tap_shows_controls_keeps_playing"]=a["playing"] and o1=="1"
    await pg.evaluate("document.querySelector('#mainPlayer .bar [data-a=play]').click()");await pg.wait_for_timeout(300);p1=await pg.evaluate(G)
    await pg.wait_for_timeout(3600);res["paused_bar_stays"]=(not p1["playing"]) and await pg.evaluate(OP)=="1"
    await pg.evaluate("document.querySelector('#mainPlayer .bar [data-a=play]').click()");await pg.wait_for_timeout(300);b2=await pg.evaluate(G)
  else:
    await pg.mouse.click(W/2,H/2);await pg.wait_for_timeout(400);a=await pg.evaluate(G)
    await pg.wait_for_timeout(3600);res["paused_bar_stays"]=(not a["playing"]) and await pg.evaluate(OP)=="1"
    await pg.mouse.click(W/2,H/2);await pg.wait_for_timeout(400);b2=await pg.evaluate(G)
    res["click_toggles_play"]=(not a["playing"]) and b2["playing"]
  k0=b2["k"];await pg.mouse.click(W*.9,H/2);await pg.wait_for_timeout(60);await pg.mouse.click(W*.9,H/2);await pg.wait_for_timeout(500);c=await pg.evaluate(G)
  res["double_right_next"]=c["k"]==k0+1
  await pg.keyboard.press("Space");await pg.wait_for_timeout(300);d=await pg.evaluate(G);await pg.keyboard.press("Space");await pg.wait_for_timeout(300);e=await pg.evaluate(G)
  res["space_toggles"]=(not d["playing"]) and e["playing"]
  await pg.keyboard.press("ArrowLeft");await pg.wait_for_timeout(300);res["left_prev"]=(await pg.evaluate(G))["k"]==c["k"]-1
  await pg.keyboard.press("ArrowUp");await pg.wait_for_timeout(100);res["vol_flash"]=await pg.evaluate("(document.querySelector('#mainPlayer .v7flash')||{}).textContent||''")
  await pg.wait_for_timeout(2500);res["cursor_idle"]=await pg.evaluate("document.querySelector('#mainPlayer .player').classList.contains('v7idle')")
  await pg.screenshot(path=f"{OUT}/{name}_clean.png")
  if native:
    await pg.evaluate("document.exitFullscreen()")
  elif "phone" in name:
    await pg.evaluate("""()=>{const c=document.querySelector('#mainPlayer canvas'),r=c.getBoundingClientRect();const mk=(y)=>new Touch({identifier:1,target:c,clientX:r.left+r.width/2,clientY:y});
      c.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[mk(r.top+40)],changedTouches:[mk(r.top+40)]}));
      c.dispatchEvent(new TouchEvent('touchmove',{bubbles:true,touches:[mk(r.top+160)],changedTouches:[mk(r.top+160)]}));
      c.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[mk(r.top+200)]}));}""")
  else:
    await pg.keyboard.press("Escape")
  await pg.wait_for_timeout(600)
  res["after_exit"]=await pg.evaluate("(()=>{const P=document.querySelector('#mainPlayer .player');return {fs:P.classList.contains('v7fs'),pfull:P.classList.contains('pfull'),native:!!document.fullscreenElement,html:document.documentElement.className}})()")
  res["errs"]=errs;print(name,json.dumps(res,indent=0));await ctx.close()
  bad=[k for k,v in res.items() if v is False]+(["errs"] if errs else [])
  if bad:FAILED.append((name,bad))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--no-sandbox"])
    land=dict(viewport={"width":844,"height":390},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    await run(b,"phone_classic",land,"w-sr",False)
    await run(b,"phone_studio",land,"w-st-c2",False)
    await run(b,"desk_native",dict(viewport={"width":1440,"height":900}),"w-st-c2",True)
    await run(b,"desk_classic",dict(viewport={"width":1440,"height":900}),"w-pullback",True)
    await b.close()
asyncio.run(main())
if FAILED:
  print("FAILED",FAILED);raise SystemExit(1)
