# Kaushal's Trading Desk

An educational trading course and market desk for beginners trading US futures (NQ/MNQ, ES, GC) on prop-firm accounts. Owner: Kaushal (Sydney). US$ only, Sydney time everywhere.

## Layout

- `source/`: the Desk app itself. `orig.html` is the original page and is never edited. Each feature is a module layered on top (`v5*.js`, `v6*.js`, `v7*.js`, `v8*.js` plus matching `.css`). `sh source/rebuild.sh` (or `npm run desk`) assembles them into `source/desk.html`. Later modules override earlier ones by wrapping globals (`VIEWS`, `AFTER`, `render`, `sceneFor`, `Player`, `zEnsure` …).
- `public/`: the deployable site. `node build.mjs source/desk.html` turns the Desk into `public/index.html` and adds the PWA, gate and runtime shim.
- `public/runtime-shim.js`: gives the Desk the `window.claude.use(...)` capabilities (db, user, mcp, sample, downloads) on its own website, backed by `/api/*`.
- `public/gate.js`: sign in, sign up, the Stripe subscription screens, the free preview and the account dialog. With `CLERK_PUBLISHABLE_KEY` set, sign-in uses Clerk's components (`loadClerk`, `clerkBoot`) and trades the Clerk token for the site's tokens at `/api/account {action:"clerk"}` (`netlify/lib/clerk.mjs` verifies it).
- `netlify/functions/*.mjs`: the API (`config`, `fetch`, `rss`, `ai`, `sync`, `license`, `account`, `billing`, `stripe-webhook`). `api/*.mjs` are thin Vercel wrappers around the same handlers.
- `public/audio/`: recorded narration (female voice `af_heart`, Kokoro TTS), one mp3 per lesson, plus `manifest.json` with each chapter's start time and length. Regenerate with `source/tts_gen.py` after changing captions.

## Key modules

| Module | What it does |
|---|---|
| `v6v.js` | Canvas video player: clock-driven timeline, chapters, captions. API on `.player._v6` |
| `v7x.js` | Recorded narration through Web Audio, synced to the player every 100 ms. The robotic device voice is never used |
| `v8v.js` | The video waits for the voice to download, and shows "Tap for sound" when the phone suspends audio |
| `v6d.js` | Live data transport (Zapier inside Claude, `/api/fetch` and `/api/rss` on the website) and the AI coach |
| `v7m.js` | Market Intelligence hub, ticker strip, Today carousel |
| `v8a.js` | AI research team: a lead analyst and specialist agents, ported from TradingAgents (Apache-2.0). Evidence ids like `[e3]` |
| `v6s.js` | Syllabus: 11 modules, 94 units |
| `v7s.js` | Settings, profile, PIN lock, privacy and terms |
| `v8g.js` | Finishing pass: forex lesson layout on phones, sidebar glide, page entrance |
| `v11t.js` | Trading tools: chart replay on real candles, futures sizer, prop rule tracker (from the journal), pre-market checklist and review, session and price alerts. Also removes Market Terminal from the menu and merges the two Sources pages |
| `v12s.js` | Settings like a modern app: left menu, one section per address (`#settings/account`, `billing`, `usage`, `appearance`, `notifications`, `wellbeing`, `privacy`, `devices`, `about`); the account menu and side-menu account chip; the `#plans` page with Clerk's pricing table; wellbeing reminders; Back closes any open dialog |

## Rules

- Education only: no buy or sell instructions, and no personal advice. Scenarios always have invalidation levels.
- Every live number shows its source and Sydney time. Never invent data.
- Design: the `desk-design` skill in `.claude/skills/desk-design/`. Light glass surfaces, white charts in videos, one gold accent, no emoji.
- Work on phone (390 px) and laptop (1440 px). No horizontal scroll.

## Test

```sh
npm run desk                                    # assemble source/desk.html
cd source && python3 check.py desk.html phone && python3 check.py desk.html desk   # layout on every page
python3 ftest.py; python3 agtest.py; python3 voicetest.py; python3 v7stest.py     # feature tests (Playwright)
cd .. && npm run test:unit                      # API, sync, accounts and Stripe (mocked)
npm run finalize                                # rebuild everything, test, zip
```

## Deploy

On Vercel, import the repo. The build command and output come from `vercel.json`. The environment variables are listed in `README.md`: Stripe keys, `SESSION_SECRET`, Upstash Redis and `ANTHROPIC_API_KEY`.
