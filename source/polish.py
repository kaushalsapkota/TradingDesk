"""Post-process desk.html: swap emoji / pictograph icons in the original content for SVG icons or words.
Every replacement must match at least once (so a silent miss shows up), then a final scan reports leftovers."""
import re, sys, unicodedata
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
I = lambda k: f'<i class=ix-{k}></i>'
R = [
 # player narration button
 ('title="Narration (spoken by your device)">🔊</button>', 'title="Narration (spoken by your device)" aria-label="Narration">' + I('vol') + '</button>'),
 ('vB.textContent=VOICE.on?"🔊":"🔈";', 'vB.innerHTML=VOICE.on?"' + I('vol') + '":"' + I('mute') + '";'),
 ('Tap 🔊 to mute, CC for subtitles', 'Use the speaker button to mute, CC for subtitles'),
 ('<button class="go" data-e="next">Next lesson ›</button>', '<button class="go" data-e="next">Next lesson ' + I('chev') + '</button>'),
 # voice card
 ('id="vTry">▶ Preview</button>', 'id="vTry">' + I('play') + ' Preview</button>'),
 (' ★ = premium quality.', ' Voices marked "premium" sound most natural.'),
 ('?" ★":""}</option>', '?" (premium)":""}</option>'),
 # theme switch
 ('[["light","☀ Light"],["dark","☾ Dark"],["system","Auto"]]', '[["light","Light"],["dark","Dark"],["system","Auto"]]'),
 # trainer
 ('id="tNext">Next candle ▸</button>', 'id="tNext">Next candle ' + I('chev') + '</button>'),
 ('id="tNext5">Skip 5 ▸▸</button>', 'id="tNext5">Skip 5 ' + I('skip') + '</button>'),
 # live markets
 ('data-lmretry="1">↻ Connect live data</button>', 'data-lmretry="1">' + I('refresh') + ' Connect live data</button>'),
 ('title="Full screen chart">⛶ Full screen</button>', 'title="Full screen chart">' + I('full') + ' Full screen</button>'),
 ('title="Taller chart">↕ Bigger</button>', 'title="Taller chart">' + I('expand') + ' Bigger</button>'),
 ('[["cursor","↖","Cursor"],["hline","—","Horizontal line"],["trend","╱","Trend line"],["fib","𝐅","Fibonacci retracement"],["measure","⇕","Measure"],["clear","🗑","Clear drawings"]].map(([k,ic,t])=>`<button data-d="${k}" title="${t}" aria-pressed="${k==="cursor"}">${ic}</button>`)',
  '[["cursor","cursor","Cursor"],["hline","hline","Horizontal line"],["trend","trend","Trend line"],["fib","fib","Fibonacci retracement"],["measure","measure","Measure"],["clear","trash","Clear drawings"]].map(([k,ic,t])=>`<button data-d="${k}" title="${t}" aria-label="${t}" aria-pressed="${k==="cursor"}"><i class=ix-${ic}></i></button>`)'),
 ('[["zone","▭","Zone (rectangle)"],["chan","⫽","Parallel channel"],["long","⇅","Long/short position: click entry, then stop"]].forEach(([k,ic,t])=>{const b=document.createElement("button");b.dataset.d=k;b.title=t;b.textContent=ic;',
  '[["zone","zone","Zone (rectangle)"],["chan","chan","Parallel channel"],["long","pos","Long/short position: click entry, then stop"]].forEach(([k,ic,t])=>{const b=document.createElement("button");b.dataset.d=k;b.title=t;b.setAttribute("aria-label",t);b.innerHTML="<i class=ix-"+ic+"></i>";'),
 ('axisLabelVisible:true,title:"✎"});', 'axisLabelVisible:true,title:"Line"});'),
 ('lmLog("✕ "+', 'lmLog("Error: "+'),
 ('${LM.err[k]?"✕ "+LM.err[k]:LM.ok[k]?"✓ "+lmAgo(LM.ok[k]):"waiting"}', '${LM.err[k]?"Failed: "+LM.err[k]:LM.ok[k]?"OK · "+lmAgo(LM.ok[k]):"waiting"}'),
 # world-markets old bar + home headlines dot
 ("'<span class=\"up-t\">● Forex & gold open</span>':'○ Forex & gold closed (weekend)'", "'<span class=\"up-t\">Forex & gold open</span>':'Forex & gold closed (weekend)'"),
 ('${x.hi?\'<span class="down-t">● </span>\':""}', '${x.hi?\'<span class="down-t">High impact: </span>\':""}'),
 # checks
 ('<div class="dot">${done?"✓":i+1}</div>', '<div class="dot">${done?"<i class=ix-check></i>":i+1}</div>'),
 ("'<span class=\"tiny up-t\">✓ Watched</span>'", "'<span class=\"tiny up-t\"><i class=ix-check></i> Watched</span>'"),
 ("'<span class=\"tiny up-t\">✓</span>'", "'<span class=\"tiny up-t\" title=\"Watched\"><i class=ix-check></i></span>'"),
 ("'<span class=\"w\">✓ Watched · </span>'", "'<span class=\"w\">Watched · </span>'"),
 ("' <span class=\"tiny up-t\">✓ watched</span>'", "' <span class=\"tiny up-t\"><i class=ix-check></i> watched</span>'"),
 ('<a href="#${id}">▶ Watch (${lessonLen(id)})</a>', '<a href="#${id}">' + I('play') + ' Watch (${lessonLen(id)})</a>'),
 ('<span class="yb">▶ YOUTUBE · JEAFX</span>', '<span class="yb">' + I('play') + ' YOUTUBE · JEAFX</span>'),
 # previous / next buttons
 ('href="#p-${pv.id}">← ${esc(pv.t)}</a>', 'href="#p-${pv.id}">' + I('chevl') + ' ${esc(pv.t)}</a>'),
 ('href="#p-${nx.id}">${esc(nx.t)} →</a>', 'href="#p-${nx.id}">${esc(nx.t)} ' + I('chev') + '</a>'),
 # canvas lesson text
 ('TX(g,"↑ the pip digit",', 'TX(g,"the pip digit",'),
 ('k===3?"⚠ MARGIN CALL":"✕ STOP-OUT: positions closed"', 'k===3?"MARGIN CALL":"STOP-OUT: positions closed"'),
 ('TX(g,"▲ +100 pips",', 'TX(g,"+100 pips",'),
 ('TX(g,dir>0?"→":"←",', 'TX(g,dir>0?"»":"«",'),
 ('TX(g,"losing trades →",', 'TX(g,"losing trades",'),
 ('label:"Old resistance → support"','label:"Old resistance becomes support"'),
]
miss = []
for a, b in R:
    n = t.count(a)
    if n == 0: miss.append(a[:70])
    t = t.replace(a, b)
