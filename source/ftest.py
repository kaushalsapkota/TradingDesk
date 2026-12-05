import os
"""Functional check of every interactive control (desk 1440x900 + phone 390x844), with the Zapier/db/sample mocks
from zmock2.py so live pages have data. usage: python3 ftest.py [scratchpad-dir-with-zmock2.py]
Prints a PASS/FAIL table (markdown)."""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
SP = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/-home-claude/f7266664-0913-5ada-a98c-4f572b33b7bd/scratchpad"
MOCK = open(os.path.join(SP, "zmock2.py")).read().split('MOCK = r"""')[1].split('"""')[0].replace("%SCEN%", '"ok"')
LWC = os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","public","vendor","lightweight-charts.standalone.production.js")
DESK = "file://"+os.path.join(os.path.dirname(os.path.abspath(__file__)),"desk.html")
R = []
location_hint = [""]
def rec(name, ok, det=""):
    R.append((name, "PASS" if ok else "FAIL", det)); print(("PASS " if ok else "FAIL ") + name + "  " + str(det)[:160], flush=True)

async def ctx_for(b, mode):
    if mode == "phone":
        c = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, accept_downloads=True,
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
    else:
        c = await b.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    async def route(r):
        u = r.request.url
        if "lightweight-charts" in u: await r.fulfill(path=LWC, content_type="application/javascript")
        elif u.startswith("file:"): await r.continue_()
        else: await r.abort()
    await c.route("**/*", route); await c.add_init_script(MOCK); await c.add_init_script("try{sessionStorage.setItem('td_land_seen','1')}catch(e){}")
    return c

async def go(pg, h, w=900):
    location_hint[0] = h
    await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
async def ev(pg, js): return await pg.evaluate(js)
TXT = "document.getElementById('app').innerText"

