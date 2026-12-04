# Finalize after the main Desk is rebuilt

Once `/home/claude/desk/rebuild.sh` has produced the final `/home/claude/desk/desk.html`, run this one command:

```bash
cd /home/claude/standalone && npm run finalize
```

It runs, in order (stopping at the first failure):

1. `node build.mjs /home/claude/desk/desk.html` – copies the page to `src/desk.html`, strips the claude.ai wrapper, injects the runtime shim and unlock gate, vendors the chart library path, rewrites Claude/Zapier-only copy, writes `public/index.html` and a fresh `public/sw.js` cache version. It prints how many copy rewrites applied; misses are fine if the page's wording changed.
2. `node test/unit.mjs` – server handler checks (about 1 second).
3. `python3 test/e2e.py` – headless Chrome checks at 390px and 1440px with mocked market data and a mocked AI stream (about 2 minutes). Includes a scan for leftover "Zapier" / "Claude app" wording on the main pages; if a new page in the Desk adds such wording, add a rewrite to the `COPY` list in `build.mjs`.
4. `node tools/zip.mjs` – writes `dist/Kaushals-Trading-Desk-standalone.zip` (no node_modules, screenshots, local stores or .env).

Without the browser tests (faster): `cd /home/claude/standalone && npm run finalize-fast` (build + unit tests + zip). The build also copies `/home/claude/desk/audio/**/*.mp3` into `public/audio/`.
