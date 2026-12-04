"""End-to-end check of the standalone build in headless Chrome.

Starts two dev servers with mocked upstream data:
  A  :8901  licence off, AI coach on (mocked Anthropic stream), sync on
  B  :8902  REQUIRE_LICENSE=true with the dev licence provider, AI off
and checks: the app loads with no runtime errors at 390px and 1440px, progress persists across reload,
live markets / news / Polymarket flow through the shim -> /api/fetch|/api/rss -> page, the AI coach
runs a tool call, sync shares progress between two browsers, the unlock screen, the free preview and
token bypass. Screenshots go to test/shots/.

Run:  python3 test/e2e.py     (needs: pip install playwright; Chrome at /usr/bin/google-chrome or `playwright install chromium`)
"""
import json, os, pathlib, re, shutil, subprocess, sys, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "test" / "shots"
SHOTS.mkdir(parents=True, exist_ok=True)
STORE = ROOT / ".dev-store-test"
shutil.rmtree(STORE, ignore_errors=True)
CHROME = "/usr/bin/google-chrome" if pathlib.Path("/usr/bin/google-chrome").exists() else None
results = []

def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + (("  -- " + str(detail)[:300]) if detail and not cond else ""))

def start(port, extra):
    env = {k: v for k, v in os.environ.items() if not k.startswith(("REQUIRE_", "LICENSE_", "ANTHROPIC_", "FREE_"))}
    env.update({"PORT": str(port), "MOCK_UPSTREAM": "1", "NO_DOTENV": "1", "TDL_STORE_DIR": str(STORE / str(port)),
                "SESSION_SECRET": "e2e-secret-" + "z" * 40}, **extra)
    p = subprocess.Popen(["node", str(ROOT / "dev-server.mjs")], env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for _ in range(80):
        try:
            urllib.request.urlopen(f"http://localhost:{port}/api/config", timeout=1); return p
        except Exception: time.sleep(0.1)
    raise SystemExit("server did not start: " + p.stdout.read())

A = start(8901, {"ANTHROPIC_API_KEY": "mock", "MOCK_AI": "1"})
B = start(8902, {"REQUIRE_LICENSE": "true", "LICENSE_PROVIDER": "dev", "LICENSE_DEV_KEYS": "TEST-KEY-123",
                 "BUY_URL": "https://example.com/buy", "PRICE_LABEL": "A$49 one-time", "FREE_PREVIEW_LESSONS": "3", "SUPPORT_EMAIL": "support@example.com"})
BAD = re.compile(r"Zapier|claude\.ai|Claude app|Claude desktop|inside Claude", re.I)

def ctx_opts(width):
    if width < 500:
        return dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                    user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
    return dict(viewport={"width": 1440, "height": 900}, color_scheme="dark")  # phone runs light, desktop dark

def watch(page):
    errs = []
    def on_console(m):
        if m.type == "error" and not re.search(r"fonts\.(googleapis|gstatic)|ERR_TUNNEL|ERR_NAME|ERR_CONNECTION|net::ERR_", m.text):
            errs.append("console: " + m.text)
    page.on("console", on_console)
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    # Google Fonts may be unreachable in a sandbox; serve an empty stylesheet so it doesn't stall loads.
    page.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    return errs

def app_text(page):
    return page.evaluate("() => (document.getElementById('app')||document.body).innerText")

def goto(page, h, wait=1200):
    page.evaluate(f"location.hash = {json.dumps(h)}")
    page.wait_for_timeout(wait)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()

    # ---------------- A: core app, both widths ----------------
    for width in (390, 1440):
        ctx = browser.new_context(service_workers="block", **ctx_opts(width))
        page = ctx.new_page(); errs = watch(page)
        api = []
        page.on("response", lambda r: api.append((r.url, r.status)) if "/api/" in r.url else None)
        page.goto("http://localhost:8901/#home"); page.wait_for_selector("#app >> *", timeout=15000); page.wait_for_timeout(2500)
        check(f"[{width}] app renders (claude runtime present, no gate)", page.evaluate("!!window.claude && window.claude.standalone === true && !document.getElementById('tdl-gate')"))
        check(f"[{width}] Today page has content", len(app_text(page)) > 200)
        page.screenshot(path=str(SHOTS / f"home-{width}.png"))
        if width == 390:
            page.screenshot(path=str(SHOTS / f"home-{width}-full.png"), full_page=True)

        # progress persists across reload (db shim -> IndexedDB)
        goto(page, "path")
        before = page.locator('[data-phase="p1"]').first.inner_text()
        page.locator('[data-phase="p1"]').first.click(); page.wait_for_timeout(600)
        clicked = page.locator('[data-phase="p1"]').first.inner_text()
        page.reload(); page.wait_for_selector("#app >> *"); goto(page, "path", 1500)
        btn = page.locator('[data-phase="p1"]').first.inner_text()
        check(f"[{width}] progress persists across reload", btn == clicked and btn != before, (before, clicked, btn))
        stored = page.evaluate("""async () => { const db = await claude.use('db'), u = await claude.use('user'); const id = await u.id();
              const s = await db.doc('data/users/' + id + '/state').get(); return s.exists ? s.data().done : null; }""")
        check(f"[{width}] state document stored in db shim", stored and any("p1" in x for x in stored), stored)

        # live markets through /api/fetch with mocked Yahoo
        goto(page, "live", 4000)
        t = app_text(page)
        fetch_ok = [u for u, s in api if "/api/fetch" in u and s == 200]
        check(f"[{width}] live markets call /api/fetch (200)", len(fetch_ok) > 0, api[-6:])
        check(f"[{width}] live markets show mocked Yahoo prices", re.search(r"\d\.42\b", t) is not None, t[:400])
        check(f"[{width}] live chart canvas drawn", page.locator("#app canvas").count() > 0)
        if width == 1440: page.screenshot(path=str(SHOTS / "live-1440.png"))
        goto(page, "news", 3000); t = app_text(page)
        check(f"[{width}] news via /api/rss shows mocked headlines", "Mock headline" in t, t[:300])
        goto(page, "poly", 3000); t = app_text(page)
        check(f"[{width}] Polymarket via /api/fetch shows mocked events", "Mock event" in t or "Mock market" in t, t[:300])

        # copy check: no leftover Claude/Zapier wording on the main pages
        leftovers = {}
        for h in ["home", "live", "news", "poly", "terminal", "markets", "coach", "journal", "guide", "sources"]:
            goto(page, h, 900)
            m = BAD.findall(page.evaluate("document.body.innerText"))
            if m: leftovers[h] = sorted(set(m))
        check(f"[{width}] no Zapier/Claude-app wording visible", not leftovers, leftovers)

        # AI coach with a tool call (mocked Anthropic stream)
        goto(page, "coach", 800)
        page.fill("#ask", "Where is the Nasdaq right now?"); page.click("#send")
        try:
            page.wait_for_function("document.getElementById('msgs').innerText.includes('MOCK COACH ANSWER')", timeout=15000)
            ok = True
        except Exception: ok = False
        msgs = page.evaluate("document.getElementById('msgs').innerText")
        check(f"[{width}] AI coach answers through /api/ai with a tool call", ok and re.search(r"last price \d", msgs), msgs[-300:])

        # downloads shim
        with page.expect_download(timeout=5000) as dl:
            page.evaluate("claude.use('downloads').then(d => d.save({filename: 'journal.csv', data: 'a,b\\n1,2'}))")
        check(f"[{width}] downloads.save triggers a browser download", dl.value.suggested_filename == "journal.csv")
        check(f"[{width}] no console errors", not errs, errs[:5])
        ctx.close()

    # ---------------- A: sync between two browsers ----------------
    c1 = browser.new_context(service_workers="block", **ctx_opts(1440)); p1 = c1.new_page(); e1 = watch(p1)
    p1.goto("http://localhost:8901/#path"); p1.wait_for_selector("#app >> *"); p1.wait_for_timeout(1200)
    before2 = p1.locator('[data-phase="p2"]').first.inner_text()
    p1.locator('[data-phase="p2"]').first.click(); p1.wait_for_timeout(500)
    after2 = p1.locator('[data-phase="p2"]').first.inner_text()
    p1.click(".tdl-syncbtn"); p1.wait_for_selector("#tdl-dialog")
    p1.screenshot(path=str(SHOTS / "sync-dialog-1440.png"))
    p1.fill("#tdl-pass", "amber-river-tango-quartz-77"); p1.click("[data-sync-in]")
    p1.wait_for_timeout(2500)
    c2 = browser.new_context(service_workers="block", **ctx_opts(390)); p2 = c2.new_page(); e2 = watch(p2)
    p2.goto("http://localhost:8901/#path"); p2.wait_for_selector("#app >> *"); p2.wait_for_timeout(800)
    r = p2.evaluate("TDL.sync.signIn('amber-river-tango-quartz-77')")
    p2.reload(); p2.wait_for_selector("#app >> *"); p2.wait_for_timeout(2500); goto(p2, "path", 1200)
    btn = p2.locator('[data-phase="p2"]').first.inner_text()
    check("sync: progress from laptop appears on phone", btn == after2 and btn != before2, (r, before2, after2, btn))
    label = p2.evaluate("document.getElementById('syncState').textContent")
    check("sync: status label shows synced", "Synced" in label, label)
    check("sync: no console errors", not e1 and not e2, (e1 + e2)[:5])
    c1.close(); c2.close()

    # ---------------- B: licence gate ----------------
    for width in (390, 1440):
        ctx = browser.new_context(service_workers="block", **ctx_opts(width)); page = ctx.new_page(); errs = watch(page)
        page.goto("http://localhost:8902/"); page.wait_for_selector("#tdl-gate h1", timeout=10000); page.wait_for_timeout(500)
        hidden = page.evaluate("getComputedStyle(document.querySelector('.shell')).display === 'none'")
        check(f"[{width}] unlock screen shown and app hidden when REQUIRE_LICENSE=true", hidden)
        page.screenshot(path=str(SHOTS / f"unlock-{width}.png"))
        if width == 390:
            page.fill("#tdl-key", "WRONG-KEY-000"); page.click("#tdl-go"); page.wait_for_timeout(800)
            check("[390] wrong key shows an error", "Unknown test key" in page.inner_text("#tdl-msg"), page.inner_text("#tdl-msg"))
            page.fill("#tdl-key", "TEST-KEY-123"); page.click("#tdl-go")
            page.wait_for_load_state("load"); page.wait_for_timeout(2500)
            check("[390] valid key unlocks the app", page.evaluate("!document.getElementById('tdl-gate') && !document.documentElement.classList.contains('tdl-gated')"))
            goto(page, "live", 3500)
            check("[390] licensed: live prices load with the token", re.search(r"\d\.42\b", app_text(page)) is not None)
            check("[390] AI coach hidden when no Anthropic key", page.evaluate("document.documentElement.classList.contains('tdl-noai')"))
        check(f"[{width}] gate: no console errors", not errs, errs[:5])
        ctx.close()

    # token bypass + free preview
    tok = json.loads(urllib.request.urlopen(urllib.request.Request("http://localhost:8902/api/license", data=json.dumps({"key": "TEST-KEY-123"}).encode(), headers={"content-type": "application/json"})).read())
    ctx = browser.new_context(service_workers="block", **ctx_opts(1440))
    ctx.add_init_script("localStorage.setItem('tdl_lic', JSON.stringify(%s))" % json.dumps({"token": tok["token"], "exp": tok["exp"], "key": "TEST-KEY-123"}))
    page = ctx.new_page(); errs = watch(page); page.goto("http://localhost:8902/#home"); page.wait_for_timeout(2500)
    check("valid stored token bypasses the unlock screen", page.evaluate("!document.getElementById('tdl-gate') && document.querySelector('#app').innerText.length > 200"))
    ctx.close()
    try:
        urllib.request.urlopen("http://localhost:8902/api/fetch?url=" + urllib.parse.quote("https://query1.finance.yahoo.com/v8/finance/chart/AAPL")); code = 200
    except urllib.error.HTTPError as e: code = e.code
    check("API refuses data requests without a token (401)", code == 401, code)

    ctx = browser.new_context(service_workers="block", **ctx_opts(390)); page = ctx.new_page(); errs = watch(page)
    page.goto("http://localhost:8902/"); page.wait_for_selector("#tdl-preview"); page.click("#tdl-preview")
    page.wait_for_load_state("load"); page.wait_for_timeout(2500)
    check("preview: banner shown, app visible", page.locator("#tdl-banner").is_visible() and not page.evaluate("!!document.getElementById('tdl-gate')"))
    goto(page, "home", 800)
    check("preview: Today page open", not page.evaluate("document.documentElement.classList.contains('tdl-locked')"))
    goto(page, "journal", 800)
    check("preview: Journal is locked", page.evaluate("document.documentElement.classList.contains('tdl-locked')") and page.locator(".tdl-lockcard").is_visible())
    page.screenshot(path=str(SHOTS / "preview-locked-390.png"))
    lessons = page.evaluate("LESSONS.map(l => l.id)")
    goto(page, lessons[0], 800)
    check("preview: first lesson open", not page.evaluate("document.documentElement.classList.contains('tdl-locked')"))
    goto(page, lessons[5], 800)
    check("preview: 6th lesson locked", page.evaluate("document.documentElement.classList.contains('tdl-locked')"))
    page.click("#tdl-banner [data-tdl-unlock]"); page.wait_for_timeout(300)
    check("preview: banner opens unlock screen", page.locator("#tdl-gate").is_visible())
    check("preview: no console errors", not errs, errs[:5])
    ctx.close()

    # legal page renders
    ctx = browser.new_context(**ctx_opts(390)); page = ctx.new_page(); watch(page)
    page.goto("http://localhost:8901/legal/disclaimer.html")
    check("legal pages served and marked as templates", "review before selling" in page.inner_text("body"))
    page.screenshot(path=str(SHOTS / "legal-disclaimer-390.png"))
    ctx.close()
    browser.close()

for s in (A, B): s.terminate()
shutil.rmtree(STORE, ignore_errors=True)
failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
