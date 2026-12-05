/*
 * Trading Desk runtime shim.
 *
 * The Desk was first built as a claude.ai artifact, where `window.claude.use(name)`
 * hands the page its capabilities (db, user, mcp, sample, downloads, permissions).
 * This file provides the same API on a normal website so the page code runs unchanged:
 *
 *   db           IndexedDB (fallback localStorage) document store, Firestore-style API,
 *                with optional cloud sync through /api/sync once the user picks a sync passphrase.
 *   user         a stable anonymous id per browser, or the sync account id when signed in.
 *   mcp          the two Zapier call shapes the page uses, translated to /api/fetch and /api/rss.
 *   sample       the AI coach, through /api/ai (Anthropic API on the server), with the tool-use loop here.
 *   downloads    a normal browser download.
 *   permissions  always granted.
 *
 * No build step, no dependencies. Exposes window.TDL for the unlock gate and the sync dialog.
 */
(function () {
  "use strict";
  window.TD_STANDALONE = true; // tells the Desk it may auto-refresh quickly (the server caches upstream calls)

  /* ------------------------------------------------------------------ helpers */
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const getJ = (k) => { try { return JSON.parse(LS.get(k) || "null"); } catch (e) { return null; } };
  const rand = (n = 16) => {
    const a = new Uint8Array(n);
    (crypto && crypto.getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256)));
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  };
  const clone = (v) => (v === undefined ? undefined : typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v)));
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const deepMerge = (a, b) => {
    const out = { ...(a || {}) };
    for (const [k, v] of Object.entries(b || {})) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v) : clone(v);
    return out;
  };
  const E = (code, message, extra) => Object.assign({ code, message: message || code }, extra || {});
  const later = (fn) => setTimeout(fn, 0);

  /* ------------------------------------------------------------------ session + config */
  const TDL = (window.TDL = window.TDL || {});
  TDL.version = "1.0.0";
  TDL.licToken = function () {
    const t = getJ("tdl_lic");
    return t && t.token && t.exp * 1000 > Date.now() ? t.token : null;
  };
  TDL.syncInfo = function () {
    const s = getJ("tdl_sync");
    return s && s.token && s.account && s.exp * 1000 > Date.now() ? s : null;
  };
  TDL.headers = function (extra) {
    const h = Object.assign({}, extra || {});
    const t = TDL.licToken();
    if (t) h.authorization = "Bearer " + t;
    return h;
  };
  /* problems on the live site go to /api/report, which forwards the serious ones to the owner's Telegram.
     At most 4 reports per page load, and each distinct message once. */
  const sentReports = new Set();
  TDL.report = function (kind, message) {
    try {
      const m = String(message || "").slice(0, 300), k = kind + "|" + m;
      if (!m || sentReports.has(k) || sentReports.size >= 4 || location.protocol === "file:") return;
      sentReports.add(k);
      const body = JSON.stringify({ kind, message: m, page: location.href });
      const send = () => {
        if (navigator.sendBeacon && navigator.sendBeacon("/api/report", new Blob([body], { type: "application/json" }))) return;
        fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
      };
      // a static copy (GitHub Pages) has no API to report to
      Promise.resolve(TDL.getConfig ? TDL.getConfig() : null).then((c) => { if (!c || !c.staticSite) send(); }, send);
    } catch (e) {}
  };
  window.addEventListener("error", (e) => {
    if (!e || !e.message || /ResizeObserver loop|Script error\.?$/i.test(e.message)) return;
    TDL.report("script", e.message + (e.filename ? " at " + String(e.filename).split("/").pop() + ":" + e.lineno : ""));
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e && e.reason;
    if (!r || r.name === "AbortError" || (r.code && /cancelled|not_granted|rate_limited/.test(r.code))) return;
    TDL.report("script", "Unhandled: " + (r.message || r.code || String(r)).slice(0, 200));
  });
  /* A static copy (GitHub Pages) has no /api: market data comes from the snapshot the Pages build saves
     in data/ (tools/snapshot.mjs, every 30 minutes), keyed exactly as the snapshot keyed it. */
  // SHA-256 (hex, first 24): the browser's own when it has one (https), else a small JS version
  function sha256js(bytes) {
    const K = [], H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (let n = 2, c = 0; c < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) K[c++] = (Math.pow(n, 1 / 3) % 1) * 4294967296 | 0; }
    const l = bytes.length, words = new Array(((l + 9 + 63) >> 6) << 4).fill(0);
    for (let i = 0; i < l; i++) words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    words[l >> 2] |= 0x80 << (24 - (l % 4) * 8); words[words.length - 1] = l * 8;
    const w = new Array(64), r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < words.length; i += 16) {
      let [a, b, c, d, e, f, g, h] = H;
      for (let j = 0; j < 64; j++) {
        w[j] = j < 16 ? words[i + j] : (r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10)) + w[j - 7] + (r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3)) + w[j - 16] | 0;
        const t1 = h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
        h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, k) => { H[k] = H[k] + v | 0; });
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
  }
  const sha = async (t) => {
    const bytes = new TextEncoder().encode(t);
    if (window.crypto && crypto.subtle) { try { const b = await crypto.subtle.digest("SHA-256", bytes); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 24); } catch (e) {} }
    return sha256js(bytes).slice(0, 24);
  };
  TDL.snapshot = null; // {at, count} once data/index.json has loaded
  const snapIndex = () => {
    if (TDL._snapP) return TDL._snapP;
    const p = (TDL._snapP = fetch("data/index.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => {
      if (!j) { if (TDL._snapP === p) TDL._snapP = null; return null; }
      TDL.snapshot = j; if (j.at) window.TD_SNAP_AT = Math.floor(Date.parse(j.at) / 1000); return j;
    }));
    return p;
  };
  const jsonRes = (status, obj, extra) => new Response(typeof obj === "string" ? obj : JSON.stringify(obj), { status, headers: Object.assign({ "content-type": "application/json" }, extra || {}) });
  /* Live prices on a static copy: the snapshot is refreshed every 30 minutes, so each time the Desk
     refreshes, ask CNBC's public quote feed straight from the browser and lay the latest price over the
     snapshot's series. If the browser isn't allowed to (CORS), the snapshot is used as before. */
  const CN_FUT = { "NQ=F": "@ND.1", "MNQ=F": "@ND.1", "ES=F": "@SP.1", "MES=F": "@SP.1", "YM=F": "@DJ.1", "RTY=F": "@TFS.1", "GC=F": "@GC.1", "MGC=F": "@GC.1", "SI=F": "@SI.1", "CL=F": "@CL.1", "MCL=F": "@CL.1", "NG=F": "@NG.1" };
  const CN_SPECIAL = { "^GSPC": ".SPX", "^TNX": "US10Y", "DX-Y.NYB": ".DXY" };
  const cnSym = (y) => { y = String(y || "").toUpperCase(); if (CN_FUT[y]) return CN_FUT[y]; if (CN_SPECIAL[y]) return CN_SPECIAL[y]; if (/^\^[A-Z0-9]+$/.test(y)) return "." + y.slice(1);
    let m = y.match(/^([A-Z]{3})USD=X$/); if (m) return m[1] + "="; m = y.match(/^USD([A-Z]{3})=X$/); if (m) return m[1] + "="; m = y.match(/^([A-Z]{2,5})-USD$/); if (m) return m[1] + ".CB="; return /^[A-Z.]{1,6}$/.test(y) ? y : null; };
  const cnNum = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(/[,%$]/g, "")); return Number.isFinite(n) ? n : null; };
  let cnBlocked = false;
  async function cnQuotes(syms, signal) {
    if (cnBlocked || !syms.length) return null;
    try {
      const r = await fetch("https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=" + encodeURIComponent(syms.join("|")) + "&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1", { signal, cache: "no-store" });
      if (!r.ok) return null;
      const j = await r.json(), out = {};
      [].concat((j && j.FormattedQuoteResult && j.FormattedQuoteResult.FormattedQuote) || []).forEach((q) => { if (q && q.code === 0 && cnNum(q.last) != null) out[q.symbol] = { last: cnNum(q.last), prev: cnNum(q.previous_day_closing), t: Math.floor((Date.parse(q.last_time) || Date.now()) / 1000) }; });
      return out;
    } catch (e) { if (e && e.name === "AbortError") throw e; cnBlocked = true; return null; } // CORS or network: stay on the snapshot
  }
  async function liveOverlay(target, baseText, signal) {
    let u; try { u = new URL(target); } catch (e) { return null; }
    if (!/finance\.yahoo\.com$/.test(u.hostname)) return null;
    let base = null; try { base = baseText ? JSON.parse(baseText) : null; } catch (e) {}
    if (/\/spark$/.test(u.pathname)) {
      const ys = (u.searchParams.get("symbols") || "").split(",").filter(Boolean), map = {};
      ys.forEach((y) => { const c = cnSym(y); if (c) map[y] = c; });
      const q = await cnQuotes([...new Set(Object.values(map))].slice(0, 40), signal); if (!q || !Object.keys(q).length) return null;
      const res = (base && base.results && base.results[0]) || {};
      ys.forEach((y) => {
        const x = q[map[y]]; if (!x) return;
        const r = res[y] || (res[y] = { symbol: y, timestamp: [x.t - 86400], close: [x.prev != null ? x.prev : x.last], chartPreviousClose: x.prev, previousClose: x.prev, dataGranularity: 300 });
        const ts = r.timestamp || (r.timestamp = []), cl = r.close || (r.close = []);
        if (ts.length && x.t <= ts[ts.length - 1]) cl[cl.length - 1] = x.last; else { ts.push(x.t); cl.push(x.last); }
        r.regularMarketPrice = x.last; if (x.prev != null) { r.previousClose = x.prev; if (r.chartPreviousClose == null) r.chartPreviousClose = x.prev; }
        r.dataSource = "CNBC";
      });
      return JSON.stringify({ results: [res] });
    }
    const m = u.pathname.match(/\/chart\/([^/]+)$/);
    if (m && base && base.results && base.results[0] && base.results[0].chart) {
      const y = decodeURIComponent(m[1]), c = cnSym(y), q = c && (await cnQuotes([c], signal)), x = q && q[c]; if (!x) return null;
      const r0 = base.results[0].chart.result && base.results[0].chart.result[0]; if (!r0) return null;
      r0.meta = Object.assign({}, r0.meta, { regularMarketPrice: x.last, regularMarketTime: x.t, dataSource: "CNBC" });
      const qd = r0.indicators && r0.indicators.quote && r0.indicators.quote[0];
      const ts = r0.timestamp || [], li = ts.length - 1, qt = x.t > 1e12 ? x.t / 1000 : x.t;
      // the candle length comes from the interval asked for, not the gap between candles (gaps span closed hours)
      const IV = { "1m": 60, "2m": 120, "5m": 300, "15m": 900, "30m": 1800, "60m": 3600, "1h": 3600, "90m": 5400, "1d": 86400 };
      const span = IV[u.searchParams.get("interval") || "1d"], mine = !!span && li >= 0 && qt && qt >= ts[li] && qt < ts[li] + span;
      if (mine && qd && qd.close && qd.close.length) { const i = qd.close.length - 1; qd.close[i] = x.last; if (qd.high) qd.high[i] = Math.max(qd.high[i] ?? x.last, x.last); if (qd.low) qd.low[i] = Math.min(qd.low[i] ?? x.last, x.last); }
      return JSON.stringify(base);
    }
    return null;
  }
  async function staticApi(path, opts) {
    const u = new URL(path, location.href), name = u.pathname.replace(/^.*\/api\//, "");
    let key = null, direct = null;
    if (name === "fetch") { const target = u.searchParams.get("url") || ""; key = await sha("fetch " + target); direct = target; }
    else if (name === "rss") { let urls = []; try { urls = JSON.parse(opts.body || "{}").urls || []; } catch (e) {} key = await sha("rss " + urls.join("\n")); }
    else if (name === "config") return jsonRes(200, TDL.config || {});
    else return jsonRes(503, { error: { code: "server_unavailable", message: "This copy of the Desk has no server for that." } });
    const idx = await snapIndex();
    let snapText = null;
    if (idx && idx.items && idx.items[key]) {
      const r = await fetch("data/" + key + ".json", { cache: "no-cache" }).catch(() => null);
      if (r && r.ok) snapText = await r.text();
    }
    if (direct) {
      const live = await liveOverlay(direct, snapText, opts.signal).catch((e) => { if (e && e.name === "AbortError") throw e; return null; });
      if (live) { markSource("CNBC", true); return jsonRes(200, live, { "x-cache": "live" }); }
    }
    if (snapText) { if (snapText.includes('"dataSource":"CNBC"')) markSource("CNBC"); return jsonRes(200, snapText, { "x-cache": "snapshot", "x-snapshot-at": idx.at }); }
    // not in the snapshot: sources that allow browsers to read them directly still work
    if (direct) {
      try { const r = await fetch(direct, { signal: opts.signal }); if (r.ok) return jsonRes(200, { results: [await r.json()] }); } catch (e) { if (e && e.name === "AbortError") throw e; }
    }
    return jsonRes(503, { error: { code: "upstream_error", message: "This data isn't in the latest market snapshot. It refreshes every 30 minutes.", retryable: true, retryAfterMs: 60000 } });
  }
  /* when Yahoo Finance isn't answering, prices come from CNBC: say so, since the Desk's labels name Yahoo */
  /* Where the numbers came from stays in the data itself (each answer carries dataSource). Nothing floats
     over the page: when prices come from CNBC instead of Yahoo Finance, the Desk's own source labels say
     CNBC, so every number still names its real source. */
  function markSource(name, live) {
    if (live) { TDL.pxLive = true; window.TD_SNAP_AT = 0; } // live prices: "updated … ago" counts from now again
    if (window.TD_PX_SRC === name) return; window.TD_PX_SRC = name;
    const fix = (root) => {
      if (!root) return;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/Yahoo Finance/.test(n.nodeValue) ? 1 : 3) });
      const list = []; while (w.nextNode()) list.push(w.currentNode);
      list.forEach((n) => { n.nodeValue = n.nodeValue.replace(/Yahoo Finance/g, name); });
    };
    const start = () => { const app = document.getElementById("app") || document.body; fix(app);
      let q = 0; new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; fix(app); }); }).observe(app, { childList: true, subtree: true, characterData: true }); };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start, { once: true });
  }
  TDL.api = function (path, opts) {
    opts = opts || {};
    if (TDL.config && TDL.config.staticSite && /\/api\//.test(String(path))) return staticApi(String(path), opts);
    // the signed-in account goes with the site's own API calls (the server checks it for the AI coach)
    const withSession = TDL.clerk && TDL.clerk.session && typeof TDL.clerk.session.getToken === "function"
      ? TDL.clerk.session.getToken().then((t) => (t ? Object.assign({}, opts.headers || {}, { "x-clerk-token": t }) : opts.headers), () => opts.headers)
      : Promise.resolve(opts.headers);
    return withSession.then((h) => fetch(path, Object.assign({}, opts, { headers: TDL.headers(h) }))).then((res) => {
      // the site's own endpoints failing (5xx) is worth knowing about; upstream limits and sign-in are not
      if (res.status >= 500 && !/^\/api\/(report|ai)\b/.test(path)) TDL.report("api", res.status + " from " + String(path).split("?")[0]);
      if (res.headers.get("x-source") === "cnbc") markSource("CNBC");
      return res;
    });
  };
  TDL.config = getJ("tdl_config");
  TDL.getConfig = function (fresh) {
    if (!TDL._configP || fresh) {
      const getJ = (u) => fetch(u, { cache: "no-store" }).then((r) => (r.ok && /json/.test(r.headers.get("content-type") || "") ? r.json() : null)).catch(() => null);
      // a site with the API (Vercel) answers /api/config; a static copy (GitHub Pages) ships config.json
      TDL._configP = getJ("/api/config").then((c) => c || getJ("config.json").then((s) => (s ? { ...s, staticSite: true } : null)))
        .then((c) => {
          if (c) { TDL.config = c; LS.set("tdl_config", JSON.stringify(c)); }
          return TDL.config || null;
        });
    }
    return TDL._configP;
  };
  TDL.getConfig();

  function anonId() {
    let id = LS.get("tdl_uid");
    if (!id || !/^[A-Za-z0-9_-]{6,80}$/.test(id)) { id = "local-" + rand(10); LS.set("tdl_uid", id); }
    return id;
  }
  TDL.userId = function () { const s = TDL.syncInfo(); return s ? s.account : anonId(); };

  /* ------------------------------------------------------------------ db: local store */
  // Each record: {d: data, u: updated-at ms, del?: true}
  const mem = new Map();
  const docListeners = new Map(); // path -> Set(listener)
  const queryListeners = new Set();
  const bc = typeof BroadcastChannel === "function" ? new BroadcastChannel("tdl-db") : null;
  let idb = null;

  function idbOpen() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("no idb"));
      const r = indexedDB.open("tdl-db", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("docs");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error("blocked"));
    });
  }
  function idbAll(db) {
    return new Promise((res, rej) => {
      const tx = db.transaction("docs", "readonly"), st = tx.objectStore("docs");
      const out = new Map();
      const cur = st.openCursor();
      cur.onsuccess = () => { const c = cur.result; if (c) { out.set(c.key, c.value); c.continue(); } else res(out); };
      cur.onerror = () => rej(cur.error);
    });
  }
  const ready = (async () => {
    try {
      idb = await Promise.race([idbOpen(), new Promise((_, rej) => setTimeout(() => rej(new Error("idb timeout")), 3000))]);
      const all = await idbAll(idb);
      all.forEach((v, k) => mem.set(k, v));
      // if an earlier save fell back to local storage (the store aborted), those copies can be newer:
      // keep whichever record changed last and write the newer ones back to the store
      const fb = getJ("tdl_db");
      if (fb && typeof fb === "object") Object.entries(fb).forEach(([k, v]) => {
        const cur = mem.get(k);
        if (v && typeof v === "object" && (!cur || (v.u || 0) > (cur.u || 0))) { mem.set(k, v); persist(k); }
      });
    } catch (e) {
      idb = null;
      const all = getJ("tdl_db") || {};
      Object.entries(all).forEach(([k, v]) => mem.set(k, v));
    }
  })();

  let flushT = null;
  const pendingPersist = new Set();
  function persist(path) {
    pendingPersist.add(path);
    if (flushT) return;
    flushT = setTimeout(() => {
      flushT = null;
      const paths = [...pendingPersist];
      pendingPersist.clear();
      if (idb) {
        try {
          const tx = idb.transaction("docs", "readwrite"), st = tx.objectStore("docs");
          paths.forEach((p) => { const r = mem.get(p); if (r) st.put(r, p); else st.delete(p); });
          // a transaction can still abort after this returns (quota, browser shutting the store): keep the writes
          tx.onabort = tx.onerror = () => { if (!idb) return; console.warn("Trading Desk: saving on this device failed; using local storage instead"); idb = null; paths.forEach((p) => persist(p)); };
          return;
        } catch (e) { idb = null; }
      }
      const obj = {};
      mem.forEach((v, k) => (obj[k] = v));
      LS.set("tdl_db", JSON.stringify(obj));
    }, 40);
  }

  function normPath(p) {
    if (typeof p !== "string") throw E("invalid_argument", "path must be a string");
    const s = p.replace(/^\/+|\/+$/g, "");
    if (!s || s.split("/").some((x) => !x)) throw E("invalid_argument", "bad path: " + p);
    return s;
  }
  const parentOf = (p) => p.split("/").slice(0, -1).join("/");
  const lastSeg = (p) => p.split("/").pop();
  const live = (p) => { const r = mem.get(p); return r && !r.del ? r : null; };

  function docSnap(path) {
    const r = live(path);
    const body = r ? r.d : undefined;
    return Object.freeze({
      id: lastSeg(path),
      exists: !!r,
      data: () => (r ? clone(body) : undefined),
      metadata: Object.freeze({ fromCache: false, hasPendingWrites: false }),
      _sig: r ? JSON.stringify(body) : "none",
    });
  }

  function emit(path) {
    const ls = docListeners.get(path);
    if (ls) ls.forEach((l) => l.fire());
    queryListeners.forEach((q) => { if (q.colPath === parentOf(path)) q.fire(); });
  }

  // writeLocal: change one document, persist, notify this tab and other tabs, queue cloud sync.
  function writeLocal(path, rec, opts) {
    opts = opts || {};
    mem.set(path, rec);
    persist(path);
    if (!opts.fromRemote && !opts.fromTab) { markDirty(path); if (bc) try { bc.postMessage({ path, rec }); } catch (e) {} }
    later(() => emit(path));
  }
  if (bc) bc.onmessage = (ev) => { const m = ev.data || {}; if (m.path && m.rec) { mem.set(m.path, m.rec); later(() => emit(m.path)); } if (m.reload) location.reload(); };

  function docRef(rawPath) {
    const path = normPath(rawPath);
    if (path.split("/").length % 2 !== 0) throw E("invalid_argument", "document paths need an even number of segments: " + path);
    const ref = {
      id: lastSeg(path),
      path,
      async get() { await ready; return docSnap(path); },
      async set(data) {
        if (!isObj(data)) throw E("invalid_argument", "set() needs an object");
        await ready;
        writeLocal(path, { d: clone(data), u: Date.now() });
      },
      async update(data) {
        if (!isObj(data)) throw E("invalid_argument", "update() needs an object");
        await ready;
        const r = live(path);
        if (!r) throw E("invalid_argument", "update() on a document that doesn't exist: " + path);
        writeLocal(path, { d: deepMerge(r.d, data), u: Date.now() });
      },
      async delete() { await ready; if (mem.has(path)) writeLocal(path, { u: Date.now(), del: true }); },
      async acquire(o) {
        await ready;
        const exp = new Date(Date.now() + Math.min(Math.max((o && o.ttlMs) || 30000, 1000), 600000)).toISOString();
        const r = live(path);
        writeLocal(path, { d: deepMerge(r ? r.d : {}, (o && o.data) || {}), u: Date.now() });
        return { acquired: true, version: Date.now(), expiresAt: exp, holder: o && o.holder };
      },
      onSnapshot(next, error) {
        let last = null, off = false;
        const l = {
          fire() {
            if (off) return;
            const s = docSnap(path);
            if (last === s._sig) return;
            last = s._sig;
            try { next(s); } catch (e) { console.error(e); }
          },
        };
        if (!docListeners.has(path)) docListeners.set(path, new Set());
        docListeners.get(path).add(l);
        ready.then(() => l.fire(), (e) => error && error(E("unavailable", String(e))));
        return () => { off = true; const s = docListeners.get(path); if (s) s.delete(l); };
      },
      collection(sub) { return collectionRef(path + "/" + normPath(sub)); },
    };
    return Object.freeze(ref);
  }

  function getField(obj, field) {
    return String(field).split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }
  const OPS = {
    "==": (a, b) => JSON.stringify(a) === JSON.stringify(b),
    "!=": (a, b) => JSON.stringify(a) !== JSON.stringify(b),
    "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b,
    "array-contains": (a, b) => Array.isArray(a) && a.some((x) => JSON.stringify(x) === JSON.stringify(b)),
    "array-contains-any": (a, b) => Array.isArray(a) && Array.isArray(b) && a.some((x) => b.some((y) => JSON.stringify(x) === JSON.stringify(y))),
    in: (a, b) => Array.isArray(b) && b.some((y) => JSON.stringify(a) === JSON.stringify(y)),
    "not-in": (a, b) => Array.isArray(b) && !b.some((y) => JSON.stringify(a) === JSON.stringify(y)),
  };

  function makeQuery(colPath, spec) {
    const run = () => {
      let rows = [];
      mem.forEach((r, p) => { if (!r.del && parentOf(p) === colPath) rows.push(p); });
      for (const [f, op, v] of spec.where) { const fn = OPS[op]; if (!fn) throw E("invalid_argument", "unsupported operator " + op); rows = rows.filter((p) => fn(getField(mem.get(p).d, f), v)); }
      if (spec.order.length) {
        rows.sort((x, y) => {
          for (const [f, dir] of spec.order) {
            const a = getField(mem.get(x).d, f), b = getField(mem.get(y).d, f);
            if (a === b) continue;
            const c = a === undefined ? -1 : b === undefined ? 1 : a < b ? -1 : 1;
            return dir === "desc" ? -c : c;
          }
          return x < y ? -1 : 1;
        });
      } else rows.sort();
      if (spec.lim != null) rows = rows.slice(0, spec.lim);
      return rows;
    };
    const snapOf = (rows, changes) => {
      const docs = rows.map(docSnap);
      return Object.freeze({ docs, size: docs.length, empty: !docs.length, docChanges: () => changes || docs.map((d, i) => ({ type: "added", doc: d, oldIndex: -1, newIndex: i })), metadata: { fromCache: false, hasPendingWrites: false } });
    };
    const q = {
      where(f, op, v) { return makeQuery(colPath, { ...spec, where: [...spec.where, [f, op, v]] }); },
      orderBy(f, dir) { return makeQuery(colPath, { ...spec, order: [...spec.order, [f, dir === "desc" ? "desc" : "asc"]] }); },
      limit(n) { return makeQuery(colPath, { ...spec, lim: Math.max(0, n | 0) }); },
      async get() { await ready; return snapOf(run()); },
      onSnapshot(next, error) {
        let prev = null, prevSig = null, off = false;
        const l = {
          colPath,
          fire() {
            if (off) return;
            let rows;
            try { rows = run(); } catch (e) { if (error) error(e); return; }
            const sig = rows.map((p) => p + "@" + mem.get(p).u).join("|");
            if (sig === prevSig) return;
            const changes = [];
            const oldIdx = new Map((prev || []).map((p, i) => [p, i]));
            rows.forEach((p, i) => {
              if (!oldIdx.has(p)) changes.push({ type: "added", doc: docSnap(p), oldIndex: -1, newIndex: i });
              else if (!prevSig.includes(p + "@" + mem.get(p).u)) changes.push({ type: "modified", doc: docSnap(p), oldIndex: oldIdx.get(p), newIndex: i });
            });
            (prev || []).forEach((p, i) => { if (!rows.includes(p)) changes.push({ type: "removed", doc: docSnap(p), oldIndex: i, newIndex: -1 }); });
            prev = rows; prevSig = sig;
            try { next(snapOf(rows, changes)); } catch (e) { console.error(e); }
          },
        };
        queryListeners.add(l);
        ready.then(() => l.fire());
        return () => { off = true; queryListeners.delete(l); };
      },
    };
    return q;
  }
  function collectionRef(rawPath) {
    const path = normPath(rawPath);
    if (path.split("/").length % 2 !== 1) throw E("invalid_argument", "collection paths need an odd number of segments: " + path);
    const q = makeQuery(path, { where: [], order: [], lim: null });
    return Object.freeze(Object.assign({}, q, {
      path,
      doc(id) { return docRef(path + "/" + (id || rand(10))); },
      async add(data) { const d = docRef(path + "/" + rand(10)); await d.set(data); return d; },
    }));
  }
  const DB = Object.freeze({ doc: docRef, collection: collectionRef });

  /* ------------------------------------------------------------------ db: optional cloud sync */
  const dirty = new Set(getJ("tdl_dirty") || []);
  const saveDirty = () => LS.set("tdl_dirty", JSON.stringify([...dirty]));
  let pushT = null, syncBusy = false;
  const syncState = { status: "off", lastAt: getJ("tdl_sync_at") || 0, error: null };
  const syncSubs = new Set();
  function setSyncState(st, error) {
    syncState.status = st; syncState.error = error || null;
    if (st === "ok") { syncState.lastAt = Date.now(); LS.set("tdl_sync_at", String(syncState.lastAt)); }
    syncSubs.forEach((f) => { try { f({ ...syncState }); } catch (e) {} });
  }
  function markDirty(path) {
    dirty.add(path); saveDirty();
    if (TDL.syncInfo()) { clearTimeout(pushT); pushT = setTimeout(syncNow, 2500); }
  }
  function applyRemote(docs) {
    let n = 0;
    for (const [p, r] of Object.entries(docs || {})) {
      const cur = mem.get(p);
      if (!r || typeof r.u !== "number") continue;
      if (!cur || r.u > cur.u) { writeLocal(p, r.del ? { u: r.u, del: true } : { d: r.d, u: r.u }, { fromRemote: true }); n++; }
    }
    return n;
  }
  async function syncCall(method, body) {
    const s = TDL.syncInfo();
    if (!s) throw E("not_signed", "Not signed in to sync");
    const res = await TDL.api("/api/sync", { method, headers: { "content-type": "application/json", "x-sync-token": s.token }, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401 && j && j.error && j.error.code === "not_signed") { const now = TDL.syncInfo(); if (now && now.token === s.token) LS.del("tdl_sync"); }
      throw E((j && j.error && j.error.code) || "unavailable", (j && j.error && j.error.message) || "Sync failed (" + res.status + ")");
    }
    return j;
  }
  async function syncNow() {
    if (!TDL.syncInfo() || syncBusy) return;
    syncBusy = true; setSyncState("syncing");
    try {
      await ready;
      const gen = syncGen, tok = (TDL.syncInfo() || {}).token;
      const paths = [...dirty];
      const docs = {};
      paths.forEach((p) => { const r = mem.get(p); if (r) docs[p] = r; });
      const res = paths.length ? await syncCall("POST", { action: "push", docs }) : await syncCall("GET");
      // an answer for a space this device has since left (sign-out, another sign-in) is dropped
      if (gen !== syncGen || (TDL.syncInfo() || {}).token !== tok) { setSyncState(TDL.syncInfo() ? "ok" : "off"); if (TDL.syncInfo()) setTimeout(syncNow, 0); return; }
      paths.forEach((p) => { const r = mem.get(p), sent = docs[p]; if (!r || !sent || r.u <= sent.u) dirty.delete(p); });
      saveDirty();
      applyRemote(res.docs);
      setSyncState("ok");
    } catch (e) {
      setSyncState("error", e && e.message);
    } finally { syncBusy = false; }
  }
  function moveUserDocs(from, to) {
    const pre = "data/users/" + from + "/";
    const now = Date.now();
    [...mem.keys()].forEach((p) => {
      if (!p.startsWith(pre)) return;
      const r = mem.get(p);
      if (r.del) return;
      const np = "data/users/" + to + "/" + p.slice(pre.length);
      const cur = mem.get(np);
      // Never overwrite what the sync space already has: the page merges this device's own copy
      // (kept in localStorage) into the synced document on its first snapshot after reload.
      if (!cur || cur.del) writeLocal(np, { d: r.d, u: Math.max(r.u, now) });
    });
  }
  TDL.sync = {
    state: () => ({ ...syncState, signedIn: !!TDL.syncInfo(), account: (TDL.syncInfo() || {}).account || null }),
    subscribe(fn) { syncSubs.add(fn); return () => syncSubs.delete(fn); },
    now: syncNow,
    signIn(passphrase) { return enterSync({ action: "login", passphrase }); },
    // a signed-in member: their account is their sync space (no passphrase)
    signInAccount(acct) { LS.del("tdl_sync_optout"); return enterSync({ action: "account", acct }); },
    signOut: null, wipe: null,
  };
  // one sign-in at a time decides the sync space: a later one, or a sign-out of the account, cancels an earlier answer
  let syncGen = 0, signingIn = 0;
  async function enterSync(reqBody) {
    const gen = ++syncGen; signingIn++;
    try {
      const res = await TDL.api("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(reqBody) });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j || !j.token) throw E((j && j.error && j.error.code) || "unavailable", (j && j.error && j.error.message) || "Couldn't sign in to sync (" + res.status + ")");
      await ready;
      if (gen !== syncGen) throw E("superseded", "Another sign-in took over.");
      if (reqBody.action === "account") { const a = getJ("tdl_acct"); if (!a || a.acct !== reqBody.acct) throw E("not_signed_in", "You were signed out."); }
      const from = TDL.syncInfo() ? TDL.syncInfo().account : anonId();
      LS.set("tdl_sync", JSON.stringify({ token: j.token, account: j.account, exp: j.exp, member: !!j.member }));
      // Pull the space first, then copy this device's progress across and push it.
      let pulled = null;
      try { pulled = await syncCall("GET"); } catch (e) {}
      if (gen !== syncGen) throw E("superseded", "Another sign-in took over.");
      if (pulled) applyRemote(pulled.docs);
      moveUserDocs(from, j.account);
      mem.forEach((r, p) => { if (!p.startsWith("data/users/") || p.startsWith("data/users/" + j.account + "/")) dirty.add(p); });
      saveDirty();
      await syncNow();
      startSyncLoop();
      return { created: j.created, count: j.count };
    } finally { signingIn--; }
  }
  Object.assign(TDL.sync, {
    async signOut() {
      const gen = ++syncGen;
      const s = TDL.syncInfo();
      await ready;
      if (s) await syncNow().catch(() => {});
      // a newer sign-in took over while the last sync ran: its session and queued work aren't ours to clear
      if (gen !== syncGen) return { superseded: true };
      if (s) { moveUserDocs(s.account, anonId()); if (s.member) LS.set("tdl_sync_optout", "1"); }
      LS.del("tdl_sync");
      dirty.clear(); saveDirty();
      setSyncState("off");
      return { superseded: false };
    },
    async wipe() { await syncCall("POST", { action: "wipe" }); },
  });
  let syncLoop = false;
  function startSyncLoop() {
    if (syncLoop) return; syncLoop = true;
    document.addEventListener("visibilitychange", () => { if (!TDL.syncInfo()) return; if (document.visibilityState === "visible") syncNow(); else if (dirty.size) syncNow(); });
    window.addEventListener("online", () => syncNow());
    setInterval(() => { if (document.visibilityState === "visible") syncNow(); }, 90000);
  }
  if (TDL.syncInfo()) { ready.then(() => syncNow()); startSyncLoop(); }
  // a signed-in member syncs through their account automatically, unless they already use a passphrase space
  TDL.sync.autoAccount = async function () {
    try {
      const a = getJ("tdl_acct");
      if (!a || !a.acct || !(a.acctExp * 1000 > Date.now()) || TDL.syncInfo() || LS.get("tdl_sync_optout")) return false;
      const c = await TDL.getConfig();
      if (!c || c.staticSite) return false;
      // look again after the wait: a passphrase sign-in may have started or finished meanwhile
      const a2 = getJ("tdl_acct");
      if (signingIn || TDL.syncInfo() || LS.get("tdl_sync_optout") || !a2 || a2.acct !== a.acct) return false;
      await TDL.sync.signInAccount(a.acct);
      return true;
    } catch (e) { return false; }
  };
  setTimeout(() => TDL.sync.autoAccount(), 1200);

  /* ------------------------------------------------------------------ user */
  // who is signed in: the Clerk account when there is one (name, email, photo), else this device
  const who = () => {
    const u = TDL.clerkUser;
    if (!u) return { name: "You", email: null, avatar: "" };
    const email = (u.primaryEmailAddress && u.primaryEmailAddress.emailAddress) || null;
    return { name: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || (email ? email.split("@")[0] : "You"), email, avatar: u.imageUrl || "" };
  };
  TDL.who = who;
  const USER = Object.freeze({
    id: async () => TDL.userId(),
    isOwner: async () => true,
    canEdit: async () => true,
    can: async () => true,
    me: async () => { const w = who(); return { id: TDL.userId(), name: w.name, avatarUrl: w.avatar, color: "#C6A66A", email: w.email, isOwner: true, canEdit: true }; },
    profiles: async (ids) => {
      const out = {};
      (Array.isArray(ids) ? ids : [ids]).forEach((id) => (out[id] = { id, name: id === TDL.userId() ? who().name : "Someone", avatarUrl: "", color: "#C6A66A", email: null, isMe: id === TDL.userId(), guest: false }));
      return out;
    },
    name: async () => who().name,
    avatarUrl: async () => who().avatar || null,
    search: async () => [],
    email: async () => who().email,
  });

  /* ------------------------------------------------------------------ mcp (Zapier shapes -> own endpoints) */
  async function errorFromResponse(res) {
    let j = null;
    try { j = await res.json(); } catch (e) {}
    const e = (j && j.error) || {};
    const code = res.status === 401 ? "not_granted" : res.status === 429 ? "rate_limited" : res.status === 404 && !e.code ? "server_unavailable" : e.code || (res.status >= 500 ? "upstream_error" : "bad_request");
    return E(code, e.message || "HTTP " + res.status, { server: "Zapier", retryable: !!e.retryable || res.status === 429 || res.status === 503 || res.status === 504, retryAfterMs: e.retryAfterMs });
  }
  function envelope(obj) {
    return { content: [{ type: "text", text: JSON.stringify(obj) }], payload: obj, structuredContent: obj };
  }
  async function callTool(server, tool, input, options) {
    options = options || {};
    if (server !== "Zapier") throw E("server_not_found", "Unknown server " + server, { server });
    input = input || {};
    const p = input.params || {};
    // Licence required but not unlocked (free preview, or behind the unlock screen): don't call the server.
    const cfg = await TDL.getConfig();
    if (cfg && cfg.requireLicense && !TDL.licToken()) throw E("not_granted", "Live data needs an active licence", { server });
    let res;
    try {
      if (tool === "execute_zapier_write_action" && input.selected_api === "WebHookCLIAPI" && input.action === "get") {
        let u;
        try { u = new URL(String(p.url)); } catch (e) { throw E("bad_request", "Invalid url", { server }); }
        Object.entries(p.data || {}).forEach(([k, v]) => u.searchParams.set(k, String(v)));
        res = await TDL.api("/api/fetch?url=" + encodeURIComponent(u.toString()), { signal: options.signal });
      } else if (tool === "execute_zapier_read_action" && input.selected_api === "RSSCLIAPI" && input.action === "multi_feed") {
        res = await TDL.api("/api/rss", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ urls: (p.urls || []).slice(0, 10) }), signal: options.signal });
      } else throw E("bad_request", "This tool isn't available in the standalone Desk", { server });
    } catch (e) {
      if (e && e.code) throw e;
      if (e && e.name === "AbortError") throw E("cancelled", "Cancelled", { server });
      if (e && e.name === "TimeoutError") throw E("upstream_error", "Timed out", { server });
      throw E("server_unavailable", "Network error", { server, retryable: true, retryAfterMs: 1500 });
    }
    if (!res.ok) throw await errorFromResponse(res);
    let obj;
    try { obj = await res.json(); } catch (e) { throw E("transform_error", "Bad response", { server }); }
    return envelope(obj);
  }
  const MCP = Object.freeze({
    callTool,
    async listTools() {
      return { servers: [{ server: "Zapier", kind: "connector", authStatus: "connected", tools: [
        { name: "execute_zapier_write_action", description: "JSON GET for allowlisted market data hosts" },
        { name: "execute_zapier_read_action", description: "RSS feeds" }] }] };
    },
    watchTool(server, tool, inp, handler) {
      let off = false;
      callTool(server, tool, inp).then((r) => !off && handler({ type: "data", result: r }), (e) => !off && handler({ type: "error", error: e }));
      return () => { off = true; };
    },
    server(name) {
      return new Proxy({}, { get: (_, tool) => (inp, o) => callTool(name, String(tool), inp, o) });
    },
  });

  /* ------------------------------------------------------------------ sample (AI coach via /api/ai) */
  async function readNdjson(res, onLine) {
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) onLine(JSON.parse(line)); }
    }
    if (buf.trim()) onLine(JSON.parse(buf.trim()));
  }
  async function sample(input, options) {
    options = options || {};
    let messages = typeof input === "string" ? [{ role: "user", content: input }] : (input || []).map((m) => ({ role: m.role, content: m.content }));
    if (!messages.length) throw E("invalid_request", "Empty prompt");
    const tools = Array.isArray(options.tools) ? options.tools : [];
    const toolDefs = tools.map((t) => ({ name: t.name, description: t.description || "", input_schema: t.inputSchema || { type: "object", properties: {} } }));
    let full = "", prefix = "", truncated = false, modelApplied;
    for (let round = 0; round < 8; round++) {
      let res;
      try {
        res = await TDL.api("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages, tools: toolDefs }), signal: options.signal });
      } catch (e) {
        if (e && e.name === "AbortError") throw E("cancelled", "Cancelled", { text: full });
        throw E("upstream_error", "Network error", { text: full });
      }
      if (!res.ok) {
        const er = await errorFromResponse(res);
        if (res.status === 404) er.code = "sampling_disabled";
        if (res.status === 401) er.code = "not_granted";
        er.text = full;
        throw er;
      }
      let turn = "", done = null, failure = null;
      try {
        await readNdjson(res, (m) => {
          if (m.t === "text") {
            turn += m.d;
            full = prefix + turn;
            if (options.onText) try { options.onText({ text: full, delta: m.d }); } catch (e) {}
          } else if (m.t === "done") done = m;
          else if (m.t === "error") failure = m;
        });
      } catch (e) {
        if (e && e.name === "AbortError") throw E("cancelled", "Cancelled", { text: full });
        throw E("upstream_error", "The answer was interrupted", { text: full });
      }
      if (failure && !done) throw E(failure.code || "upstream_error", failure.message, { text: full });
      if (!done) throw E("upstream_error", "No answer", { text: full });
      modelApplied = done.model || modelApplied;
      full = prefix + turn;
      if (done.stop_reason === "tool_use" && tools.length) {
        const calls = (done.content || []).filter((b) => b.type === "tool_use");
        messages = messages.concat([{ role: "assistant", content: done.content }]);
        const results = [];
        for (const b of calls) {
          const tool = tools.find((t) => t.name === b.name);
          try {
            if (!tool) throw new Error("Unknown tool " + b.name);
            const ctl = new AbortController();
            if (options.signal) options.signal.addEventListener("abort", () => ctl.abort(), { once: true });
            const out = await tool.execute(b.input || {}, { signal: options.signal || ctl.signal });
            results.push({ type: "tool_result", tool_use_id: b.id, content: typeof out === "string" ? out : JSON.stringify(out === undefined ? null : out) });
          } catch (e) {
            if (options.signal && options.signal.aborted) throw E("cancelled", "Cancelled", { text: full });
            results.push({ type: "tool_result", tool_use_id: b.id, is_error: true, content: String((e && (e.message || e.code)) || e) });
          }
        }
        messages.push({ role: "user", content: results });
        prefix = full ? full + "\n\n" : "";
        continue;
      }
      truncated = done.stop_reason === "max_tokens";
      break;
    }
    if (!full.trim()) throw E("empty_completion", "The coach returned an empty answer");
    return { text: full, truncated, modelTierApplied: "default", modelApplied };
  }
  sample.json = async function (input, options) {
    const r = await sample(input, options);
    const t = r.text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
    try { return JSON.parse(t); } catch (e) { throw E("invalid_json", "The answer wasn't valid JSON", { text: r.text }); }
  };
  sample.limits = async () => ({ maxPromptBytes: 380000, tools: { maxCount: 10 }, modelTiers: ["default"] });
  Object.freeze(sample);

  /* ------------------------------------------------------------------ downloads */
  const DOWNLOADS = Object.freeze({
    async save(req) {
      if (!req || !req.filename) throw E("bad_request", "filename is required");
      const data = req.data;
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/i.test(req.filename) ? "text/csv;charset=utf-8" : /\.json$/i.test(req.filename) ? "application/json" : "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = String(req.filename).replace(/[\\/:*?"<>|]/g, "_"); a.rel = "noopener"; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
      return { status: "saved" };
    },
  });

  /* ------------------------------------------------------------------ permissions */
  const PERMISSIONS = Object.freeze({
    async state(name) { return name === undefined ? { "mcp:Zapier": "granted" } : "granted"; },
    async request(names) { const o = {}; (names || []).forEach((n) => (o[n] = "granted")); return o; },
    async manage() {},
  });

  /* ------------------------------------------------------------------ claude.use */
  // Like the real runtime, capabilities arrive after the page's own scripts have run: resolve use()
  // only once the document is parsed, so snapshot callbacks never fire into half-defined code.
  const domReady = new Promise((res) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(res, 0), { once: true });
    else setTimeout(res, 0);
  });
  async function use(name) {
    await domReady;
    switch (name) {
      case "db": return DB;
      case "user": return USER;
      case "mcp": return MCP;
      case "downloads": return DOWNLOADS;
      case "permissions": return PERMISSIONS;
      case "sample": {
        const c = await TDL.getConfig();
        return c && c.ai && c.ai.enabled && !(c.requireLicense && !TDL.licToken()) ? sample : null;
      }
      default: return null;
    }
  }
  const claude = Object.freeze({ use, standalone: true });
  try { Object.defineProperty(window, "claude", { value: claude, writable: false, configurable: false }); } catch (e) { window.claude = claude; }
})();
