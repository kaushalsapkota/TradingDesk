# v7m: Market Intelligence hub, ticker strip, Today carousel, USD only

Files: `v7m.js`, `v7m.css`, `v7m_post.py` (all run by `rebuild.sh`). Also edited: `v6d.js` (news feeds and coach tool text without AUD/ASX).
Route: `#intel` (nav group Markets, first item). Tabs deep-link as `#mi-pulse`, `#mi-chart`, `#mi-flow`, `#mi-opt`, `#mi-oi`, `#mi-radar`, `#mi-calm`, `#mi-vol`, `#mi-cx`, `#mi-liq`, `#mi-scr`.

## Endpoints (all through Zapier; JSON = `execute_zapier_write_action` WebHookCLIAPI `get`, query params in `data`)
Verified with real calls on 2 Nov 2026 (about 22 Zapier tasks in total).

| Use | URL / data | Real shape (verified) |
|---|---|---|
| Prices for pulse tiles, ticker, carousel | existing v6d spark (`query1.finance.yahoo.com/v8/finance/spark`) | `{SYM:{timestamp[],close[] (last can be null),fulldayPrice,previousClose,chartPreviousClose}}`. `^TNX`, `RTY=F`, `SOL-USD` all work; added to the watchlist. |
| Screener RSI 15m / 1h(+4h) / 1d, Calm Zone, gold-DXY-10Y chart | same spark, 20 symbols per call, `interval` 15m/5d, 1h/1mo, 1d/6mo | Same shape: spark returns full close series for any interval/range (checked `1mo/1d`, `5d/1h`). |
| Liquidity map (NQ/GC), Stock radar | `v8/finance/chart/<SYM>` 1h/1mo and 1d/6mo | Standard chart shape (as in v6d). |
| Sector ETFs + mega caps + breadth | `https://api.nasdaq.com/api/quote/watchlist?symbol=xlk%7Cetf&symbol=aapl%7Cstocks…` (symbols must be in the URL: repeated key) | `{data:[{symbol,lastSalePrice:"$179.51",netChange:"-9.23",percentageChange:"-4.89%",volume:"19,177,661",previousClosePrice,marketStatus,lastTradeTimestamp}]}`. Hard limit 20 symbols per call (a 30-symbol call returned 20). |
| Options (QQQ/SPY/GLD) | `https://api.nasdaq.com/api/quote/<SYM>/option-chain`, data `{assetclass:"etf",limit,fromdate,todate,money:"all",type:"all",callput:"callput",excode:"oprac"}` | `{data:{lastTrade:"LAST TRADE: $690.49 (AS OF OCT 30, 2026)",table:{rows:[{strike:"450.00",c_Openinterest,p_Openinterest,c_Volume,p_Volume,...}]}}}`, `"--"` for empty. Hub uses the next monthly (3rd Friday) expiry. |
| Futures positioning | CFTC Socrata `gpe5-46if.json` (TFF: E-mini S&P `13874A`, E-mini Nasdaq `209742`) and `72hh-3qpy.json` (disaggregated: gold `088691`, WTI `067651`), data `{$select,$where:"code='..' OR code='..'",$order,$limit}` | Array of rows, numbers as strings. `IN(...)` in `$where` fails through Zapier ("Unrecognized arguments [$where_in]"); use `OR`. |
| Crypto OI + funding | OKX `/api/v5/rubik/stat/contracts/open-interest-history` `{instId:"BTC-USDT-SWAP",period:"1D",limit:"8"}` and `/api/v5/public/funding-rate` `{instId}` | `{code:"0",data:[[ts,oi,oiCcy,oiUsd],…]}` and `{data:[{fundingRate,nextFundingTime,…}]}`. Reachable from Zapier. Binance/Bybit not tested (OKX worked first). |

### Unavailable / replaced
- **Yahoo options** (`query1`/`query2 /v7/finance/options/QQQ`, `SPY`): `"Invalid Crumb"` through Zapier. Replaced by Nasdaq's public option chain; the UI says so in one line.
- **OI-change flow**: Nasdaq gives open interest only (published daily). The hub saves each day's chain (`mk_opt_<SYM>`) and keeps the previous trading day's copy (`mk_optprev_<SYM>`); the change view appears once two different "as of" dates exist. Until then it shows "busiest strikes" (volume ÷ OI) and the CFTC panel.
- Stooq quote API: 404 through Zapier (not used).
- Option walls on the Liquidity Map are QQQ/GLD walls scaled to NQ/GC by price ratio (labelled approximate).
- Economic calendar: no free JSON source tested; the carousel lists high-impact US headlines (CPI/FOMC/payrolls/Powell) from the existing news snapshot.

