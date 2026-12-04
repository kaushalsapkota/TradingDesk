import os
import sys, json, asyncio, os
from playwright.async_api import async_playwright

FILE = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else "phone"
SHOTS = sys.argv[3] if len(sys.argv) > 3 else ""
ONLY = sys.argv[4].split(",") if len(sys.argv) > 4 else None
LWC = os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","public","vendor","lightweight-charts.standalone.production.js")

PROBE = r"""
() => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  const docW = document.documentElement.scrollWidth;
  document.querySelectorAll('#app *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0) return;
    if (r.right > vw + 2 || r.left < -2) {
      // skip if inside a scroll container that clips it
      let p = el.parentElement, clipped = false;
      while (p && p !== document.body) {
        const cs = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(cs.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= vw + 2) { clipped = true; break; } }
        p = p.parentElement;
      }
      if (!clipped) out.push((el.tagName + '.' + (el.className && el.className.baseVal === undefined ? el.className : '')).slice(0, 60) + ' w=' + Math.round(r.width) + ' r=' + Math.round(r.right));
    }
  });
  // tiny tap targets
  const small = [];
  document.querySelectorAll('#app button, #app a, #app [role=button]').forEach(b => {
    const r = b.getBoundingClientRect(); if (r.width && (r.height < 24 || r.width < 24)) small.push((b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 25) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  return { docW, vw, over: [...new Set(out)].slice(0, 12), small: small.slice(0, 8) };
}
"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
        if MODE == "phone":
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        else:
            ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        async def route(r):
            u = r.request.url
            if "lightweight-charts" in u:
                await r.fulfill(path=LWC, content_type="application/javascript")
            elif u.startswith("file:"):
                await r.continue_()
            else:
                await r.abort()
        await ctx.route("**/*", route)
        await ctx.add_init_script("try{sessionStorage.setItem('td_land_seen','1')}catch(e){}")  # skip the artifact landing (v9l)
        page = await ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await page.goto("file://" + os.path.abspath(FILE) + "#home")
        await page.wait_for_timeout(1200)
        pages = await page.evaluate("PAGES")
        if ONLY: pages = ONLY
        res = {}
        boot = list(errs)  # errors while the page first loaded are reported with the first page
        for pg in pages:
            errs.clear()
            if boot: errs.extend("startup: " + str(x) for x in boot); boot = []
            await page.evaluate(f"location.hash='{pg}'")
            await page.wait_for_timeout(700)
            r = await page.evaluate(PROBE)
            r["errs"] = list(errs)
            res[pg] = r
            if SHOTS:
                os.makedirs(SHOTS, exist_ok=True)
                await page.screenshot(path=f"{SHOTS}/{pg}.png", full_page=False)
        for k, v in res.items():
            flag = "!!" if (v["docW"] > v["vw"] or v["over"] or v["errs"]) else "ok"
            print(flag, k, "docW", v["docW"], "vw", v["vw"])
            for o in v["over"]: print("   over:", o)
            for e in v["errs"]: print("   ERR:", e)
            if v["small"] and MODE == "phone": print("   small:", v["small"][:4])
        await b.close()

asyncio.run(main())
