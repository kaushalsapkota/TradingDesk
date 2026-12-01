"""v7m: USD only. The user trades only US$ instruments, so AUD/USD, A$ amounts, ASX examples and the
Australia news feed are removed from the built page. Every replacement must match (asserted), then a
global A$ -> US$ pass, then a leftover check (ignoring other agents' files and the single ATO note)."""
import re, sys
F = sys.argv[1] if len(sys.argv) > 1 else "desk.html"
t = open(F).read()
R = [
 # lessons / drills
 ('drill:"Open a daily chart of the ASX 200 or AUD/USD. Label', 'drill:"Open a daily chart of NQ (Nasdaq-100 futures) or EUR/USD. Label'),
 ('drill:"Find a break and retest on AUD/USD\'s 4-hour chart."', 'drill:"Find a break and retest on gold\'s (GC) 4-hour chart."'),
 ('drill:"Measure the last pullback on the ASX 200. Which', 'drill:"Measure the last pullback on ES (S&P 500 futures). Which'),
 ('mk:"ASX (10:00 Sydney) or US stocks (9:30 New York)"', 'mk:"US stocks and index futures (9:30 New York open)"'),
 ('" after the ASX close (4pm) or before the US open"', '" before the US open or after the US close"'),
 # world-markets links
 ('["ASX 200","https://www.tradingview.com/symbols/ASX-XJO/","TradingView"]', '["Russell 2000","https://www.tradingview.com/symbols/TVC-RUT/","TradingView"]'),
 ('["CBA","https://www.tradingview.com/symbols/ASX-CBA/","TradingView"],["BHP","https://www.tradingview.com/symbols/ASX-BHP/","TradingView"]', '["Apple","https://www.tradingview.com/symbols/NASDAQ-AAPL/","TradingView"],["Microsoft","https://www.tradingview.com/symbols/NASDAQ-MSFT/","TradingView"]'),
 ('["AUD/USD","https://www.tradingview.com/symbols/AUDUSD/","TradingView"]', '["US Dollar Index","https://www.tradingview.com/symbols/TVC-DXY/","TradingView"]'),
 ('["ASX announcements","https://www.asx.com.au/markets/trade-our-cash-market/announcements","ASX"]', '["US 10-year yield","https://www.tradingview.com/symbols/TVC-US10Y/","TradingView"]'),
 # markets page card
 ('<span class="eyebrow">${np?"NEPSE":"ASX"} today</span><h3>${np?"11:00am – 3:00pm Nepal time, Mon–Fri":"10:00am – 4:00pm Sydney time, Mon–Fri"}</h3>',
  '<span class="eyebrow">${np?"NEPSE":"US stocks"} today</span><h3>${np?"11:00am – 3:00pm Nepal time, Mon–Fri":"9:30am – 4:00pm New York time, Mon–Fri"}</h3>'),
 ('"Pre-open from 7am. Most volume comes in the first and last hour. The US open is around 12:30–1:30am Sydney time."',
  '"That\'s 1:30–8:00am Sydney time in our summer and 11:30pm–6:00am in winter (12:30am for a few weeks around the clock changes). CME futures (NQ, ES, GC) trade nearly 24 hours, Monday to Friday."'),
 # coach
 ('" based in Sydney, Australia (ASX, US markets, forex, gold, crypto; Australian tax)"', '" based in Sydney, Australia, trading only US$ instruments (Nasdaq and S&P futures, gold, US stocks, crypto; Australian tax resident)"'),
 ('"How do I size a trade on AUD/USD?"', '"How do I size a trade on NQ futures?"'),
 # journal
 ('"NABIL, NICA, HRL":"AUD/USD, BHP, BTC"', '"NABIL, NICA, HRL":"NQ, GC, AAPL, BTC"'),
 # risk page
 ('<option value="asx">ASX share (A$)</option>', ''),
 ('Forex ending in USD (AUD/USD, EUR/USD)', 'Forex ending in USD (EUR/USD, GBP/USD)'),
 ('fx:[.6575,.654]', 'fx:[1.0812,1.0782]'),
 ('<li><b>Correlation:</b> long AUD/USD, gold and BHP together is almost one big bet on commodities and risk appetite.</li>',
  '<li><b>Correlation:</b> long NQ, ES and Nvidia together is almost one big bet on US tech and risk appetite.</li>'),
 # terminal text
 ('US$100,000 or A$100,000 demo account', 'US$100,000 demo account'),
 # watchlist
 (',["AUDUSD=X","AUDUSD","Aussie / US Dollar","A$",150]', ''),
 # tax page (ATO rules stay; figures in US$)
 ('Record the AUD value of every trade.', 'Record every trade in US$ with the exchange rate on the day, because the ATO needs it converted.'),
 ('Convert each payout to AUD on the day received.', 'Payouts arrive in US$; the ATO assesses them converted at the rate on the day received.'),
 ('fees, AUD value.', 'fees in US$, and the exchange rate on the day.'),
 ('converted to AUD.', 'converted at the ATO\'s exchange rate.'),
 ('<p class="tiny faint">Resident rates + 2% Medicare.', '<p class="tiny faint">Figures are in US$ to match your trading; the ATO assesses income in A$, converted at the relevant exchange rate, so convert before relying on the brackets. Resident rates + 2% Medicare.'),
 # prop lab payout calculator: no AUD conversion
 ('["income","Your other taxable income (A$/yr)",35000],["fx","AUD/USD rate",(LM.quotes["AUDUSD=X"]||{}).price?+LM.quotes["AUDUSD=X"].price.toFixed(4):0.65]]', '["income","Your other taxable income (US$/yr)",35000]]'),
 ('${(LM.quotes["AUDUSD=X"]||{}).price?"AUD/USD prefilled from Live markets (Yahoo Finance).":"Enter today\'s AUD/USD rate, or open Live markets first to prefill it."}', 'Figures in US$; the ATO converts to A$ at the rate on the day, so treat this as a rough guide.'),
 ('fx=v("fx")||0.65,aud=net/fx,', 'aud=net,'),
 ('["In AUD","A$"+aud.toLocaleString("en-AU",{maximumFractionDigits:0})],', ''),
 # world session chart: highlight New York instead of the ASX
 ('x.n===(np?"NEPSE":"ASX")?"var(--gold)"', 'x.n===(np?"NEPSE":"New York (NYSE, Nasdaq)")?"var(--gold)"'),
 # sources library
 ('relevant to AUD and local context.', 'useful background on local interest rates.'),
 ('["Course 11: Technical analysis", "ASX", "https://www.asx.com.au/', '["Course 11: Technical analysis", "Exchange education course", "https://www.asx.com.au/'),
]
miss = [a[:70] for a, b in R if a not in t]
assert not miss, "v7m_post: no match for " + repr(miss)
for a, b in R: t = t.replace(a, b)
# every remaining A$ amount becomes US$ (Rs and other currencies untouched)
n = len(re.findall(r'(?<![A-Za-z0-9_$])A\$', t))
t = re.sub(r'(?<![A-Za-z0-9_$])A\$', 'US$', t)
t = t.replace("of an US$", "of a US$").replace("With an US$", "With a US$")
# the two ATO notes deliberately say A$ once
t = t.replace("the ATO assesses income in US$, converted", "the ATO assesses income in A$, converted").replace("the ATO converts to US$ at the rate", "the ATO converts to A$ at the rate")
open(F, "w").write(t)
# leftovers outside other agents' code and outside v7m's own comments
left = []
for m in re.finditer(r'AUD/USD|AUDUSD|\bA\$|Australian dollar|Aussie|\bBHP\b|\bASX\b', t):
    ctx = t[max(0, m.start()-80):m.end()+40].replace("\n", " ")
    if "EXCH" in ctx or 'n:"ASX",c:"Australia"' in ctx or "{asx}" in ctx or "vrHbar" in ctx: continue  # world clocks; v7r (another agent's video file) reported separately
    if "ATO" in ctx or "asx.com.au" in ctx or "v7m" in ctx or "USD-only" in ctx or "no AUD" in ctx or "AUDUSD=X\")" in ctx or "Australia/ASX" in ctx or "AUDUSD=X\"];" in ctx or "AUDUSD=X\"]" in ctx: continue
    left.append(ctx[40:150])
print(f"v7m_post: {len(R)} replacements ok, {n} A$ -> US$, leftovers {len(left)}")
for l in left: print("   left:", l)
