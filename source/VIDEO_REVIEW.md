# Animated lesson review (v7v)

Built in `v7v.js` / `v7v.css` / `v7v_post.py`, loaded after every other layer. Small hooks in `v6v.js` (backward compatible): `sc.vt` (how long a chapter's picture keeps changing), `sc.sim` (simulated-chart label for scenes that now draw through `sc.draw`), `ob.dur` (how long a Studio object takes to appear) and extra fields passed to Studio drawers (`a`, `r`, `k`, `por`). Existing Studio kinds are unchanged; two kinds were added (`c7`, `tick`).

Every lesson was screenshotted at the end of every chapter on phone (390x844) and desktop (1440x900) with `v7shot.py`, which also records every canvas label and flags labels outside the picture or on top of each other.

## Applied to every lesson

- **Title card chapter** (unit number, module, title, one-line goal, chapter count and length, kind of video) and a **Key takeaways chapter** (3 to 4 numbered points written per lesson, revealed as they are read).
- **Classic candle lessons** are drawn by a new renderer: white chart, rounded candles, price tags on the axis for every level and the live price, labels in pills that are placed so they don't overlap each other or candles, overlays that ease in (cubic in/out) and draw from left to right, a chapter pill, and new overlay types used below (`num` candle numbers, `note` rule card, `arrow`, `brace`, `box`, `hseg`). A level drawn twice (a stop line and the position box stop) now shows once.
- **Illustrated lessons**: text that ran off the edge is kept inside the picture.
- Lesson ids, quizzes (except the rebuilt Candle 2 quiz) and syllabus positions are unchanged. Lessons added by other layers (`w-u-*`) get the title and takeaway chapters too.

## Per lesson (syllabus order)

| Unit | Lesson | Before | After | Changes |
|---|---|---|---|---|
| 1.1 | `w-buyers` | 4 ch · 38 s | 7 ch · 1:14 | Candle notes ran off the right edge: replaced with pill labels next to the candle; picture shifted on wide screens; "Worked example" chapter (orders to one candle) |
| 1.3 | `w-forex` | 5 · 40 s | 8 · 1:18 | Pip chapter printed "1.08100" at +50 pips: redrawn (1.0850 to 1.0900, pip digit highlighted, US$ per lot); "Worked example" chapter (25 pips on 0.1 lot) |
| 1.5 | `w-bullbear` | 4 · 40 s | 7 · 1:18 | "-31.6% from peak" label kept inside the chart; "Signs the bull market is ending" chapter |
| 2.1 | `w-candle` | 6 · 48 s | 8 · 1:11 | New renderer: Open/High/Low/Close tags on the axis, live price tag while the candle forms |
| 2.2 | `w-st-anatomy` | 8 · 79 s | 10 · 1:45 | Title and takeaways |
| 2.7 | `w-bc-cm` | 3 · 28 s | 7 · 1:05 | Candles numbered 1 to 7; "Wicks tell you" chapter (rejection on 3 to 5); "Read every candle" chapter (body, wick, close) |
| 3.1 | `w-stop` | 5 · 49 s | 7 · 1:11 | Position box with prices; takeaways |
| 3.2 | `w-risk` | 4 · 47 s | 7 · 1:18 | Duplicate stop line and tag removed; "The habit" chapter (stop, size, target) |
| 3.3 | `w-riskmath` | 4 · 35 s | 7 · 1:08 | "Gain needed to get back to even" chapter |
| 3.4 | `w-leverage` | 5 · 38 s | 8 · 1:08 | "Leverage done safely" chapter |
| 3.5 | `w-margin` | 5 · 44 s | 7 · 1:05 | Title and takeaways |
| 4.1 | `w-phases` | 4 · 56 s | 7 · 1:22 | "A plan for each phase" chapter with rule card |
| 4.2 | `w-impulse` | 5 · 52 s | 7 · 1:15 | New renderer, takeaways |
| 4.3 | `w-structure` | 7 · 69 s | 9 · 1:30 | New renderer, takeaways |
| 4.5 | `w-bc-mcm` | 3 · 36 s | 7 · 1:07 | "Measure the leg" and "Compare the legs" chapters with braces |
| 4.7 | `w-bc-tf` | 3 · 43 s | 7 · 1:19 | "Lower timeframe trigger" chapter (entry, stop, 2R box); "Timeframe pairs" chapter |
| 5.1 | `w-sr` | 5 · 48 s | 7 · 1:08 | New renderer, takeaways |
| 5.3 | `w-bc-sd` | 5 · 51 s | 7 · 1:08 | New renderer, takeaways |
| 5.4 | `w-bc-fail` | 4 · 40 s | 7 · 1:08 | "Zone checklist" chapter |
| 5.6 | `w-fakeout` | 4 · 38 s | 7 · 1:05 | "The short" chapter: entry at the close back below, stop above the wick, 2R target (reached) |
| 6.1 | `w-pullback` | 5 · 63 s | 7 · 1:23 | 20/50 average labels; trigger label no longer under the stop label |
| 6.3 | `w-retest` | 6 · 53 s | 8 · 1:14 | Entry label no longer under the stop label |
| 7.1 | `w-sweep` | 6 · 55 s | 8 · 1:12 | Equal-lows label no longer under "Confirm" |
| 7.2 | `w-bc-eq` | 3 · 41 s | 6 · 1:06 | "The trade" chapter (short after the sweep, stop above the wick, 2R) |
| 7.3 | `w-bc-tl` | 3 · 38 s | 6 · 1:06 | "Trading it" chapter |
| 7.4 | `w-bc-bos` | 3 · 37 s | 6 · 1:03 | "The rule" chapter (wick = sweep, body close = break) |
| 7.5 | `w-bc-ind` | 4 · 40 s | 7 · 1:07 | Two labels on the same line overlapped: old one cleared; "The rule" chapter |
| 7.6 | `w-ob` | 6 · 51 s | 8 · 1:09 | New renderer, takeaways |
| 7.7 | `w-fvg` | 6 · 45 s | 8 · 1:06 | Candles 1, 2 and 3 numbered as the captions name them |
| 7.8 | `w-bc-eff` | 4 · 49 s | 6 · 1:05 | New renderer, takeaways |
| 7.9 | `w-bc-pd` | 3 · 33 s | 6 · 0:58 | "Buy in discount" chapter (entry, stop under the pullback low, 2R) |
| 7.10 | `w-bc-ad` | 4 · 44 s | 6 · 1:03 | New renderer, takeaways |
| 7.11 | `w-st-c2` | 9 · 80 s | 16 · 2:50 | Rebuilt (below) |
| 8.3 | `w-bc-sess` | 3 · 43 s | 6 · 1:14 | "Sessions in Sydney time" chapter |
| 8.8 | `w-st-topdown` | 9 · 88 s | 11 · 1:55 | Title and takeaways |
| 8.9 | `w-st-nq` | 9 · 90 s | 11 · 1:52 | Title and takeaways |
| 9.1 | `w-rsi` | 4 · 39 s | 7 · 1:10 | "Using RSI with structure" chapter |
| 9.3 | `w-macd` | 4 · 35 s | 7 · 1:03 | "How MACD is built" chapter |
| 9.6 | `w-news` | 4 · 43 s | 7 · 1:12 | "Before a high-impact release" checklist chapter |
| 10.2 | `w-psych` | 4 · 36 s | 7 · 1:07 | "Rules that protect you" chapter |

## Candle 2 closure (7.11), rebuilt

16 chapters, 2:50, Studio style. One candle 1 (high 108.40, low 100.00) on every chart so both outcomes are easy to compare. Candles 1 to 4 carry their number inside the body (a round badge when the body is small); candles 2, 3 and 4 form tick by tick with a live price tag and are complete before they are discussed.

1. Title · 2. Candle 1 range (C1 high/low dashed and labelled, range brace) · 3. Candle 2 forms tick by tick ("wait for the close") · 4. Case A: closed outside (close marker, check badge), candles 3 and 4 continue · 5. Case B: same candle 1, wick through to 98.60, close inside at 101.20 · 6. Daily chart: where the 98.60 level (and the 111.60 level) comes from · 7. The wick taps the higher timeframe level · 8. Candle 3 closes above the C2 high (101.60) · 9. Candle 4 continues · 10. 0.5 of C3 (102.80, pullback zone shaded) and 0.5 of C2 (100.10) · 11. Entry 102.80, stop 98.40 (1R = 4.40), T1 C1 high 108.40 (+1.3R), T2 daily level 111.60 (+2R) · 12. Invalidation: C3 closes below the C2 low · 13. Bearish mirror (every price = 211 − bullish price) · 14. Bullish and bearish side by side · 15. Common mistakes · 16. Key takeaways. New 4-question quiz.

## Full screen

Native full screen and the iPhone fallback (`.pfull`) both get `.v7fs`: only the picture and captions, black letterbox (16:9, Studio lessons 4:5 in portrait), no buttons at all, everything else on the page hidden (`visibility:hidden` on the page, top z-index on the player). Studio lessons move their captions out of the picture into the same caption band.
- Keyboard: Space/K play-pause, ←/→ or J/L previous/next chapter, ↑/↓ narration volume, M mute, C captions, F or Esc exit, 0/Home restart, > / < speed. Each action shows a short centred flash. The cursor hides after 2 s idle.
- Touch: tap = play/pause (centred icon fades), double-tap the left/right third = previous/next chapter, swipe down or long-press = exit.
- A one-time 3 s hint ("Tap to pause · Double-tap sides to skip · Swipe down to exit" / "Space pause · ← → skip · Esc exit").
- Tested by `v7fs.py` (phone 844x390 fallback, desktop native): no visible buttons, no foreign element on top, tap, double-tap, keys, swipe/Esc exit.

## Endings

The end card appears only 0.8 s after the last chapter's full duration (`v6v.js` logic). Captions already reach the last word by 90% of each chapter (karaoke and caption chunks use 0.9 of the chapter).

## Mini player ("gets stuck")

- iOS freezes timers while you scroll; the player clock used to treat any gap over 2 s as 0.1 s, so after a scroll into the mini player the picture fell behind the narration and looked frozen. A visible page now keeps real time (up to 8 s per gap); a hidden page still clamps (`v6v.js` tick).
- The mini player used to vanish whenever playback paused and had no controls (a tap did nothing). `pipSetup` is replaced in `v7v.js`: it stays while the lesson is started, has a play/pause button and a progress line, a tap on the picture toggles play, close pauses, back to video scrolls up.
- New `vvreal.py mini` section: 60 s in the mini player at iPhone size (6x CPU throttle) and desktop, with a resize half way: clock and chapters advance, frames keep painting, play/pause, tap, back to video and close.

## Known limits

- Illustrated lessons keep their original drawings (only labels clamped and chapters added); their fixed font sizes are small on phones.
- `w-psych` chapter 4 draws its own rules box over the curve (original design).
- `w-forex` sessions clock chapter: session names overlap on phones (original drawing).
- `w-leverage` last chapter: "ACCOUNT WIPED OUT" sits under "Position size" on phones (original drawing).

## Next pass

- Redraw the illustrated lessons (`w-forex`, `w-buyers`, `w-bullbear`, `w-leverage`, `w-margin`, `w-riskmath`, `w-rsi`, `w-macd`, `w-news`, `w-psych`) in the Studio style with phone-sized type.
- `w-bc-eq`, `w-bc-tl`, `w-bc-bos`, `w-bc-pd`, `w-bc-ad`, `w-bc-sess`: still the shortest classic lessons; add numbered candles and worked trades like `w-bc-cm`.
- Axis tick labels hide behind price tags (covered with white, but the tick could be skipped).
