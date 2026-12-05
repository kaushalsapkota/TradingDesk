/* =====================================================================
   v6 S — the course as a syllabus: 11 numbered modules, units from zero
   to funded, one "next unit" everywhere (Lessons, watch page, Today,
   Learning path, search). Lesson ids and hashes are unchanged.
   ===================================================================== */

/* ---------- 1. the syllabus ---------- */
/* unit: n number · ty type · r ref (lesson id / topic id / pattern id / PA id / play id / page) · g goal · pre prerequisite units
   tm new-term notes [term, meaning, unit that teaches it] · al related pages · opt optional deep dive · k done key for page/practice
   tab [view, tab] for tabbed pages · ask coach prompt · min minutes (computed for videos) */
const SY_PAT_TERMS=[["Trend","The main direction price is moving: up, down or sideways.","4.1"],["Key level (support / resistance)","A price where buyers or sellers stepped in before.","5.1"],["Stop-loss and target","Where you get out if you're wrong, and where you take profit.","3.1"]];
const SY_MODS=[
 {m:1,ph:"p1",t:"How markets work",sum:"What price is, who moves it, the markets you'll trade and when they're open.",u:[
  {n:"1.1",ty:"video",r:"w-buyers",g:"Explain how bids and offers move price, and how a period of trading becomes a candle.",
   tm:[["Candle","A bar that sums up one period of trading: where price opened and closed, and its highest and lowest price.","2.1"],["Wick","The thin line above or below a candle's body: prices that were reached but not held.","2.1"]]},
  {n:"1.2",ty:"page",r:"markets",k:"u:markets",t:"Trading sessions and market hours",min:8,pre:["1.1"],g:"Know which markets are open in Sydney time, and when London and New York overlap."},
  {n:"1.3",ty:"video",r:"w-forex",pre:["1.2"],g:"Read a currency pair and work out pips and lot sizes."},
  {n:"1.4",ty:"page",r:"futures",k:"u:futures",t:"Futures basics: NQ, ES and gold contracts",min:12,pre:["1.3"],g:"Know what a tick and a point are worth on NQ, MNQ, ES and GC before you place a trade.",
   tm:[["Stop","The price where you exit if you're wrong. The calculator on this page uses one.","3.1"],["Prop firm","A company that lets you trade its money after you pass a paid challenge.","11.1"]]},
  {n:"1.5",ty:"video",r:"w-bullbear",pre:["1.3"],g:"Tell a bull market from a bear market, and know which side to trade in each.",
   tm:[["Long and short","Long: a buy that profits if price rises. Short: a sell that profits if it falls.","1.3"],["Pullback / rally","A move against the main direction before it carries on.","4.2"]]},
  {n:"1.6",ty:"practice",r:"coach",k:"u:m1-check",t:"Check yourself: how markets work",min:10,pre:["1.5"],g:"Answer 5 questions on auctions, pips, contract values and sessions without notes.",
   ask:"Quiz me on how markets work, for a beginner: bids and offers, forex pips and lots, NQ, MNQ, ES and GC point values, and trading sessions in Sydney time. 5 questions, one at a time."}]},
 {m:2,ph:"p1",t:"Candlesticks",sum:"Read a single candle, then the four core patterns. Location matters more than shape.",u:[
  {n:"2.1",ty:"video",r:"w-candle",pre:["1.1"],g:"Read open, high, low and close from any candle."},
  {n:"2.2",ty:"video",r:"w-st-anatomy",pre:["2.1"],g:"Name the body and wicks, and read long bodies, the doji, shooting star, engulfing and morning star."},
  {n:"2.3",ty:"pattern",r:"bullish-engulfing",t:"Engulfing candles",min:8,pre:["2.2"],g:"Spot an engulfing candle and explain why where it forms matters more than its shape.",tm:SY_PAT_TERMS,al:[["Bearish engulfing","c-bearish-engulfing"]]},
  {n:"2.4",ty:"pattern",r:"hammer",t:"Pin bars: hammer and shooting star",min:8,pre:["2.3"],g:"Spot rejection wicks after a fall (hammer) and after a rise (shooting star).",tm:SY_PAT_TERMS,al:[["Shooting star","c-shooting-star"]]},
  {n:"2.5",ty:"pattern",r:"inside-bar",t:"Inside bar",min:6,pre:["2.3"],g:"Recognise a pause candle that sits completely inside the one before it.",tm:SY_PAT_TERMS},
  {n:"2.6",ty:"pattern",r:"doji",t:"Doji and indecision",min:6,pre:["2.2"],g:"Know when a doji means something and when it's just noise.",tm:SY_PAT_TERMS},
  {n:"2.7",ty:"video",r:"w-bc-cm",opt:1,pre:["2.2"],g:"Read who is in control from body size, wick size and where each candle closes."},
  {n:"2.8",ty:"page",r:"candles",k:"u:candles",t:"The pattern library (all 24)",opt:1,min:10,pre:["2.6"],g:"Skim the other patterns so you know their names. Master the core four first."},
  {n:"2.9",ty:"practice",r:"trainer",k:"u:m2-trainer",t:"Practice: read 20 candles in the trainer",min:15,pre:["2.5"],g:"Step through a simulated chart one candle at a time and name each core pattern you see."}]},
 {m:3,ph:"p2",t:"Risk first",sum:"Before any strategy: stops, position size, the 1% rule, leverage and drawdown maths.",u:[
  {n:"3.1",ty:"video",r:"w-stop",pre:["2.1"],g:"Decide where you're wrong before you enter, and see why a stop keeps losses small.",
   tm:[["Uptrend","Price making higher highs and higher lows.","4.1"],["Pullback","A dip against the trend before it carries on.","4.2"]]},
  {n:"3.2",ty:"video",r:"w-risk",pre:["3.1"],g:"Turn a stop distance into a position size, and read 1R and 2R on a chart.",tm:[["Swing low","A dip with higher prices on both sides of it.","4.3"]]},
  {n:"3.3",ty:"video",r:"w-riskmath",pre:["3.2"],g:"Explain why risking 1% or less per trade lets you survive a losing streak."},
  {n:"3.4",ty:"video",r:"w-leverage",pre:["3.3"],g:"Show how leverage turns a 1% move into a big gain or a big loss."},
  {n:"3.5",ty:"video",r:"w-margin",pre:["3.4"],g:"Read the margin level, and know what triggers a margin call and a stop-out."},
  {n:"3.6",ty:"topic",r:"atr",min:12,pre:["3.2","1.4"],g:"Use ATR to set a stop that fits today's volatility, then size contracts from it."},
  {n:"3.7",ty:"topic",r:"ruin",min:12,pre:["3.3"],g:"Work out the gain needed after a loss, and test your risk of ruin.",tm:[["Drawdown limit","The most a prop firm lets your account fall before it closes it.","11.3"]]},
  {n:"3.8",ty:"practice",r:"risk",tab:["risk","size"],k:"u:m3-size",t:"Practice: size 5 trades by hand",min:20,pre:["3.2"],g:"Use the position size calculator, then repeat the maths on paper for 5 different trades."}]},
 {m:4,ph:"p3",t:"Market structure",sum:"Name the phase, read impulses and corrections, and mark breaks of structure. Then pick your timeframes.",u:[
  {n:"4.1",ty:"video",r:"w-phases",pre:["2.1"],g:"Name the phase first, every time: uptrend, range or downtrend.",al:[["Concept page: the three phases","p-phases"]]},
  {n:"4.2",ty:"video",r:"w-impulse",pre:["4.1"],g:"Tell impulses from corrections, and know when a swing high is confirmed.",al:[["Concept page: impulse and correction","p-impulse"]],
   tm:[["Level","A price where buyers or sellers acted before: support or resistance.","5.1"]]},
  {n:"4.3",ty:"video",r:"w-structure",pre:["4.2"],g:"Mark HH, HL, LH and LL, and spot a break of structure (BOS) and a change of character (CHoCH).",al:[["Concept page: market structure","p-structure"]]},
  {n:"4.4",ty:"concept",r:"choch",t:"BOS vs CHoCH: continuation or warning",min:8,pre:["4.3"],g:"Explain why a CHoCH is a warning, not a reversal on its own."},
  {n:"4.5",ty:"video",r:"w-bc-mcm",opt:1,pre:["4.2"],g:"Compare whole legs: fast impulses with the trend, slow corrections against it."},
  {n:"4.6",ty:"concept",r:"momentum",min:8,pre:["4.3"],g:"Tell momentum from exhaustion using candle size, wicks and volume.",tm:[["Volume","How much was traded during a candle.","9.4"]]},
  {n:"4.7",ty:"video",r:"w-bc-tf",pre:["4.3"],g:"Use a higher timeframe for direction and a lower one to time the entry.",
   tm:[["Zone / area of value","A price area, not a thin line, where buyers or sellers acted before.","5.2"]]},
  {n:"4.8",ty:"practice",r:"trainer",k:"u:m4-trend",t:"Practice: name the trend on 3 charts",min:15,pre:["4.3"],g:"On 3 fresh trainer charts, write UP, DOWN or RANGE and mark the last swing highs and lows."}]},
 {m:5,ph:"p3",t:"Levels and zones",sum:"Support and resistance, supply and demand, trendlines, fakeouts, Fibonacci pullbacks and ranges.",u:[
  {n:"5.1",ty:"video",r:"w-sr",pre:["4.3"],g:"Mark resistance and support, and explain role reversal after a breakout.",tm:[["Zone","A price area, not a thin line.","5.2"]]},
  {n:"5.2",ty:"concept",r:"sr",t:"Support and resistance: drawing zones",min:8,pre:["5.1"],g:"Draw zones from the daily and weekly charts where price reacted at least twice."},
  {n:"5.3",ty:"video",r:"w-bc-sd",pre:["5.2"],g:"Find a base, a strong departure and the first return to a supply or demand zone.",al:[["Concept page: supply and demand","p-sd"]]},
  {n:"5.4",ty:"video",r:"w-bc-fail",opt:1,pre:["5.3"],g:"Spot the warning signs of a weak zone before it fails."},
  {n:"5.5",ty:"concept",r:"trendlines",min:8,pre:["5.2"],g:"Draw trendlines and channels without forcing them through candle bodies."},
  {n:"5.6",ty:"video",r:"w-fakeout",pre:["5.1"],g:"Wait for the candle to close before trusting a breakout.",al:[["Concept page: breakouts and fakeouts","p-fakeout"]]},
  {n:"5.7",ty:"concept",r:"fib",t:"Pullbacks and Fibonacci",min:10,pre:["5.2"],g:"Measure a pullback to 38.2–61.8% and look for confluence with a level.",tm:[["Moving average","A line showing the average closing price of the last N candles.","6.1"]]},
  {n:"5.8",ty:"concept",r:"range",min:8,pre:["5.2"],g:"Trade a range from its edges or stay out, and spot compression before a break."},
  {n:"5.9",ty:"topic",r:"patterns",min:12,pre:["5.6"],g:"Know head and shoulders, double tops, flags and triangles, and why only confirmed ones count."},
  {n:"5.10",ty:"practice",r:"trainer",k:"u:m5-levels",t:"Practice: mark 3 levels on 3 charts",min:20,pre:["5.2"],g:"Mark support, resistance and one zone on 3 charts without help."}]},
 {m:6,ph:"p4",t:"Core strategies",sum:"Two complete playbooks with exact rules. Pick one and use only that one for months.",u:[
  {n:"6.1",ty:"video",r:"w-pullback",pre:["5.7","2.3","3.2"],g:"Walk through a full trend pullback trade, from the trend check to +2R."},
  {n:"6.2",ty:"strategy",r:"pullback",t:"Playbook: trend pullback (start here)",min:10,pre:["6.1"],g:"Learn the written rules for your first strategy: entry, stop, target and when not to trade."},
  {n:"6.3",ty:"video",r:"w-retest",pre:["5.6"],g:"Wait for the breakout, wait for the retest, then enter with a tight stop.",al:[["Concept page: break and retest","p-retest"]]},
  {n:"6.4",ty:"strategy",r:"retest",t:"Playbook: break and retest",min:10,pre:["6.3"],g:"Write the break-and-retest rules into your plan."},
  {n:"6.5",ty:"strategy",r:"pinbar",t:"Playbook: pin bar at a key level",opt:1,min:8,pre:["2.4","5.2"],g:"Trade a pin bar only at a level you marked before the move."},
  {n:"6.6",ty:"strategy",r:"range",t:"Playbook: range trading",opt:1,min:8,pre:["5.8"],g:"Buy rejections at support and sell rejections at resistance, only while the range holds."},
  {n:"6.7",ty:"strategy",r:"swing",t:"Playbook: weekly trend swing",opt:1,min:8,pre:["6.2","3.6"],g:"A slower option for busy weeks: hold strong daily trends for weeks."},
  {n:"6.8",ty:"practice",r:"trainer",k:"u:m6-50",t:"Practice: 50 trainer trades with one playbook",min:120,pre:["6.2"],g:"Take 50 trainer trades using only the trend pullback rules. Aim for a positive total R."}]},
 {m:7,ph:"p5",t:"Liquidity and advanced price action",sum:"Where stops sit and why price runs them: sweeps, order blocks, fair value gaps, premium and discount.",u:[
  {n:"7.1",ty:"video",r:"w-sweep",pre:["5.6","3.1"],g:"Find stop clusters under equal lows, and wait for the sweep before entering.",al:[["Concept page: liquidity and stop hunts","p-sweep"]]},
  {n:"7.2",ty:"video",r:"w-bc-eq",opt:1,pre:["7.1"],g:"Treat equal highs and lows as targets, not barriers."},
  {n:"7.3",ty:"video",r:"w-bc-tl",opt:1,pre:["7.1","5.5"],g:"See why a perfect-looking trendline often marks where the stops sit."},
  {n:"7.4",ty:"video",r:"w-bc-bos",pre:["7.1","4.4"],g:"Tell a wick through a high (sweep) from a body close through it (break)."},
  {n:"7.5",ty:"video",r:"w-bc-ind",opt:1,pre:["7.1","5.3"],g:"Spot the bait level that gets swept before the real zone holds."},
  {n:"7.6",ty:"video",r:"w-ob",pre:["4.3","7.4"],g:"Mark the last opposite candle before a move that broke structure, and plan the return.",al:[["Concept page: order blocks","p-ob"]]},
  {n:"7.7",ty:"video",r:"w-fvg",pre:["7.6"],g:"Mark a fair value gap from three candles and plan the fill.",al:[["Concept page: fair value gaps","p-fvg"]]},
  {n:"7.8",ty:"video",r:"w-bc-eff",opt:1,pre:["7.7"],g:"Tell fast one-way moves from accepted ranges, and expect price to rebalance."},
  {n:"7.9",ty:"video",r:"w-bc-pd",pre:["5.7"],g:"Buy in discount and sell in premium within the latest swing."},
  {n:"7.10",ty:"video",r:"w-bc-ad",opt:1,pre:["7.1","5.8"],g:"Read accumulation, the spring and the markup that follows, and the mirror at the top."},
  {n:"7.11",ty:"video",r:"w-st-c2",pre:["2.2","5.2","7.9"],g:"Read candle 2's close for continuation or reversal at a key level, then plan the 0.5 pullback."},
  {n:"7.12",ty:"concept",r:"logic",t:"Narrative: putting it all together",min:10,pre:["7.7"],g:"Write a one-sentence narrative from structure, zones, liquidity and momentum before any trade."},
  {n:"7.13",ty:"strategy",r:"sweep",t:"Playbook: liquidity sweep reversal",min:10,pre:["7.4","4.7"],g:"Combine a sweep, a close back inside and a lower-timeframe CHoCH into one setup."},
  {n:"7.14",ty:"practice",r:"cards",k:"u:m7-cards",t:"Practice: price action flashcards",min:15,pre:["7.7"],g:"Work through the deck until you can answer every price action card."}]},
 {m:8,ph:"p6",t:"Multi-timeframe and execution",sum:"Sessions, order types, managing a trade, and full top-down plans for NQ.",u:[
  {n:"8.1",ty:"page",r:"styles",k:"u:styles",t:"Trading styles: scalping to swing",min:10,pre:["4.7"],g:"Pick the style that fits your week: one focused day-trading session, or swing trades.",
   tm:[["VWAP","The day's volume-weighted average price.","9.4"],["Opening range","The high and low of the first minutes after the open.","8.6"]]},
  {n:"8.2",ty:"concept",r:"mtf",t:"Multi-timeframe analysis",min:8,pre:["4.7"],g:"Pick three timeframes 4–6 times apart, and only take entries that agree with the biggest one."},
  {n:"8.3",ty:"video",r:"w-bc-sess",pre:["7.1","1.2"],g:"Read the Asia range, the London sweep and the New York trend, in Sydney time."},
  {n:"8.4",ty:"topic",r:"orders",min:12,pre:["3.1"],g:"Choose market, limit or stop orders, and attach a bracket so every trade has a stop."},
  {n:"8.5",ty:"topic",r:"roll",min:10,pre:["1.4"],g:"Know when NQ and ES expire, and when to move to the next contract.",
   tm:[["Open interest","How many contracts are still open (not yet closed out).",null],["Volume","How many contracts traded.","4.6"]]},
  {n:"8.6",ty:"strategy",r:"orb",t:"Playbook: opening range breakout",min:10,pre:["8.3","8.4"],g:"Trade a close beyond the first 15 minutes' range, in the direction of the daily trend."},
  {n:"8.7",ty:"topic",r:"manage",min:12,pre:["3.2"],g:"Set your rules for breakeven, partials and trailing stops before you enter."},
  {n:"8.8",ty:"video",r:"w-st-topdown",pre:["7.6","8.2"],g:"Build one plan across three timeframes: daily bias, 1 hour range, 5 minute entry.",
   tm:[["Bias","The direction you favour for the day: long or short.",null]]},
  {n:"8.9",ty:"video",r:"w-st-nq",pre:["8.8","8.7"],g:"Follow an NQ plan from the 4 hour draw down to 1 minute entries measured in R.",
   tm:[["External liquidity","Stops resting beyond a previous swing high or low, outside the current range.","7.1"],["PM session low","The low of the New York afternoon session.","8.3"],
    ["18:00 open","The price at 6 pm New York time, when the CME futures day starts (8–10 am Sydney, depending on daylight saving).","1.4"],
    ["Displacement","One fast, strong move with big bodies, usually leaving a gap behind it.","7.7"],["Partials and runner","Taking some profit early and leaving the rest (the runner) for a further target.","8.7"]]},
  {n:"8.10",ty:"practice",r:"live",k:"u:m8-plan",t:"Practice: plan one NQ session top-down",min:30,pre:["8.9"],g:"Before a New York open, write a 4 hour, 1 hour and 5 minute plan, then check it after the session."}]},
 {m:9,ph:"p6",t:"Indicators and context",sum:"Momentum tools, VWAP and volume profile, news, and what moves gold and the Nasdaq.",u:[
  {n:"9.1",ty:"video",r:"w-rsi",pre:["4.6"],g:"Read RSI as momentum, and use it as a filter rather than a signal."},
  {n:"9.2",ty:"topic",r:"divergence",min:10,pre:["9.1","4.4"],g:"Spot regular and hidden divergence, and wait for structure to confirm."},
  {n:"9.3",ty:"video",r:"w-macd",pre:["6.1"],g:"Read the MACD line, signal line and histogram, and know why it lags."},
  {n:"9.4",ty:"topic",r:"vwap",min:12,pre:["8.3"],g:"Use VWAP as the day's fair price for NQ and ES."},
  {n:"9.5",ty:"topic",r:"vprofile",min:12,pre:["9.4"],g:"Find the point of control and value area, and see where price slows down or speeds up."},
  {n:"9.6",ty:"video",r:"w-news",pre:["8.4"],g:"Know what happens to spreads and fills around CPI and jobs data, and when to stay flat."},
  {n:"9.7",ty:"topic",r:"intermarket",min:12,pre:["9.6"],g:"Link gold to the US dollar and real yields, and the Nasdaq to interest rates."},
  {n:"9.8",ty:"topic",r:"cot",opt:1,min:10,pre:["9.7"],g:"Read the weekly COT report as slow background for gold and index futures."},
  {n:"9.9",ty:"practice",r:"news",k:"u:m9-news",t:"Practice: check the week's high-impact news",min:10,pre:["9.6"],g:"Every Monday, list the week's high-impact releases in Sydney time and plan to be flat for them."}]},
 {m:10,ph:"p7",t:"Psychology and process",sum:"The rules that protect you from yourself, a journal, backtesting and weeks of paper trading.",u:[
  {n:"10.1",ty:"page",r:"mindset",k:"u:mindset",t:"Mindset: three nos and three habits",min:10,pre:["3.3"],g:"Commit to no gambling, no signals and no strategy hopping."},
  {n:"10.2",ty:"video",r:"w-psych",pre:["10.1"],g:"Recognise euphoria, denial and panic in yourself, and the rules that stop them."},
  {n:"10.3",ty:"topic",r:"backtest",min:12,pre:["6.2"],g:"Backtest one playbook without overfitting or look-ahead bias."},
  {n:"10.4",ty:"practice",r:"journal",k:"u:m10-journal",t:"Practice: set up your journal",min:15,pre:["10.2"],g:"Log every trainer and paper trade with the setup, the result in R and whether you followed the plan."},
  {n:"10.5",ty:"practice",r:"coach",k:"u:m10-review",t:"Practice: weekly review with the coach",min:20,pre:["10.4"],g:"Once a week, review every losing and rule-breaking trade and change at most one rule.",
   ask:"Run my weekly trading review: ask me the 7 review questions one at a time, then help me pick at most one rule to change."},
  {n:"10.6",ty:"practice",r:"journal",k:"u:m10-paper",t:"Practice: 30 paper trades with one strategy",min:600,pre:["10.4"],g:"Paper-trade your one playbook for 30 or more trades over at least a month."}]},
 {m:11,ph:"p8",t:"The prop firm path",sum:"How funded accounts work, the rules that end them, a challenge simulator and tax in Australia.",u:[
  {n:"11.1",ty:"page",r:"funded",tab:["funded","how"],k:"u:funded-how",t:"How funded accounts work",min:10,pre:["3.7"],g:"Explain the challenge, the funded stage and the profit split."},
  {n:"11.2",ty:"page",r:"funded",tab:["funded","lost"],k:"u:funded-lost",t:"How accounts are lost: the rules",min:12,pre:["11.1"],g:"Know every rule that ends accounts: daily loss, max loss, consistency and news."},
  {n:"11.3",ty:"page",r:"funded",tab:["funded","dd"],k:"u:funded-dd",t:"Futures drawdown types and the buffer",min:12,pre:["11.2"],g:"Tell static, end-of-day and intraday trailing drawdown apart, and build a buffer."},
  {n:"11.4",ty:"page",r:"proplab",k:"u:proplab",t:"Prop firm lab: simulate a challenge",min:15,pre:["11.3"],g:"Run your real win rate and R through thousands of simulated challenges."},
  {n:"11.5",ty:"page",r:"tax",k:"u:tax",t:"Tax in Australia",min:12,pre:["11.1"],g:"Know how trading income and prop payouts are taxed, and set up your records."},
  {n:"11.6",ty:"practice",r:"path",k:"u:m11-ready",t:"The live-readiness gate",min:10,pre:["11.4","10.6"],g:"Every check on the readiness list passes before real money or a paid challenge."}]}
];
/* learning-path phases = groups of modules, each with a gate */
const SY_PH=[
 {id:"p1",w:"Weeks 1–2",t:"Markets and candles",mods:[1,2],goal:"Understand what price is, which markets you'll trade and when, and read any candle.",gate:"Explain what one candle tells you, and name the four core patterns on a chart."},
 {id:"p2",w:"Weeks 3–4",t:"Risk first",mods:[3],goal:"Know your loss before every trade, and size it.",gate:"Size 5 trades by hand and explain why risk stays at 1% or less."},
 {id:"p3",w:"Weeks 5–7",t:"Reading charts",mods:[4,5],goal:"See phase, structure, timeframes and levels on any chart.",gate:"Mark the trend and 3 levels on 3 charts without help."},
 {id:"p4",w:"Weeks 8–10",t:"One strategy",mods:[6],goal:"Learn one playbook deeply. Ignore the rest for now.",gate:"Positive total R over 50 trainer trades with the trend pullback."},
 {id:"p5",w:"Weeks 11–14",t:"Liquidity and advanced price action",mods:[7],goal:"Understand stop hunts, order blocks, gaps and premium and discount.",gate:"Pass the price action flashcards, and write a one-sentence narrative before each practice trade."},
 {id:"p6",w:"Weeks 15–18",t:"Execution and context",mods:[8,9],goal:"Plan a session top-down, place orders properly, and know the news.",gate:"Plan one NQ session top-down and check the news calendar every day for 2 weeks."},
 {id:"p7",w:"Weeks 19–30",t:"Process and paper trading",mods:[10],goal:"Trade your one strategy with pretend money for 3 months or more, journaling everything.",gate:"30+ journaled paper trades with one strategy, reviewed every week."},
 {id:"p8",w:"Month 7+",t:"Funded challenge or small real money",mods:[11],goal:"Only if every readiness check passes.",gate:"Every live-readiness check passes. Risk 0.5% per trade, same strategy, no changes."}
];

