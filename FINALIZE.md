# Finalize a release

From the repository root, after changing anything in `source/`:

```bash
npm run finalize
```

It runs, in order, and stops at the first failure:

1. `npm run desk`: assembles `source/desk.html` from `source/orig.html` and the feature modules.
2. `node build.mjs source/desk.html`: copies the page to `src/desk.html`, adds the runtime shim and sign-in gate, writes `public/index.html` and a fresh `public/sw.js` cache version.
3. `node test/unit.mjs` and `node test/billing.mjs`: API, accounts and billing checks with mocked Stripe (a few seconds).
4. `node tools/zip.mjs`: writes `dist/Kaushals-Trading-Desk-standalone.zip` (no node_modules, screenshots, local stores or .env).

`finalize` does not run the browser checks. Run them yourself before a release:

```bash
cd source && python3 check.py desk.html phone && python3 check.py desk.html desk
python3 ftest.py; python3 voicetest.py; python3 v7stest.py
cd .. && python3 test/e2e.py
```

Each exits with a failure status when a check fails.
