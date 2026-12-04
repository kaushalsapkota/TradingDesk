---
name: desk-design
description: Design system for Kaushal's Trading Desk. Use before changing any page, component, lesson animation or the sign-in and subscription screens, so new work matches the Desk.
---

# Trading Desk design system

The Desk should read as a calm, premium trading terminal for learners: closer to a well-made brokerage app than a crypto dashboard. Information comes first, and decoration only where it carries meaning.

## Tokens (defined on `:root` in `source/orig.html`, glass layer in `v6g.css`)

- Background `--bg` (#F6F3EC light, #080A0D dark). Panels `--panel` and `--raised`. Hairlines `--line` and `--line2`.
- Text `--ink`, `--muted`, `--faint`.
- One accent: gold `--gold` (#9C7B3C light, #C6A66A dark), with `--gold-soft` for tints. Price colours: `--up` and `--down`, with `--up-soft` and `--down-soft`.
- Glass: `--g-card`, `--g-card2`, `--g-chip`, `--g-top`, `--g-blur`, `--g-shadow`, `--g-shadow-s`. Always use these rather than new rgba values.
- Type: Manrope for display and headings, Inter for body, IBM Plex Mono for prices and figures.
- Radii: cards 16 to 20 px, chips 999 px, inputs 12 px.

## Charts and lesson videos

- Video charts are white (`V7P` palette in `v7v.js`: ink #1D232B, up #1E9E78, down #E0515F, gold #B8862F). Never dark chart backgrounds in lessons.
- Scale every canvas size by `U = Math.min(w/640, h/360)` with minimum font sizes, and lay out differently below 520 px wide (stack, don't shrink). Check phone frames with a screenshot.
- A caption strip sits under the chart, and narration follows the captions exactly.

## Motion

- Motion answers what someone does: the sidebar highlight glides, buttons press, and a lesson chapter animates its own drawing. One entrance per page (the heading).
- No looping decoration, and no fade-up on every card. Respect `prefers-reduced-motion`.

## Copy

- Plain English for beginners, sentence case, active verbs ("Run the team", "Subscribe", "Tap for sound").
- No emoji, and no ALL-CAPS labels except the existing eyebrow style. Money is always `US$`, and time is Sydney time.
- Errors say what happened and what to do next.

## Layout

- Phone (390 px) and laptop (1440 px) both first class. Touch targets at least 36 px. No horizontal page scroll (`source/check.py` verifies this).
- Use `head(eyebrow, title, lede)` for page headings and `.card` for sections.