# "Open →" style link arrows: drop the arrow (the whole link is the affordance)
t, n1 = re.subn(r' →</a>', '</a>', t)
t, n2 = re.subn(r'<span class="muted">→</span>', '<i class=ix-chev></i>', t)
t, n3 = re.subn(r'(\)) →</a>', r'\1</a>', t)
# external-link arrows
t, n4 = re.subn(r' ↗(</a>|</span>|</b>)', r' <i class=ix-ext></i>\1', t)
t, n4b = re.subn(r'↗', '<i class=ix-ext></i>', t)
# arrows inside prose sequences: "A → B" reads as "A, then B" / menu paths "A › B"
def seq(m):
    return ' › '
t, n5 = re.subn(r' → ', seq, t)
t, n6 = re.subn(r'([^\s]) →', r'\1', t)
print("link arrows", n1, n2, n3, "ext", n4, n4b, "prose arrows", n5, n6)
if miss:
    print("MISSED:"); [print("  ", m) for m in miss]
# final scan
ok = set('×−·…–—‘’“”′″≈≤≥±€£¥°•›‹«»∞₿')
left = {}
for i, ch in enumerate(t):
    o = ord(ch)
    if o < 0x2000 or ch in ok: continue
    if 0x0900 <= o <= 0x097F: continue
    left.setdefault(ch, t[max(0, i - 50):i + 20].replace("\n", " "))
for ch, ctx in left.items():
    try: nm = unicodedata.name(ch)
    except Exception: nm = "?"
    print("LEFT", f"U+{ord(ch):04X}", nm, "::", ctx)
open(F, "w").write(t)
