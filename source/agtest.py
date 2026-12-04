"""AI research team test: mocked db/user + Zapier (synthetic Yahoo candles, RSS, Polymarket) + streaming sample.
usage: python3 agtest.py [desk|phone]"""
import asyncio, os, sys
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); MOCK = open(D + "/v7s_mock.js").read()
URL = "file://" + D + "/desk.html"
EXTRA = r"""
(()=>{
const bars=(n,step,start,p0,vol)=>{let p=p0,t=[],o=[],h=[],l=[],c=[],v=[];let s=7;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
 for(let i=0;i<n;i++){const op=p;p=p*(1+(rnd()-0.48)*vol);t.push(start+i*step);o.push(op);h.push(Math.max(op,p)*(1+rnd()*vol/2));l.push(Math.min(op,p)*(1-rnd()*vol/2));c.push(p);v.push(1000);}
 return {chart:{result:[{meta:{symbol:"X",regularMarketPrice:c[n-1],regularMarketTime:t[n-1],previousClose:c[n-2]},timestamp:t,indicators:{quote:[{open:o,high:h,low:l,close:c,volume:v}]}}],error:null}};};
const now=Math.floor(Date.now()/1000);
window.__calls=[];window.__prompts=[];
const mcp={callTool:async(srv,tool,input)=>{window.__calls.push(input);await new Promise(r=>setTimeout(r,60));
  if(input.selected_api==="RSSCLIAPI")return {content:[{type:"text",text:JSON.stringify({results:[{title:"Nasdaq futures climb as Fed cut odds rise - Reuters",link:"x",pubDate:new Date().toUTCString()},{title:"Gold slips as dollar firms - CNBC",link:"y",pubDate:new Date().toUTCString()}]})}]};
  const u=input.params.url,d=input.params.data||{};
  if(u.includes("polymarket"))return {content:[{type:"text",text:JSON.stringify({results:[[{question:"Fed decision in December?",events:[{title:"Fed decision in December?",slug:"fed"}],outcomePrices:"[\"0.71\",\"0.29\"]",outcomes:"[\"25 bp cut\",\"No change\"]",volume24hr:500000,endDate:"2026-12-10T00:00:00Z",active:true}]]})}]};
  if(u.includes("spark")){const syms=String(d.symbols||"").split(",");const o={};syms.forEach(s=>o[s]={symbol:s,timestamp:[now-3600,now],close:[100,101],chartPreviousClose:100});return {content:[{type:"text",text:JSON.stringify({results:[o]})}]};}
  if(u.includes("chart")){const iv=d.interval||"1d";const r=iv==="1d"?bars(252,86400,now-252*86400,20000,0.012):bars(160,3600,now-160*3600,20500,0.003);return {content:[{type:"text",text:JSON.stringify({results:[r]})}]};}
  return {content:[{type:"text",text:JSON.stringify({results:[{}]})}]};}};
const say=async(msgs,opt)=>{const prompt=Array.isArray(msgs)?msgs[0].content:msgs;window.__prompts.push(prompt);const lead=prompt.startsWith("You are the lead analyst");
  const txt=lead?"## Summary\nNQ is above its 50-day average [e2] and the year return is positive [e4].\n\n## Scenarios\n- Bullish above the swing high [e5]\n- Bearish below the prior low [e5]\n\nLEANING: Bullish (days to weeks)":"Conclusion: trend is up [e2, e3]. RSI is mid-range [e2]. Missing: nothing major.";
  let out="";for(const w of txt.split(" ")){if(opt.signal&&opt.signal.aborted)throw {code:"cancelled"};out+=(out?" ":"")+w;opt.onText&&opt.onText({text:out});await new Promise(r=>setTimeout(r,window.__slow?80:8));}return {text:out};};
const sample=Object.assign(say,{json:async()=>({})});
const base=window.claude.use;window.claude.use=async n=>n==="mcp"?mcp:n==="sample"?sample:base(n);
})();
"""
R = []
def rec(n, ok, d=""): ok = bool(ok); R.append(ok); print(("PASS " if ok else "FAIL ") + n + "  " + str(d)[:300], flush=True)