/* ---------- 2. lesson titles, descriptions and tags that match what each lesson actually shows ---------- */
const SY_LFIX={
 "w-structure":{t:"Structure in motion: HH, HL, BOS and CHoCH"},
 "w-sr":{t:"Resistance turns into support",d:"Price fails at resistance twice, breaks it, then the old ceiling holds as a new floor: role reversal."},
 "w-retest":{t:"Break and retest, step by step",d:"Mark the level, wait for the breakout, wait for the retest, then enter with a tight stop."},
 "w-st-anatomy":{tag:"Foundations"},
 "w-st-c2":{tag:"Advanced"},
 "w-st-topdown":{t:"Top-down in three timeframes: daily, 1 hour, 5 minute",tag:"Strategy"},
 "w-st-nq":{tag:"Strategy"},
 "w-bc-sd":{t:"Supply and demand zones"},"w-bc-eff":{t:"Efficient ranges"},"w-bc-eq":{t:"Equal highs and equal lows"},"w-bc-tl":{t:"Trend liquidity"},
 "w-bc-cm":{t:"Candle momentum"},"w-bc-mcm":{t:"Multi-candle momentum"},"w-bc-tf":{t:"What timeframes should you trade?"},
 "w-bc-sess":{t:"Day trading the London and New York sessions"},"w-bc-ad":{t:"Accumulation and distribution"},"w-bc-ind":{t:"Inducements"},
 "w-bc-fail":{t:"When supply and demand zones fail"},"w-bc-bos":{t:"BoS or liquidity sweep?"},"w-bc-pd":{t:"Premium and discount"}
};
/* caption fixes: each term is explained where it is first used; times hold all year */
const SY_CAP={
 "w-pullback":[[0,"The blue line is the 20-candle average;","The blue line is the 20-candle moving average, the average close of the last 20 candles;"]],
 "w-stop":[[3,"of 1R (1% of the account if you sized correctly).","of 1R. R is the amount you planned to risk; sized correctly, 1R is 1% of the account."]],
 "w-bullbear":[[0,"higher highs and higher lows, with dips","higher highs and higher lows (each peak and each dip above the last), with dips"]],
 "w-margin":[[0,"of a A$10,000 account","of an A$10,000 account"],[1,"= equity ÷ used margin.","= equity (your balance plus any open profit or loss) ÷ used margin."]],
 "w-risk":[[1,"With a A$10,000 account","With an A$10,000 account"]],
 "w-news":[[0,"spreads are tight.","spreads (the gap between the buy and sell price) are tight."]],
 "w-bc-sess":[[2,"(about 1:30 am Sydney in November)","(1:30 am Sydney in our summer, 11:30 pm in winter)"]]
};
const SY_STITLE={"w-st-topdown":"Top-down in three timeframes: daily, 1 hour, 5 minute"};
{const _sf=sceneFor;sceneFor=function(key){const sc=_sf.apply(this,arguments);try{
  if(sc&&!sc.studio&&SY_CAP[key])SY_CAP[key].forEach(([i,a,b])=>{const s=sc.steps&&sc.steps[i];if(s&&typeof s.cap==="string"&&s.cap.includes(a))s.cap=s.cap.replace(a,b);});
  if(sc&&SY_STITLE[key]&&sc.title)sc.title=SY_STITLE[key];}catch(e){}return sc;};}

