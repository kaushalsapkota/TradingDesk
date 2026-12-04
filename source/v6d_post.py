"""v6d: strip the retired Claude-app browser transport (host:claude_browser / preview_start) from the built page.
v6d.js already overrides brMcp/brTab/brGet/brJSON at runtime; this makes sure the text is gone from desk.html too."""
import re, sys
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
R = [
 ('const BR="host:claude_browser";', 'const BR="";'),
 ("The page asks the app's own browser (host:claude_browser) to open", "Retired: replaced by the Zapier connector in v6d. It used to ask the app's own browser to open"),
 ('r=await withTO(mcp.callTool(BR,"preview_start",{url:"https://query1.finance.yahoo.com/v8/finance/spark?symbols=%5EGSPC&range=1d&interval=1h"}),45000,"preview_start");', 'throw {code:"no_browser"};'),
 ('try{await withTO(mcp.callTool(BR,"navigate",a),30000,"navigate");const r=await withTO(mcp.callTool(BR,"get_page_text",tab?{tabId:tab,max_chars:max}:{max_chars:max}),30000,"get_page_text");', 'try{throw {code:"no_browser"};const r=null;'),
]
miss = [a[:60] for a, b in R if a not in t]
for a, b in R: t = t.replace(a, b)
open(F, "w").write(t)
left = [w for w in ("preview_start", "claude_browser", "get_page_text") if w in t]
print("v6d_post: missed", miss if miss else "none", "| leftovers", left if left else "none")
