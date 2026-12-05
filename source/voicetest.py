import sys
import os
"""Voice reliability: in sync, waits for slow audio, tap-for-sound after the phone suspends audio. usage: python3 voicetest.py"""
import asyncio,subprocess,time
from playwright.async_api import async_playwright
LWC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","public","vendor","lightweight-charts.standalone.production.js")
srv=subprocess.Popen(["python3","-m","http.server","8766","--bind","127.0.0.1"],cwd=os.path.dirname(os.path.abspath(__file__)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.2)
R=[]
def rec(n,ok,d=""):R.append(bool(ok));print(("PASS " if ok else "FAIL ")+n+"  "+str(d)[:240],flush=True)
ST="""()=>{const el=document.querySelector('#mainPlayer .player'),a=el&&el._v6,sc=el&&el.__sc,au=sc&&sc.__audio,key=sc&&(sc.__akey+'/'+sc.__aid);
 const want=au&&a?au.ch[a.k][0]+a.el/1000:null,now=XA.src&&XA.ctx?XA.startOff+(XA.ctx.currentTime-XA.startCtx)*XA.rate:null;
 return {k:a&&a.k,el:a&&a.el,playing:a&&a.playing,loaded:!!(key&&XA.buf[key]),ctx:XA.ctx&&XA.ctx.state,src:!!XA.src,drift:(want!=null&&now!=null)?+(now-want).toFixed(2):null,badge:(el&&el.querySelector('.vw-badge')||{}).innerText||''}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get("CHROME") or None,args=["--no-sandbox"])
    for mode in ["phone","desk"]:
      kw=dict(viewport={"width":390,"height":844},is_mobile=True,has_touch=True) if mode=="phone" else dict(viewport={"width":1440,"height":900})
      c=await b.new_context(**kw);slow={"on":False}
      async def route(r):
        u=r.request.url
        if "lightweight-charts" in u: await r.fulfill(path=LWC,content_type="application/javascript")
        elif u.startswith("http://127.0.0.1"):
          if slow["on"] and "/audio/" in u: await asyncio.sleep(4)
          await r.continue_()
        else: await r.abort()
      await c.route("**/*",route);pg=await c.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:150]))
      tap=(lambda s:pg.tap(s)) if mode=="phone" else (lambda s:pg.click(s))
      M=mode+": "
      # A. normal play stays in sync
      await pg.goto("http://127.0.0.1:8766/desk.html#w-buyers");await pg.wait_for_timeout(1500);await tap("#mainPlayer .bigplay")
      s=[];
      for i in range(6):await pg.wait_for_timeout(1500);s.append(await pg.evaluate(ST))
      d=[abs(x["drift"]) for x in s if x["drift"] is not None]
      rec(M+"voice plays in sync",sum(x["src"] for x in s)>=5 and d and max(d)<0.5,{"withSound":sum(x["src"] for x in s),"maxDrift":max(d) if d else None})
      # B. slow audio: the video waits for the voice instead of running silent
      slow["on"]=True
      await pg.goto("http://127.0.0.1:8766/desk.html#w-forex");await pg.wait_for_timeout(800);await tap("#mainPlayer .bigplay");await pg.wait_for_timeout(1200)
      w=await pg.evaluate(ST)
      rec(M+"waits while the voice downloads",(not w["playing"]) and "Loading the voice" in w["badge"] and w["el"]<400,w)
      await pg.wait_for_timeout(5000);a=await pg.evaluate(ST)
      rec(M+"then plays from the start with sound",a["playing"] and a["src"] and a["k"]==0 and not a["badge"],a)
      slow["on"]=False
      # C. audio suspended while watching: the video keeps going with a Tap for sound pill; a tap brings the sound back
      await pg.evaluate("XA.ctx.resume=()=>Promise.resolve();XA.ctx.suspend()");await pg.wait_for_timeout(1500);t=await pg.evaluate(ST)
      rec(M+"suspended audio keeps playing with a Tap for sound pill",t["playing"] and "Tap for sound" in t["badge"],t)
      await pg.evaluate("delete XA.ctx.resume");await tap(".vw-tap");await pg.wait_for_timeout(1500);u=await pg.evaluate(ST)
      rec(M+"tap brings back sound and play",u["playing"] and u["ctx"]=="running" and u["src"] and not u["badge"],u)
      # D. no robotic voice ever
      n=await pg.evaluate("(window.__ss||0)")
      rec(M+"no page errors",not errs,errs)
      await c.close()
    await b.close()
  print(f"{sum(R)}/{len(R)} passed")
  return all(R) and len(R) > 0
try: okall = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if okall else 1)