/* ---------- 3. flatten, apply fixes, order LESSONS by the syllabus ---------- */
const SY_BC={};try{(typeof BC!=="undefined"?BC:[]).forEach(([n,t,id])=>{SY_BC[id]=n;});}catch(e){}
const SY_TYL={video:"Video lesson",topic:"Topic page",pattern:"Pattern page",concept:"Concept page",strategy:"Playbook",page:"Reading",practice:"Practice"};
const SY_IC={video:"play",topic:"book",pattern:"book",concept:"book",strategy:"list",page:"book",practice:"star"};
const SY_VERB={video:"Watch first",topic:"Read first",pattern:"Read first",concept:"Read first",strategy:"Read first",page:"Read first",practice:"Do first"};
LESSONS.forEach(l=>{const f=SY_LFIX[l.id];if(f)Object.assign(l,f);});
const SYU=[];
SY_MODS.forEach(M=>M.u.forEach(u=>{u.m=M;
  const L=u.ty==="video"?LESSONS.find(l=>l.id===u.r):null;if(u.ty==="video"&&!L)return;
  u.hash=u.ty==="video"?u.r:u.ty==="topic"?"t-"+u.r:u.ty==="pattern"?"c-"+u.r:u.ty==="concept"?"p-"+u.r:u.ty==="strategy"?"s-"+u.r:u.r;
  u.key=u.ty==="video"?u.r:u.k||u.hash;
  u.title=u.t||(L?L.t:u.ty==="topic"?(TOPICS.find(x=>x.id===u.r)||{}).t:u.ty==="pattern"?(PATTERNS.find(x=>x.id===u.r)||{}).n:u.ty==="concept"?(PA.find(x=>x.id===u.r)||{}).t:u.ty==="strategy"?(PLAYS.find(x=>x.id===u.r)||{}).n:u.r)||u.r;
  u.bc=u.ty==="video"?SY_BC[u.r]:null;u.i=SYU.length;SYU.push(u);}));
