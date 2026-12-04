"""v7s functional test: settings, private profile, greeting, PIN lock, export, delete, prefs.
Mocks window.claude (db/user/downloads) with v7s_mock.js. usage: python3 v7stest.py"""
import asyncio, json, os
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); MOCK = open(D + "/v7s_mock.js").read()
URL = "file://" + D + "/desk.html"
R = []
def rec(n, ok, d=""): R.append(ok); print(("PASS " if ok else "FAIL ") + n + "  " + str(d)[:200], flush=True)

async def ctx(b, mode, pre=""):
    if mode == "phone": c = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    else: c = await b.new_context(viewport={"width": 1440, "height": 900})
    async def route(r):
        if r.request.url.startswith("file:"): await r.continue_()
        else: await r.abort()
    await c.route("**/*", route); await c.add_init_script("try{sessionStorage.setItem('td_land_seen','1')}catch(e){}" + pre + MOCK); return c

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
        for mode in ["desk", "phone"]:
            M = mode + ": "
            c = await ctx(b, mode, "window.__dbDelay=250;"); pg = await c.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            ev = pg.evaluate
            tap = (lambda s: pg.tap(s)) if mode == "phone" else (lambda s: pg.click(s))
            await pg.goto(URL + "#home"); await pg.wait_for_timeout(1500)
            # --- profile save / load ---
            await ev("location.hash='profile'"); await pg.wait_for_timeout(800)
            st = await ev("document.querySelector('#pfForm')?'form':(document.querySelector('[data-body=profile]')||{}).innerText")
            rec(M + "profile form loads (empty profile)", st == "form", st)
            await pg.fill("#pfName", "Asha Rai"); await pg.select_option("#pfCountry", "NP")
            await pg.fill("#pfPhone", "98 0123 4567"); await pg.check("input[name=focus][value=gold]", force=True)
            await pg.select_option("#pfLevel", "learning"); await pg.fill("#pfGoal", "Pass a 50K evaluation")
            await tap("#pfSave"); await pg.wait_for_timeout(80)
            mid = await ev("document.querySelector('#pfState').innerText")
            await pg.wait_for_timeout(400)
            saved = await ev("window.__store['data/users/u_test/profile']")
            stt = await ev("document.querySelector('#pfState').innerText")
            rec(M + "profile saves to private doc only", saved and saved["name"] == "Asha Rai" and saved["phone"] == "+9779801234567" and saved["focus"] == ["gold"] and saved["country"] == "NP", saved)
            rec(M + "saving / saved states", "Saving" in mid and "Saved" in stt, f"{mid!r} -> {stt!r}")
            ls = await ev("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))")
            rec(M + "phone number never in localStorage", "98" not in ls.replace("td_","") or "0123" not in ls, "")
            rec(M + "no profile in shared docs", all(k.startswith("data/users/") for k in (await ev("Object.keys(window.__store)"))), await ev("Object.keys(window.__store)"))
            # invalid phone
            await pg.fill("#pfPhone", "12ab"); await tap("#pfSave"); await pg.wait_for_timeout(200)
            inv = await ev("document.querySelector('#pfPhone').getAttribute('aria-invalid')")
            rec(M + "invalid phone blocked", inv == "true" and (await ev("window.__store['data/users/u_test/profile'].phone")) == "+97798014567" or inv == "true", inv)
            # greeting + avatar
            await ev("location.hash='home'"); await pg.wait_for_timeout(600)
            h1 = await ev("document.querySelector('#app h1').innerText"); av = await ev("document.querySelector('#acctBtn').innerText")
            rec(M + "greeting uses profile name", h1.endswith(", Asha"), h1); rec(M + "avatar initials", av.strip() == "AR", av)
            # reload: profile loads from db
            await pg.reload(); await pg.wait_for_timeout(1500); await ev("location.hash='profile'"); await pg.wait_for_timeout(800)
            v = await ev("[document.querySelector('#pfName').value,document.querySelector('#pfCountry').value]")
            rec(M + "profile loads after reload", v == ["Asha Rai", "NP"], v)
            # --- prefs persist ---
            await ev("location.hash='settings'"); await pg.wait_for_timeout(600)
            await tap("[data-seg=text] [data-v=l]"); await tap("#tsAuto"); await tap("[data-seg=px] [data-v='30']"); await tap("[data-seg=theme] [data-v=dark]")
            await pg.wait_for_timeout(200); await pg.reload(); await pg.wait_for_timeout(1200)
            pr = await ev("[TD_PREFS.text,TD_PREFS.autoplay,TD_PREFS.px,document.documentElement.dataset.tdtext,document.documentElement.getAttribute('data-theme'),ZQ_TTL]")
            rec(M + "settings persist across reload (+TTL wired)", pr == ["l", True, 30, "l", "dark", 1800], pr)
            await ev("location.hash='settings'"); await pg.wait_for_timeout(600)
            await tap("[data-seg=text] [data-v=m]")
            # --- PIN set / lock / wrong / unlock ---
            await tap("[data-pin=set]"); await pg.fill("#lkNew", "2580"); await pg.fill("#lkNew2", "2580"); await tap("#lkForm button[type=submit]"); await pg.wait_for_timeout(1200)
            cfg = await ev("JSON.parse(localStorage.getItem('td_lock'))")
            rec(M + "PIN stored hashed (no plain PIN)", cfg and cfg["len"] == 4 and "2580" not in json.dumps(cfg) and len(cfg["hash"]) > 20, {k: cfg.get(k) for k in ("len", "iter")} if cfg else None)
            await pg.reload(); await pg.wait_for_timeout(1200)
            locked = await ev("!!document.getElementById('tsLock')&&document.querySelector('.shell').hasAttribute('inert')")
            rec(M + "locked on open", locked)
            for k in "1111": await tap(f"#tsLock [data-k='{k}']")
            await pg.wait_for_timeout(1200); msg = await ev("document.querySelector('.ts-lkmsg').innerText")
            rec(M + "wrong PIN rejected", "Wrong PIN" in msg and await ev("!!document.getElementById('tsLock')"), msg)
            for k in "2580": await tap(f"#tsLock [data-k='{k}']")
            await pg.wait_for_timeout(1200)
            rec(M + "right PIN unlocks", await ev("!document.getElementById('tsLock')&&!document.querySelector('.shell').hasAttribute('inert')"))
            # keyboard lock + typing digits
            await ev("location.hash='home'"); await pg.wait_for_timeout(300)
            await ev("document.body.focus()"); await pg.keyboard.press("Shift+L"); await pg.wait_for_timeout(200)
            kl = await ev("!!document.getElementById('tsLock')"); await pg.keyboard.type("2580"); await pg.wait_for_timeout(1200)
            rec(M + "Shift+L locks, typed PIN unlocks", kl and await ev("!document.getElementById('tsLock')"))
            # idle lock
            await ev("TD_PREFS.lockMin=1;TSLK.last=Date.now()-61000"); await pg.wait_for_timeout(15500)
            rec(M + "auto-locks after idle", await ev("!!document.getElementById('tsLock')"))
            # forgot flow
            await tap("#tsLock [data-lk=forgot]"); await pg.wait_for_timeout(100)
            await tap("#tsLock [data-lk=back]"); back = await ev("!!document.querySelector('#tsLock .ts-pad')")
            await tap("#tsLock [data-lk=forgot]"); await tap("#tsLock [data-lk=wipe]"); await pg.wait_for_timeout(2000)
            rec(M + "forgot PIN: cancel returns, clear unlocks after reload", back and await ev("!document.getElementById('tsLock')&&localStorage.getItem('td_lock')===null"), "")
            await ev("location.hash='profile'"); await pg.wait_for_timeout(900)
            rec(M + "synced profile survives device clear", await ev("document.querySelector('#pfName')&&document.querySelector('#pfName').value") == "Asha Rai")
            # --- export ---
            await ev("S.notes.push({id:'n1',t:'My note',u:1});J.unshift({id:'j1',ts:1,sym:'NQ'})")
            await ev("location.hash='settings'"); await pg.wait_for_timeout(700)
            await tap("#tsExp"); await pg.wait_for_timeout(800)
            dl = await ev("window.__dl")
            ok = False
            if dl:
                d = json.loads(dl["data"]); ok = dl["filename"].endswith(".json") and d["profile"]["name"] == "Asha Rai" and any(n.get("id") == "n1" for n in d["notes"]) and any(t.get("id") == "j1" for t in d["journal"]) and "preferences" in d and "progress" in d
            rec(M + "export JSON via downloads", ok, dl["filename"] if dl else None)
            await ev("window.__noDlNow=1"); await ev("tsCapsP=Promise.resolve({user:null,db:null,dl:null})")
            await tap("#tsExp"); await pg.wait_for_timeout(500)
            rec(M + "export fallback copy box", await ev("!!document.querySelector('#tsExpTa')&&JSON.parse(document.querySelector('#tsExpTa').value).app.includes('Trading')"))
            await ev("tsCapsP=null")
            # --- account menu ---
            await tap("#acctBtn"); await pg.wait_for_timeout(150)
            items = await ev("[...document.querySelectorAll('#acctMenu [role=menuitem]')].map(x=>x.innerText.trim())")
            rec(M + "account menu items", items[:4] == ["Profile", "Settings", "Privacy", "Terms of use"] and "Sign out on this device" in items, items)
            await pg.keyboard.press("Escape"); rec(M + "menu closes on Esc", await ev("!document.getElementById('acctMenu')"))
            # --- delete ---
            await ev("window.__store['data/users/u_test/rx_wcandle_1d']={x:1};window.__store['desk/notes']={text:'shared'}")
            await ev("location.hash='settings'"); await pg.wait_for_timeout(700)
            dis = await ev("document.querySelector('#tsDel').disabled")
            await pg.fill("#tsDelIn", "DELE"); dis2 = await ev("document.querySelector('#tsDel').disabled")
            await pg.fill("#tsDelIn", "DELETE"); await tap("#tsDel"); await pg.wait_for_timeout(1500)
            keys = await ev("Object.keys(window.__store)")
            rec(M + "delete needs typed DELETE", dis and dis2)
            rec(M + "delete removes all private docs, keeps shared", not any(k.startswith("data/users/u_test/") for k in keys) and "desk/notes" in keys, keys)
            rec(M + "delete clears device + shows done screen", await ev("!!document.getElementById('tsDone')&&localStorage.length===0"))
            await ev("S.done.push('x');localStorage.setItem('td2_state','x')")
            rec(M + "no writes after delete", await ev("localStorage.length===0"))
            # --- sign out ---
            await pg.reload(); await pg.wait_for_timeout(1200)
            await ev("localStorage.setItem('td_theme','dark')"); await tap("#acctBtn"); await pg.wait_for_timeout(100)
            await tap("#acctMenu [data-m=out]"); await pg.wait_for_timeout(100)
            hasConfirm = await ev("!!document.getElementById('tsSoGo')"); await tap("#tsSoGo"); await pg.wait_for_timeout(200)
            rec(M + "sign out: confirm step, clears device", hasConfirm and await ev("!!document.getElementById('tsDone')&&localStorage.length===0"))
            # --- shortcuts help ---
            await pg.reload(); await pg.wait_for_timeout(1200); await ev("document.body.focus()"); await pg.keyboard.press("?"); await pg.wait_for_timeout(150)
            rec(M + "? opens shortcuts", await ev("(document.querySelector('#tsModal')||{}).innerText?.includes('Keyboard shortcuts')"))
            await pg.keyboard.press("Escape")
            rec(M + "no JS errors", not errs, errs[:3]); await c.close()
        # signed out + slow db
        c = await ctx(b, "desk", "window.__signedOut=1;"); pg = await c.new_page(); await pg.goto(URL + "#settings"); await pg.wait_for_timeout(1500)
        t = await pg.evaluate("document.querySelector('[data-body=profile]').innerText")
        rec("signed out: profile explains Claude sign-in", "Sign in to Claude" in t, t[:60]); await c.close()
        c = await ctx(b, "desk", "window.__hang=1;"); pg = await c.new_page(); await pg.goto(URL + "#settings"); await pg.wait_for_timeout(11500)
        t = await pg.evaluate("document.querySelector('[data-body=profile]').innerText")
        rec("hung db: 10 s timeout shows error + retry", "timed out" in t and await pg.evaluate("!!document.getElementById('pfRetry')"), t[:90]); await c.close()
        await b.close()
    print(f"\n{sum(R)}/{len(R)} PASS")
asyncio.run(main())