async def main(modes):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME") or None, args=["--no-sandbox"])
        for mode in modes:
            M = mode + ": "
            c = await (b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True) if mode == "phone" else b.new_context(viewport={"width": 1440, "height": 900}))
            async def route(r):
                if r.request.url.startswith("file:"): await r.continue_()
                else: await r.abort()
            await c.route("**/*", route); await c.add_init_script(MOCK + EXTRA)
            pg = await c.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
            ev = pg.evaluate
            await pg.goto(URL + "#agents"); await pg.wait_for_timeout(1500)
            rec(M + "page renders", await ev("!!document.querySelector('#agRun')"), await ev("document.querySelector('#app h1')&&document.querySelector('#app h1').innerText"))
            rec(M + "nav entry", await ev("!!document.querySelector('#nav a[data-k=agents]')"))
            await pg.click("[data-sym='GC=F']"); await pg.click("[data-skill=full]")
            await pg.click("#agRun"); await pg.wait_for_timeout(600)
            rec(M + "plan shows while working", await ev("document.querySelectorAll('.ag-plan li').length>0"), await ev("[...document.querySelectorAll('.ag-plan li')].map(l=>l.className+':'+l.innerText).join(' | ')"))
            for _ in range(40):
                if await ev("!!(window.AG&&0)||document.querySelector('.ag-lean')"): break
                await pg.wait_for_timeout(300)
            st = await ev("[...document.querySelectorAll('.ag-agent')].map(a=>a.className)")
            rec(M + "4 agents all done", len(st) == 4 and all("st-done" in s for s in st), st)
            rec(M + "lead report with leaning", await ev("(document.querySelector('.ag-lean')||{}).innerText||''"), "")
            ne = await ev("document.querySelectorAll('.ag-e').length")
            rec(M + "evidence recorded (>=8)", ne >= 8, ne)
            ev_txt = await ev("[...document.querySelectorAll('.ag-e p')].map(p=>p.textContent).join('\\n')")
            rec(M + "indicators computed", "RSI(14" in ev_txt and "MACD" in ev_txt and "VaR" in ev_txt and "Beta" in ev_txt, ev_txt[:900])
            rec(M + "no MISSING sources", "MISSING" not in ev_txt, [l[:100] for l in ev_txt.split("\n") if "MISSING" in l])
            await pg.click(".ag-cite"); await pg.wait_for_timeout(500)
            rec(M + "citation opens evidence", await ev("document.querySelector('#agEv').open"))
            pr = await ev("window.__prompts")
            rec(M + "risk agent got others' reports", any("Reports other agents recorded" in x for x in pr) and len(pr) == 5, len(pr))
            rec(M + "saved to history", await ev("(S.agentRuns||[]).length===1&&document.querySelectorAll('.ag-hrow').length===1"))
            rec(M + "data calls", True, len(await ev("window.__calls")))
            await pg.screenshot(path=f"{D}/ag_{mode}.png", full_page=True)
            # stop mid-run
            await pg.click("[data-skill=tech]"); await ev("window.__slow=1"); await pg.click("#agRun"); await pg.wait_for_timeout(150); await pg.click("#agStop"); await pg.wait_for_timeout(800)
            rec(M + "stop works", await ev("!document.querySelector('#agRun').disabled"), await ev("(document.querySelector('.ag-err')||{}).innerText"))
            # open history
            await pg.click("[data-open]"); await pg.wait_for_timeout(400)
            rec(M + "history reopens report", "Summary" in await ev("document.querySelector('#agReport').innerText"))
            rec(M + "no page errors", not errs, errs)
            await c.close()
        await b.close()
    print(f"{sum(R)}/{len(R)} passed")

asyncio.run(main(sys.argv[1:] or ["desk", "phone"]))