/* any lesson added later that isn't placed yet still shows up, in an "Extra lessons" module */
{const extra=LESSONS.filter(l=>!SYU.some(u=>u.ty==="video"&&u.r===l.id));if(extra.length){const M={m:12,ph:"p8",t:"Extra lessons",sum:"New lessons that haven't been placed in the course yet.",u:[]};
  extra.forEach((l,j)=>{const u={n:"12."+(j+1),ty:"video",r:l.id,opt:1,g:l.d,m:M,hash:l.id,key:l.id,title:l.t,i:SYU.length};M.u.push(u);SYU.push(u);});SY_MODS.push(M);}}
SY_MODS.forEach(M=>{M.u=M.u.filter(u=>SYU.includes(u));});
{const pos=id=>{const u=SYU.find(x=>x.ty==="video"&&x.r===id);return u?u.i:1e4;};const sorted=[...LESSONS].sort((a,b)=>pos(a.id)-pos(b.id));LESSONS.splice(0,LESSONS.length,...sorted);}
const syByN=n=>SYU.find(u=>u.n===n);
const syByLesson=id=>SYU.find(u=>u.ty==="video"&&u.r===id);
const syModOf=m=>SY_MODS.find(M=>M.m===m);

/* ---------- 4. progress: one definition used everywhere ---------- */
const syDone=u=>u.ty==="video"?lDone(u.r):(S.done||[]).includes(u.key);
const syProg=u=>u.ty==="video"?lProg(u.r):syDone(u)?1:0;
const syCore=()=>SYU.filter(u=>!u.opt);
function syPct(list){const c=(list||syCore());return c.length?Math.round(c.filter(syDone).length/c.length*100):0;}
function syMin(u){if(u.min)return u.min;try{const p=String(lessonLen(u.r)).split(":").map(Number);return Math.max(1,Math.ceil(p[0]+(p[1]||0)/60))+2;}catch(e){return 3;}}
function syNext(){const last=S.last&&syByLesson(S.last);if(last&&!syDone(last)&&lProg(last.r)>.04)return last;
  return SYU.find(u=>!u.opt&&!syDone(u))||SYU.find(u=>!syDone(u))||null;}
