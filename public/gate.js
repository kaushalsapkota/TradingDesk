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
        if (TDL._prefill) { opts.initialValues = { emailAddress: TDL._prefill }; TDL._prefill = ""; }
        if (step === "up") C.mountSignUp(slot, opts); else C.mountSignIn(slot, opts);
        const off = C.addListener(({ user }) => { if (user && document.body.contains(slot)) { try { off && off(); } catch (e) {} proceed(C); } });
      }, (er) => { slot.removeAttribute("aria-busy"); slot.innerHTML = ""; say(er.message, "bad"); TDL.report && TDL.report("signin", "Clerk sign-in did not load: " + er.message); });
    }
    const form = g.querySelector("#tdl-form");
    { const em = g.querySelector("#tdl-email"); if (em && TDL._prefill) { em.value = TDL._prefill; TDL._prefill = ""; } }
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
  /* Hero scene: a sunset over ridges whose skyline is drawn from candles (an illustration, not data) */
  const LD_SCENE = (night) => {
    const W = 1440, H = 640, rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ridge = (seed, base, amp, step) => { const r = rnd(seed); let y = base, d = `M-80 ${H} L-80 ${base}`; for (let x = -80; x <= W + 80 + step; x += step) { y = Math.max(base - amp, Math.min(base + amp * 0.6, y + (r() - 0.52) * amp * 0.55)); d += ` L${x} ${y.toFixed(1)}`; } return d + ` L${W + 80} ${H} Z`; };
    const sr = rnd(4242), stars = night ? Array.from({ length: 110 }, () => { const r = sr; return `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="${(r() * 1.3 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.25).toFixed(2)}"/>`; }).join("") : "";
    const sky = night ? `<stop offset="0" stop-color="#121a33"/><stop offset=".55" stop-color="#3a2f55"/><stop offset="1" stop-color="#7d5a73"/>` : `<stop offset="0" stop-color="#f3c977"/><stop offset=".5" stop-color="#e8a06a"/><stop offset="1" stop-color="#b9707a"/>`;
    const cols = night ? ["#2c2b4a", "#22223b", "#18182b", "#0f101c"] : ["#d89a7a", "#bf7c78", "#9c6474", "#6f4a5e"];
    return `<svg class="ld-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ldsky${night ? "n" : "d"}" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient>
      <radialGradient id="ldsun${night ? "n" : "d"}" cx=".62" cy=".46" r=".34"><stop offset="0" stop-color="${night ? "#c9b6ff" : "#fff3c4"}" stop-opacity="${night ? ".25" : ".95"}"/><stop offset="1" stop-color="${night ? "#c9b6ff" : "#fff3c4"}" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#ldsky${night ? "n" : "d"})"/><rect width="${W}" height="${H}" fill="url(#ldsun${night ? "n" : "d"})"/>${stars}
      <g class="ld-ridges">${[[11, 330, 70, 48], [29, 400, 80, 40], [47, 470, 70, 34], [83, 540, 60, 28]].map(([s, b, a, st], i) => `<path d="${ridge(s, b, a, st)}" fill="${cols[i]}" style="--d:${i}"/>`).join("")}</g></svg>`;
  };
  /* example situations for the hero (education, clearly labelled; no live numbers) */
  const LD_SCEN = [
    ["Breakout", "Example: price just pushed above yesterday's high on a big green candle.", "Before anything, mark where the idea is wrong: below the breakout candle's low. Size the trade from that stop, then wait for the candle to close.", "Is this breakout real?"],
    ["Range day", "Example: price has bounced between the same two levels all morning.", "In a range the edges matter, not the middle. Note both levels, and what a close outside either one would change.", "Why does it keep reversing?"],
    ["News spike", "Example: CPI just came out and NQ moved fast in one minute.", "News makes long wicks and wide spreads. Let the first 5-minute candle close, then read it like any other candle.", "Should I chase this move?"],
  ];
  /* the real narration and captions of "How a candle is born" (public/audio/w-candle.mp3) */
  const LD_LESSON = { id: "w-candle", t: "How a candle is born", ch: [[0, 7.219], [7.219, 6.473], [13.692, 7.347], [21.039, 4.361], [25.4, 9.886], [35.286, 8.499], [43.785, 10.59], [54.375, 13.214]], total: 67.589,
    cap: ["How a candle is born. Watch one candle form tick by tick and see where open, high, low and close come from.",
      "Each candle is one slice of time. These are 1-hour candles, so each one is 60 minutes of trading.",
      "Watch a new hour begin. The price ticks around: first down, then up, then settles. The candle grows as it happens.",
      "Open: the first trade of the hour, at 101.00.",
      "High and low: the furthest price went up (102.60) and down (100.30). These make the thin lines called wicks.",
      "Close: the last trade, at 102.30. Close above open makes it a green (bullish) candle. Buyers won this hour.",
      "The thick part between open and close is the body. Big body = conviction. Long wicks = rejection. That's how you read the fight inside every candle.",
      "Open and close make the body; the high and low are the tips of the wicks. Close above open is a green candle; close below open is red. A big body shows conviction; a long wick shows rejection."],
    names: ["Intro", "One slice of time", "A new hour", "Open", "High and low", "Close", "The body", "Recap"] };
  const LD_QUOTES = [
    ["Big body means conviction. Long wicks mean rejection. That's how you read the fight inside every candle.", "How a candle is born", "Module 2 · Candles"],
    ["Decide where you are wrong before you decide how much to trade. The stop sets the size, not the other way round.", "Risk per trade", "Module 5 · Risk"],
    ["A plan you wrote down on a calm day protects you from the decisions you'd make on a loud one.", "Trading psychology", "Module 9 · Mindset"],
  ];
  /* CME equity and metals futures: Sunday 6 pm to Friday 5 pm New York time, with a one-hour break each day at 5 pm */
  function ldSession() {
    const now = new Date(), f = (o) => new Intl.DateTimeFormat("en-AU", o).format(now);
    const ny = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hour12: false }).formatToParts(now);
    const wd = ny.find((p) => p.type === "weekday").value, h = +ny.find((p) => p.type === "hour").value % 24;
    const open = !(wd === "Sat" || (wd === "Sun" && h < 18) || (wd === "Fri" && h >= 17) || h === 17);
    return { open, syd: f({ timeZone: "Australia/Sydney", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s/g, " ").toLowerCase() };
  }
  const ldWords = (s) => s.split(" ").map((w, i) => `<span style="--w:${i}">${w}</span>`).join(" ");

  function showLanding(c) {
    mode = "locked";
    html.classList.add("tdl-gated"); html.classList.remove("tdl-boot");
    let g = document.getElementById("tdl-gate");
    if (!g) { g = document.createElement("div"); g.id = "tdl-gate"; document.body.appendChild(g); }
    if (!document.getElementById("ld-serif")) { const l = document.createElement("link"); l.id = "ld-serif"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"; document.head.appendChild(l); }
    const fp = c.freePreview || {}, price = c.priceLabel ? esc(c.priceLabel) : "Monthly plan";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = [
      ["Learn the basics", "Short narrated lessons with captions, chapters and a quick check at the end. 11 modules, in order, from your first candle to a prop firm plan."],
      ["Practise on the trainer", "Charts stream candle by candle and pause when a setup forms. Decide long, short or wait, then see how it played out."],
      ["Research with the AI team", "Specialist agents read real candles, news and Fed odds. A lead analyst writes scenarios, each with the level that proves it wrong."],
      ["Plan and journal", "Size every trade from its stop, log it in R, and watch your own equity curve tell you what works."],
    ];
    const mocks = [
      `<div class="ld-m ld-m1"><div class="ld-mh"><b>How a candle is born</b><span>Module 2 · 1:08</span></div><div class="ld-mbar"><i></i></div>
        <ol>${LD_LESSON.names.slice(0, 6).map((n, i) => `<li class="${i < 3 ? "done" : i === 3 ? "now" : ""}"><span>${i + 1}</span>${n}</li>`).join("")}</ol></div>`,
      `<div class="ld-m ld-m2"><div class="ld-mh"><b>Trainer</b><span class="ld-mlive">Auto-play · Normal</span></div><div class="ld-mchart">${SHOW_SVG}</div>
        <p class="ld-mnote"><b>Setup forming.</b> A pattern right at the 20 average in a clear trend.</p><div class="ld-mbtn"><span class="up">Go long</span><span class="dn">Go short</span><span>Let it pass</span></div></div>`,
      `<div class="ld-m ld-m3"><div class="ld-mh"><b>AI research team</b><span>Gold futures</span></div>
        <ul><li><i>T</i><div><b>Technical analyst</b><span>Trend and key levels from the daily and hourly candles <em>[e1]</em></span></div></li>
        <li><i>N</i><div><b>News analyst</b><span>Headlines from the last 24 hours, each linked <em>[e2]</em></span></div></li>
        <li><i>M</i><div><b>Macro analyst</b><span>Fed rate odds and the economic calendar <em>[e3]</em></span></div></li>
        <li class="lead"><i>L</i><div><b>Lead analyst</b><span>Two scenarios, each with its invalidation level and the evidence behind it</span></div></li></ul></div>`,
      `<div class="ld-m ld-m4"><div class="ld-mh"><b>Journal</b><span>Example entries</span></div>
        <table><thead><tr><th>Setup</th><th>Risk</th><th>Result</th></tr></thead><tbody>
        <tr><td>Pullback to 20 average</td><td>1R</td><td class="up">+2.0R</td></tr><tr><td>Range edge fade</td><td>1R</td><td class="dn">−1.0R</td></tr><tr><td>Breakout retest</td><td>1R</td><td class="up">+1.4R</td></tr></tbody></table>
        <svg viewBox="0 0 300 70" class="ld-curve" aria-hidden="true"><path d="M0 60 L60 52 L100 56 L150 38 L190 44 L240 24 L300 14"/></svg></div>`,
    ];
    const navLinks = [["#ld-how", "How it works"], ["#ld-listen", "Lessons"], ["#ld-pricing", "Pricing"], ["#ld-faq", "FAQ"]];
    g.innerHTML = `<div class="tdl-land ld-ember">
      <header class="ld-nav"><div class="ld-wrap ld-navin"><a class="ld-brand" href="#top">${MARK(28)}<b>Trading Desk</b></a>
        <nav class="ld-links" aria-label="Page sections">${navLinks.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
        <span class="ld-act"><button class="ld-signin" type="button" data-ld="in">Sign in</button><button class="ld-pill" type="button" data-ld="up">Get started</button></span></div></header>

      <section class="ld-hero2" id="top"><div class="ld-wrap">
        <a class="ld-announce" href="#ld-how"><i></i>New: Macro and Calendar tab<span class="ld-anx">, with Fed, RBA and ECB news</span><b aria-hidden="true">›</b></a>
        <h1 class="ld-h1">Every candle,<br>explained calmly.</h1>
        <p class="ld-sub">Narrated lessons, a trainer that streams charts and an AI research team on real market data. For beginners trading NQ, ES and gold on prop firm accounts.</p>
        <div class="ld-ctas"><button class="ld-pill ld-lg" type="button" data-ld="up">Get started</button>${fp.enabled ? `<button class="ld-pill ld-lg ld-light" type="button" data-ld="preview">Try the free preview</button>` : ""}</div>
      </div>
      <div class="ld-stage"><div class="ld-scenebox">${LD_SCENE(false)}
        <span class="ld-livepill" id="ldLive"><i></i><span></span></span>
        <div class="ld-chat" aria-live="polite">
          <p class="ld-b ld-sit"><i></i><span id="ldSit"></span></p>
          <div class="ld-b ld-coach"><i></i><div><p id="ldCoach"></p><a href="#ld-how">See how</a></div></div>
          <p class="ld-b ld-ask"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 5v4M5 3v8M8 4v6M11 6v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span id="ldAsk"></span></p>
          <p class="ld-by">Example coaching · <b>${MARK(14)} Trading Desk</b></p>
        </div>
        <div class="ld-tabs" role="tablist" aria-label="Example situations">${LD_SCEN.map((s, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-sc="${i}">${s[0]}</button>`).join("")}</div>
      </div></div></section>

      <section class="ld-marq" aria-label="Market data sources"><p>Market data from eight free sources, each one named next to its numbers</p>
        <div class="ld-mq"><div class="ld-mqt">${[0, 1].map((k) => `<ul${k ? ' aria-hidden="true"' : ""}>${["Yahoo Finance", "Nasdaq", "CFTC", "Federal Reserve", "RBA", "ECB", "Coinbase", "TradingView"].map((s) => `<li>${s}</li>`).join("")}</ul>`).join("")}</div></div></section>

      <section class="ld-sec2" id="ld-how"><div class="ld-wrap">
        <p class="ld-kick"><i></i>The Desk way</p>
        <h2 class="ld-h2 ld-words">${ldWords("Built for traders who want to understand, not copy.")}</h2>
        <div class="ld-canvas">
          <div class="ld-canvas-l"><h3>One path, four habits</h3><p>Everything a beginner needs, in the order it makes sense.</p>
            <ol class="ld-steps2">${steps.map(([t, d], i) => `<li data-st="${i}"${i === 0 ? ' class="on"' : ""}><button type="button"><span>0${i + 1}</span><b>${t}</b></button><p>${d}</p></li>`).join("")}</ol></div>
          <div class="ld-canvas-r"><div class="ld-panelbg">${LD_SCENE(false)}</div><div class="ld-panel"><div class="ld-ph"><span>${MARK(16)} Trading Desk</span><span class="ld-pc"><b id="ldStepN">1</b>/4</span></div>
            <div class="ld-ptabs"><span class="on">Phone</span><span>Laptop</span><span>Synced</span></div>
            <div class="ld-mocks">${mocks.map((m, i) => `<div class="ld-mock${i === 0 ? " on" : ""}" data-mk="${i}">${m}</div>`).join("")}</div><span class="ld-illus">Illustration</span></div></div>
        </div></div></section>

      <section class="ld-sec2 ld-center" id="ld-listen"><div class="ld-wrap">
        <p class="ld-kick"><i></i>Listen in</p>
        <h2 class="ld-h2">Patient, every lesson.<br>Even at 2 a.m.</h2>
        <p class="ld-lede">A real lesson, start to finish: the narration you hear inside the Desk, with captions that follow the voice.</p>
        <div class="ld-listen"><div class="ld-panelbg">${LD_SCENE(false)}</div>
          <div class="ld-player" id="ldPlayer">
            <div class="ld-pl-h"><span class="ld-av">${MARK(34)}</span><div><b>${LD_LESSON.t}</b><span>Module 2 · narrated lesson</span></div><span class="ld-pl-t" id="ldT">0:00</span></div>
            <div class="ld-wave" aria-hidden="true">${Array.from({ length: 64 }, (_, i) => `<i style="--h:${(0.25 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))).toFixed(2)}"></i>`).join("")}</div>
            <div class="ld-tr" id="ldTr">${LD_LESSON.cap.map((s, i) => `<p data-c="${i}"><span>${LD_LESSON.names[i]}</span>${esc(s)}</p>`).join("")}</div>
            <div class="ld-pl-b"><button type="button" class="ld-play" id="ldPlay" aria-label="Play the lesson narration"><svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3.5 1.5v11l9-5.5z"/></svg></button>
              <input type="range" id="ldSeek" min="0" max="${Math.round(LD_LESSON.total * 10)}" value="0" aria-label="Position in the lesson"><span id="ldDur">0:00 / ${Math.floor(LD_LESSON.total / 60)}:${String(Math.round(LD_LESSON.total % 60)).padStart(2, "0")}</span></div>
            <audio id="ldAudio" preload="none" src="/audio/${LD_LESSON.id}.mp3"></audio>
          </div>
          <aside class="ld-side"><h4>Chapter</h4><p class="ld-chap" id="ldChap"><span>1/8</span>${LD_LESSON.names[0]}</p>
            <h4>Check yourself</h4><p class="ld-q">Close above open makes the candle…</p><div class="ld-qa"><button type="button" data-qa="1">Green</button><button type="button" data-qa="0">Red</button></div><p class="ld-qr" id="ldQr" aria-live="polite"></p></aside>
        </div></div></section>

      <section class="ld-sec2" id="ld-stats"><div class="ld-wrap">
        <p class="ld-kick"><i></i>The whole course</p>
        <h2 class="ld-h2">From first candle to a written plan.</h2>
        <div class="ld-stats"><div><s>Scattered videos</s><b data-n="94">94</b><span>Lessons in one path</span></div><div><b data-n="11">11</b><span>Modules, in order</span></div><div><b data-n="105">105</b><span>Narrated recordings</span></div><div><b data-n="8">8</b><span>Free data sources, each named</span></div></div>
      </div></section>

      <section class="ld-sec2 ld-quotes"><div class="ld-wrap ld-qgrid">
        <div><p class="ld-kick"><i></i>From the lessons</p><blockquote id="ldQuote"><span class="ld-qm">“</span><p>${ldWords(LD_QUOTES[0][0])}</p></blockquote></div>
        <div class="ld-qwho" role="tablist" aria-label="Lesson quotes">${LD_QUOTES.map((q, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-q="${i}"><span class="ld-qav">${q[2].match(/\d+/)[0]}</span><span><b>${q[1]}</b><em>${q[2]}</em></span></button>`).join("")}</div>
      </div></section>

      <section class="ld-sec2 ld-center" id="ld-pricing"><div class="ld-wrap"><p class="ld-kick"><i></i>Pricing</p><h2 class="ld-h2">Start free. Upgrade when it clicks.</h2>
        <div class="ld-plans">
          <article class="ld-plan"><h3>Free preview</h3><p class="ld-price">US$0</p><ul><li>${fp.enabled ? esc(fp.lessons) : "First"} narrated lessons</li><li>Course pages and flashcards</li><li>No card needed</li></ul>${fp.enabled ? `<button class="ld-pill ld-light block" type="button" data-ld="preview">Try the free preview</button>` : `<button class="ld-pill ld-light block" type="button" data-ld="up">Create a free account</button>`}</article>
          <article class="ld-plan ld-pro"><span class="tdl-offer-tag ld-badge">${c.offer ? esc(c.offer.label) : "Most popular"}</span><h3>Member</h3><p class="ld-price">${price}</p>
            <ul><li>All 94 lessons and the full path</li><li>Live prices, news, odds and calendar</li><li>AI research team and AI coach</li><li>Trainer, journal, sync and invoices</li></ul>
            <button class="ld-pill block" type="button" data-ld="up">${c.trialDays ? `Start your ${esc(c.trialDays)}-day free trial` : "Become a member"}</button><p class="ld-fine">Billed securely by Stripe. Cancel any time.</p></article></div></div></section>

      <section class="ld-sec2" id="ld-faq"><div class="ld-wrap ld-faqwrap"><p class="ld-kick"><i></i>Questions</p><h2 class="ld-h2">Frequently asked</h2>
        <div class="ld-faq">${LAND_FAQ.map(([q, a]) => `<details><summary>${q}</summary><div><p>${a}</p></div></details>`).join("")}</div></div></section>

      <section class="ld-final"><div class="ld-finalbox">${LD_SCENE(true)}<div class="ld-finalin">
        <p class="ld-kick ld-kick-l"><i></i>Get started</p><h2 class="ld-h2">Calm charts.<br>Clearer plans.</h2>
        <p>Create your account in a minute. Your progress follows you between phone and laptop.</p>
        <form class="ld-mail" id="ldMail"><label class="sr-only" for="ldEmail">Email</label><input id="ldEmail" type="email" autocomplete="email" placeholder="you@example.com" required><button class="ld-pill ld-light" type="submit">Create account</button></form>
        <p class="ld-alt2">Already a member? <button type="button" data-ld="in">Sign in</button></p>
        <ul class="ld-trust"><li>Billing by Stripe</li><li>Cancel any time</li><li>Education only</li></ul></div></div></section>

      <footer class="ld-foot2"><div class="ld-wrap"><div class="ld-fgrid">
        <div class="ld-fbrand"><span>${MARK(24)} <b>Trading Desk</b></span><p>Learn US futures one candle at a time. General education, not financial advice.</p><a class="ld-status" href="/api/health" target="_blank" rel="noopener" id="ldStatus"><i></i><span>Checking status…</span></a></div>
        <div><h5>Learn</h5><a href="#ld-how">How it works</a><a href="#ld-listen">Sample lesson</a><a href="#ld-stats">The course</a><a href="#ld-faq">FAQ</a></div>
        <div><h5>Account</h5><button type="button" data-ld="up">Create account</button><button type="button" data-ld="in">Sign in</button><a href="#ld-pricing">Pricing</a>${fp.enabled ? `<button type="button" data-ld="preview">Free preview</button>` : ""}</div>
        <div><h5>Legal</h5>${legalLinks(c)}</div></div>
        <div class="ld-giant" aria-hidden="true">Trading Desk</div>
        <div class="ld-fbot"><span>© ${new Date().getFullYear()} Kaushal's Trading Desk · Sydney · Powered by Kaushal Sapkota</span><span>US$ · Sydney time</span></div></div></footer>
    </div>`;
    g.scrollTop = 0;
    const $ = (s) => g.querySelector(s), $$ = (s) => g.querySelectorAll(s);
    const go = (k, email) => {
      if (k === "preview") { LS.set("tdl_mode", "preview"); location.reload(); return; }
      stopAll(); TDL._prefill = email || ""; showAccount(c, "", k === "up" ? "up" : "in");
      const s = document.getElementById("tdl-gate"); if (s) s.scrollTop = 0;
    };
    $$("[data-ld]").forEach((b) => b.addEventListener("click", () => go(b.dataset.ld)));
    $("#ldMail").addEventListener("submit", (e) => { e.preventDefault(); go("up", $("#ldEmail").value.trim()); });
    $$('.tdl-land a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); const h = a.getAttribute("href"), t = h === "#top" ? $(".ld-hero2") : $(h);
      if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }));
    const timers = [], alive = () => !!g.querySelector(".ld-ember") && document.contains(g), A = $("#ldAudio");
    const stopAll = () => { timers.forEach(clearInterval); clearInterval(typing); timers.length = 0; g.removeEventListener("scroll", onScroll); A.pause(); };

    /* live pill: the time in Sydney and whether US index and gold futures are trading now */
    const live = () => { const el = $("#ldLive"); if (!el || !document.contains(g)) return stopAll(); const s = ldSession(); el.classList.toggle("closed", !s.open); el.querySelector("span").textContent = `Sydney ${s.syd} · futures ${s.open ? "open" : "closed"}`; };
    live(); timers.push(setInterval(live, 20000));

    /* hero conversation: a situation, then the coach's answer appears word by word */
    let sc = 0, typing = 0;
    const play = (i) => {
      sc = i; clearInterval(typing);
      $$(".ld-tabs [data-sc]").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.sc === i)));
      const [, sit, coach, ask] = LD_SCEN[i], chat = $(".ld-chat");
      $("#ldSit").textContent = sit; $("#ldAsk").textContent = ask;
      chat.classList.remove("show"); void chat.offsetWidth; chat.classList.add("show");
      const words = coach.split(" "), el = $("#ldCoach");
      if (reduce) { el.textContent = coach; return; }
      el.innerHTML = words.map((w) => `<span>${esc(w)}</span>`).join(" ");
      let n = 0; const sp = el.querySelectorAll("span");
      setTimeout(() => { typing = setInterval(() => { if (n >= sp.length) return clearInterval(typing); sp[n++].classList.add("on"); }, 85); }, 900);
    };
    $$(".ld-tabs [data-sc]").forEach((b) => b.addEventListener("click", () => { play(+b.dataset.sc); auto = false; }));
    let auto = !reduce; play(0);
    timers.push(setInterval(() => { if (auto && document.contains(g) && !document.hidden) play((sc + 1) % LD_SCEN.length); }, 11000));

    /* steps: the panel follows the step in view; each step is also a button */
    const setStep = (i) => {
      $$(".ld-steps2 li").forEach((li) => li.classList.toggle("on", +li.dataset.st === i));
      $$(".ld-mock").forEach((m) => m.classList.toggle("on", +m.dataset.mk === i));
      $("#ldStepN").textContent = i + 1;
    };
    $$(".ld-steps2 li button").forEach((b) => b.addEventListener("click", () => setStep(+b.parentNode.dataset.st)));

    /* listen in: the real narration, with the caption of the chapter being spoken */
    const au = $("#ldAudio"), tr = $("#ldTr"), seek = $("#ldSeek"), pl = $("#ldPlayer");
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    const chapAt = (t) => { let k = 0; LD_LESSON.ch.forEach(([st], i) => { if (t >= st - 0.05) k = i; }); return k; };
    let lastK = -1;
    const paint = () => {
      if (!alive()) return;
      const t = au.currentTime || 0, k = chapAt(t);
      $("#ldT").textContent = fmt(t); $("#ldDur").textContent = `${fmt(t)} / ${fmt(LD_LESSON.total)}`;
      if (document.activeElement !== seek) seek.value = Math.round(t * 10);
      if (k !== lastK) {
        lastK = k; tr.querySelectorAll("p").forEach((p) => p.classList.toggle("on", +p.dataset.c === k));
        $("#ldChap").innerHTML = `<span>${k + 1}/8</span>${LD_LESSON.names[k]}`;
        const p = tr.querySelector(`[data-c="${k}"]`); if (p) tr.scrollTo({ top: p.offsetTop - tr.offsetTop - 8, behavior: reduce ? "auto" : "smooth" });
      }
    };
    au.addEventListener("timeupdate", paint);
    const btn = (on) => { if (!alive()) return; pl.classList.toggle("playing", on); const b = $("#ldPlay"); b.setAttribute("aria-label", on ? "Pause the lesson narration" : "Play the lesson narration");
      b.querySelector("path").setAttribute("d", on ? "M3 2h3v10H3zM8 2h3v10H8z" : "M3.5 1.5v11l9-5.5z"); };
    au.addEventListener("play", () => btn(true));
    au.addEventListener("pause", () => btn(false));
    au.addEventListener("ended", () => btn(false));
    au.addEventListener("error", () => { btn(false); $("#ldT").textContent = "Audio unavailable"; });
    $("#ldPlay").addEventListener("click", () => { if (au.paused) { au.play().catch(() => {}); } else au.pause(); });
    seek.addEventListener("input", () => { au.currentTime = seek.value / 10; paint(); });
    tr.addEventListener("click", (e) => { const p = e.target.closest("p[data-c]"); if (!p) return; au.currentTime = LD_LESSON.ch[+p.dataset.c][0] + 0.01; au.play().catch(() => {}); });
    paint();
    $$(".ld-qa button").forEach((b) => b.addEventListener("click", () => {
      const ok = b.dataset.qa === "1"; $$(".ld-qa button").forEach((x) => x.classList.toggle("sel", x === b));
      $("#ldQr").textContent = ok ? "Right. Buyers won that hour: it closed above where it opened." : "Not quite. Close below open is red; close above open is green.";
      $("#ldQr").className = "ld-qr " + (ok ? "ok" : "no");
    }));

    /* quotes from the lessons */
    $$(".ld-qwho [data-q]").forEach((b) => b.addEventListener("click", () => {
      const i = +b.dataset.q; $$(".ld-qwho [data-q]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      const p = $("#ldQuote p"); p.innerHTML = ldWords(LD_QUOTES[i][0]); p.parentNode.classList.remove("in"); void p.offsetWidth; p.parentNode.classList.add("in");
    }));

    /* status: the same health check an uptime monitor reads */
    let statusAsked = false;
    const askStatus = () => {
      if (statusAsked) return; statusAsked = true;
      const st = $("#ldStatus");
      fetch("/api/health", { cache: "no-store" }).then((r) => r.json().then((j) => ({ r, j }))).then(({ r, j }) => {
        const ok = r.ok && j.ok; st.classList.add(ok ? "ok" : "bad");
        st.querySelector("span").textContent = ok ? "All systems normal" : `${(j.checks || []).filter((x) => !x.ok).length || "Some"} part${(j.checks || []).filter((x) => !x.ok).length === 1 ? "" : "s"} degraded`;
      }).catch(() => { st.classList.add("bad"); st.querySelector("span").textContent = "Status unavailable"; });
    };

    /* scroll: sticky nav shadow, headline words light up, sections rise in, the step in view drives the panel */
    const nav = $(".ld-nav"), wordsEls = [...$$(".ld-words")];
    function onScroll() {
      if (!alive()) return stopAll();
      nav.classList.toggle("sc", g.scrollTop > 12);
      const vh = g.clientHeight;
      wordsEls.forEach((h) => { const r = h.getBoundingClientRect(), sp = h.querySelectorAll("span"); const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.45))); const lit = Math.round(p * sp.length); sp.forEach((s, i) => s.classList.toggle("lit", reduce || i < lit)); });
      let best = -1, bd = 1e9; $$(".ld-steps2 li").forEach((li) => { const r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh * 0.5); if (r.top < vh * 0.8 && r.bottom > vh * 0.2 && d < bd) { bd = d; best = +li.dataset.st; } });
      if (best >= 0 && matchMedia("(min-width: 981px)").matches && !$(`.ld-steps2 li.on[data-st="${best}"]`)) setStep(best);
      const f = $(".ld-foot2"); if (f && f.getBoundingClientRect().top < vh + 200) askStatus();
    }
    g.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if ("IntersectionObserver" in window && !reduce) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return; e.target.classList.add("in"); io.unobserve(e.target);
        if (e.target.id === "ld-stats") e.target.querySelectorAll("b[data-n]").forEach((b) => { const n = +b.dataset.n, t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      }), { root: g, threshold: 0.15 });
      $$(".ld-sec2, .ld-marq, .ld-final").forEach((s) => { s.classList.add("ld-rv"); io.observe(s); });
      $("#ldQuote").classList.add("in");
    }
    /* leaving the landing (sign-in form, or the Desk opening) stops its timers and audio */
    const mo = new MutationObserver(() => { if (!g.querySelector(".ld-ember")) { stopAll(); mo.disconnect(); } });
    mo.observe(g, { childList: true });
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
