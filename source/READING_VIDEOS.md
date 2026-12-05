# Reading units with an animated video (v7r)

Every syllabus unit that used to be text only now opens with an animated video lesson at the top of its page, with the existing reading underneath under a **Notes** heading, then the video's 3-question quiz, then the unit footer. Watching the video to the end marks the unit done (the same `S.done` key as **Mark done**); un-marking afterwards is respected.

Built in `v7r.js` / `v7r.css` with the Studio DSL from `v6v.js` (read-only) plus new drawing kinds (`vrbox`, `vrbar`, `vrline`, `vrdot`, `vrtext`, `vrnum`) and builders (`vrMake`, `vrK`, `vrOHLC`, `vrRSI`, `vrATR`, `vrVWAP`, `vrPath`, timeline, takeaways, practice). Each video carries its own title and Key takeaways chapters, so it sets `__v7` to skip v7v's automatic title/takeaways pair. All prices are made up; all money is US$; no ASX/AUD content.

## New videos (36) — unit → video id

| Unit | Title | Page | Video id | Chapters |
|---|---|---|---|---|
| 1.2 | Trading sessions and market hours | `#markets` | `w-u-sessions` | 8 |
| 1.4 | Futures basics: NQ, ES and gold | `#futures` | `w-u-futures` | 9 |
| 1.6 | Check yourself: how markets work (practice) | `#coach` | `w-u-p-m1` | 5 |
| 2.8 | The pattern library (optional) | `#candles` | `w-u-p-lib` | 5 |
| 2.9 | Practice: read 20 candles | `#trainer` | `w-u-p-m2` | 5 |
| 3.6 | ATR: sizing for how much the market moves | `#t-atr` | `w-u-atr` | 9 |
| 3.7 | Drawdown maths and risk of ruin | `#t-ruin` | `w-u-ruin` | 8 |
| 3.8 | Practice: size 5 trades by hand | `#risk` (size) | `w-u-p-m3` | 5 |
| 4.8 | Practice: name the trend on 3 charts | `#trainer` | `w-u-p-m4` | 5 |
| 5.9 | Classic chart patterns and confirmation | `#t-patterns` | `w-u-patterns` | 9 |
| 5.10 | Practice: mark 3 levels on 3 charts | `#trainer` | `w-u-p-m5` | 5 |
| 6.8 | Practice: 50 trainer trades | `#trainer` | `w-u-p-m6` | 5 |
| 7.12 | Narrative: putting it all together | `#p-logic` | `w-u-logic` | 7 |
| 7.14 | Practice: price action flashcards | `#cards` | `w-u-p-m7` | 5 |
| 8.1 | Trading styles: scalping to swing | `#styles` | `w-u-styles` | 7 |
| 8.4 | Order types, brackets and slippage | `#t-orders` | `w-u-orders` | 7 |
| 8.5 | Futures expiry and the quarterly roll | `#t-roll` | `w-u-roll` | 7 |
| 8.7 | Trade management: breakeven, partials, trailing | `#t-manage` | `w-u-manage` | 7 |
| 8.10 | Practice: plan one NQ session top-down | `#live` | `w-u-p-m8` | 5 |
| 9.2 | RSI divergence | `#t-divergence` | `w-u-diverge` | 7 |
| 9.4 | VWAP: the day's fair price | `#t-vwap` | `w-u-vwap` | 8 |
| 9.5 | Volume profile: POC and value area | `#t-vprofile` | `w-u-vprofile` | 7 |
| 9.7 | What moves gold and the Nasdaq | `#t-intermarket` | `w-u-intermarket` | 7 |
| 9.8 | The Commitments of Traders report (optional) | `#t-cot` | `w-u-cot` | 7 |
| 9.9 | Practice: check the week's news | `#news` | `w-u-p-m9` | 5 |
| 10.1 | Mindset: three nos and three habits | `#mindset` | `w-u-mindset` | 7 |
| 10.3 | Backtesting without fooling yourself | `#t-backtest` | `w-u-backtest` | 7 |
| 10.4 | Practice: set up your journal | `#journal` | `w-u-p-m10a` | 5 |
| 10.5 | Practice: weekly review with the coach | `#coach` | `w-u-p-m10b` | 5 |
| 10.6 | Practice: 30 paper trades | `#journal` | `w-u-p-m10c` | 5 |
| 11.1 | How funded accounts work | `#funded` (how) | `w-u-funded` | 7 |
| 11.2 | How accounts are lost: the rules | `#funded` (lost) | `w-u-lost` | 7 |
| 11.3 | Futures drawdown types and the buffer | `#funded` (dd) | `w-u-dd` | 7 |
| 11.4 | Prop firm lab: simulate a challenge | `#proplab` | `w-u-proplab` | 7 |
| 11.5 | Tax in Australia | `#tax` | `w-u-tax` | 7 |
| 11.6 | The live-readiness gate (practice) | `#path` | `w-u-p-m11` | 5 |

Practice and shared pages (`#trainer`, `#coach`, `#journal`, ...) show their video when opened from the course (the unit the syllabus says you're on). Single-unit reading pages (`#markets`, `#futures`, `#styles`, `#mindset`, `#proplab`, `#tax`, `#t-*`, `#p-logic`) always show it; `#funded` shows the video for the open tab.

## Units that already had a video at the top (kept, now also complete the unit when watched)

| Unit | Page | Video |
|---|---|---|
| 2.3, 2.4, 2.5, 2.6 | `#c-bullish-engulfing`, `#c-hammer`, `#c-inside-bar`, `#c-doji` | the pattern's own animated lesson |
| 4.4, 4.6 | `#p-choch`, `#p-momentum` | `w-structure`, `pa-momentum` |
| 5.2, 5.5, 5.7, 5.8 | `#p-sr`, `#p-trendlines`, `#p-fib`, `#p-range` | `w-sr`, `pa-trend`, `pa-fib`, `pa-range` |
| 8.2 | `#p-mtf` | `w-pullback` |
| 6.2, 6.4, 6.5, 6.6, 6.7, 7.13, 8.6 | `#s-pullback`, `#s-retest`, `#s-pinbar`, `#s-range`, `#s-swing`, `#s-sweep`, `#s-orb` | `w-pullback`, `w-retest`, `hammer`, `pa-range`, `w-pullback`, `w-sweep`, `s-orb` |

## Remaining / follow-ups

- No text-only unit remains. Candidates for a dedicated video later: 8.2 Multi-timeframe (reuses the pullback lesson), 6.7 Weekly trend swing (reuses the pullback lesson), 4.4 BOS vs CHoCH (reuses Structure in motion).

## Tests (final build)

| Check | Phone | Desktop |
|---|---|---|
| `./rebuild.sh` | ok | ok |
| `check.py` on 24 unit routes (t-*, p-logic, p-sr, c-hammer, s-pullback, markets, futures, styles, mindset, funded, tax, proplab, w-u-vwap) | 24/24 clean | 24/24 clean |
| `vvtest.py never` on the 36 new lessons | 36/36 pass | 36/36 pass |
| `vvreal.py fake` (36 new lessons × stuck/throws/noboundary/works) | 144/144 pass, worst ratio 1.009 | |
| `ftest.py` | 46 pass, 0 fail | |

The full all-lessons `vvtest.py` run takes about 6 hours on this 2-CPU box, so only the new lessons were played end to end. The existing lessons' scenes weren't changed by v7r.