const syAfter=u=>SYU[u.i+1]||null;
const syPreUnmet=u=>(u.pre||[]).map(syByN).filter(p=>p&&!syDone(p));
const syModStats=M=>{const core=M.u.filter(u=>!u.opt),dd=M.u.filter(u=>u.opt);return {core:core.length,cd:core.filter(syDone).length,dd:dd.length,ddd:dd.filter(syDone).length,min:M.u.reduce((a,u)=>a+(u.opt?0:syMin(u)),0)};};
const syPhase=id=>SY_PH.find(p=>p.id===id);
const syPhUnits=p=>SYU.filter(u=>p.mods.includes(u.m.m));
const syPhDone=p=>syPhUnits(p).filter(u=>!u.opt).every(syDone)&&(S.done||[]).includes("g:"+p.id);
/* the learning path reads S.done for phase ids (Today, coach, path): keep them equal to the derived state */
function sySync(){if(!Array.isArray(S.done))S.done=[];let ch=false;SY_PH.forEach(p=>{const want=syPhDone(p),has=S.done.includes(p.id);
  if(want&&!has){S.done.push(p.id);ch=true;}if(!want&&has){S.done=S.done.filter(x=>x!==p.id);ch=true;}});if(ch)try{save();}catch(e){}}
PATH.splice(0,PATH.length,...SY_PH.map(p=>{const first=M=>(syModOf(M)||{u:[]}).u[0];
  return {id:p.id,w:p.w,t:p.t,goal:p.goal,gate:p.gate,todo:p.mods.map(m=>{const f=first(m);return ["u",f?f.hash:"watch",`Module ${m}: ${(syModOf(m)||{}).t||""}`];})};}));

/* ---------- 5. navigation state: which unit you're on ---------- */
const SY={cur:null,open:{},view:"course",openMod:null};
try{SY.cur=sessionStorage.getItem("sy_cur");}catch(e){}
try{SY.view=localStorage.getItem("sy_view")||"course";}catch(e){}
function syPrep(u){SY.cur=u.n;try{sessionStorage.setItem("sy_cur",u.n);}catch(e){}if(u.tab&&VIEWS[u.tab[0]])VIEWS[u.tab[0]].tab=u.tab[1];}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("a[data-un],button[data-e=next]");if(!t)return;
  if(t.matches("button[data-e=next]")){const u=SY.endNext;if(u){syPrep(u);/* two units can share a page (11.1 and 11.2): same address, so draw the next one here */if(u.hash&&"#"+u.hash===location.hash)setTimeout(()=>{render();scrollTo(0,0);},0);}return;}
  const u=syByN(t.dataset.un);if(!u)return;syPrep(u);
  if(t.getAttribute("href")===location.hash){e.preventDefault();render();scrollTo(0,0);}},true);
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("[data-mod]");if(!a)return;SY.openMod=+a.dataset.mod;SY.open[+a.dataset.mod]=true;SY.view="course";try{localStorage.setItem("sy_view","course");}catch(e){}},true);
/* which unit does this page belong to? */
const SY_TABDEF={funded:"how",risk:"size"};
const syTabNow=u=>u.tab?((VIEWS[u.tab[0]]||{}).tab||SY_TABDEF[u.tab[0]]):null;
function syUnitHere(){const h=decodeURIComponent((location.hash||"#home").slice(1)),c=SYU.filter(u=>u.hash===h);if(!c.length)return null;
  const fits=u=>!u.tab||syTabNow(u)===u.tab[1];
  const cur=SY.cur&&c.find(u=>u.n===SY.cur);
  if(cur&&fits(cur))return cur;
  if(["video","topic","pattern","concept","strategy"].includes(c[0].ty))return c[0];
  /* reading/practice pages show the unit only when you arrived from the course; switching tabs follows the unit for that tab */
  if(cur){const t=c.find(u=>u.tab&&fits(u));if(t){SY.cur=t.n;return t;}}
  return null;}

/* ---------- 6. small building blocks ---------- */
const syTh=(u,a="data-th")=>{if(u.ty==="video")return `<canvas ${a}="${u.r}" aria-hidden="true"></canvas><span class="vc-dur">${lLen(u.r)}</span>`;
  if(u.ty==="topic"&&typeof TFIG!=="undefined"&&TFIG[u.r])return `<span class="sy-fig">${TFIG[u.r]()}</span>`;
  if(u.ty==="pattern"){const p=PATTERNS.find(x=>x.id===u.r);if(p)return `<span class="sy-fig">${candleSVG(p.ctx,p.c,70)}</span>`;}
  if(u.ty==="concept"||u.ty==="strategy"){const k=(u.ty==="concept"?PA_SCENE:PLAY_SCENE)[u.r];if(k)return `<canvas ${a}="${k}" aria-hidden="true"></canvas>`;}
  return `<span class="sy-ico">${ICON[u.r]?icon(u.r):ix("book",28)}<em>${esc(SY_TYL[u.ty])}</em></span>`;};
const syTermsHTML=(u,cls="")=>{const t=(u.tm||[]);if(!t.length)return "";
  return `<details class="sy-terms ${cls}"><summary>${ix("book",16)}<span>New terms in this unit <em>${t.length}</em></span></summary><dl>${t.map(([a,b,n])=>{const x=n&&syByN(n);
    return `<div><dt>${esc(a)}</dt><dd>${esc(b)}${x?` <a href="#${x.hash}" data-un="${x.n}">${x.i<u.i?"Covered in":"Full lesson:"} ${x.n} ${esc(x.title)}</a>`:""}</dd></div>`;}).join("")}</dl></details>`;};
const syPreHTML=u=>{const un=syPreUnmet(u);if(!un.length)return "";
  return `<div class="sy-pre" role="note">${ix("warn",16)}<span><b>${SY_VERB[un[0].ty]}:</b> ${un.map(p=>`<a href="#${p.hash}" data-un="${p.n}">${p.n} ${esc(p.title)}</a>`).join(", ")}</span></div>`;};
const syMeta=u=>[SY_TYL[u.ty],syMin(u)+" min",u.opt?(u.bc?"Optional deep dive":"Optional"):"",u.bc?"Price action track "+u.bc:""].filter(Boolean).join(" · ");
const syNextBtn=(u,cls="btn gold")=>{const nx=syAfter(u);if(!nx)return `<a class="${cls}" href="#watch">${ix("list",16)}<span>Back to the course</span></a>`;
  return `<a class="${cls}" href="#${nx.hash}" data-un="${nx.n}" title="Next: ${nx.n} ${esc(nx.title)}">${ix("next",16)}<span>Next: ${nx.n} ${esc(nx.title)}</span></a>`;};

/* ---------- 7. Lessons page: Course (default) and Browse ---------- */
function syRow(u,nx){const d=syDone(u),p=syProg(u),st=d?"done":p>.04?"prog":"todo",isN=nx&&nx===u;
  const lbl=`Unit ${u.n}, ${u.title}, ${SY_TYL[u.ty]}${d?", done":p>.04?", "+Math.round(p*100)+"% watched":""}`;
  return `<li><a class="sy-u ${st}${isN?" next":""}${u.opt?" opt":""}" href="#${u.hash}" data-un="${u.n}" aria-label="${esc(lbl)}">
   <span class="sy-un" style="--p:${Math.round(p*100)}">${ix(d?"check":SY_IC[u.ty]||"book",15)}</span>
   <span class="sy-ut"><b><span class="sy-num">${u.n}</span> ${esc(u.title)}</b><span class="sy-meta">${esc(syMeta(u))}${st==="prog"&&u.ty==="video"?` · ${Math.round(p*100)}% watched`:""}</span><span class="sy-goal">${esc(u.g||"")}</span></span>
   ${isN?`<span class="btn sm gold sy-act">${p>.04?"Continue":"Start"}</span>`:d?`<span class="sy-ok">Done</span>`:""}</a></li>`;}
