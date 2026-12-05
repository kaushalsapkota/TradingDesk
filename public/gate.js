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

  /* the Desk's monogram: a gold T whose stem is a candle, and a D; strokes draw in, the candle fills */
  let markN = 0;
  const MARK = (s) => { const id = "tdg" + (++markN);
    return `<svg class="tdl-logo" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="30" y2="28"><stop offset="0" stop-color="#E2C27E"/><stop offset=".55" stop-color="#B8893A"/><stop offset="1" stop-color="#8E6A2C"/></linearGradient></defs>` +
      `<path class="lg-t" d="M3.5 7.5h14" stroke="url(#${id})" stroke-width="2.6" stroke-linecap="round" fill="none"/>` +
      `<path class="lg-w" d="M10.5 7.5v18" stroke="url(#${id})" stroke-width="1.5" stroke-linecap="round" fill="none"/>` +
      `<rect class="lg-c" x="7.6" y="11" width="5.8" height="10.5" rx="1.4" fill="url(#${id})"/>` +
      `<path class="lg-d" d="M19 7.5h2.6a9.25 9.25 0 0 1 0 18.5H19z" stroke="url(#${id})" stroke-width="2.6" stroke-linejoin="round" fill="none"/>` +
      `<circle class="lg-s" cx="24.6" cy="11.4" r="1.1" fill="#fff" opacity="0"/></svg>`; };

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
        <span class="tdl-eyebrow">Trading Desk</span>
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

  // the site opens in the light design (the landing, sign-in and the Desk); a choice in the theme switch is kept
  try { if (!localStorage.getItem("td_theme")) { localStorage.setItem("td_theme", "light"); html.dataset.theme = "light"; } } catch (e) {}
  const START_HASH = location.hash; // read before the Desk's router rewrites unknown addresses like #signup
  let mode = "unknown"; // full | preview | locked
  const cached = TDL.config;
  const tokenNow = !!TDL.licToken();
  const wantsPreview = LS.get("tdl_mode") === "preview";
  // Decide synchronously whether to hide the page while we check, so it never flashes.
  if (!cached || (cached.requireLicense && !tokenNow && !(wantsPreview && cached.freePreview && cached.freePreview.enabled)) || (cached.signInRequired && LS.get("tdl_clerk_in") !== "1")) html.classList.add("tdl-boot");
  if (cached && cached.ai && !cached.ai.enabled) html.classList.add("tdl-noai");

  function gateShell(inner) {
    let g = document.getElementById("tdl-gate");
    if (!g) { g = document.createElement("div"); g.id = "tdl-gate"; document.body.appendChild(g); }
    g.innerHTML = `<div class="tdl-grid"></div><div class="tdl-split">${SHOWCASE}<div class="tdl-side">${inner}</div></div>`;
    return g;
  }
  function legalLinks(c) {
    return `<a href="legal/disclaimer.html">Disclaimer</a><a href="legal/terms.html">Terms</a><a href="legal/privacy.html">Privacy</a>${c && c.supportEmail ? `<a href="mailto:${esc(c.supportEmail)}">Support</a>` : ""}`;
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
    try { if (TDL.sync && TDL.sync.autoAccount) TDL.sync.autoAccount(); } catch (e) {}
  }
  // signing out (or another person signing in) also ends the account's sync on this device
  function dropAcct() { LS.del("tdl_acct"); LS.del("tdl_lic"); const s = getJ("tdl_sync"); if (s && s.member) LS.del("tdl_sync"); LS.del("tdl_sync_optout"); }
  async function acctMe(recheck) {
    const a = acctTok();
    if (!a) return null;
    try { const j = await acctApi("/api/account", { action: "me", recheck: !!recheck }, a.acct); keepTokens(j); return j; }
    catch (e) { if (e.status === 401) dropAcct(); throw e; }
  }
  /* ---------------- Clerk sign-in (when the site sets CLERK_PUBLISHABLE_KEY) ----------------
     Clerk's own form signs people in (email, Google, password reset, verification codes).
     We then trade the Clerk session token for this site's account + licence tokens at
     /api/account {action:"clerk"}, so Stripe, sync and the data endpoints work as before. */
  const clerkLook = () => {
    const d = false; // sign-in always uses the light design, like the landing page
    return {
      variables: d
        ? { colorPrimary: "#C6A66A", colorText: "#F0EDE5", colorTextSecondary: "#A7AFBA", colorBackground: "#11151B", colorInputBackground: "#0B0E12", colorInputText: "#F0EDE5", colorNeutral: "#F0EDE5", colorDanger: "#EF6875", colorSuccess: "#36C995", colorTextOnPrimaryBackground: "#14110A", borderRadius: "12px", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }
        : { colorPrimary: "#9C7B3C", colorText: "#1D232B", colorTextSecondary: "#5E6672", colorBackground: "#FFFFFF", colorInputBackground: "#FFFFFF", colorInputText: "#1D232B", colorNeutral: "#1D232B", colorDanger: "#D24B59", colorSuccess: "#13945F", colorTextOnPrimaryBackground: "#FFFFFF", borderRadius: "12px", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
      elements: { card: { boxShadow: "none", background: "transparent", border: "0", padding: "0" }, rootBox: { width: "100%" }, cardBox: { width: "100%", boxShadow: "none", border: "0", background: "transparent" }, headerTitle: { display: "none" }, headerSubtitle: { display: "none" }, logoBox: { display: "none" }, formButtonPrimary: { fontWeight: 700 }, footer: { background: "transparent" } },
      layout: { socialButtonsPlacement: "top" },
    };
  };
  // Google and Apple sign-in show the app name and logo set in Google Cloud / Apple Developer. Until the site's
  // own credentials are added in Clerk (site.json "socialLogin": true), those buttons are hidden.
  const clerkLookFor = (c) => {
    const L = clerkLook();
    if (c && c.clerk && !c.socialLogin) L.elements = Object.assign({}, L.elements, { socialButtonsRoot: { display: "none" }, socialButtons: { display: "none" }, dividerRow: { display: "none" } });
    return L;
  };

  let clerkP = null;
  function loadClerk(c) {
    if (clerkP) return clerkP;
    // Clerk JS v6 (Core 3): the sign-in screens come in a separate bundle (@clerk/ui@1), loaded first
    // and handed to Clerk.load(). Both are served from the app's own Frontend API host.
    const add = (src, attrs) => new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.async = true; s.crossOrigin = "anonymous";
      Object.entries(attrs || {}).forEach(([k, v]) => s.setAttribute(k, v));
      s.onload = res; s.onerror = () => rej(new Error("Couldn't load the sign-in service. Check your connection and try again."));
      document.head.appendChild(s);
    });
    const host = `https://${c.clerk.frontendApi}/npm`;
    clerkP = (async () => {
      if (!(window.Clerk && typeof window.Clerk.load === "function")) {
        if (!window.__internal_ClerkUICtor) await add(`${host}/@clerk/ui@1/dist/ui.browser.js`);
        await add(`${host}/@clerk/clerk-js@6/dist/clerk.browser.js`, { "data-clerk-publishable-key": c.clerk.publishableKey });
      }
      const C = window.Clerk;
      if (!C || typeof C.load !== "function") throw new Error("The sign-in service didn't start.");
      if (!C.loaded) await C.load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, appearance: clerkLookFor(c), afterSignOutUrl: siteHome(), signInFallbackRedirectUrl: siteHome(), signUpFallbackRedirectUrl: siteHome() });
      return C;
    })();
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
  // the page this copy of the site lives at (on GitHub Pages that is /TradingDesk/, not /)
  function siteHome() { return location.origin + location.pathname.replace(/[^/]*$/, ""); }
  async function signOutAll(c) {
    dropAcct(); LS.del("tdl_mode"); LS.del("tdl_clerk_in"); LS.del("tdl_member");
    // a shared phone or laptop: the next person shouldn't see this person's progress, journal or notes
    try { if (typeof tsWipeLocal === "function") tsWipeLocal(); } catch (e) {}
    try { sessionStorage.removeItem("tdl_plans_seen"); } catch (e) {}
    if (c && c.clerk) { try { const C = await loadClerk(c); if (C.user || C.session) await C.signOut({ redirectUrl: siteHome() }); } catch (e) {} }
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
        <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite">${step === "up" ? (c.requireLicense ? "After you sign up, choose your plan: " + priceTxt(c) + "." : c.clerkBilling ? "Free to join: your account opens the free preview. Membership" + (c.clerkBilling.label ? " (" + esc(c.clerkBilling.label) + (c.clerkBilling.trialDays ? ", " + esc(c.clerkBilling.trialDays) + "-day free trial" : "") + ")" : "") + " unlocks everything." : "Free to join. Your account opens every lesson, the trainer and the journal.") : ""}</p>` : `<form id="tdl-form" novalidate>
          ${step === "up" ? `<label class="tdl-label" for="tdl-name">Name</label><input class="tdl-input" id="tdl-name" autocomplete="name" maxlength="80">` : ""}
          <label class="tdl-label" for="tdl-email">Email</label>
          <input class="tdl-input" id="tdl-email" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" required>
          <label class="tdl-label" for="tdl-pw">Password</label>
          <input class="tdl-input" id="tdl-pw" type="password" autocomplete="${step === "up" ? "new-password" : "current-password"}" minlength="8" required>
          <div class="tdl-row"><button class="tdl-btn gold block" id="tdl-go" type="submit">${step === "up" ? "Create account" : "Sign in"}</button></div>
          <p class="tdl-msg" id="tdl-msg" role="status" aria-live="polite">${step === "up" ? "At least 8 characters. Then choose your plan: " + priceTxt(c) + "." : ""}</p>
        </form>`}
        ${fp.enabled && !(c.clerk && c.signInRequired) ? `<div class="tdl-sep">Not ready yet?</div><div class="tdl-row"><button class="tdl-btn" id="tdl-preview" type="button">Try the free preview</button></div>` : ""}`}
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
        if (!c.requireLicense) { LS.set("tdl_clerk_in", "1"); say("Welcome. Opening the Desk…", "ok"); setTimeout(() => location.reload(), 300); return; }
        try {
          const j = await clerkExchange(C);
          if (j.lic) { say("Welcome. Opening the Desk…", "ok"); LS.del("tdl_mode"); setTimeout(() => location.reload(), 300); return; }
          showAccount(c, "", "plan");
        } catch (er) {
          done = false; say(er.message + " ", "bad");
          if (msg) { const again = document.createElement("button"); again.type = "button"; again.className = "tdl-linkbtn"; again.textContent = "Try again"; again.addEventListener("click", () => proceed(C)); msg.appendChild(again); }
        }
      };
      loadClerk(c).then((C) => {
        if (!document.body.contains(slot)) return;
        if (C.user) return proceed(C);
        slot.innerHTML = "";
        slot.removeAttribute("aria-busy");
        const back = location.origin + location.pathname;
        const opts = { routing: "virtual", forceRedirectUrl: back, signUpForceRedirectUrl: back, signInForceRedirectUrl: back, appearance: clerkLookFor(c) };
        if (TDL._prefill) { opts.initialValues = { emailAddress: TDL._prefill }; TDL._prefill = ""; }
        if (step === "up") C.mountSignUp(slot, opts); else C.mountSignIn(slot, opts);
        const off = C.addListener(({ user }) => { if (user && document.body.contains(slot)) { try { off && off(); } catch (e) {} proceed(C); } });
      }, (er) => {
        slot.removeAttribute("aria-busy");
        // one message on the card (the warning above may already say it), and a way to try again
        slot.innerHTML = `<div class="tdl-row"><button class="tdl-btn block" type="button" data-retry>Try again</button></div>`;
        slot.querySelector("[data-retry]").addEventListener("click", () => location.reload());
        if (!note || note.indexOf(er.message) < 0) say(er.message, "bad");
        TDL.report && TDL.report("signin", "Clerk sign-in did not load: " + er.message);
      });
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
    signOut: async () => { if (TDL._out) return; TDL._out = true; document.documentElement.classList.add("tdl-out"); await signOutAll(TDL.config); location.replace(siteHome()); },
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
    page = page.split("/")[0];
    if (page === "plans") return true;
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
    if (planKey(c)) return `<div class="tdl-lockcard"><span class="tdl-status"><i></i>Members</span>
      <h2>This part of the Desk is for members</h2>
      <p>Your free preview includes the learning path, the first ${esc((c.freePreview || {}).lessons || 0)} video lessons, candlesticks and flashcards. Membership opens everything else: the trainer, journal, live markets, the AI research team and the coach.</p>
      <div class="tdl-row"><button class="tdl-btn gold" type="button" data-tdl-unlock>See plans${c.clerkBilling && c.clerkBilling.label ? " · " + esc(c.clerkBilling.label) : ""}</button><button class="tdl-btn" type="button" data-clerk-profile>My account</button></div></div>`;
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
    b.innerHTML = planKey(c) ? `<span>Free preview</span><button class="tdl-btn gold" type="button" data-tdl-unlock>Become a member</button>` : `<span>Free preview</span><button class="tdl-btn gold" type="button" data-tdl-unlock>Unlock the full Desk</button>`;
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
  // account buttons anywhere in the Desk (Settings card, lock cards, plans); the account dialog handles its own
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-clerk-profile], [data-clerk-billing], [data-acct-out]");
    if (!t || t.closest("#tdl-dialog")) return;
    e.preventDefault();
    if (t.hasAttribute("data-acct-out")) { TDL.account.signOut(); return; }
    const p = document.getElementById("tdl-plans"); if (p) p.remove();
    loadClerk(TDL.config || {}).then((C) => C.openUserProfile && C.openUserProfile({ appearance: clerkLook() }), () => {});
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-tdl-unlock]");
    if (t && TDL.config && planKey(TDL.config) && TDL.clerk) { e.preventDefault(); location.hash = "#plans"; return; }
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
  TDL.openSync = () => openDialog();
  TDL.syncLabel = () => syncLabel();
  function openDialog() {
    const c = TDL.config || {};
    let d = document.getElementById("tdl-dialog");
    if (d) (d._close || (() => d.remove()))();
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
        <p>${(getJ("tdl_sync") || {}).member ? "Synced with your account: sign in on your phone or laptop and your progress is there." : "To add another device, open the Desk there and enter the same sync passphrase."}</p>
        <div class="tdl-row"><button class="tdl-btn gold" type="button" data-sync-now>Sync now</button><button class="tdl-btn" type="button" data-sync-out>Stop syncing on this device</button></div>` : `
        <p>Pick a private sync passphrase and enter the same one on your phone and laptop. Lessons, flashcards, journal and notes then stay in step. No email needed. Keep it secret: anyone with the passphrase can open your synced data.</p>
        <label class="tdl-label" for="tdl-pass">Sync passphrase (12+ characters)</label>
        <input class="tdl-input" id="tdl-pass" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. four random words">
        <p style="margin-top:8px"><button class="tdl-linkbtn" type="button" data-suggest>Suggest a strong passphrase</button></p>
        <div class="tdl-row"><button class="tdl-btn gold" type="button" data-sync-in>Turn on sync</button></div>`}
      <p class="tdl-msg" id="tdl-dmsg" role="status" aria-live="polite"></p>
      <h3>${c.accounts ? "Membership" : "Licence"}</h3>
      ${c.accounts ? acctSection(c) : c.clerk && c.signInRequired ? clerkSection(c) : !c.requireLicense ? `<p>No licence is needed on this site.</p>` : lic && TDL.licToken() ? `<p><span class="tdl-status on"><i></i>Active on this device</span></p><p>Checked until ${esc(new Date(lic.exp * 1000).toLocaleDateString())}; it renews automatically while the licence is valid.</p><div class="tdl-row"><button class="tdl-btn" type="button" data-lic-out>Remove licence from this device</button></div>` : `<p>You're using the free preview.</p><div class="tdl-row"><button class="tdl-btn gold" type="button" data-tdl-unlock>Enter a licence key</button></div>`}
      <div class="tdl-foot"><span>General education only. Not financial advice.</span><span style="display:flex;gap:12px">${legalLinks(c)}</span></div>
    </div>`;
    document.body.appendChild(d);
    const inv = d.querySelector("#tdl-inv");
    if (inv) loadInvoices(inv);
    const msg = d.querySelector("#tdl-dmsg");
    const say = (t, cls) => { msg.className = "tdl-msg " + (cls || ""); msg.textContent = t; };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const close = () => { document.removeEventListener("keydown", onKey); d.remove(); };
    d._close = close;
    document.addEventListener("keydown", onKey);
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
      if (t.closest("[data-sync-out]")) { const r = await TDL.sync.signOut(); if (r && r.superseded) { say("A new sync sign-in started, so sync stays on.", "bad"); return; } say("Sync is off on this device. Your progress stays here."); setTimeout(() => location.reload(), 700); return; }
      if (t.closest("[data-acct-portal]")) { say("Opening the billing portal…"); try { await TDL.account.portal(); } catch (er) { say(er.message || "Couldn't open billing.", "bad"); } return; }
      if (t.closest("[data-acct-profile]")) { close(); try { await TDL.account.profile(); } catch (er) {} return; }
      if (t.closest("[data-acct-out]")) { TDL.account.signOut(); return; }
      if (t.closest("[data-clerk-profile]")) { close(); loadClerk(TDL.config || {}).then((C) => C.openUserProfile && C.openUserProfile({ appearance: clerkLook() }), () => {}); return; }
      if (t.closest("[data-lic-out]")) { LS.del("tdl_lic"); LS.del("tdl_mode"); location.reload(); }
    });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  }
  TDL.openAccount = openDialog;

  /* ---------------- public landing page (signed-out visitors) ----------------
     The page itself lives in landing.js (shared with the artifact preview). */
  function showLanding(c) {
    mode = "locked";
    html.classList.add("tdl-gated"); html.classList.remove("tdl-boot");
    let g = document.getElementById("tdl-gate");
    if (!g) { g = document.createElement("div"); g.id = "tdl-gate"; document.body.appendChild(g); }
    const run = () => window.TDLLanding.render(g, c, {
      legal: legalLinks(c),
      ...(c.staticSite ? { health: false } : {}),
      go: (k, email) => {
        if (k === "preview" && !(c.clerk && c.signInRequired)) { LS.set("tdl_mode", "preview"); location.reload(); return; }
        if (k === "preview") k = "up"; // with sign-in on, the free preview starts with a free account
        TDL._prefill = email || ""; showAccount(c, "", k === "up" ? "up" : "in");
        const s = document.getElementById("tdl-gate"); if (s) s.scrollTop = 0;
      },
    });
    if (window.TDLLanding) run(); else onReady(() => (window.TDLLanding ? run() : showAccount(c, "", "in")));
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
        if (!sameClerkUser(C)) { dropAcct(); location.reload(); }
      }, () => {});
      return;
    }
    let C;
    try { C = await loadClerk(c); }
    catch (e) { return previewOk() ? startPreview(c) : showAccount(c, e.message, "in"); }
    if (!C.user) { dropAcct(); return previewOk() ? startPreview(c) : landingOr(c); }
    if (checkout) return acctTok() && sameClerkUser(C) ? afterCheckout(c) : clerkExchange(C).then(() => afterCheckout(c), () => showAccount(c, "", "in"));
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

  /* ---------------- sign-in-only site (Clerk keys set, no paid plan yet) ----------------
     Visitors see the landing page and sign up or sign in with Clerk; once signed in, the whole
     Desk opens. Clerk stays the source of truth: signing out there locks the Desk again. */
  async function clerkFreeBoot(c) {
    if (wantsForm()) return landingOr(c);
    let C = null;
    try { C = await loadClerk(c); }
    catch (e) { TDL.report && TDL.report("signin", "Clerk did not load: " + e.message); LS.del("tdl_clerk_in"); return showAccount(c, e.message, "in"); }
    if (C.user) {
      LS.set("tdl_clerk_in", "1");
      TDL.clerkUser = C.user; TDL.clerk = C;
      const st = await memberState(C, c); TDL.member = st;
      C.addListener(({ user }) => {
        if (!user && LS.get("tdl_clerk_in") === "1") { LS.del("tdl_clerk_in"); location.reload(); return; }
        if (user) { TDL.clerkUser = user; linkProfile(C); repaintSettings(); }
        // a new subscription unlocks the whole Desk straight away
        if (st.gated && !st.member && hasPlan(C, c)) { LS.set("tdl_member", "1"); location.reload(); }
      });
      onReady(() => { linkProfile(C); wireSignOut(c); wireProfileSave(); wireSettings(c); [1500, 5000].forEach((t) => setTimeout(() => linkProfile(C), t)); });
      if (st.gated && !st.member) {
        LS.del("tdl_member");
        startPreview(c);
        // right after signing up (or from a "See plans" link), show the plans once
        let seen = false; try { seen = sessionStorage.getItem("tdl_plans_seen") === "1"; } catch (e) {}
        if (!seen || /^#plans$/.test(START_HASH)) { try { sessionStorage.setItem("tdl_plans_seen", "1"); } catch (e) {} setTimeout(() => { location.hash = "#plans"; }, 400); }
        return;
      }
      if (st.gated) LS.set("tdl_member", "1");
      mode = "full"; html.classList.remove("tdl-boot");
      return;
    }
    LS.del("tdl_clerk_in"); LS.del("tdl_member"); landingOr(c);
  }

  /* ---------------- membership with Clerk Billing ----------------
     Plans live in the Clerk Dashboard (Billing). When the site names a plan (site.json "billing.plan",
     or CLERK_BILLING_PLAN on Vercel) and that plan exists, signed-in people without it get the free
     preview and a pricing table; members get everything. If no plan exists yet, nobody is locked out. */
  const planKey = (c) => (c.clerkBilling && c.clerkBilling.plan) || "";
  const hasPlan = (C, c) => { try { return !!(C.session && C.session.checkAuthorization && C.session.checkAuthorization({ plan: planKey(c) })); } catch (e) { return false; } };
  async function memberState(C, c) {
    if (!planKey(c)) return { gated: false, member: true };
    let plans = null;
    try { const res = C.billing && C.billing.getPlans ? await C.billing.getPlans({ for: "user" }) : null; plans = res && (res.data || res); }
    catch (e) { return { gated: true, member: hasPlan(C, c), plan: null, lookupFailed: true }; }
    if (!Array.isArray(plans) || !plans.length) return { gated: false, member: true, noPlans: true };
    const plan = plans.find((p) => p.slug === planKey(c)) || null;
    return { gated: true, member: hasPlan(C, c), plan };
  }
  function showClerkPlans(c) {
    const C = TDL.clerk; if (!C) return;
    let d = document.getElementById("tdl-plans"); if (d) { if (d._close) d._close(); d.remove(); }
    d = document.createElement("div"); d.id = "tdl-plans"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "tdl-plans-h");
    const cb = c.clerkBilling || {};
    d.innerHTML = `<div class="tdl-plans-card"><button class="tdl-plans-x" type="button" aria-label="Close">×</button>
      <div class="tdl-plans-top">${MARK(40)}<div><small>Membership</small><h2 id="tdl-plans-h">Choose your plan</h2></div></div>
      <p class="tdl-plans-sub">Every lesson, the trainer and journal, live markets, the AI research team and the coach.${cb.trialDays ? ` Start with a ${esc(cb.trialDays)}-day free trial.` : ""} Cancel any time from your profile.</p>
      <div class="tdl-plans-slot" id="tdl-plans-slot" aria-busy="true"><div class="tdl-skel"></div></div>
      <div class="tdl-plans-foot"><button class="tdl-btn" type="button" data-tdl-plans-close>Continue with the free preview</button><button class="tdl-linkbtn" type="button" data-clerk-profile>Manage subscription</button></div>
      <p class="tdl-plans-fine">Payments are processed securely by Stripe through Clerk. General education only, not financial advice.</p></div>`;
    document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add("in"));
    const slot = d.querySelector("#tdl-plans-slot");
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const close = () => { document.removeEventListener("keydown", onKey); try { C.unmountPricingTable && C.unmountPricingTable(slot); } catch (e) {} d.classList.remove("in"); setTimeout(() => d.remove(), 250); };
    d._close = close;
    document.addEventListener("keydown", onKey);
    d.querySelector(".tdl-plans-x").onclick = close; d.querySelector("[data-tdl-plans-close]").onclick = close;
    d.addEventListener("click", (e) => { if (e.target === d) close(); });
    try {
      slot.innerHTML = ""; slot.removeAttribute("aria-busy");
      C.mountPricingTable(slot, { appearance: clerkLook(), forOrganizations: false, newSubscriptionRedirectUrl: location.origin + location.pathname + "#home" });
    } catch (e) { slot.innerHTML = `<p class="tdl-msg bad">Plans couldn't load: ${esc(e.message)}</p>`; }
  }
  TDL.showPlans = () => { location.hash = "#plans"; };
  // the plans page mounts Clerk's pricing table in the page itself
  TDL.mountPlans = (slot) => {
    const C = TDL.clerk, c = TDL.config || {};
    if (!C || !planKey(c) || typeof C.mountPricingTable !== "function") return false;
    try { C.mountPricingTable(slot, { appearance: clerkLook(), forOrganizations: false, newSubscriptionRedirectUrl: location.origin + location.pathname + "#settings/billing" }); return true; } catch (e) { return false; }
  };
  TDL.unmountPlans = (slot) => { try { TDL.clerk && TDL.clerk.unmountPricingTable && TDL.clerk.unmountPricingTable(slot); } catch (e) {} };
  TDL.planHTML = () => planHTML();
  TDL.accountHTML = () => accountBlockHTML();
  TDL.signInMethod = () => signInMethod(TDL.clerkUser);
  // the plan shown next to the name in the account menu
  TDL.planBadge = () => { const st = TDL.member || {}; if (!TDL.clerkUser) return ""; if (!st.gated) return st.noPlans ? "" : "Member"; return st.member ? ((TDL.subscription && TDL.subscription.item && TDL.subscription.item.planName) || "Member") : "Free"; };
  // where you're signed in (Clerk sessions)
  TDL.sessions = async () => {
    const u = TDL.clerkUser, C = TDL.clerk; if (!u || typeof u.getSessions !== "function") return null;
    const list = await u.getSessions();
    return (list || []).filter((x) => x.status === "active" || !x.status).map((x) => {
      const a = x.latestActivity || {};
      return { id: x.id, current: !!(C.session && C.session.id === x.id), browser: [a.browserName, a.browserVersion && String(a.browserVersion).split(".")[0]].filter(Boolean).join(" "), device: a.deviceType || (a.isMobile ? "Phone" : "Computer"), mobile: !!a.isMobile, place: [a.city, a.country].filter(Boolean).join(", "), signedIn: x.createdAt || null, lastActive: x.lastActiveAt || null, revoke: () => x.revoke() };
    });
  };
  TDL.updateName = async (first, last) => { const u = TDL.clerkUser; if (!u || typeof u.update !== "function") throw new Error("Sign in first"); await u.update({ firstName: first, lastName: last }); linkProfile(TDL.clerk); };
  TDL.setPhoto = async (file) => { const u = TDL.clerkUser; if (!u || typeof u.setProfileImage !== "function") throw new Error("Sign in first"); await u.setProfileImage({ file }); try { await u.reload(); } catch (e) {} linkProfile(TDL.clerk); };
  TDL.openProfile = (path) => loadClerk(TDL.config || {}).then((C) => C.openUserProfile && C.openUserProfile({ appearance: clerkLook() }), () => {});

  /* ---------------- one account everywhere: the Clerk profile drives the Desk profile ---------------- */
  function linkProfile(C) {
    const w = TDL.who ? TDL.who() : null; if (!w || !TDL.clerkUser || !w.name || w.name === "You") return;
    let changed = false;
    try {
      // the greeting and display name come from the account
      if (typeof S !== "undefined" && S.settings && S.settings.name !== w.name) { S.settings.name = w.name; if (typeof save === "function") save(); changed = true; }
    } catch (e) {}
    try {
      // the Desk's private profile shows the same name, email and photo
      if (typeof TSPF !== "undefined" && TSPF) {
        TSPF.me = Object.assign({}, TSPF.me || {}, { name: w.name, email: w.email, avatarUrl: w.avatar });
        if (TSPF.data && TSPF.data.name !== w.name) {
          TSPF.data.name = w.name; changed = true;
          if (TSPF.id && typeof pfSave === "function") pfSave(Object.assign({}, TSPF.data)).catch(() => {});
          try { localStorage.setItem("td_pname", w.name.split(/\s+/)[0]); } catch (e) {}
        }
        if (typeof tsPaintAll === "function") tsPaintAll();
      }
    } catch (e) {}
    if (changed) { try { if (typeof render === "function" && !(typeof busyPage === "function" && busyPage())) render(); } catch (e) {} }
  }
  // a name typed in the Desk's profile goes back to the account, so both always match
  function wireProfileSave() {
    try {
      if (typeof pfSave !== "function" || pfSave.__tdl) return;
      const orig = pfSave;
      const wrapped = async function (v) {
        const out = await orig.apply(this, arguments);
        const u = TDL.clerkUser, name = v && String(v.name || "").trim();
        if (u && name && TDL.who && name !== TDL.who().name && typeof u.update === "function") {
          const parts = name.split(/\s+/);
          try { await u.update({ firstName: parts[0], lastName: parts.slice(1).join(" ") }); } catch (e) {}
        }
        return out;
      };
      wrapped.__tdl = true; window.pfSave = wrapped;
    } catch (e) {}
  }
  // signing out anywhere in the Desk signs out of the account too
  function wireSignOut(c) {
    try {
      if (typeof tsSignOut === "function" && !tsSignOut.__tdl) {
        const orig = tsSignOut;
        const wrapped = function () { const r = orig.apply(this, arguments); signOutAll(c).then(() => { LS.del("tdl_clerk_in"); LS.del("tdl_member"); }); return r; };
        wrapped.__tdl = true; window.tsSignOut = wrapped;
      }
    } catch (e) {}
  }
  /* ---------------- Settings: "Sign-in & security" is the account; "Plan & billing" is the membership ---------------- */
  const fmtDate = (d) => { const t = d instanceof Date ? d : new Date(d); return isNaN(t) ? "" : t.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Sydney" }); };
  const signInMethod = (u) => { const ext = u && u.externalAccounts && u.externalAccounts[0]; return ext ? ("Signed in with " + String(ext.provider || "").replace(/^oauth_/, "").replace(/^./, (x) => x.toUpperCase())) : "Signed in with email"; };
  function accountBlockHTML() {
    const w = TDL.who(), u = TDL.clerkUser;
    const avatar = /^https:\/\//.test(w.avatar || "") ? `<img src="${esc(w.avatar)}" alt="" width="52" height="52">` : `<span class="tdl-acct-av">${esc((w.name || "?").slice(0, 1).toUpperCase())}</span>`;
    const since = u && u.createdAt ? fmtDate(u.createdAt) : "";
    return `<div class="tdl-acct" aria-label="Your account"><div class="tdl-acct-who">${avatar}<div><b>${esc(w.name)}</b><span>${esc(w.email || "")}</span></div>
      <span class="tdl-acct-plan on"><i></i>${esc(signInMethod(u))}</span></div>
      <div class="tdl-acct-row"><button class="tdl-btn gold" type="button" data-clerk-profile>Manage account and security</button><button class="tdl-btn" type="button" data-acct-out>Sign out</button></div>
      <p class="tdl-acct-note">Your name, email, password, two-step verification and signed-in devices are managed in your account${since ? ` (member since ${esc(since)})` : ""}. Signing out ends your session on every page and clears this device's copy of the Desk.</p></div>`;
  }
  function planHTML() {
    const c = TDL.config || {}, st = TDL.member || {}, cb = c.clerkBilling || {}, sub = TDL.subscription, fp = c.freePreview || {};
    const price = cb.label || c.priceLabel || "Monthly plan", trial = +(cb.trialDays || c.trialDays || 0);
    // the same two plans and wording as the landing page's Pricing section
    const memberFeats = ["All 94 lessons and the full path", "Live prices, news, odds and calendar", "AI research team and AI coach", "Trainer, journal, sync and invoices"];
    const freeFeats = [`${fp.lessons || 3} narrated lessons`, "Course pages and flashcards", "No card needed"];
    let now, actions, note;
    if (st.gated && st.member) {
      const it = sub && sub.item;
      const when = it && it.periodEnd ? (it.trial ? "Trial ends " : it.canceled ? "Access until " : "Renews ") + fmtDate(it.periodEnd) : "";
      now = { name: (it && it.planName) || "Member", line: [it && it.price ? it.price : price, when].filter(Boolean).join(" · "), badge: it && it.trial ? "Free trial" : it && it.canceled ? "Cancels at period end" : "Active", on: true };
      actions = `<button class="tdl-btn gold" type="button" data-clerk-billing>Manage subscription</button><button class="tdl-btn" type="button" data-clerk-billing>Payment method and invoices</button>`;
      note = "Change your card, see and download invoices, or cancel in Manage subscription. If you cancel, you keep access until the end of the period you've paid for.";
    } else if (st.gated) {
      now = { name: "Free preview", line: freeFeats.join(" · "), badge: "Free", on: false };
      actions = `<button class="tdl-btn gold" type="button" data-tdl-unlock>Upgrade to Member · ${esc(price)}</button>${trial ? `<span class="tdl-plan-trial">${esc(trial)}-day free trial</span>` : ""}`;
      note = trial ? "Billed securely by Stripe. Cancel any time. Your card is only charged after the free trial." : "Billed monthly by Stripe from the day you subscribe. Cancel any time and keep access until the end of the month you paid for.";
    } else {
      now = { name: "Full access", line: st.noPlans ? "Everything is open to your account while membership checkout is being switched on." : "Everything is open to your account.", badge: "Active", on: true };
      actions = ""; note = st.noPlans ? "When checkout opens, this is where you'll upgrade, change your card and download invoices." : "";
    }
    const offer = !(st.gated && st.member) ? `<div class="tdl-plan-offer"><div><small>Member</small><b>${esc(price)}</b>${trial ? `<span>${esc(trial)}-day free trial</span>` : ""}</div>
      <ul class="tdl-plan-feats">${memberFeats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>` : `<ul class="tdl-plan-feats">${memberFeats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`;
    return `<div class="tdl-plan">
      <div class="tdl-plan-now"><div><small>Current plan</small><b>${esc(now.name)}</b><span>${esc(now.line)}</span></div><span class="tdl-acct-plan${now.on ? " on" : ""}"><i></i>${esc(now.badge)}</span></div>
      ${actions ? `<div class="tdl-acct-row">${actions}</div>` : ""}
      ${offer}
      ${note ? `<p class="tdl-acct-note">${esc(note)}</p>` : ""}</div>`;
  }
  // the current subscription, for renewal and trial dates (Clerk Billing); quietly skipped if unavailable
  async function loadSubscription() {
    const C = TDL.clerk; if (!C || !C.billing || typeof C.billing.getSubscription !== "function") return;
    try {
      const sub = await C.billing.getSubscription({});
      const items = (sub && (sub.subscriptionItems || sub.items)) || [];
      const it = items.find((x) => x && x.plan && x.plan.slug === planKey(TDL.config || {})) || items[0];
      if (!it) return;
      const fee = it.plan && (it.plan.fee || it.plan.amount);
      TDL.subscription = { item: { planName: it.plan && it.plan.name, price: fee && fee.amountFormatted ? `${fee.currencySymbol || "US$"}${fee.amountFormatted} a ${it.planPeriod === "annual" ? "year" : "month"}` : "", periodEnd: it.periodEnd || it.periodEndDate || null, trial: !!(it.isFreeTrial || it.freeTrialEndsAt), canceled: !!(it.canceledAt || it.canceledAtDate) } };
      repaintSettings();
    } catch (e) {}
  }
  function repaintSettings() {
    document.querySelectorAll('[data-body="plan"]').forEach((b) => { b.innerHTML = planHTML(); });
    document.querySelectorAll('[data-body="security"] .tdl-acct').forEach((b) => { b.outerHTML = accountBlockHTML(); });
  }
  function wireSettings(c) {
    // one place for the account (Sign-in & security) and a Plan & billing section, like any subscription app
    window.TS_EXTRA = { secs: [["plan", "Plan & billing", "card", "security"]], body: { plan: planHTML }, hide: ["notif"], subs: { plan: "Your membership, payment method and invoices.", security: "Your account, PIN lock and signing out." } };
    // the account lives in Settings > Account (v12s.js); the PIN lock stays in Privacy & security
    loadSubscription();
    try { if (typeof route !== "undefined" && /^(settings|profile)$/.test(route.page) && typeof render === "function") render(); } catch (e) {}
  }

  const clerkSection = (c) => {
    const u = TDL.clerkUser, e = u && u.primaryEmailAddress && u.primaryEmailAddress.emailAddress;
    return `<p><span class="tdl-status on"><i></i>Signed in</span>${e ? ` as <b>${esc(e)}</b>` : ""}</p><div class="tdl-row"><button class="tdl-btn" type="button" data-clerk-profile>Manage account</button><button class="tdl-btn" type="button" data-acct-out>Sign out</button></div>`;
  };

  /* ---------------- boot ---------------- */
  onReady(() => {
    wireSyncLabel();
    TDL.getConfig().then((c) => {
      if (!c) { html.classList.remove("tdl-boot"); mode = "full"; return; } // static hosting without the API: just run
      html.classList.toggle("tdl-noai", !(c.ai && c.ai.enabled));
      if (!c.requireLicense && c.clerk && c.signInRequired) return clerkFreeBoot(c);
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
    window.addEventListener("load", () => { if (!(TDL.config && TDL.config.staticSite)) navigator.serviceWorker.register("./sw.js").catch(() => {}); });
  }
})();
