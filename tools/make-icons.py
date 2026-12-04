"""Render the PNG icons and the Open Graph image from public/icons/icon.svg.
Run once after changing the mark:  python3 tools/make-icons.py   (needs: pip install playwright; playwright install chromium)"""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
ICONS = ROOT / "public" / "icons"
svg = (ICONS / "icon.svg").read_text()
inner = svg.split(">", 1)[1].rsplit("</svg>", 1)[0]
def page_html(size, pad, bg, full_rect=True):
    s = size - 2 * pad
    body = svg if full_rect else f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{inner}</svg>'
    return f"""<html><body style="margin:0;background:{bg};width:{size}px;height:{size}px;display:grid;place-items:center">
<div style="width:{s}px;height:{s}px">{body.replace('<svg ', f'<svg width="{s}" height="{s}" ',1)}</div></body></html>"""
OG = """<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Inter:wght@500&display=swap"></head>
<body style="margin:0;width:1200px;height:630px;background:radial-gradient(900px 500px at 85% -10%,rgba(198,166,106,.22),transparent 60%),radial-gradient(700px 600px at -10% 120%,rgba(54,201,149,.10),transparent 60%),#080A0D;color:#F0EDE5;font-family:Inter,sans-serif;position:relative;overflow:hidden">
<div style="position:absolute;inset:0;opacity:.4;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:48px 48px"></div>
<div style="position:absolute;left:84px;top:96px;width:720px">
<div style="width:96px;height:96px">SVG</div>
<div style="font:800 76px/1.02 Manrope,sans-serif;letter-spacing:-2px;margin-top:40px">Kaushal's<br>Trading Desk</div>
<div style="font:500 28px/1.4 Inter,sans-serif;color:#A7AFBA;margin-top:22px">Lessons, practice trainer, journal and live markets.<br>Learn step by step, at your own pace.</div>
<div style="margin-top:34px;display:inline-block;padding:12px 20px;border-radius:999px;border:1px solid rgba(198,166,106,.5);color:#C6A66A;font:700 20px Manrope,sans-serif;letter-spacing:.5px">GENERAL EDUCATION · NOT FINANCIAL ADVICE</div></div>
<svg style="position:absolute;right:70px;top:120px" width="330" height="400" viewBox="0 0 330 400">
CANDLES</svg></body></html>"""
def candles():
    import random
    random.seed(7)
    out, y = [], 260
    for i in range(9):
        o = y; c = y + random.choice([-1, 1]) * random.randint(18, 52) - 14
        hi = min(o, c) - random.randint(8, 30); lo = max(o, c) + random.randint(8, 30)
        x = 18 + i * 36; col = "#36C995" if c < o else "#EF6875"
        if i == 8: col = "#C6A66A"
        out.append(f'<line x1="{x+9}" y1="{hi}" x2="{x+9}" y2="{lo}" stroke="{col}" stroke-width="3" stroke-linecap="round"/><rect x="{x}" y="{min(o,c)}" width="18" height="{max(4,abs(c-o))}" rx="3" fill="{col}"/>')
        y = c
    return "".join(out)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if pathlib.Path("/usr/bin/google-chrome").exists() else p.chromium.launch()
    for name, size, pad, bg, full in [("icon-192.png", 192, 0, "transparent", True), ("icon-512.png", 512, 0, "transparent", True),
                                      ("apple-touch-icon.png", 180, 0, "#11151B", True), ("icon-maskable-512.png", 512, 92, "#11151B", False)]:
        pg = b.new_page(viewport={"width": size, "height": size})
        pg.set_content(page_html(size, pad, bg, full))
        pg.screenshot(path=str(ICONS / name), omit_background=(bg == "transparent"))
        pg.close()
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.set_content(OG.replace("SVG", svg.replace("<svg ", '<svg width="96" height="96" ', 1)).replace("CANDLES", candles()))
    pg.wait_for_timeout(800)
    pg.screenshot(path=str(ICONS / "og-image.png"))
    b.close()
print("icons written to", ICONS)