function syCourseHTML(){const nx=syNext(),core=syCore(),cd=core.filter(syDone).length,dd=SYU.filter(u=>u.opt),pct=syPct();
  const curM=SY.openMod||(nx?nx.m.m:SY_MODS[0].m);let lastPh=null;
  return `<section class="sy-sum"><div class="sy-sum-l"><span class="eyebrow">Your course · ${SY_MODS.length} modules · ${SYU.length} units</span><b class="sy-pct">${pct}% complete</b>
    <div class="sy-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Course progress"><i style="width:${pct}%"></i></div>
    <span class="small muted">${cd} of ${core.length} core units done · ${dd.filter(syDone).length} of ${dd.length} optional units</span></div>
    ${nx?`<a class="btn gold sy-go" href="#${nx.hash}" data-un="${nx.n}">${ix("play",16)}<span>${syProg(nx)>.04?"Continue":"Start"}: ${nx.n} ${esc(nx.title)}</span></a>`:`<span class="pill up">Every unit done</span>`}</section>
   <p class="small muted sy-note">Work through the units in order. Each one builds on the ones before it. Optional units are extras: deep dives from the price action track, and other playbooks to read once your first one works. They don't count toward your progress. <a href="#bootcamp">Price action track</a> · <a href="#path">Learning path phases</a></p>
   <div class="sy-mods">${SY_MODS.map(M=>{const s=syModStats(M),ph=syPhase(M.ph),done=s.cd===s.core&&s.core>0,open=SY.open[M.m]!=null?SY.open[M.m]:M.m===curM;
     const phH=ph&&ph!==lastPh?`<div class="sy-ph"><span>Phase ${SY_PH.indexOf(ph)+1} · ${esc(ph.w)}</span><b>${esc(ph.t)}</b></div>`:"";lastPh=ph;
     return `${phH}<details class="sy-mod${done?" done":""}${M.m===curM?" cur":""}" id="sym-${M.m}" data-m="${M.m}"${open?" open":""}><summary>
      <span class="sy-mn">${done?ix("check",16):M.m}</span>
      <span class="sy-mt"><span class="sy-me">Module ${M.m}${M.m===(nx&&nx.m.m)?" · You're here":""}</span><b>${esc(M.t)}</b><span class="sy-ms">${esc(M.sum)}</span></span>
      <span class="sy-mp"><span class="sy-mc">${s.cd}/${s.core}</span><span class="sy-bar"><i style="width:${s.core?Math.round(s.cd/s.core*100):0}%"></i></span><span class="sy-mm">${s.min} min${s.dd?` · +${s.dd} optional`:""}</span></span>
      <span class="sy-chev">${ix("chevd",16)}</span></summary><ol class="sy-ul">${M.u.map(u=>syRow(u,nx)).join("")}</ol></details>`;}).join("")}</div>`;}
function syBrowseHTML(){return `<div class="chipbar" id="wChips" role="toolbar" aria-label="Filter lessons">${WF.map(([k,l])=>`<button class="chip" data-wf="${k}" aria-pressed="${k===wFilter}">${l}</button>`).join("")}</div><div id="wBody">${wBody()}</div>`;}
catalogueHTML=function(){const v=SY.view==="browse"?"browse":"course",core=syCore();
  return `${head("Lessons","The course, in order",`${SY_MODS.length} modules from how markets work to the prop firm path: ${LESSONS.length} video lessons, ${TOPICS.length} topic pages, pattern and concept pages, playbooks and practice. ${core.filter(syDone).length} of ${core.length} core units done.`)}
  <div class="sy-tabs" role="tablist" aria-label="Lessons view"><button role="tab" data-wview="course" aria-selected="${v==="course"}">${ix("list",16)}Course</button><button role="tab" data-wview="browse" aria-selected="${v==="browse"}">${ix("play",16)}Browse</button></div>
  <div class="sy-view">${v==="course"?syCourseHTML():syBrowseHTML()}</div>`;};
catalogueAfter=function(){thumbsInit();
  $$("[data-wview]").forEach(b=>b.onclick=()=>{SY.view=b.dataset.wview;try{localStorage.setItem("sy_view",SY.view);}catch(e){}render();});
  const ch=$("#wChips");if(ch){ch.onclick=e=>{const b=e.target.closest("[data-wf]");if(!b)return;wFilter=b.dataset.wf;render();};const c=$('#wChips [aria-pressed="true"]');if(c)ch.scrollLeft=c.offsetLeft-60;}
  $$(".sy-mod").forEach(d=>d.addEventListener("toggle",()=>{SY.open[+d.dataset.m]=d.open;}));
  if(SY.openMod){const el=$("#sym-"+SY.openMod);SY.openMod=null;if(el)setTimeout(()=>el.scrollIntoView({block:"start",behavior:"smooth"}),60);}};
/* Browse: no separate Studio shelf; shelves follow the modules */
{const i=SHELVES.findIndex(s=>s[0]==="Studio series");if(i>=0)SHELVES.splice(i,1);const j=WF.findIndex(s=>s[0]==="Studio series");if(j>=0)WF.splice(j,1);
 const p=WF.find(s=>s[0]==="path");if(p)p[1]="Modules 1–3";}
wShelves=function(){return SY_MODS.map(M=>{const s=syModStats(M);const cards=M.u.filter(u=>u.ty==="video"||u.ty==="topic").map(u=>u.ty==="video"?vCard(LESSONS.find(l=>l.id===u.r)):tCard(TOPICS.find(t=>t.id===u.r))).filter(Boolean);
   return shelf("m"+M.m,`Module ${M.m} · ${esc(M.t)}`,`${s.cd} of ${s.core} core units done`,cards,null);}).join("")
  +shelf("real","Real chart examples","Each lesson's setup found on a real Yahoo Finance chart",Object.keys(RX_CFG).map(id=>LESSONS.find(l=>l.id===id)).filter(Boolean).map(l=>vCard(l,{tab:"rx",badge:"Real chart"})),["See all","#real"]);};
{const _wi=wItems;wItems=function(f){if(f==="path")return SYU.filter(u=>u.ty==="video"&&u.m.m<=3&&!u.opt).map(u=>vCard(LESSONS.find(l=>l.id===u.r)));return _wi(f);};}
{const _vc=vCard;vCard=function(l,o={}){if(l&&!o.sub){const u=syByLesson(l.id);if(u)o={...o,sub:`Unit ${u.n} · ${u.opt?"Optional · ":""}${lChap(l.id)} chapters`};}return _vc(l,o);};}

