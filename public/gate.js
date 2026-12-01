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

  /* Laptop sign-in: the left half shows what the Desk is (an illustration, not market data) */
  const SHOW_C = [[62, 70, 58, 66], [66, 74, 63, 64], [64, 68, 55, 57], [57, 61, 50, 59], [59, 71, 58, 70], [70, 78, 68, 76], [76, 80, 71, 72], [72, 84, 71, 83], [83, 92, 81, 90], [90, 94, 85, 87], [87, 98, 86, 97], [97, 104, 95, 102]];
  const SHOW_SVG = (() => {
    const W = 520, H = 220, lo = 48, hi = 106, y = (v) => H - 14 - ((v - lo) / (hi - lo)) * (H - 28), cw = W / SHOW_C.length;
    return `<svg class="tdl-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Illustration: candles forming an uptrend">` +
      [0.25, 0.5, 0.75].map((f) => `<line x1="0" x2="${W}" y1="${H * f}" y2="${H * f}" class="g"/>`).join("") +
      SHOW_C.map(([o, h, l, c], i) => {
        const x = i * cw + cw / 2, up = c >= o, top = y(Math.max(o, c)), bot = y(Math.min(o, c));
        return `<g class="${up ? "u" : "d"}" style="--i:${i}"><line x1="${x}" x2="${x}" y1="${y(h)}" y2="${y(l)}"/><rect x="${x - cw * 0.28}" y="${top}" width="${cw * 0.56}" height="${Math.max(2, bot - top)}" rx="2"/></g>`;
      }).join("") +
      `<path class="trend" d="M ${cw * 0.5} ${y(59)} L ${cw * 3.5} ${y(52)} L ${cw * 6.5} ${y(73)} L ${cw * 9.5} ${y(86)} L ${cw * 11.5} ${y(100)}"/></svg>`;
  })();
  const SHOWCASE = `<aside class="tdl-show" aria-hidden="true">
      <div class="tdl-show-in">
        <span class="tdl-eyebrow">Kaushal's Trading Desk</span>
        <h2>Read the market <em>one candle</em> at a time.</h2>
        <p>Narrated lessons, a practice trainer, an AI research team and live markets for NQ, ES and gold, in one calm place.</p>
        <div class="tdl-frame">${SHOW_SVG}<span class="tdl-tag">Illustration</span></div>
        <ul class="tdl-points">
          <li><b>94</b><span>narrated lessons with captions and quizzes</span></li>
          <li><b>11</b><span>modules, from first candle to the prop firm path</span></li>
          <li><b>AI</b><span>research team on real market data</span></li>
        </ul>
      </div>
    </aside>`;

  const START_HASH = location.hash; // read before the Desk's router rewrites unknown addresses like #signup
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
    g.innerHTML = `<div class="tdl-grid"></div><div class="tdl-split">${SHOWCASE}<div class="tdl-side">${inner}</div></div>`;
    return g;
  }
  function legalLinks(c) {
    return `<a href="/legal/disclaimer.html">Disclaimer</a><a href="/legal/terms.html">Terms</a><a href="/legal/privacy.html">Privacy</a>${c && c.supportEmail ? `<a href="mailto:${esc(c.supportEmail)}">Support</a>` : ""}`;
  }

  function showUnlock(c, note) {
    if (c.accounts) return note ? showAccount(c, note) : landingOr(c);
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


  /* ---------------- accounts + monthly subscription (LICENSE_PROVIDER=stripe) ---------------- */
  const acctTok = () => { const a = getJ("tdl_acct"); return a && a.acct && a.acctExp * 1000 > Date.now() ? a : null; };
  async function acctApi(path, body, tok) {
    const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json", ...(tok ? { authorization: "Bearer " + tok } : {}) }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j) throw Object.assign(new Error((j && j.error && j.error.message) || "Something went wrong (" + res.status + ")."), { status: res.status, code: j && j.error && j.error.code });
    return j;
  }
  function keepTokens(j) {
    LS.set("tdl_acct", JSON.stringify({ acct: j.acct, acctExp: j.acctExp, email: j.user && j.user.email, user: j.user }));
    if (j.lic) LS.set("tdl_lic", JSON.stringify({ token: j.lic, exp: j.licExp, acct: true }));
    else LS.del("tdl_lic");
  }
  async function acctMe(recheck) {
    const a = acctTok();
    if (!a) return null;
    try { const j = await acctApi("/api/account", { action: "me", recheck: !!recheck }, a.acct); keepTokens(j); return j; }
    catch (e) { if (e.status === 401) { LS.del("tdl_acct"); LS.del("tdl_lic"); } throw e; }
  }
  /* ---------------- Clerk sign-in (when the site sets CLERK_PUBLISHABLE_KEY) ----------------
     Clerk's own form signs people in (email, Google, password reset, verification codes).
     We then trade the Clerk session token for this site's account + licence tokens at
     /api/account {action:"clerk"}, so Stripe, sync and the data endpoints work as before. */
  const gateDark = () => { const t = html.dataset.theme; return t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
  const clerkLook = () => {
    const d = gateDark();
    return {
      variables: d
        ? { colorPrimary: "#C6A66A", colorText: "#F0EDE5", colorTextSecondary: "#A7AFBA", colorBackground: "#11151B", colorInputBackground: "#0B0E12", colorInputText: "#F0EDE5", colorNeutral: "#F0EDE5", colorDanger: "#EF6875", colorSuccess: "#36C995", colorTextOnPrimaryBackground: "#14110A", borderRadius: "12px", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }
        : { colorPrimary: "#9C7B3C", colorText: "#1D232B", colorTextSecondary: "#5E6672", colorBackground: "#FFFFFF", colorInputBackground: "#FFFFFF", colorInputText: "#1D232B", colorNeutral: "#1D232B", colorDanger: "#D24B59", colorSuccess: "#13945F", colorTextOnPrimaryBackground: "#FFFFFF", borderRadius: "12px", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
      elements: { card: { boxShadow: "none", background: "transparent", border: "0", padding: "0" }, rootBox: { width: "100%" }, cardBox: { width: "100%", boxShadow: "none", border: "0", background: "transparent" }, headerTitle: { display: "none" }, headerSubtitle: { display: "none" }, logoBox: { display: "none" }, formButtonPrimary: { fontWeight: 700 }, footer: { background: "transparent" } },
      layout: { socialButtonsPlacement: "top" },
    };
  };

  let clerkP = null;
  function loadClerk(c) {
    if (clerkP) return clerkP;
    clerkP = new Promise((res, rej) => {
      if (window.Clerk && typeof window.Clerk.load === "function") return res(window.Clerk);
      const s = document.createElement("script");
      s.src = `https://${c.clerk.frontendApi}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-clerk-publishable-key", c.clerk.publishableKey);
      s.onload = () => (window.Clerk ? res(window.Clerk) : rej(new Error("The sign-in service didn't start.")));
      s.onerror = () => rej(new Error("Couldn't load the sign-in service. Check your connection and try again."));
      document.head.appendChild(s);
    }).then(async (C) => { if (!C.loaded) await C.load({ appearance: clerkLook() }); return C; });
    clerkP.catch(() => { clerkP = null; });
    return clerkP;
  }
  async function clerkExchange(C) {
    const tok = C.session && (await C.session.getToken());
    if (!tok) throw Object.assign(new Error("Please sign in again."), { status: 401 });
    const j = await acctApi("/api/account", { action: "clerk" }, tok);
    keepTokens(j);
    return j;
  }
  async function signOutAll(c) {
    LS.del("tdl_acct"); LS.del("tdl_lic"); LS.del("tdl_mode");
    if (c && c.clerk) { try { const C = await loadClerk(c); await C.signOut(); } catch (e) {} }
  }
  const priceTxt = (c) => (c.priceLabel ? esc(c.priceLabel) : "Monthly plan") + (c.trialDays ? ` · ${esc(c.trialDays)}-day free trial` : "");
  function showAccount(c, note, step) {
    mode = "locked";
    html.classList.add("tdl-gated");
    html.classList.remove("tdl-boot");
    const a = acctTok(), fp = c.freePreview || {};
    const signed = !!a;
    step = step || (signed ? "plan" : "in");
    const g = gateShell(`
      <main class="tdl-card" role="dialog" aria-modal="true" aria-labelledby="tdl-h">
        <div class="tdl-mark">${MARK(42)}<div><small>Learn · Practise · Plan</small><b>${esc(c.productName || "Trading Desk")}</b></div></div>
        ${step === "plan" ? `
        <h1 id="tdl-h">One plan. <em>Everything</em> unlocked.</h1>
        <p class="tdl-lead">Signed in as <b>${esc(a && a.email)}</b>. Start your membership to open every lesson, the AI research team, live markets and sync.</p>
        ${c.offer ? `<div class="tdl-offer" role="note"><span class="tdl-offer-tag">Offer</span><b>${esc(c.offer.label)}</b>${c.offer.ends ? `<small>until ${esc(new Date(c.offer.ends + "T12:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }))}</small>` : ""}<i aria-hidden="true"></i></div>` : ""}
        <div class="tdl-plan"><div><b>${priceTxt(c)}</b><small>Cancel any time from your account. Billed securely by Stripe.</small></div></div>
        <div class="tdl-compare" role="table" aria-label="Free preview compared with membership">
          <div role="row" class="h"><span role="columnheader"></span><span role="columnheader">Free</span><span role="columnheader">Member</span></div>
          ${[["Narrated video lessons", (c.freePreview && c.freePreview.enabled ? esc(c.freePreview.lessons) : "0"), "All 94"],
             ["Live prices, news and odds", "", "yes"], ["AI research team and coach", "", "yes"], ["Trainer, journal and sync", "", "yes"], ["Invoices and receipts", "", "yes"]]
            .map(([k, f, m]) => `<div role="row"><span role="cell">${k}</span><span role="cell" class="${f ? "" : "no"}">${f || "–"}</span><span role="cell" class="yes">${m === "yes" ? "✓" : m}</span></div>`).join("")}
        </div>
        ${note ? `<div class="tdl-warn">${esc(note)}</div>` : ""}
        <div class="tdl-row"><button class="tdl-btn gold block" id="tdl-sub" type="button">Subscribe${c.trialDays ? " · start free trial" : ""}</button></div>
        <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite"></p>
        <div class="tdl-row">${fp.enabled ? `<button class="tdl-btn" id="tdl-preview" type="button">Keep exploring the free preview</button>` : ""}<button class="tdl-linkbtn" id="tdl-out" type="button">Sign out</button></div>` : `
        <h1 id="tdl-h">${step === "up" ? "Create your <em>account</em>." : "Welcome <em>back</em>."}</h1>
        <p class="tdl-lead">Step-by-step trading lessons with natural narration, an AI research team, live markets, a trainer and a journal, on your phone and laptop.</p>
        ${c.misconfigured ? `<div class="tdl-warn">This site isn't fully set up yet. The owner needs to finish the payment settings.</div>` : ""}
        ${note ? `<div class="tdl-warn">${esc(note)}</div>` : ""}
        <div class="tdl-tabs" role="tablist"><button type="button" role="tab" data-step="in" aria-selected="${step !== "up"}">Sign in</button><button type="button" role="tab" data-step="up" aria-selected="${step === "up"}">Create account</button></div>
        ${c.clerk ? `<div id="tdl-clerk" class="tdl-clerk" aria-busy="true"><p class="tdl-msg">Loading secure sign-in…</p></div>
        <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite">${step === "up" ? "After you sign up, choose your plan: " + priceTxt(c) + "." : ""}</p>` : `<form id="tdl-form" novalidate>
          ${step === "up" ? `<label class="tdl-label" for="tdl-name">Name</label><input class="tdl-input" id="tdl-name" autocomplete="name" maxlength="80">` : ""}
          <label class="tdl-label" for="tdl-email">Email</label>
          <input class="tdl-input" id="tdl-email" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" required>
          <label class="tdl-label" for="tdl-pw">Password</label>
          <input class="tdl-input" id="tdl-pw" type="password" autocomplete="${step === "up" ? "new-password" : "current-password"}" minlength="8" required>
          <div class="tdl-row"><button class="tdl-btn gold block" id="tdl-go" type="submit">${step === "up" ? "Create account" : "Sign in"}</button></div>
          <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite">${step === "up" ? "At least 8 characters. Then choose your plan: " + priceTxt(c) + "." : ""}</p>
        </form>`}
        ${fp.enabled ? `<div class="tdl-sep">Not ready yet?</div><div class="tdl-row"><button class="tdl-btn" id="tdl-preview" type="button">Try the free preview</button></div>` : ""}`}
        <div class="tdl-foot"><span>General education only. Not financial advice.</span><span style="display:flex;gap:12px">${legalLinks(c)}</span></div>
      </main>`);
    if (step !== "plan" && c.accounts) { const card = g.querySelector(".tdl-card"), bk = document.createElement("button"); bk.type = "button"; bk.className = "tdl-linkbtn ld-back"; bk.textContent = "Back to home"; bk.addEventListener("click", () => showLanding(c)); if (card) card.prepend(bk); }
    const msg = g.querySelector("#tdl-msg"), say = (t, cls) => { if (msg) { msg.className = "tdl-msg " + (cls || ""); msg.textContent = t; } };
    g.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => showAccount(c, "", b.dataset.step)));
    const pv = g.querySelector("#tdl-preview");
    if (pv) pv.addEventListener("click", () => { LS.set("tdl_mode", "preview"); location.reload(); });
    const out = g.querySelector("#tdl-out");
    if (out) out.addEventListener("click", async () => { out.disabled = true; await signOutAll(c); showAccount(c, "", "in"); });
    const slot = g.querySelector("#tdl-clerk");
    if (slot) {
      let done = false;
      const proceed = async (C) => {
        if (done) return;
        done = true;
        say("Opening your account…");
        try {
          const j = await clerkExchange(C);
          if (j.lic) { say("Welcome. Opening the Desk…", "ok"); LS.del("tdl_mode"); setTimeout(() => location.reload(), 300); return; }
          showAccount(c, "", "plan");
        } catch (er) { done = false; say(er.message, "bad"); }
      };
      loadClerk(c).then((C) => {
        if (!document.body.contains(slot)) return;
        if (C.user) return proceed(C);
        slot.innerHTML = "";
        slot.removeAttribute("aria-busy");
        const back = location.origin + location.pathname;
        const opts = { routing: "virtual", forceRedirectUrl: back, signUpForceRedirectUrl: back, signInForceRedirectUrl: back, appearance: clerkLook() };
        if (step === "up") C.mountSignUp(slot, opts); else C.mountSignIn(slot, opts);
        const off = C.addListener(({ user }) => { if (user && document.body.contains(slot)) { try { off && off(); } catch (e) {} proceed(C); } });
      }, (er) => { slot.removeAttribute("aria-busy"); slot.innerHTML = ""; say(er.message, "bad"); TDL.report && TDL.report("signin", "Clerk sign-in did not load: " + er.message); });
    }
    const form = g.querySelector("#tdl-form");
    if (form) {
      setTimeout(() => { try { g.querySelector(step === "up" ? "#tdl-name" : "#tdl-email").focus({ preventScroll: true }); } catch (e) {} }, 60);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = g.querySelector("#tdl-go"), email = g.querySelector("#tdl-email").value.trim(), password = g.querySelector("#tdl-pw").value;
        if (!email || !password) return say("Enter your email and password.", "bad");
        btn.disabled = true; say(step === "up" ? "Creating your account…" : "Signing in…");
        try {
          const j = await acctApi("/api/account", { action: step === "up" ? "signup" : "login", email, password, name: step === "up" ? g.querySelector("#tdl-name").value : undefined });
          keepTokens(j);
          if (j.lic) { say("Welcome back. Opening the Desk…", "ok"); LS.del("tdl_mode"); setTimeout(() => location.reload(), 300); return; }
          showAccount(c, "", "plan");
        } catch (er) { say(er.message, "bad"); btn.disabled = false; }
      });
    }
    const sub = g.querySelector("#tdl-sub");
    if (sub) sub.addEventListener("click", async () => {
      sub.disabled = true; say("Opening secure checkout…");
      try { const j = await acctApi("/api/billing", { action: "checkout" }, acctTok() && acctTok().acct); location.href = j.url; }
      catch (er) {
        if (er.code === "already_paid") { await acctMe(true).catch(() => {}); location.reload(); return; }
        if (er.status === 401) { await signOutAll(c); return showAccount(c, "Please sign in again.", "in"); }
        say(er.message, "bad"); sub.disabled = false; if (er.status >= 500 || !er.status) TDL.report && TDL.report("checkout", "Subscribe failed: " + er.message);
      }
    });
  }
  async function afterCheckout(c) {
    const steps = ["Payment received by Stripe", "Confirming your membership", "Unlocking every lesson and live data"];
    const g = gateShell(`<main class="tdl-card" role="dialog" aria-modal="true" aria-labelledby="tdl-h"><div class="tdl-mark">${MARK(42)}<div><small>Membership</small><b>${esc(c.productName || "Trading Desk")}</b></div></div>
      <h1 id="tdl-h">Setting up your <em>membership</em></h1><p class="tdl-lead">This takes a few seconds. Please keep this page open.</p>
      <ol class="tdl-steps" role="status" aria-live="polite">${steps.map((t, i) => `<li data-s="${i}"><i aria-hidden="true"></i><span>${t}</span></li>`).join("")}</ol></main>`);
    html.classList.add("tdl-gated"); html.classList.remove("tdl-boot");
    const mark = (i, st) => { const li = g.querySelector(`[data-s="${i}"]`); if (li) li.dataset.st = st; };
    mark(0, "done"); mark(1, "run");
    for (let i = 0; i < 14; i++) {
      try {
        const j = await acctMe(true);
        if (j && j.lic) {
          mark(1, "done"); mark(2, "run");
          await new Promise((r) => setTimeout(r, 700)); mark(2, "done");
          await new Promise((r) => setTimeout(r, 600));
          try { history.replaceState(null, "", location.pathname + "#home"); } catch (e) {}
          location.reload(); return;
        }
      } catch (e) {}
      await new Promise((r) => setTimeout(r, 2500));
    }
    mark(1, "err");
    showAccount(c, "We haven't received the payment confirmation yet. If you completed checkout, wait a minute and press Subscribe again; you won't be charged twice.", "plan");
  }
  TDL.account = { me: acctMe, token: () => (acctTok() || {}).acct || null,
    portal: async () => { const j = await acctApi("/api/billing", { action: "portal" }, acctTok().acct); location.href = j.url; },
    signOut: async () => { await signOutAll(TDL.config); location.reload(); },
    profile: async () => { const C = await loadClerk(TDL.config); C.openUserProfile({ appearance: clerkLook() }); } };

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
    if (t && t.acct) { if (t.exp * 1000 - Date.now() < 86400e3) { try { const j = await acctMe(false); if (j && !j.lic) location.reload(); } catch (e) { if (e && e.status === 401) location.reload(); } } return; }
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
    if (t && TDL.config) { e.preventDefault(); if (TDL.config.accounts) showAccount(TDL.config, "", acctTok() ? "plan" : "up"); else showUnlock(TDL.config); }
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
  function acctSection(c) {
    const a = acctTok();
    if (!a) return `<p>You're using the free preview.</p><div class="tdl-row"><button class="tdl-btn gold" type="button" data-tdl-unlock>Sign in or subscribe</button></div>`;
    const u = a.user || {}, p = u.plan;
    const st = p ? ({ active: "Active", trialing: "Free trial", past_due: "Payment due", canceled: "Cancelled", unpaid: "Unpaid", incomplete: "Incomplete" }[p.status] || p.status) : "No plan yet";
    const end = p && p.periodEnd ? new Date(p.periodEnd * 1000).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Sydney" }) : "";
    return `<p>Signed in as <b>${esc(a.email)}</b></p>
      <p><span class="tdl-status ${u.paid ? "on" : "err"}"><i></i>${esc(st)}</span>${end ? ` ${p.cancelAtPeriodEnd ? "ends" : "renews"} ${esc(end)}` : ""}</p>
      ${a.user && a.user.plan ? `<h3>Invoices</h3><div class="tdl-inv" id="tdl-inv"><p class="tdl-msg">Loading your invoices…</p></div>` : ""}
      <div class="tdl-row">${u.paid || (p && p.status !== "canceled") ? `<button class="tdl-btn gold" type="button" data-acct-portal>Manage subscription</button>` : `<button class="tdl-btn gold" type="button" data-tdl-unlock>Subscribe</button>`}${c.clerk ? `<button class="tdl-btn" type="button" data-acct-profile>Sign-in &amp; security</button>` : ""}<button class="tdl-btn" type="button" data-acct-out>Sign out</button></div>`;
  }
  /* Stripe invoices in the account dialog: number, date, status, amount, and links to the invoice and its PDF */
  async function loadInvoices(box) {
    const a = acctTok();
    if (!a) return;
    try {
      const j = await acctApi("/api/billing", { action: "invoices" }, a.acct);
      const list = j.invoices || [];
      if (!list.length) { box.innerHTML = `<p class="tdl-msg">No invoices yet. Your first one appears here after your first payment.</p>`; return; }
      const st = { paid: "Paid", open: "Due", void: "Void", uncollectible: "Unpaid" };
      box.innerHTML = `<div class="tdl-tw"><table><caption class="tdl-sr">Your invoices</caption><thead><tr><th>Invoice</th><th>Date</th><th>Status</th><th class="n">Amount</th><th><span class="tdl-sr">Links</span></th></tr></thead><tbody>${list.map((i) => `<tr>
        <td class="mono">${esc(i.number || i.id.slice(-8))}</td><td>${esc(new Date(i.date * 1000).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Sydney" }))}</td>
        <td><span class="tdl-chip ${i.status === "paid" ? "ok" : "due"}">${esc(st[i.status] || i.status)}</span></td>
        <td class="n mono">${i.currency === "USD" ? "US$" : esc(i.currency) + " "}${Number(i.amount).toFixed(2)}</td>
        <td class="lk">${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener">View</a>` : ""}${i.pdf ? `<a href="${esc(i.pdf)}" target="_blank" rel="noopener">PDF</a>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
    } catch (e) {
      box.innerHTML = `<p class="tdl-msg bad">${esc(e.message || "Couldn't load invoices.")} You can also see them in Manage subscription.</p>`;
    }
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
      <h3>${c.accounts ? "Membership" : "Licence"}</h3>
      ${c.accounts ? acctSection(c) : !c.requireLicense ? `<p>No licence is needed on this site.</p>` : lic && TDL.licToken() ? `<p><span class="tdl-status on"><i></i>Active on this device</span></p><p>Checked until ${esc(new Date(lic.exp * 1000).toLocaleDateString())}; it renews automatically while the licence is valid.</p><div class="tdl-row"><button class="tdl-btn" type="button" data-lic-out>Remove licence from this device</button></div>` : `<p>You're using the free preview.</p><div class="tdl-row"><button class="tdl-btn gold" type="button" data-tdl-unlock>Enter a licence key</button></div>`}
      <div class="tdl-foot"><span>General education only. Not financial advice.</span><span style="display:flex;gap:12px">${legalLinks(c)}</span></div>
    </div>`;
    document.body.appendChild(d);
    const inv = d.querySelector("#tdl-inv");
    if (inv) loadInvoices(inv);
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
      if (t.closest("[data-acct-portal]")) { say("Opening the billing portal…"); try { await TDL.account.portal(); } catch (er) { say(er.message || "Couldn't open billing.", "bad"); } return; }
      if (t.closest("[data-acct-profile]")) { close(); try { await TDL.account.profile(); } catch (er) {} return; }
      if (t.closest("[data-acct-out]")) { TDL.account.signOut(); return; }
      if (t.closest("[data-lic-out]")) { LS.del("tdl_lic"); LS.del("tdl_mode"); location.reload(); }
    });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  }
  TDL.openAccount = openDialog;

  /* ---------------- public landing page (signed-out visitors) ----------------
     Everything on it is the Desk's own content: real features, real price settings, real sources. */
  const LAND_FAQ = [
    ["Is this financial advice?", "No. The Desk is general education. It explains how markets, candles, risk and prop firm rules work, and never tells you to buy or sell. Every scenario comes with the level that would prove it wrong."],
    ["What do I get for free?", "The free preview opens the first lessons and the course pages so you can try the teaching style. Membership unlocks every lesson, live prices and news, the AI research team, the trainer, the journal and sync."],
    ["Where does the market data come from?", "Yahoo Finance, Nasdaq, the CFTC, the Fed, the RBA, the ECB, Coinbase and TradingView. Each number shows its source and the Sydney time it was read. Futures quotes can be delayed by about 10 minutes."],
    ["Can I cancel any time?", "Yes. Manage subscription in your account opens Stripe's billing page, where you can cancel, change your card or download invoices. You keep access until the end of the period you paid for."],
    ["Does it work on my phone?", "Yes. The Desk is built for phone and laptop, keeps your progress in sync, and lessons keep playing when you switch apps while the narration is on."],
    ["I'm a complete beginner. Is that OK?", "That is who it is for. The path starts with what a candle is and builds one step at a time to market structure, risk and a written trading plan."],
  ];
  function showLanding(c) {
    mode = "locked";
    html.classList.add("tdl-gated"); html.classList.remove("tdl-boot");
    let g = document.getElementById("tdl-gate");
    if (!g) { g = document.createElement("div"); g.id = "tdl-gate"; document.body.appendChild(g); }
    const fp = c.freePreview || {}, price = c.priceLabel ? esc(c.priceLabel) : "Monthly plan";
    const feats = [
      ["Narrated video lessons", "94 lessons with natural narration, captions, chapters and quizzes, from your first candle to a prop firm plan.", '<path d="M4 5h12v10H4z"/><path d="m9 8 3 2-3 2z"/>'],
      ["AI research team", "Specialist agents read real candles, news and Fed odds, then a lead analyst writes scenarios with invalidation levels. Every number links to its source.", '<circle cx="10" cy="7" r="3"/><path d="M4 17c1-3 3.5-4.5 6-4.5s5 1.5 6 4.5"/>'],
      ["Market Intelligence", "Market pulse, money flow, options, volatility, crypto and gold, central bank news and the economic calendar in one place.", '<path d="M3 15l4-5 3 3 6-7"/><path d="M13 6h3v3"/>'],
      ["Trainer with a bot", "Simulated charts stream candle by candle and pause when a setup forms. Trade against the Trend Rider bot and log every result.", '<rect x="4" y="8" width="3" height="7" rx="1"/><rect x="9" y="5" width="3" height="10" rx="1"/><rect x="14" y="9" width="3" height="6" rx="1"/>'],
      ["Journal and risk tools", "Position size from your stop, R multiples, drawdown and an equity curve, so you see what actually works for you.", '<path d="M5 3h8l3 3v11H5z"/><path d="M8 9h6M8 12h6"/>'],
      ["Phone and laptop, in sync", "Progress, flashcards, notes and journal follow you between devices. Sydney time and US$ everywhere.", '<rect x="3" y="4" width="10" height="9" rx="1.5"/><rect x="13" y="8" width="5" height="9" rx="1.2"/>'],
    ];
    g.innerHTML = `<div class="tdl-land">
      <header class="ld-nav"><div class="ld-wrap ld-navin"><a class="ld-brand" href="#top">${MARK(30)}<b>Kaushal's Trading Desk</b></a>
        <nav class="ld-links" aria-label="Page sections"><a href="#ld-features">Features</a><a href="#ld-how">How it works</a><a href="#ld-pricing">Pricing</a><a href="#ld-faq">FAQ</a></nav>
        <span class="ld-act"><button class="tdl-btn ld-ghost" type="button" data-ld="in">Sign in</button><button class="tdl-btn gold" type="button" data-ld="up">Get started</button></span></div></header>
      <section class="ld-hero" id="top"><div class="ld-wrap ld-herogrid">
        <div class="ld-copy"><span class="tdl-eyebrow">US futures · prop firm path · Sydney time</span>
          <h1>Learn to trade <em>one candle</em> at a time.</h1>
          <p>Narrated lessons, an AI research team on real market data, a trainer that streams charts and a journal that keeps you honest. Built for beginners trading NQ, ES and gold.</p>
          <div class="ld-ctas"><button class="tdl-btn gold ld-big" type="button" data-ld="up">Create your account</button>${fp.enabled ? `<button class="tdl-btn ld-big" type="button" data-ld="preview">Try the free preview</button>` : ""}</div>
          <p class="ld-fine">${price}${c.trialDays ? ` · ${esc(c.trialDays)}-day free trial` : ""} · cancel any time · general education, not financial advice</p></div>
        <div class="ld-shot"><div class="tdl-frame">${SHOW_SVG}<span class="tdl-tag">Illustration</span></div>
          <figure class="ld-photo"><img src="/landing/desk-today.jpg" alt="The Today page of the Desk with live prices, the next lesson and the learning path" width="1400" height="875" loading="eager"></figure></div></div></section>
      <section class="ld-strip" aria-label="Data sources"><div class="ld-wrap"><span>Market data from</span><b>Yahoo Finance</b><b>Nasdaq</b><b>CFTC</b><b>Federal Reserve</b><b>RBA</b><b>ECB</b><b>Coinbase</b><b>TradingView</b></div></section>
      <section class="ld-sec" id="ld-features"><div class="ld-wrap"><span class="tdl-eyebrow">What's inside</span><h2>One calm place to learn, practise and plan.</h2>
        <div class="ld-feats">${feats.map(([t, d, ic], i) => `<article class="ld-feat" style="--i:${i}"><svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><h3>${t}</h3><p>${d}</p></article>`).join("")}</div></div></section>
      <section class="ld-sec ld-alt" id="ld-how"><div class="ld-wrap ld-howgrid">
        <div><span class="tdl-eyebrow">How it works</span><h2>From first candle to a written plan.</h2>
          <ol class="ld-steps"><li><b>Create your account</b><span>Sign up with email or Google. Your progress saves to your account.</span></li>
            <li><b>Follow the path</b><span>11 modules in order. Each lesson is short, narrated and ends with a quick check.</span></li>
            <li><b>Practise and review</b><span>Trade the trainer, ask the AI team about real charts, and journal every trade in R.</span></li></ol></div>
        <figure class="ld-photo ld-tilt"><img src="/landing/desk-lesson.jpg" alt="A lesson page with the video player, chapters and the live price strip" width="1400" height="875" loading="lazy"></figure></div></section>
      <section class="ld-sec" id="ld-pricing"><div class="ld-wrap"><span class="tdl-eyebrow">Pricing</span><h2>Start free. Upgrade when it clicks.</h2>
        <div class="ld-plans">
          <article class="ld-plan"><h3>Free preview</h3><p class="ld-price">US$0</p><ul><li>${fp.enabled ? esc(fp.lessons) : "First"} narrated lessons</li><li>Course pages and flashcards</li><li>No card needed</li></ul>${fp.enabled ? `<button class="tdl-btn block" type="button" data-ld="preview">Try the free preview</button>` : `<button class="tdl-btn block" type="button" data-ld="up">Create a free account</button>`}</article>
          <article class="ld-plan ld-pro">${c.offer ? `<span class="tdl-offer-tag ld-badge">${esc(c.offer.label)}</span>` : `<span class="tdl-offer-tag ld-badge">Most popular</span>`}<h3>Member</h3><p class="ld-price">${price}</p>
            <ul><li>All 94 lessons and the full path</li><li>Live prices, news, odds and calendar</li><li>AI research team and AI coach</li><li>Trainer, journal, sync and invoices</li></ul>
            <button class="tdl-btn gold block" type="button" data-ld="up">${c.trialDays ? `Start your ${esc(c.trialDays)}-day free trial` : "Become a member"}</button><p class="ld-fine">Billed securely by Stripe. Cancel any time.</p></article></div></div></section>
      <section class="ld-sec ld-alt" id="ld-faq"><div class="ld-wrap ld-faqwrap"><span class="tdl-eyebrow">Questions</span><h2>Frequently asked</h2>
        <div class="ld-faq">${LAND_FAQ.map(([q, a]) => `<details><summary>${q}</summary><div><p>${a}</p></div></details>`).join("")}</div></div></section>
      <section class="ld-cta"><div class="ld-wrap"><h2>Your next trade starts with understanding one candle.</h2><button class="tdl-btn gold ld-big" type="button" data-ld="up">Create your account</button></div></section>
      <footer class="ld-foot"><div class="ld-wrap"><span>${MARK(22)} Kaushal's Trading Desk</span><span>General education only. Not financial advice.</span><span class="ld-legal">${legalLinks(c)}</span></div></footer>
    </div>`;
    g.scrollTop = 0;
    g.querySelectorAll("[data-ld]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.ld;
      if (k === "preview") { LS.set("tdl_mode", "preview"); location.reload(); return; }
      showAccount(c, "", k === "up" ? "up" : "in");
      const s = document.getElementById("tdl-gate"); if (s) s.scrollTop = 0;
    }));
    g.querySelectorAll('.ld-nav a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); const t = a.getAttribute("href") === "#top" ? g.querySelector(".ld-hero") : g.querySelector(a.getAttribute("href"));
      if (t) t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }));
    /* reveal sections as they scroll in (they are visible without JS and for reduced motion) */
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { root: g, threshold: 0.12 });
      g.querySelectorAll(".ld-sec, .ld-cta").forEach((s) => { s.classList.add("ld-rv"); io.observe(s); });
    }
    const nav = g.querySelector(".ld-nav");
    g.addEventListener("scroll", () => nav && nav.classList.toggle("sc", g.scrollTop > 12), { passive: true });
  }
  // first visit shows the landing page; "Sign in" (or a link to #signin) goes straight to the form
  const wantsForm = () => /^#(signin|signup)$/.test(START_HASH);
  const landingOr = (c, step) => (wantsForm() ? showAccount(c, "", START_HASH === "#signup" ? "up" : step || "in") : showLanding(c));
  TDL.landing = () => showLanding(TDL.config || {});

  /* ---------------- boot with Clerk ----------------
     Clerk is the source of truth for who is signed in; the site's own tokens only say what
     they've paid for. Signing out of Clerk (here or from Clerk's profile) locks the Desk again. */
  // the site tokens on this device belong to the person signed in to Clerk (not an earlier user)
  function sameClerkUser(C) {
    const a = acctTok(), e = C.user && C.user.primaryEmailAddress && C.user.primaryEmailAddress.emailAddress;
    return !!(a && e && String(a.email || "").toLowerCase() === String(e).toLowerCase());
  }
  async function clerkBoot(c) {
    const previewOk = () => LS.get("tdl_mode") === "preview" && c.freePreview && c.freePreview.enabled;
    const checkout = /[?&]checkout=success\b/.test(location.search);
    if (TDL.licToken() && acctTok() && !checkout) {
      // paid and signed in on this device: open straight away, confirm with Clerk in the background
      mode = "full"; html.classList.remove("tdl-boot"); renewSoon();
      loadClerk(c).then(async (C) => {
        if (!C.user) { await signOutAll(c); location.reload(); return; }
        if (!sameClerkUser(C)) { LS.del("tdl_acct"); LS.del("tdl_lic"); location.reload(); }
      }, () => {});
      return;
    }
    let C;
    try { C = await loadClerk(c); }
    catch (e) { return previewOk() ? startPreview(c) : showAccount(c, e.message, "in"); }
    if (!C.user) { LS.del("tdl_acct"); LS.del("tdl_lic"); return previewOk() ? startPreview(c) : landingOr(c); }
    if (checkout) return acctTok() ? afterCheckout(c) : clerkExchange(C).then(() => afterCheckout(c), () => showAccount(c, "", "in"));
    try {
      const j = sameClerkUser(C) ? await acctMe(false) : await clerkExchange(C);
      if (j && j.lic) { location.reload(); return; }
    } catch (e) {
      if (e.status === 401) { await signOutAll(c); return showAccount(c, "Please sign in again.", "in"); }
      return showAccount(c, e.message, "plan");
    }
    if (previewOk()) return startPreview(c);
    showAccount(c, /[?&]checkout=cancelled\b/.test(location.search) ? "Checkout was cancelled. Nothing was charged." : "", "plan");
  }

  /* ---------------- boot ---------------- */
  onReady(() => {
    wireSyncLabel();
    TDL.getConfig().then((c) => {
      if (!c) { html.classList.remove("tdl-boot"); mode = "full"; return; } // static hosting without the API: just run
      html.classList.toggle("tdl-noai", !(c.ai && c.ai.enabled));
      if (!c.requireLicense) { mode = "full"; html.classList.remove("tdl-boot"); return; }
      if (c.accounts && c.clerk) return clerkBoot(c);
      if (c.accounts && /[?&]checkout=success\b/.test(location.search) && acctTok()) return afterCheckout(c);
      if (c.accounts && !TDL.licToken() && acctTok()) {
        acctMe(false).then((j) => { if (j && j.lic) location.reload(); else if (LS.get("tdl_mode") === "preview" && c.freePreview && c.freePreview.enabled) startPreview(c); else showAccount(c, /[?&]checkout=cancelled\b/.test(location.search) ? "Checkout was cancelled. Nothing was charged." : "", "plan"); },
          () => (acctTok() ? showAccount(c, "", "plan") : landingOr(c)));
        return;
      }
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
