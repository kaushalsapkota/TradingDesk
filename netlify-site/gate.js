/*
 * Licence gate, free preview, and the "Sync & licence" dialog.
 * Loaded right after runtime-shim.js and before the Desk's own scripts.
 *
 * The gate is a front door, not a vault: the lesson content ships inside index.html, so a
 * determined person can read it. What is really protected is everything that costs money or
 * needs the server (live data, news, the AI coach, cloud sync): those endpoints check the
 * signed licence token when REQUIRE_LICENSE=true.
 */
(function () {
  "use strict";
  const TDL = window.TDL;
  if (!TDL) return;
  const html = document.documentElement;
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const getJ = (k) => { try { return JSON.parse(LS.get(k) || "null"); } catch (e) { return null; } };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const onReady = (fn) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, { once: true }) : fn());

  const MARK = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><rect x="1" y="1" width="62" height="62" rx="15" fill="#11151B" stroke="#C6A66A" stroke-opacity=".45" stroke-width="2"/><path d="M23 12v40" stroke="#EF6875" stroke-width="3" stroke-linecap="round"/><rect x="17" y="20" width="12" height="20" rx="2.5" fill="#EF6875"/><path d="M41 9v40" stroke="#C6A66A" stroke-width="3" stroke-linecap="round"/><rect x="35" y="15" width="12" height="24" rx="2.5" fill="#C6A66A"/></svg>`;

  let mode = "unknown"; // full | preview | locked
  const cached = TDL.config;
  const tokenNow = !!TDL.licToken();
  const wantsPreview = LS.get("tdl_mode") === "preview";
  // Decide synchronously whether to hide the page while we check, so it never flashes.
  if (!cached || (cached.requireLicense && !tokenNow && !(wantsPreview && cached.freePreview && cached.freePreview.enabled))) html.classList.add("tdl-boot");
  if (cached && cached.ai && !cached.ai.enabled) html.classList.add("tdl-noai");

  function gateShell(inner) {
    let g = document.getElementById("tdl-gate");
    if (!g) { g = document.createElement("div"); g.id = "tdl-gate"; document.body.appendChild(g); }
    g.innerHTML = `<div class="tdl-grid"></div>${inner}`;
    return g;
  }
  function legalLinks(c) {
    return `<a href="/legal/disclaimer.html">Disclaimer</a><a href="/legal/terms.html">Terms</a><a href="/legal/privacy.html">Privacy</a>${c && c.supportEmail ? `<a href="mailto:${esc(c.supportEmail)}">Support</a>` : ""}`;
  }

  function showUnlock(c, note) {
    mode = "locked";
    html.classList.add("tdl-gated");
    html.classList.remove("tdl-boot");
    const fp = c.freePreview || {};
    const g = gateShell(`
      <main class="tdl-card" role="dialog" aria-modal="true" aria-labelledby="tdl-h">
        <div class="tdl-mark">${MARK(42)}<div><small>Learn · Practise · Plan</small><b>${esc(c.productName || "Trading Desk")}</b></div></div>
        <h1 id="tdl-h">Your trading desk, <em>unlocked</em>.</h1>
        <p class="tdl-lead">Step-by-step lessons on candles, price action, risk and funded-account rules, with a practice trainer, a journal and live market data.</p>
        <ul class="tdl-feats">
          <li>Animated lessons and flashcards that remember what you've learned</li>
          <li>Trainer, journal and risk tools that sync between phone and laptop</li>
          <li>Live prices, news and an AI coach for questions as you go</li>
        </ul>
        ${c.misconfigured ? `<div class="tdl-warn">This site isn't fully set up yet. The owner needs to finish the licence settings.</div>` : ""}
        ${note ? `<div class="tdl-warn">${esc(note)}</div>` : ""}
        <form id="tdl-form" novalidate>
          <label class="tdl-label" for="tdl-key">Licence key</label>
          <input class="tdl-input" id="tdl-key" name="key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" required>
          <div class="tdl-row"><button class="tdl-btn gold block" id="tdl-go" type="submit">Unlock the Desk</button></div>
          <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite">Your key is in the receipt email from your purchase.</p>
        </form>
        ${c.buyUrl || fp.enabled ? `<div class="tdl-sep">New here?</div><div class="tdl-row">
          ${c.buyUrl ? `<a class="tdl-btn" href="${esc(c.buyUrl)}" target="_blank" rel="noopener">Buy a licence${c.priceLabel ? " · " + esc(c.priceLabel) : ""}</a>` : ""}
          ${fp.enabled ? `<button class="tdl-btn" id="tdl-preview" type="button">Try the free preview</button>` : ""}</div>` : ""}
        <div class="tdl-foot"><span>General education only. Not financial advice.</span><span style="display:flex;gap:12px">${legalLinks(c)}</span></div>
      </main>`);
    const form = g.querySelector("#tdl-form"), msg = g.querySelector("#tdl-msg"), btn = g.querySelector("#tdl-go"), inp = g.querySelector("#tdl-key");
    setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = inp.value.trim();
      if (!key) { msg.className = "tdl-msg bad"; msg.textContent = "Paste your licence key first."; return; }
      btn.disabled = true; btn.textContent = "Checking…"; msg.className = "tdl-msg"; msg.textContent = "Checking your key…";
      try {
        const r = await activate(key);
        msg.className = "tdl-msg ok"; msg.textContent = "Unlocked. Opening the Desk…";
        LS.del("tdl_mode");
        setTimeout(() => location.reload(), 350);
        return r;
      } catch (er) {
        msg.className = "tdl-msg bad"; msg.textContent = (er && er.message) || "That key didn't work.";
        btn.disabled = false; btn.textContent = "Unlock the Desk";
      }
    });
    const pv = g.querySelector("#tdl-preview");
    if (pv) pv.addEventListener("click", () => { LS.set("tdl_mode", "preview"); location.reload(); });
  }

  async function activate(key) {
    const res = await fetch("/api/license", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key }) });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j || !j.token) throw Object.assign(new Error((j && j.error && j.error.message) || "Couldn't check the key (" + res.status + ")."), { invalid: !!(j && j.valid === false) });
    LS.set("tdl_lic", JSON.stringify({ token: j.token, exp: j.exp, key }));
    return j;
  }
  // Quietly renew the token in the background when it's close to expiry (also catches refunds).
  async function renewSoon() {
    const t = getJ("tdl_lic");
    if (!t || !t.key || !t.exp) return;
    if (t.exp * 1000 - Date.now() > 3 * 86400e3) return;
    try { await activate(t.key); } catch (e) {
      if (e && e.invalid) { LS.del("tdl_lic"); location.reload(); } // refunded, disabled or expired; network errors keep the current token
    }
  }

  /* ---------------- free preview ---------------- */
  function previewAllowed(c) {
    const fp = c.freePreview || {};
    const pages = new Set(fp.pages || []);
    const h = (location.hash || "#home").slice(1);
    let page = h, sub = "";
    for (const [p, pg] of [["c-", "candles"], ["p-", "pa"], ["s-", "strategies"], ["w-", "watch"]]) if (h.startsWith(p)) { page = pg; sub = h.slice(p.length); }
    if (!h) page = "home";
    if (!pages.has(page)) return false;
    if (page === "watch") {
      let L = [];
      try { L = typeof LESSONS !== "undefined" ? LESSONS : []; } catch (e) {}
      const allowed = L.slice(0, fp.lessons || 0).map((l) => l.id);
      if (!sub) return true;
      return allowed.includes(sub) || allowed.includes("w-" + sub);
    }
    return true;
  }
  function lockCardHTML(c) {
    return `<div class="tdl-lockcard"><span class="tdl-status"><i></i>Full version</span>
      <h2>This part of the Desk comes with a licence</h2>
      <p>The free preview includes the learning path, the first ${esc((c.freePreview || {}).lessons || 0)} video lessons, candlesticks and flashcards. Unlock everything else, including the trainer, journal, live markets and the AI coach, with a licence key.</p>
      <div class="tdl-row">${c.buyUrl ? `<a class="tdl-btn gold" href="${esc(c.buyUrl)}" target="_blank" rel="noopener">Buy a licence${c.priceLabel ? " · " + esc(c.priceLabel) : ""}</a>` : ""}<button class="tdl-btn" type="button" data-tdl-unlock>I have a key</button></div></div>`;
  }
  function startPreview(c) {
    mode = "preview";
    html.classList.remove("tdl-boot", "tdl-gated");
    const app = document.getElementById("app");
    const apply = () => {
      const ok = previewAllowed(c);
      html.classList.toggle("tdl-locked", !ok);
      if (app) {
        const card = app.querySelector(":scope > .tdl-lockcard");
        if (!ok && !card) app.insertAdjacentHTML("afterbegin", lockCardHTML(c));
        if (ok && card) card.remove();
      }
      markNav(c);
    };
    if (app) new MutationObserver(() => { if (!app.querySelector(":scope > .tdl-lockcard") && !previewAllowed(c)) apply(); }).observe(app, { childList: true });
    const nav = document.getElementById("nav");
    if (nav) new MutationObserver(() => markNav(c)).observe(nav, { childList: true });
    window.addEventListener("hashchange", () => setTimeout(apply, 0));
    apply();
    const b = document.createElement("div");
    b.id = "tdl-banner";
    b.innerHTML = `<span>Free preview</span><button class="tdl-btn gold" type="button" data-tdl-unlock>Unlock the full Desk</button>`;
    document.body.appendChild(b);
  }
  function markNav(c) {
    const pages = new Set((c.freePreview || {}).pages || []);
    document.querySelectorAll("#nav a.nav[data-k]").forEach((a) => {
      const lock = !pages.has(a.dataset.k);
      if (lock && !a.hasAttribute("data-tdl-lock")) a.setAttribute("data-tdl-lock", "");
      if (!lock && a.hasAttribute("data-tdl-lock")) a.removeAttribute("data-tdl-lock");
    });
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-tdl-unlock]");
    if (t && TDL.config) { e.preventDefault(); showUnlock(TDL.config); }
  });

  /* ---------------- sync status + dialog ---------------- */
  function syncLabel() {
    const s = TDL.sync.state();
    if (!s.signedIn) return "Saved on this device · Sync devices";
    if (s.status === "error") return "Sync paused · tap to retry";
    if (s.status === "syncing") return "Syncing…";
    return "Synced across your devices";
  }
  function paintSync() {
    const el = document.getElementById("syncState");
    if (el && el.textContent !== syncLabel()) el.textContent = syncLabel();
    const d = document.getElementById("devSync");
    if (d && d.textContent !== syncLabel()) d.textContent = syncLabel();
  }
  function wireSyncLabel() {
    const el = document.getElementById("syncState");
    if (el) {
      el.setAttribute("role", "button"); el.setAttribute("tabindex", "0"); el.title = "Sync & licence";
      new MutationObserver(paintSync).observe(el, { childList: true, characterData: true, subtree: true });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDialog(); } });
      const foot = el.parentElement;
      if (foot && !foot.querySelector(".tdl-syncbtn")) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "tdl-syncbtn"; b.textContent = "Sync & licence";
        b.addEventListener("click", openDialog);
        foot.appendChild(b);
      }
    }
    document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#syncState,#devSync")) openDialog(); });
    TDL.sync.subscribe(paintSync);
    paintSync();
    const app = document.getElementById("app");
    if (app) new MutationObserver(() => { const d = document.getElementById("devSync"); if (d && d.textContent !== syncLabel()) d.textContent = syncLabel(); }).observe(app, { childList: true, subtree: true });
  }
  function suggestPassphrase() {
    const W = "amber,anchor,apple,arrow,bamboo,banner,basin,beacon,birch,bison,breeze,bridge,cactus,candle,canyon,cedar,cherry,cinder,clover,comet,copper,coral,cotton,crane,crystal,delta,desert,ember,falcon,fern,fjord,forest,galaxy,garnet,glacier,granite,harbor,hazel,heron,island,ivory,jasmine,jungle,kettle,lagoon,lantern,lemon,lilac,linen,lotus,maple,marble,meadow,mesa,meteor,mint,monsoon,nectar,nimbus,oasis,ocean,olive,onyx,orchid,otter,pebble,pepper,pine,planet,plume,prairie,quartz,quill,raven,reef,ridge,river,saffron,sage,sierra,silver,slate,sparrow,spruce,summit,tango,thistle,thunder,timber,topaz,tulip,tundra,velvet,violet,walnut,willow,winter,zephyr".split(",");
    const a = new Uint32Array(5);
    crypto.getRandomValues(a);
    return Array.from(a, (n) => W[n % W.length]).join("-") + "-" + (a[0] % 90 + 10);
  }
  function openDialog() {
    const c = TDL.config || {};
    let d = document.getElementById("tdl-dialog");
    if (d) d.remove();
    d = document.createElement("div");
    d.id = "tdl-dialog";
    const s = TDL.sync.state();
    const lic = getJ("tdl_lic");
    const syncOn = c.sync && c.sync.enabled;
    const when = s.lastAt ? new Date(s.lastAt).toLocaleString() : "not yet";
    d.innerHTML = `<div class="tdl-card" role="dialog" aria-modal="true" aria-labelledby="tdl-dh">
      <button class="tdl-x" type="button" aria-label="Close" data-x>&times;</button>
      <div class="tdl-mark">${MARK(34)}<div><small>Your account</small><b id="tdl-dh">Sync & licence</b></div></div>
      <h3>Sync between devices</h3>
      ${!syncOn ? `<p>Cloud sync isn't switched on for this site, so progress is saved on this device only.</p>` : s.signedIn ? `
        <p><span class="tdl-status ${s.status === "error" ? "err" : "on"}"><i></i>${s.status === "error" ? "Sync paused" : "Sync on"}</span></p>
        <p>Last synced: ${esc(when)}${s.error ? ` · ${esc(s.error)}` : ""}</p>
        <p>To add another device, open the Desk there and enter the same sync passphrase.</p>
        <div class="tdl-row"><button class="tdl-btn gold" type="button" data-sync-now>Sync now</button><button class="tdl-btn" type="button" data-sync-out>Stop syncing on this device</button></div>` : `
        <p>Pick a private sync passphrase and enter the same one on your phone and laptop. Lessons, flashcards, journal and notes then stay in step. No email needed. Keep it secret: anyone with the passphrase can open your synced data.</p>
        <label class="tdl-label" for="tdl-pass">Sync passphrase (12+ characters)</label>
        <input class="tdl-input" id="tdl-pass" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. four random words">
        <p style="margin-top:8px"><button class="tdl-linkbtn" type="button" data-suggest>Suggest a strong passphrase</button></p>
        <div class="tdl-row"><button class="tdl-btn gold" type="button" data-sync-in>Turn on sync</button></div>`}
      <p class="tdl-msg" id="tdl-dmsg" role="status" aria-live="polite"></p>
      <h3>Licence</h3>
      ${!c.requireLicense ? `<p>No licence is needed on this site.</p>` : lic && TDL.licToken() ? `<p><span class="tdl-status on"><i></i>Active on this device</span></p><p>Checked until ${esc(new Date(lic.exp * 1000).toLocaleDateString())}; it renews automatically while the licence is valid.</p><div class="tdl-row"><button class="tdl-btn" type="button" data-lic-out>Remove licence from this device</button></div>` : `<p>You're using the free preview.</p><div class="tdl-row"><button class="tdl-btn gold" type="button" data-tdl-unlock>Enter a licence key</button></div>`}
      <div class="tdl-foot"><span>General education only. Not financial advice.</span><span style="display:flex;gap:12px">${legalLinks(c)}</span></div>
    </div>`;
    document.body.appendChild(d);
    const msg = d.querySelector("#tdl-dmsg");
    const say = (t, cls) => { msg.className = "tdl-msg " + (cls || ""); msg.textContent = t; };
    const close = () => d.remove();
    d.addEventListener("click", async (e) => {
      const t = e.target;
      if (t === d || t.closest("[data-x]")) return close();
      if (t.closest("[data-tdl-unlock]")) return close();
      if (t.closest("[data-suggest]")) { d.querySelector("#tdl-pass").value = suggestPassphrase(); say("Write this down somewhere safe, then press Turn on sync."); return; }
      if (t.closest("[data-sync-in]")) {
        const p = d.querySelector("#tdl-pass").value;
        if (p.trim().length < 12) return say("Use at least 12 characters, ideally four or more random words.", "bad");
        t.disabled = true; say("Connecting…");
        try {
          const r = await TDL.sync.signIn(p);
          say(r.created ? "Sync is on. This is a new sync space; enter the same passphrase on your other devices." : "Sync is on. Found your synced progress; reloading…", "ok");
          setTimeout(() => location.reload(), r.created ? 1600 : 700);
        } catch (er) { say(er.message || "Couldn't turn on sync.", "bad"); t.disabled = false; }
        return;
      }
      if (t.closest("[data-sync-now]")) { say("Syncing…"); await TDL.sync.now(); const st = TDL.sync.state(); say(st.status === "error" ? st.error || "Sync failed." : "Up to date.", st.status === "error" ? "bad" : "ok"); return; }
      if (t.closest("[data-sync-out]")) { await TDL.sync.signOut(); say("Sync is off on this device. Your progress stays here."); setTimeout(() => location.reload(), 700); return; }
      if (t.closest("[data-lic-out]")) { LS.del("tdl_lic"); LS.del("tdl_mode"); location.reload(); }
    });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  }
  TDL.openAccount = openDialog;

  /* ---------------- boot ---------------- */
  onReady(() => {
    wireSyncLabel();
    TDL.getConfig().then((c) => {
      if (!c) { html.classList.remove("tdl-boot"); mode = "full"; return; } // static hosting without the API: just run
      html.classList.toggle("tdl-noai", !(c.ai && c.ai.enabled));
      if (!c.requireLicense) { mode = "full"; html.classList.remove("tdl-boot"); return; }
      if (TDL.licToken()) { mode = "full"; html.classList.remove("tdl-boot"); renewSoon(); return; }
      if (LS.get("tdl_mode") === "preview" && c.freePreview && c.freePreview.enabled) return startPreview(c);
      const old = getJ("tdl_lic");
      if (old && old.key) {
        // token expired: try a silent renewal before asking
        activate(old.key).then(() => location.reload(), (e) => { if (e && e.invalid) LS.del("tdl_lic"); showUnlock(c, "Your licence needs checking again. Enter your key to continue."); });
        return;
      }
      showUnlock(c);
    });
  });
  if ("serviceWorker" in navigator && window.isSecureContext && !/[?&]nosw\b/.test(location.search)) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
})();