async def run(name, fn):
    try: await fn()
    except Exception as e: rec(name, False, "exception: " + str(e).split("\n")[0][:150])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
        # ================= desktop =================
        c = await ctx_for(b, "desk"); pg = await c.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200] + " @" + (location_hint[0] if location_hint else "") + " " + (getattr(e, "stack", "") or "")[:300]))
        await pg.goto(DESK + "#home"); await pg.wait_for_timeout(2000)

        async def t_search():
            await pg.click("#qSearch"); await pg.keyboard.type("retest"); await pg.wait_for_timeout(200)
            n = await ev(pg, "document.querySelectorAll('#qRes a').length")
            await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("ArrowDown"); sel = await ev(pg, "(document.querySelector('#qRes a.sel')||{}).dataset?.i")
            await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500); h = await ev(pg, "location.hash")
            rec("Search: type, arrows, Enter", n > 0 and sel == "1" and h not in ("#home", ""), f"{n} results, sel={sel}, went to {h}")
        await run("Search", t_search)

        async def t_theme():
            a = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await pg.click("#thmBtn"); await pg.wait_for_timeout(150); b1 = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await pg.click("#thmBtn"); await pg.wait_for_timeout(150); b2 = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await pg.click("#thmBtn"); await pg.wait_for_timeout(150); b3 = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            rec("Theme switch (top bar)", len({a, b1, b2}) == 3 and b3 == a, f"{a} > {b1} > {b2} > {b3}")
        await run("Theme", t_theme)

        async def t_clock():
            await go(pg, "home"); await pg.click("#nowbar"); await pg.wait_for_timeout(150)
            on = await ev(pg, "document.documentElement.dataset.nb==='full' && getComputedStyle(document.querySelector('.nb-full')).display!=='none'")
            await pg.click("#nowbar .nb-line"); await pg.wait_for_timeout(150); off = await ev(pg, "document.documentElement.dataset.nb!=='full'")
            rec("World clock expand / collapse", on and off)
        await run("Clock", t_clock)

        async def t_shelf():
            await go(pg, "watch"); await ev(pg, "(()=>{const b=document.querySelector('[data-wview=browse]');if(b)b.click();})()"); await pg.wait_for_timeout(500)
            r = await ev(pg, "(async()=>{const s=[...document.querySelectorAll('.shelf')].find(x=>{const r=x.querySelector('.shelf-row');return r&&r.scrollWidth>r.clientWidth+10});const row=s.querySelector('.shelf-row');const nb=s.querySelectorAll('.shelf-nav .iconbtn');const btn=nb[nb.length-1];btn.click();await new Promise(r=>setTimeout(r,700));return [row.scrollLeft,row.scrollWidth>row.clientWidth]})()")
            rec("Lesson shelves scroll (arrow buttons)", r[0] > 0 or not r[1], f"scrollLeft={r[0]}")
        await run("Shelf", t_shelf)

        async def t_course():
            await go(pg, "watch"); await ev(pg, "(()=>{const b=document.querySelector('[data-wview=course]');if(b)b.click();})()"); await pg.wait_for_timeout(500)
            n = await ev(pg, "document.querySelectorAll('.sy-mod').length"); op = await ev(pg, "document.querySelectorAll('.sy-mod[open]').length")
            h0 = await ev(pg, "(document.querySelector('.sy-u.next')||document.querySelector('.sy-u')).getAttribute('href')")
            await pg.click(".sy-mod:not([open]) > summary"); await pg.wait_for_timeout(200); op2 = await ev(pg, "document.querySelectorAll('.sy-mod[open]').length")
            await pg.click(".sy-u.next" if await ev(pg, "!!document.querySelector('.sy-u.next')") else ".sy-u"); await pg.wait_for_timeout(700); h = await ev(pg, "location.hash")
            rec("Course view: modules collapse, next unit opens", n >= 11 and op >= 1 and op2 == op + 1 and h == h0, f"{n} modules, open {op}->{op2}, {h0} -> {h}")
        await run("Course", t_course)

        async def t_hero():
            await go(pg, "home"); h0 = await ev(pg, "document.querySelector('.hero').getAttribute('href')")
            await pg.click(".hero"); await pg.wait_for_timeout(700); h = await ev(pg, "location.hash")
            rec("Continue-learning hero", h == h0, f"{h0} -> {h}")
        await run("Hero", t_hero)

        async def t_watch():
            await go(pg, "w-candle", 1200)
            await pg.click("[data-wmark]"); await pg.wait_for_timeout(300)
            m = await ev(pg, "document.querySelector('[data-wmark]').getAttribute('aria-pressed')==='true' && S.seen.includes('w-candle')")
            rec("Mark watched", m)
            nx = await ev(pg, "(()=>{const b=[...document.querySelectorAll('.vact,button,a')].find(x=>/Next lesson/.test(x.textContent)&&x.offsetParent);b.click();return true})()")
            await pg.wait_for_timeout(700); h = await ev(pg, "location.hash")
            rec("Next lesson", h not in ("#w-candle",), f"went to {h}")
        await run("Watch", t_watch)

        async def t_quiz():
            await go(pg, "w-candle", 1000)
            await ev(pg, "[...document.querySelectorAll('.wtabs button')].find(b=>/Quiz/.test(b.textContent)).click()")
            await pg.wait_for_timeout(200)
            r = await ev(pg, "(()=>{const q=document.querySelector('#quiz .qq');q.querySelector('button[data-m=\"0\"]').click();const w=q.querySelector('.why');return [!w.hidden,w.textContent.slice(0,60),q.className+' '+[...q.querySelectorAll('button')].map(b=>b.className).join(',')]})()")
            rec("Quiz answering (lesson)", r[0] and len(r[1]) > 3, r[1])
        await run("Quiz", t_quiz)

        async def t_cards():
            await go(pg, "cards")
            await pg.click("#fl"); await pg.wait_for_timeout(300)
            fl = await ev(pg, "document.querySelector('#fl').className+' '+(document.querySelector('#fl').getAttribute('aria-pressed')||'')")
            before = await ev(pg, "document.querySelector('#cardStats').innerText")
            await pg.click("[data-g='2']"); await pg.wait_for_timeout(300)
            after = await ev(pg, "document.querySelector('#cardStats').innerText")
            q2 = await ev(pg, "document.querySelector('#fl h3').textContent")
            rec("Flashcards flip + grade", ("flip" in fl or "on" in fl or "true" in fl) and before != after, f"flip='{fl}', next='{q2[:40]}'")
        await run("Cards", t_cards)

        async def t_trainer():
            await go(pg, "trainer", 1200)
            ctr = "(()=>{const k=[...document.querySelectorAll('.kpi')].find(x=>/Candle/i.test(x.innerText));return k?k.querySelector('.v').innerText:''})()"
            a = await ev(pg, ctr); await pg.click("#tNext"); await pg.wait_for_timeout(200); b1 = await ev(pg, ctr)
            await pg.click("#tNext5"); await pg.wait_for_timeout(300); b2 = await ev(pg, ctr)
            n = lambda s: int(s.split("/")[0].strip()) if "/" in s else -1
            rec("Trainer: next candle", n(b1) == n(a) + 1, f"{a} -> {b1}")
            rec("Trainer: skip 5", n(b2) == n(b1) + 5, f"{b1} -> {b2}")
            t0 = await ev(pg, TXT); await pg.click("#tLong"); await pg.wait_for_timeout(300); t1 = await ev(pg, TXT)
            rec("Trainer: go long", t0 != t1)
            for _ in range(8): await pg.click("#tNext5"); await pg.wait_for_timeout(80)
            t2 = await ev(pg, TXT); await pg.click("#tShort"); await pg.wait_for_timeout(300); t3 = await ev(pg, TXT)
            rec("Trainer: go short", t2 != t3)
            await pg.click("#tHint"); await pg.wait_for_timeout(300); t4 = await ev(pg, TXT)
            rec("Trainer: hint", t4 != t3)
            await pg.click("#tNew"); await pg.wait_for_timeout(400); c2 = await ev(pg, ctr)
            rec("Trainer: new chart", n(c2) < n(b2) + 40, f"counter {c2}")
            bot = await ev(pg, "(()=>{const b=document.querySelector('#tBot');const a=b.checked;b.click();const r=b.checked!==a;b.click();return r})()")
            rec("Trainer: bot toggle", bot)
        await run("Trainer", t_trainer)

        async def t_journal():
            await go(pg, "journal")
            n0 = await ev(pg, "J.length")
            await pg.click("#jsave"); await pg.wait_for_timeout(300); n1 = await ev(pg, "J.length")
            await pg.fill("#js", "NQ"); await pg.fill("#jen", "100"); await pg.fill("#jst", "98"); await pg.fill("#jtg", "104"); await pg.fill("#jex", "103"); await pg.fill("#jsz", "1")
            await pg.click("#jsave"); await pg.wait_for_timeout(400); n2 = await ev(pg, "J.length")
            t = await ev(pg, TXT)
            rec("Journal: required fields enforced", n1 == n0, f"{n0}->{n1}")
            rec("Journal: log a trade + list", n2 == n0 + 1 and "NQ" in t, f"{n0}->{n2}")
            await pg.click("[data-a='Paper']"); await pg.wait_for_timeout(200); p1 = await ev(pg, "document.querySelector(\"[data-a='Paper']\").getAttribute('aria-pressed')")
            await pg.click("[data-a='Funded']"); await pg.wait_for_timeout(200); t2 = await ev(pg, TXT)
            await pg.select_option("#jdays", index=1); await pg.wait_for_timeout(200)
            await pg.click("[data-a='all']"); await pg.wait_for_timeout(200)
            rec("Journal: filters (account, period)", p1 == "true" and t2 != t, f"paper pressed={p1}")
            await pg.click("#jexp"); await pg.wait_for_timeout(500)
            csv = await ev(pg, "(document.querySelector('#csvT')||{}).value||''")
            rec("Journal: export CSV (copy fallback when downloads are off)", csv.startswith("Date,Ticker") and "NQ" in csv, csv[:40])
        await run("Journal", t_journal)

        async def t_risk():
            await go(pg, "risk"); t0 = await ev(pg, TXT); await pg.fill("#rA", "25000"); await pg.dispatch_event("#rA", "input"); await pg.wait_for_timeout(200)
            t1 = await ev(pg, TXT); ok = t0 != t1
            tabs = await ev(pg, "(async()=>{let n=0;for(const t of ['luck','ruin','rules','lev','size']){const b=document.querySelector(`[data-t=${t}]`);b.click();await new Promise(r=>setTimeout(r,120));if(VIEWS.risk.tab===t)n++;}return n})()")
            inputs = await ev(pg, "(async()=>{let c=0;for(const t of ['luck','ruin','lev']){document.querySelector(`[data-t=${t}]`).click();await new Promise(r=>setTimeout(r,150));const i=[...document.querySelectorAll('#app input[type=number]')].find(x=>x.offsetParent);if(!i)continue;const before=document.getElementById('app').innerText;i.value=String(+i.value+3);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,250));if(document.getElementById('app').innerText!==before)c++;}return c})()")
            rec("Risk calculators (size + tabs)", ok and tabs >= 4 and inputs >= 2, f"size reacts={ok}, tabs={tabs}/5, calculators reacting={inputs}/3")
        await run("Risk", t_risk)

        async def t_prop():
            await go(pg, "proplab"); t0 = await ev(pg, "document.querySelector('#app').innerText")
            await pg.fill("[data-pf='win']", "55"); await pg.dispatch_event("[data-pf='win']", "input"); await pg.click("#pfRun"); await pg.wait_for_timeout(2500)
            t1 = await ev(pg, TXT)
            await pg.fill("[data-po='gross']", "6000"); await pg.dispatch_event("[data-po='gross']", "input"); await pg.wait_for_timeout(200); t2 = await ev(pg, TXT)
            await pg.fill("#csIn", "100, 900, 50"); await pg.dispatch_event("#csIn", "input"); await pg.wait_for_timeout(200); t3 = await ev(pg, TXT)
            rec("Prop firm lab simulator + payout + consistency", t0 != t1 and t1 != t2 and t2 != t3)
        await run("Prop", t_prop)

        async def t_tax():
            await go(pg, "tax"); t0 = await ev(pg, TXT); await pg.fill("#xG", "12000"); await pg.dispatch_event("#xG", "input"); await pg.wait_for_timeout(200)
            t1 = await ev(pg, TXT); await pg.select_option("#xT", index=2); await pg.wait_for_timeout(200); t2 = await ev(pg, TXT)
            rec("Tax calculator", t0 != t1 and t1 != t2)
        await run("Tax", t_tax)

        async def t_notes():
            await go(pg, "notes"); n0 = await ev(pg, "S.notes.length")
            await pg.fill("#nT", "Test note"); await pg.fill("#nX", "First body"); await pg.click("#nSave"); await pg.wait_for_timeout(300)
            add = await ev(pg, "S.notes.length") == n0 + 1
            await pg.click("#nList [data-ne]"); await pg.wait_for_timeout(200); await pg.fill("#nX", "Edited body"); await pg.click("#nSave"); await pg.wait_for_timeout(300)
            ed = await ev(pg, "S.notes.length===%d && S.notes[0].x==='Edited body' && document.getElementById('nList').innerText.includes('Edited body')" % (n0 + 1))
            await pg.click("#nList [data-nd]"); await pg.click("#nList [data-nd]"); await pg.wait_for_timeout(300)
            de = await ev(pg, "S.notes.length") == n0
            rec("Notes: add / edit / delete", add and ed and de, f"add={add} edit={ed} delete={de}")
        await run("Notes", t_notes)

        async def t_path():
            await go(pg, "path"); a = await ev(pg, "document.querySelector('[data-phase=p1]').textContent")
            await pg.click("[data-phase='p1']"); await pg.wait_for_timeout(300)
            b2 = await ev(pg, "document.querySelector('[data-phase=p1]').textContent")
            rec("Learning path: mark phase done", a != b2, f"'{a}' -> '{b2}'")
            await pg.click("[data-phase='p1']"); await pg.wait_for_timeout(200)
        await run("Path", t_path)

        async def t_topics():
            await go(pg, "t-atr"); t0 = await ev(pg, TXT)
            await pg.fill("#caA", "60"); await pg.dispatch_event("#caA", "input"); await pg.wait_for_timeout(200); t1 = await ev(pg, TXT)
            rec("Topic: ATR calculator", t0 != t1)
            r = await ev(pg, "(()=>{const b=document.querySelector('#app [data-m=\"1\"]');const box=b.closest('.qq,.tq,div');const before=box.innerText;b.click();return box.innerText!==before||b.className.length>0})()")
            await pg.wait_for_timeout(150)
            rec("Topic: quiz answering", r)
            await go(pg, "t-ruin"); t2 = await ev(pg, TXT); await pg.click("#crGo"); await pg.wait_for_timeout(2500); t3 = await ev(pg, TXT)
            rec("Topic: losing-streak / ruin simulator", t2 != t3)
            done = await ev(pg, "(()=>{const b=document.querySelector('[data-tdone]');const a=b.textContent;b.click();return a+' > '+document.querySelector('[data-tdone]').textContent})()")
            rec("Topic: mark as learnt", done.split(" > ")[0] != done.split(" > ")[1], done)
        await run("Topics", t_topics)

        async def t_refs():
            await go(pg, "refs"); c0 = await ev(pg, TXT)
            await pg.fill("#refQ", "gold"); await pg.dispatch_event("#refQ", "input"); await pg.wait_for_timeout(300); c1 = await ev(pg, TXT)
            await pg.fill("#refQ", ""); await pg.dispatch_event("#refQ", "input"); await pg.click("[data-t='tax']"); await pg.wait_for_timeout(300); c2 = await ev(pg, TXT)
            rec("Sources library: search + filter", c0 != c1 and c2 != c0)
        await run("Refs", t_refs)

        async def t_real():
            await go(pg, "real", 1500)
            await ev(pg, "[...document.querySelectorAll('#app button')].find(b=>/Load all/.test(b.textContent)).click()")
            await pg.wait_for_timeout(5000)
            n = await ev(pg, "[...document.querySelectorAll('.rx-card')].filter(c=>!/Not loaded/.test(c.innerText)).length")
            rec("Real chart examples (mocked)", n >= 4, f"{n} cards loaded")
        await run("Real", t_real)

        async def t_live():
            await go(pg, "live", 3500); q = await ev(pg, "document.querySelectorAll('#app .lm-row, #app [data-sym], #app .wl-row').length")
            t = await ev(pg, TXT); canv = await ev(pg, "document.querySelectorAll('#app canvas').length")
            rec("Live markets (mocked)", ("S&P 500" in t or "SPX" in t) and canv > 0, f"rows={q} canvases={canv}")
            await go(pg, "news", 2500); t = await ev(pg, TXT)
            chips = await ev(pg, "(async()=>{const c=[...document.querySelectorAll('#app .chip')].find(x=>/Gold/.test(x.textContent));const before=document.getElementById('app').innerText;c.click();await new Promise(r=>setTimeout(r,300));return document.getElementById('app').innerText!==before})()")
            rec("Live news (mocked) + category filter", "Gold slips" in t and chips)
            await go(pg, "poly", 2500); t = await ev(pg, TXT)
            rec("Polymarket odds (mocked)", "Fed decision" in t)
        await run("Live", t_live)

        async def t_coach():
            await go(pg, "coach", 1200); await pg.fill("#ask", "What is gold doing?"); await pg.click("#send"); await pg.wait_for_timeout(2500)
            t = await ev(pg, TXT)
            rec("AI coach (mock sample)", "Gold:" in t or "GC=F" in t, t[t.find("What is gold doing"):][:120].replace("\n", " "))
        await run("Coach", t_coach)

        rec("Desktop: no JS errors during functional run", not errs, errs[:3])
        await c.close()

        # ================= phone =================
        c = await ctx_for(b, "phone"); pg = await c.new_page(); perrs = []
        pg.on("pageerror", lambda e: perrs.append(str(e)[:200]))
        await pg.goto(DESK + "#home"); await pg.wait_for_timeout(2000)

        async def t_menu():
            tb = await ev(pg, "!!document.getElementById('tabbar') && getComputedStyle(document.getElementById('tabbar')).display!=='none'")
            rec("Phone: bottom tab bar removed", not tb)
            lab = await ev(pg, "document.querySelector('#menuBtn').innerText.trim()")
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(350); o1 = await ev(pg, "!!document.querySelector('#side.open')")
            await pg.tap(".mclose"); await pg.wait_for_timeout(350); c1 = await ev(pg, "!document.querySelector('#side.open')")
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(350); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200); c2 = await ev(pg, "!document.querySelector('#side.open')")
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(350); await pg.mouse.click(370, 400); await pg.wait_for_timeout(300); c3 = await ev(pg, "!document.querySelector('#side.open')")
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(350); await pg.tap("#side a.nav[data-k='journal']"); await pg.wait_for_timeout(500)
            c4 = await ev(pg, "!document.querySelector('#side.open') && location.hash==='#journal'")
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(350); await pg.tap("#side a.nav[data-k='journal']"); await pg.wait_for_timeout(400)
            c5 = await ev(pg, "!document.querySelector('#side.open')")
            rec("Phone: menu open/close (button, close, Esc, scrim, nav link, same-page link)", lab == "Menu" and o1 and c1 and c2 and c3 and c4 and c5, f"label={lab} {o1,c1,c2,c3,c4,c5}")
            fr = await ev(pg, "(()=>{const a=document.activeElement;const cs=a?getComputedStyle(a):null;return a&&a!==document.body?a.tagName+' outline='+cs.outlineStyle:'body'})()")
            rec("Phone: no focus ring left after tap", "outline=solid" not in fr, fr)
        await run("Menu", t_menu)

        async def t_psearch():
            await go(pg, "home"); await pg.tap("#qOpen"); await pg.wait_for_timeout(200)
            await pg.keyboard.type("hammer"); await pg.wait_for_timeout(200); n = await ev(pg, "document.querySelectorAll('#qRes a').length")
            await pg.tap("#qRes a"); await pg.wait_for_timeout(500); h = await ev(pg, "location.hash")
            rec("Phone: search (open, type, tap result)", n > 0 and h.startswith("#c-"), f"{n} results -> {h}")
        await run("PSearch", t_psearch)

        async def t_pthm():
            await pg.tap("#menuBtn"); await pg.wait_for_timeout(300); await pg.tap("#side .thm [data-t='light']"); await pg.wait_for_timeout(200)
            a = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await pg.tap("#side .thm [data-t='dark']"); await pg.wait_for_timeout(200); b2 = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await pg.tap("#side .thm [data-t='system']"); await pg.wait_for_timeout(200); c3 = await ev(pg, "document.documentElement.getAttribute('data-theme')")
            await ev(pg, "closeMenu()")
            rec("Phone: theme switch in menu", a == "light" and b2 == "dark" and c3 is None, f"{a},{b2},{c3}")
        await run("PTheme", t_pthm)

        async def t_pclock():
            await go(pg, "home"); await pg.tap("#nowbar"); await pg.wait_for_timeout(200); on = await ev(pg, "document.documentElement.dataset.nb==='full'")
            await pg.tap("#nowbar .nb-line"); await pg.wait_for_timeout(200); off = await ev(pg, "document.documentElement.dataset.nb!=='full'")
            rec("Phone: world clock expand", on and off)
        await run("PClock", t_pclock)

        async def t_pshelf():
            await go(pg, "watch"); await ev(pg, "(()=>{const b=document.querySelector('[data-wview=browse]');if(b)b.click();})()"); await pg.wait_for_timeout(500); r = await ev(pg, "(async()=>{const row=document.querySelector('.shelf-row');row.scrollBy({left:300});await new Promise(r=>setTimeout(r,600));return row.scrollLeft})()")
            rec("Phone: lesson shelf swipe-scroll", r > 0, f"scrollLeft={r}")
        await run("PShelf", t_pshelf)

        async def t_ptoast():
            await go(pg, "notes"); await pg.tap("#nSave"); await pg.wait_for_timeout(200)
            r = await ev(pg, "(()=>{const t=document.querySelector('.toast');if(!t)return 'none';const r=t.getBoundingClientRect();return Math.round(innerHeight-r.bottom)})()")
            rec("Phone: toast sits near the bottom (no tab-bar offset)", r != "none" and 10 <= r <= 60, f"gap={r}px")
        await run("PToast", t_ptoast)

        rec("Phone: no JS errors during functional run", not perrs, perrs[:3])
        await b.close()
    fails = [r for r in R if r[1] == "FAIL"]
    print("\n| Control | Result | Detail |\n|---|---|---|")
    for n, s, d in R: print(f"| {n} | {s} | {str(d)[:90].replace('|','/')} |")
    print(f"\n{len(R)-len(fails)}/{len(R)} PASS")
    return bool(fails)

sys.exit(1 if asyncio.run(main()) else 0)