/* ---------- 8. Watch page: module and unit above the title, prerequisites, syllabus Next, Up next by module ---------- */
function syUpNext(u){const M=u.m,nm=SY_MODS[SY_MODS.indexOf(M)+1];const rest=M.u.slice(M.u.indexOf(u)+1),list=[...rest,...(nm?nm.u:[])].slice(0,14),s=syModStats(M);
  const item=(x,n)=>`<a class="un ${n===0?"first":""}${x.ty!=="video"?" sy-unx":""}" href="#${x.hash}" data-un="${x.n}"><div class="un-th${x.ty!=="video"?" sy-th":""}">${syTh(x)}${x.ty==="video"&&syDone(x)?`<i class="vc-pb"><i style="width:100%"></i></i>`:x.ty==="video"&&syProg(x)>.04?`<i class="vc-pb"><i style="width:${Math.round(syProg(x)*100)}%"></i></i>`:""}</div>
    <div class="un-m"><b>${x.n} ${esc(x.title)}</b><span>${esc(syMeta(x))}</span>${syDone(x)?`<span class="un-ok">${ix("check",12)}Done</span>`:""}</div></a>`;
  const nmIdx=nm?rest.length:-1;
  return `<aside class="wl-side" aria-label="Up next"><div class="un-h"><h2>Up next</h2><span>Module ${M.m} · ${s.cd}/${s.core} done</span></div>
   <div class="un-list">${list.map((x,n)=>(n===nmIdx&&nmIdx<list.length?`<div class="sy-unm">Module ${nm.m} · ${esc(nm.t)}</div>`:"")+item(x,n)).join("")||`<p class="small muted">This is the last unit in the course.</p>`}</div>
   <a class="btn ghost un-all" href="#watch" data-mod="${M.m}">${ix("list",16)}Full course</a></aside>`;}
{const _w=VIEWS.watch;VIEWS.watch=function(sub){let h=_w.apply(this,arguments);if(!sub)return h;try{
  const cur=LESSONS.find(l=>l.id===sub||l.id==="w-"+sub)||LESSONS[0],u=syByLesson(cur.id);if(!u)return h;const M=u.m,nx=syAfter(u);
  h=h.replace(/<div class="bc"><a href="#watch">Lessons<\/a>[\s\S]*?<\/div>/,`<div class="bc"><a href="#watch">Course</a>${ix("chev",12)}<a href="#watch" data-mod="${M.m}">Module ${M.m}: ${esc(M.t)}</a></div>`);
  const eb=`<div class="sy-eb"><a href="#watch" data-mod="${M.m}">Module ${M.m} · ${esc(M.t)}</a><span>Unit ${u.n}</span>${u.opt?`<span class="sy-dd">Optional deep dive</span>`:""}${u.bc?`<span class="sy-bcn">Price action track ${u.bc}</span>`:""}</div>`;
  h=h.includes('<div class="w-head">')?h.replace('<div class="w-head">','<div class="w-head">'+eb):h.replace(/(<h1[^>]*>)/,eb+"$1");
  const goal=u.g?`<p class="sy-goal-w"><b>Goal:</b> ${esc(u.g)}</p>`:"";
  const pre=syPreHTML(u),terms=syTermsHTML(u,"w");
  h=h.includes('<div class="vbar"')?h.replace('<div class="vbar"',goal+pre+'<div class="vbar"'):h;
  h=h.includes('<div class="wtabs"')?h.replace('<div class="wtabs"',terms+(u.al?`<div class="sy-al">${u.al.map(([l,x])=>`<a class="pill" href="#${x}">${esc(l)}</a>`).join("")}</div>`:"")+'<div class="wtabs"'):h;
  const nb=nx?`<a class="vact gold" href="#${nx.hash}" data-un="${nx.n}" title="Next: ${nx.n} ${esc(nx.title)}">${ix("next",16)}<span>${nx.ty==="video"?"Next lesson":"Next unit"}</span><em class="sy-nn">${nx.n}</em></a>`:`<a class="vact gold" href="#watch">${ix("list",16)}<span>Back to the course</span></a>`;
  h=h.replace(/<a class="vact gold" href="#[^"]*">[\s\S]*?<\/a>/,nb);
  h=h.replace(/<aside class="wl-side"[\s\S]*?<\/aside>/,syUpNext(u));
 }catch(e){console.error(e);}return h;};}
{const _mp=mountPlayer;mountPlayer=function(id,key,opt){opt=opt||{};try{if(id==="#mainPlayer"){const u=syByLesson(key),nx=u&&syAfter(u);SY.endNext=nx||null;
   if(nx)opt={...opt,next:{t:`${nx.n} ${nx.title}`,href:"#"+nx.hash}};}}catch(e){}return _mp(id,key,opt);};}

/* ---------- 9. unit bar on topic, pattern, concept, playbook, reading and practice pages ---------- */
function syBarHTML(u){const d=syDone(u),M=u.m;
  return `<section class="sy-ubar" aria-label="Course unit"><div class="sy-ub-h"><a href="#watch" data-mod="${M.m}">Module ${M.m} · ${esc(M.t)}</a><span>Unit ${u.n} · ${esc(syMeta(u))}</span></div>
   <b class="sy-ub-t">${esc(u.title)}</b>${u.g?`<p class="sy-ub-g">${esc(u.g)}</p>`:""}${syPreHTML(u)}${syTermsHTML(u)}
   ${u.al?`<div class="sy-al">${u.al.map(([l,x])=>`<a class="pill" href="#${x}">${esc(l)}</a>`).join("")}</div>`:""}
   <div class="sy-ub-a"><button class="btn ${d?"":"gold"}" data-udone="${u.n}" aria-pressed="${d}">${ix("check",16)}<span>${d?"Done":"Mark done"}</span></button>${u.ask?`<button class="btn" data-uask="${u.n}">${ix("book",16)}<span>Start with the coach</span></button>`:""}${syNextBtn(u,"btn ghost sy-ub-n")}</div></section>`;}
function syFootHTML(u){const d=syDone(u);
  return `<section class="sy-ufoot" aria-label="Finish this unit"><span>${d?`${ix("check",16)}Unit ${u.n} is done.`:`Finished unit ${u.n}?`}</span><div class="sy-ub-a">${d?"":`<button class="btn gold" data-udone="${u.n}">${ix("check",16)}<span>Mark done</span></button>`}${syNextBtn(u,"btn "+(d?"gold":"ghost"))}</div></section>`;}
function syDecorate(){const app=$("#app");if(!app)return;app.querySelectorAll(".sy-ubar,.sy-ufoot").forEach(x=>x.remove());
  const p=parseHash();if(p.page==="watch")return;const u=syUnitHere();if(!u||u.ty==="video")return;
  const nb=app.querySelector(".nowbar");if(nb)nb.insertAdjacentHTML("afterend",syBarHTML(u));else app.insertAdjacentHTML("afterbegin",syBarHTML(u));
  app.insertAdjacentHTML("beforeend",syFootHTML(u));
  /* the old prev/next buttons follow the topic list or the concept list, not the course: the unit's Next replaces them */
  app.querySelectorAll(".tp-nav .row").forEach(r=>{r.hidden=true;});
  app.querySelectorAll(".detail .head .eyebrow").forEach(e=>{if(/^Concept \d+ of \d+$/.test(e.textContent.trim()))e.textContent="Price action concept";});
  app.querySelectorAll(".detail .row.between").forEach(r=>{if(r.querySelector('a[href^="#p-"]'))r.hidden=true;});
  app.querySelectorAll("[data-udone]").forEach(b=>b.onclick=()=>{const k=u.key;S.done=S.done.includes(k)?S.done.filter(x=>x!==k):[...S.done,k];save();toast(S.done.includes(k)?`Unit ${u.n} marked done`:`Unit ${u.n} marked not done`);render();});
  app.querySelectorAll("[data-uask]").forEach(b=>b.onclick=()=>{VIEWS.coach.pending=u.ask;if(location.hash==="#coach")render();else location.hash="coach";});}
/* Price action track page: show where each topic sits in the course */
{const _b=VIEWS.bootcamp;if(_b)VIEWS.bootcamp=function(){let h=_b.apply(this,arguments);try{h=h.replace(/(<a href="#(w-[a-z0-9-]+)">)/g,(m,a,id)=>{const u=syByLesson(id);return u?`<span class="sy-bcu">Unit ${u.n}</span> `+a:a;});}catch(e){}return h;};}

/* ---------- 10. Today: the hero is the next unit in syllabus order ---------- */
nextLesson=function(){const u=SYU.find(x=>x.ty==="video"&&!x.opt&&!syDone(x))||SYU.find(x=>x.ty==="video"&&!syDone(x));const last=S.last&&LESSONS.find(l=>l.id===S.last);
  if(last&&!lDone(last.id)&&lProg(last.id)>.04)return {l:last,resume:true};return {l:u?LESSONS.find(l=>l.id===u.r):LESSONS[0],resume:false,all:!u};};