## Call budget (each call = 1 Zapier task; nothing polls)
TTL per section (fetch only when stale or on Refresh; Refresh ignored if <30 s old; failed section pauses auto-retry 5 min):
nq 15 min, liq 10 min, s15 15 min (these three honour Settings > price refresh via `window.TD_PREFS.px` if longer), s1h 30 min, s1d 60 min, okx 30 min, radar 30 min, options 60 min, COT 12 h.

| Page / tab | Calls when stale |
|---|---|
| Ticker strip (every page) | 0 (reads the shared `live` snapshot) |
| Today | unchanged: 2 spark + 1 RSS (v6d) |
| Market Pulse | 2 Nasdaq (+ the 2 v6d spark calls if prices are stale) |
| Money Flow | 0 extra (shares Pulse's Nasdaq data) |
| Option Pulse | 1 per symbol |
| OI Flow | option chain (shared) + 2 CFTC |
| Stock Radar | 1 per symbol |
| Calm Zone | 1 (daily spark, shared with Screeners and Crypto & Gold) |
| Crypto & Gold | 4 OKX + daily spark (shared) |
| Liquidity Map | 1 per instrument (+ shared option chain if already loaded) |
| Screeners | 3 (15m, 1h, 1d spark) |
Opening every tab once from cold: about 16 tasks; revisiting within TTL: 0 (verified in the mock).

## Storage
`data/users/<id>/mk_<key>` (`mk_nq`, `mk_opt_QQQ`, `mk_optprev_QQQ`, `mk_cot`, `mk_okx`, `mk_s15`, `mk_s1h`, `mk_s1d`, `mk_liq_NQ_F`, `mk_rad_<SYM>`), each `{...data, at}`. Snapshots are read first (at most once a minute per key), so phone and laptop share them. Largest is `mk_s1d` (~50 KB).

## Ticker, carousel
- Ticker: `nav#mkTick` inserted after `.topbar`; marquee under 1100 px, static row on desktop, static horizontal scroll with `prefers-reduced-motion`; links to `#intel`; repaints after any `zEnsure` and once a minute (age label).
- Today carousel wraps the existing hero (v6s) as slide 1, then Market Pulse, Sessions (Sydney times, high-impact US headlines), Progress (course % + study streak `S.days`), Journal. 6 s auto-advance, pauses on hover/focus/touch, pause button, dots, arrow keys, no auto-advance with reduced motion. Greeting stays v7s's.

## USD only
- Runtime (v7m.js): AUD/USD removed from WL/WLALL and snapshots; `^TNX`, `RTY=F`, `SOL-USD` added; news "Australia/ASX" feed replaced by "Bonds & yields"; Today markets tile shows VIX instead of EURUSD.
- Build time (v7m_post.py, every replacement asserted): drills, ORB market, world-markets links (ASX 200/CBA/BHP/AUD/USD/ASX announcements → Russell, Apple, Microsoft, DXY, US10Y), US-stocks session card, coach profile and chip, journal placeholder, risk calculator (ASX option removed, forex example EUR/USD), prop-lab payout (no AUD/USD rate or "In AUD" row), tax notes, then every `A$` → `US$` (59). The tax calculator and payout calculator carry one sentence that the ATO assesses in A$ at the relevant rate.
- Left on purpose: ASX in the world exchange clocks (it's a list of world exchange hours) and the asx.com.au technical-analysis PDF URL in the sources library (relabelled "Exchange education course").
- Not mine to edit: `v7r.js` has an ASX line in a video scene ("The ASX trades from 10 am to 4 pm", `vrHbar(..."ASX 10am–4pm"...)`).

## Tests
`scratchpad/zmock_mk.py phone|desk ok|fail [shots] [light|dark]`: mocks Yahoo spark/chart, Nasdaq watchlist + option chain, CFTC, OKX, RSS with real shapes; renders every tab, checks overflow and errors, cache revisits (0 calls), symbol switches, next-day OI change, phone swipe, ticker on another page; `fail` makes every non-news source error.


## Round 2 (3 Nov): auto-update and more charts

**Zapier quota:** on 3 Nov both verification calls were refused with "Your Zapier account has reached its task limit for the current billing period". Inside Claude nothing new loads until the plan resets or is raised; the hub (and every v6d page) now shows that exact reason ("Your Zapier plan has used all its tasks…") and keeps showing saved data. So `^VIX9D`/`^VIX3M` via spark and OKX `/api/v5/public/funding-rate-history` are built from documented shapes and tested only with mocks; both degrade to "not returned" if the shape differs.

### Cadence: one function, `tdCadence()`
| | Deployed site (`window.TD_STANDALONE===true`) | Inside Claude (each call = 1 Zapier task) |
|---|---|---|
| Prices (ticker, pulse tiles, Today tiles; v6d `ZQ_TTL`) | 30 s | Settings price interval (default 10 min, min 10 min) |
| Candles, sectors, options, OKX, screener, VIX, sector 5-day | 60 s | 15 min-1 h per section (nq/liq/s15/live chart follow the price interval if longer) |
| News (v6d `ZN_TTL`) | 3 min | Settings news interval (default 30 min) |
| CFTC | 6 h | 12 h |
A loop runs every 10 s (standalone) / 20 s (Claude) and only while the tab is visible (`visibilitychange` pauses it and refreshes on return). It fetches whatever is stale for the open page: Today = prices + news; hub = prices + the open tab; News = news; any other page = prices (ticker). Panels repaint only when their data changed; the Live Chart updates its series in place (zoom kept). `[data-ago]` counters tick every second ("Updated 12 s ago"); a green dot means the data is within 1.5x its cadence. New data is saved to the same `data/users/<id>/…` docs, and other devices pick it up on their next tick (snapshot reads at most once a minute).
The hub header states the cadence; inside Claude it explains that refresh follows the Settings interval because each refresh uses a Zapier task, and that the deployed site refreshes every 30 s.

### New panels (all from the sources above)
- **Live Chart** tab: any watchlist symbol, 1m/5m/15m/1h/1d (Yahoo chart: 1m/1d, 5m/5d, 15m/5d, 1h/1mo, 1d/1y), white lightweight-charts, volume, Asia/London/New York session shading with Sydney times in the legend. 1 call per symbol+timeframe.
- **Money Flow**: sector heat tiles (Nasdaq data, no extra call) and a 5-day sector relative-performance line chart (1 spark call: 12 sector ETFs + SPY, 1h/5d).
- **Volatility** tab: VIX 9-day / 30-day / 3-month term structure with ratio and 3-month chart (1 spark call), 20-day correlation matrix for NQ, ES, GC, DXY, US10Y, BTC, CL, VIX (daily closes aligned by New York date), and an average-daily-move table (close-to-close, labelled as an ATR-style range; true ATR is on Stock Radar).
- **OI Flow**: CFTC history now 16 weeks of net-position bars (with per-week tooltips).
- **Crypto & Gold**: OI history (8 days) plus funding history (last 30 settlements) per coin (+2 OKX calls).
- Existing: options OI by strike with walls (Option Pulse), gold vs DXY vs US10Y overlay (Crypto & Gold).

### Call budget inside Claude (when stale)
Opening every tab once from cold is now about 21 tasks (adds Live Chart 1, sector 5-day 1, VIX 1, funding history 2). Leaving the hub open on one tab at default settings costs roughly: Pulse 2 + 2 spark per 15 min; Live Chart 1 per 15 min; Screeners 3 per 15-60 min. The ticker on other pages costs the normal 2 spark calls per price interval. On the deployed site there's no per-call cost.

### Styling
Tabs bar, tiles, KPI boxes and narrative cards use the app's glass tokens (`--g-card`, `--g-card2`, `--g-chip`, `--g-line`, `--g-shadow-s`); only the sticky tab bar uses backdrop blur, over the static page, and it's switched off while a video plays (`html.pvp`). Charts stay on white.

Mock scenarios: `zmock_mk.py … ok|fail|quota`; `ok` also checks an auto-update tick (1 call, chart updated in place, counter and live dot present).
