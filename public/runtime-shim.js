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
      if (navigator.sendBeacon && navigator.sendBeacon("/api/report", new Blob([body], { type: "application/json" }))) return;
      fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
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
  TDL.api = function (path, opts) {
    opts = opts || {};
    return fetch(path, Object.assign({}, opts, { headers: TDL.headers(opts.headers) })).then((res) => {
      // the site's own endpoints failing (5xx) is worth knowing about; upstream limits and sign-in are not
      if (res.status >= 500 && !/^\/api\/(report|ai)\b/.test(path)) TDL.report("api", res.status + " from " + String(path).split("?")[0]);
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
      if (res.status === 401 && j && j.error && j.error.code === "not_signed") { LS.del("tdl_sync"); }
      throw E((j && j.error && j.error.code) || "unavailable", (j && j.error && j.error.message) || "Sync failed (" + res.status + ")");
    }
    return j;
  }
  async function syncNow() {
    if (!TDL.syncInfo() || syncBusy) return;
    syncBusy = true; setSyncState("syncing");
    try {
      await ready;
      const paths = [...dirty];
      const docs = {};
      paths.forEach((p) => { const r = mem.get(p); if (r) docs[p] = r; });
      const res = paths.length ? await syncCall("POST", { action: "push", docs }) : await syncCall("GET");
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
    async signIn(passphrase) {
      const res = await TDL.api("/api/sync", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "login", passphrase }) });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j || !j.token) throw E((j && j.error && j.error.code) || "unavailable", (j && j.error && j.error.message) || "Couldn't sign in to sync (" + res.status + ")");
      await ready;
      const from = anonId();
      LS.set("tdl_sync", JSON.stringify({ token: j.token, account: j.account, exp: j.exp }));
      // Pull the space first, then copy this device's progress across and push it.
      try { const r = await syncCall("GET"); applyRemote(r.docs); } catch (e) {}
      moveUserDocs(from, j.account);
      mem.forEach((r, p) => { if (!p.startsWith("data/users/") || p.startsWith("data/users/" + j.account + "/")) dirty.add(p); });
      saveDirty();
      await syncNow();
      return { created: j.created, count: j.count };
    },
    async signOut() {
      const s = TDL.syncInfo();
      await ready;
      if (s) { await syncNow().catch(() => {}); moveUserDocs(s.account, anonId()); }
      LS.del("tdl_sync");
      dirty.clear(); saveDirty();
      setSyncState("off");
    },
    async wipe() { await syncCall("POST", { action: "wipe" }); },
  };
  if (TDL.syncInfo()) {
    ready.then(() => syncNow());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncNow(); else if (dirty.size) syncNow(); });
    window.addEventListener("online", () => syncNow());
    setInterval(() => { if (document.visibilityState === "visible") syncNow(); }, 90000);
  }

  /* ------------------------------------------------------------------ user */
  const USER = Object.freeze({
    id: async () => TDL.userId(),
    isOwner: async () => true,
    canEdit: async () => true,
    can: async () => true,
    me: async () => ({ id: TDL.userId(), name: "You", avatarUrl: "", color: "#C6A66A", email: null, isOwner: true, canEdit: true }),
    profiles: async (ids) => {
      const out = {};
      (Array.isArray(ids) ? ids : [ids]).forEach((id) => (out[id] = { id, name: id === TDL.userId() ? "You" : "Someone", avatarUrl: "", color: "#C6A66A", email: null, isMe: id === TDL.userId(), guest: false }));
      return out;
    },
    name: async () => "You",
    avatarUrl: async () => null,
    search: async () => [],
    email: async () => null,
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