heroHTML=function(){const u=syNext(),core=syCore(),cd=core.filter(syDone).length,pct=syPct();
  if(!u)return `<a class="hero" href="#watch"><div class="hero-th sy-hth"><span class="sy-ico">${ix("check",40)}</span></div><div class="hero-in"><span class="eyebrow">Course complete</span><h2>Every unit is done</h2><p>Keep paper trading, journaling and reviewing. Revisit any unit from the course.</p><span class="btn gold hero-btn">${ix("list",16)}Open the course</span></div></a>`;
  const p=syProg(u),resume=p>.04&&!syDone(u);
  return `<a class="hero" href="#${u.hash}" data-un="${u.n}"><div class="hero-th${u.ty!=="video"?" sy-hth":""}">${u.ty==="video"?`<canvas data-th2="${u.r}" aria-hidden="true"></canvas><span class="vc-dur">${lLen(u.r)}</span><span class="hero-play">${ix("play",30)}</span>${p>.04&&p<1?`<i class="vc-pb"><i style="width:${Math.round(p*100)}%"></i></i>`:""}`:syTh(u,"data-th2")}</div>
   <div class="hero-in"><span class="eyebrow">${resume?"Continue learning":"Up next for you"} · Module ${u.m.m} · Unit ${u.n}</span><h2>${esc(u.title)}</h2><p>${esc(u.g||"")}</p>
    <div class="hero-meta"><span>${esc(u.m.t)}</span><span>${esc(SY_TYL[u.ty])}</span><span>${syMin(u)} min</span>${u.opt?`<span>${u.bc?"Optional deep dive":"Optional"}</span>`:""}</div>
    <div class="hero-prog"><div class="bar"><i style="width:${pct}%"></i></div><span>${cd} of ${core.length} core units done · ${pct}%</span></div>
    <span class="btn gold hero-btn">${ix(u.ty==="video"?"play":"chev",16)}${resume?"Resume":u.ty==="video"?"Play lesson":u.ty==="practice"?"Start practice":"Open unit"}</span></div></a>`;};
{const _h=VIEWS.home;VIEWS.home=function(){let h=_h.apply(this,arguments);try{
  const u=syNext(),pct=syPct(),ph=SY_PH.find(p=>!syPhDone(p))||SY_PH[SY_PH.length-1],pi=SY_PH.indexOf(ph)+1;
  const tile=`<a class="tile" href="#path"><span class="tile-k">Learning path</span><div class="tile-row"><div class="ring sm" style="--p:${pct}"><div>${pct}%</div></div><div><b>Phase ${pi}: ${esc(ph.t)}</b><span>${esc(ph.w)} · ${u?`next: unit ${u.n}, module ${u.m.m}`:"all units done"}</span></div></div><span class="tile-go">Open the path${ix("chev",14)}</span></a>`;
  h=h.replace(/<a class="tile" href="#path"><span class="tile-k">Learning path<\/span>[\s\S]*?<\/a>/,tile);
  h=h.replace(/(<section class="shelf" data-shelf="next"><div class="shelf-h"><div><h2>)Keep watching(<\/h2>)/,"$1Next in your course$2");
 }catch(e){}return h;};}

/* ---------- 11. Learning path: phases are groups of modules with a gate ---------- */
{const _pv=VIEWS.path;VIEWS.path=function(){let side="",ready="";try{const t=document.createElement("template");t.innerHTML=_pv.apply(this,arguments);
   const r=t.content.querySelector("#ready");ready=r?r.outerHTML:"";const g=t.content.querySelector(".grid.g2>.stack");side=g?g.outerHTML.replace("Each phase has 2–3 topics.","Each phase is one or two course modules.").replace("Watch the animated lesson, then","Watch the lesson or read the unit, then"):"";}catch(e){}
  const curI=SY_PH.findIndex(p=>!syPhDone(p)),pct=syPct();
  return `${head("Learning path","Zero to ready, one phase at a time",`Each phase is a group of course modules with a gate. Finish the phase's units, then tick the gate when it's honestly true. You're ${pct}% through the core units.`)}
  <div class="grid g2 sy-path"><div class="card">${SY_PH.map((p,i)=>{const U=syPhUnits(p),core=U.filter(u=>!u.opt),cd=core.filter(syDone).length,g=(S.done||[]).includes("g:"+p.id),done=syPhDone(p),cur=i===curI;
    return `<div class="phase ${done?"done":cur?"cur":""}"><div class="rail"><div class="dot">${done?"<i class=ix-check></i>":i+1}</div>${i<SY_PH.length-1?'<div class="ln"></div>':""}</div>
    <div class="body"><span class="tiny mono muted">Phase ${i+1} · ${esc(p.w)}</span><h3>${esc(p.t)}</h3><p class="small muted">${esc(p.goal)}</p>
     <div class="sy-pm">${p.mods.map(m=>{const M=syModOf(m);if(!M)return "";const s=syModStats(M);return `<a href="#watch" data-mod="${m}" class="sy-pmr"><span>Module ${m} · ${esc(M.t)}</span><span class="sy-bar"><i style="width:${s.core?Math.round(s.cd/s.core*100):0}%"></i></span><em>${s.cd}/${s.core}</em></a>`;}).join("")}</div>
     <p class="small"><b>Gate:</b> ${esc(p.gate)}</p>
     <p class="tiny muted">${cd===core.length?(g?"Phase complete.":"All units done. Tick the gate when it's true."):`${cd} of ${core.length} core units done${g?" · gate ticked":""}.`}</p>
     <div><button class="btn sm ${g?"":"gold"}" data-phase="${p.id}" aria-pressed="${g}">${g?"<i class=ix-check></i> Gate passed":"Mark gate passed"}</button></div></div></div>`;}).join("")}</div>
  ${side||"<div></div>"}</div>${ready}`;};}
AFTER.path=()=>{$$("[data-phase]").forEach(b=>b.onclick=()=>{const k="g:"+b.dataset.phase;S.done=S.done.includes(k)?S.done.filter(x=>x!==k):[...S.done,k];save();render();});
  $$("[data-ready]").forEach(c=>c.onchange=()=>{S.ready[c.dataset.ready]=c.checked;save();render();});};

/* ---------- 12. search: unit numbers first ("4.3 Structure in motion") ---------- */
let syQList=[];
searchIndex=function(){if(SIDX)return SIDX;const o=[],seen=new Set();
  SYU.forEach(u=>{seen.add(u.hash);o.push({t:`${u.n} ${u.title}`,k:`Unit · Module ${u.m.m}`,h:"#"+u.hash,s:`${u.m.t} ${SY_TYL[u.ty]} ${u.g||""} ${(u.tm||[]).map(t=>t[0]).join(" ")} ${u.ty==="video"?((LESSONS.find(l=>l.id===u.r)||{}).d||""):""}`,ic:u.ty==="video"?"play":"book",un:u.n});});
  PATTERNS.forEach(p=>{if(!seen.has("c-"+p.id))o.push({t:p.n,k:"Candlestick",h:"#c-"+p.id,s:"candle pattern "+(p.t||""),ic:"chart"});});
  PA.forEach(c=>{if(!seen.has("p-"+c.id))o.push({t:c.t,k:"Price action",h:"#p-"+c.id,s:c.sum||"",ic:"chart"});});
  PLAYS.forEach(p=>{if(!seen.has("s-"+p.id))o.push({t:p.n,k:"Strategy",h:"#s-"+p.id,s:(p.idea||"")+" "+(p.lvl||""),ic:"chart"});});
  NAV.forEach(([g,items])=>items.forEach(([k,l])=>o.push({t:NAV_SHORT[k]||l,k:"Page · "+g,h:"#"+k,s:l,ic:"page"})));
  return SIDX=o;};
SIDX=null;
{const _sr=searchRun;searchRun=function(q){const r=_sr(q);syQList=r;return r;};}
/* prepare the unit for both a click and Enter in the search box */
document.addEventListener("tdl:searchpick",e=>{const x=e.detail;if(x&&x.un){const u=syByN(x.un);if(u){const same=x.h===location.hash;syPrep(u);if(same)setTimeout(()=>{try{render();}catch(err){console.error(err);}},0);}}});

/* ---------- 13. wire it up ---------- */
{const _r=render;render=function(){try{sySync();}catch(e){}const r=_r.apply(this,arguments);try{syDecorate();}catch(e){console.error(e);}return r;};}
sySync();
