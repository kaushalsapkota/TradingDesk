"""Quick e2e (about 15 s): TD_STANDALONE flag, narration audio served + decodable, market hub hosts through the mcp shim.
Run: python3 test/quick.py"""
import os, pathlib, subprocess, time, urllib.request, json, sys, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = {**os.environ, "PORT": "8931", "MOCK_UPSTREAM": "1", "NO_DOTENV": "1", "TDL_STORE_DIR": str(ROOT / ".dev-store-test")}
srv = subprocess.Popen(["node", str(ROOT / "dev-server.mjs")], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
for _ in range(50):
    try: urllib.request.urlopen("http://localhost:8931/api/config", timeout=1); break
    except Exception: time.sleep(0.1)
mp3 = sorted((ROOT / "public" / "audio").rglob("*.mp3"))[0].relative_to(ROOT / "public").as_posix()
fails = []
def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -- " + str(detail)[:300])); cond or fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if pathlib.Path("/usr/bin/google-chrome").exists() else p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    pg.goto("http://localhost:8931/#home"); pg.wait_for_timeout(2000)
    check("TD_STANDALONE is true", pg.evaluate("window.TD_STANDALONE === true"))
    a = pg.evaluate("""async (u) => { const r = await fetch(u); const buf = await r.arrayBuffer();
        const ctx = new (window.AudioContext || window.webkitAudioContext)(); const ab = await ctx.decodeAudioData(buf);
        return {status: r.status, type: r.headers.get('content-type'), secs: ab.duration}; }""", mp3)
    check("audio served (200, audio/mpeg) and decodes", a["status"] == 200 and a["type"] == "audio/mpeg" and a["secs"] > 0.5, a)
    hub = pg.evaluate("""async () => { const m = await claude.use('mcp'); const get = async (url, data) => {
        const r = await m.callTool('Zapier', 'execute_zapier_write_action', {selected_api: 'WebHookCLIAPI', action: 'get', params: {url, data}});
        return JSON.parse(r.content[0].text).results[0]; };
      return { nq: await get('https://api.nasdaq.com/api/quote/AAPL/option-chain', {assetclass: 'stocks', limit: '60'}),
               cftc: await get('https://publicreporting.cftc.gov/resource/gpe5-46if.json', {'$limit': '5'}),
               okx: await get('https://www.okx.com/api/v5/public/funding-rate', {instId: 'BTC-USD-SWAP'}),
               y2: await get('https://query2.finance.yahoo.com/v8/finance/chart/%5EGSPC', {range: '1d', interval: '5m'}) }; }""")
    check("hub: Nasdaq option chain via shim (params + browser headers)", hub["nq"]["data"]["echo"].get("assetclass") == "stocks", hub["nq"])
    check("hub: CFTC via shim", hub["cftc"][0]["echo"].get("$limit") == "5", hub["cftc"])
    check("hub: OKX via shim", hub["okx"]["data"][0]["instId"] == "BTC-USD-SWAP", hub["okx"])
    check("hub: Yahoo query2 via shim", hub["y2"]["chart"]["result"][0]["meta"]["symbol"] == "^GSPC", hub["y2"])
    check("no page errors", not errs, errs)
    b.close()
srv.terminate()
import shutil; shutil.rmtree(ROOT / ".dev-store-test", ignore_errors=True)
print(f"{6 - len(fails)}/6 quick checks passed"); sys.exit(1 if fails else 0)
