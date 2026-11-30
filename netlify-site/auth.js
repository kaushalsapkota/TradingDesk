/*
 * Trading Desk sign-in (Supabase Auth).
 *
 * The whole Desk sits behind this screen: nothing shows until Supabase confirms a session.
 * Email + password (with "forgot password"), and Google when it is switched on in Supabase.
 * The access token is sent to /api/* (runtime-shim.js reads TDAuth.token()), and every data
 * function checks it with Supabase before answering, so the gate is enforced on the server too.
 *
 * Loaded right after runtime-shim.js and gate.js, before the Desk's own scripts.
 */
(function () {
  "use strict";
  const html = document.documentElement;
  const SB_LIB = "/vendor/supabase-js-2.45.4.min.js";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const onReady = (fn) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, { once: true }) : fn());
  const MARK = '<svg width="42" height="42" viewBox="0 0 64 64" aria-hidden="true"><rect x="1" y="1" width="62" height="62" rx="15" fill="#11151B" stroke="#C6A66A" stroke-opacity=".45" stroke-width="2"/><path d="M23 12v40" stroke="#EF6875" stroke-width="3" stroke-linecap="round"/><rect x="17" y="20" width="12" height="20" rx="2.5" fill="#EF6875"/><path d="M41 9v40" stroke="#C6A66A" stroke-width="3" stroke-linecap="round"/><rect x="35" y="15" width="12" height="24" rx="2.5" fill="#C6A66A"/></svg>';

  html.classList.add("ta-wait"); // hide the Desk until we know who is here

  let readyResolve;
  const readyP = new Promise((r) => (readyResolve = r));
  const A = (window.TDAuth = {
    client: null,
    session: null,
    user: null,
    token: () => (A.session && A.session.access_token) || null,
    // API calls wait here until someone is signed in, so nothing fails behind the sign-in screen.
    whenReady: () => readyP,
    // After a 401 (token expired while the tab slept): get a fresh token once.
    async refresh() {
      if (!A.client) return null;
      try { const { data } = await A.client.auth.refreshSession(); if (data && data.session) { A.session = data.session; return A.token(); } } catch (e) {}
      return null;
    },
    name() {
      const u = A.user || {};
      const m = u.user_metadata || {};
      const n = m.full_name || m.name || m.display_name || (u.email || "").split("@")[0].replace(/[._-]+/g, " ");
      return String(n || "Trader").trim();
    },
    signOut: async () => {
      try { await A.client.auth.signOut(); } catch (e) {}
      try { Object.keys(localStorage).filter((k) => /^sb-.*-auth-token$/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
      location.replace(location.pathname);
    },
  });

  /* ---------------------------------------------------------------- UI */
  let gate = null, view = "signin", providers = { google: false, email: true }, recovery = false;

  function shell(inner) {
    if (!gate) { gate = document.createElement("div"); gate.id = "ta-auth"; document.body.appendChild(gate); }
    html.classList.add("ta-locked");
    html.classList.remove("ta-wait");
    gate.innerHTML = `<div class="ta-grid"></div><main class="ta-card" role="dialog" aria-modal="true" aria-labelledby="ta-h">
      <div class="ta-mark">${MARK}<div><small>Learn · Practise · Plan</small><b>Kaushal's Trading Desk</b></div></div>${inner}
      <p class="ta-legal"><a href="/legal/disclaimer.html">Disclaimer</a><a href="/legal/terms.html">Terms</a><a href="/legal/privacy.html">Privacy</a></p>
      <p class="ta-by">Powered by <b>Kaushal Sapkota</b></p></main>`;
    return gate;
  }
  const msg = (t, bad) => { const m = gate && gate.querySelector("#ta-msg"); if (m) { m.textContent = t || ""; m.className = "ta-msg" + (bad ? " bad" : t ? " ok" : ""); } };
  const busy = (on) => gate && gate.querySelectorAll("button,input").forEach((b) => (b.disabled = !!on));

  function showError(title, text) {
    shell(`<h1 id="ta-h">${esc(title)}</h1><p class="ta-lead">${esc(text)}</p><button class="ta-primary" id="ta-retry">Try again</button>`);
    gate.querySelector("#ta-retry").onclick = () => location.reload();
  }

  function showForm() {
    if (recovery) return showNewPassword();
    const up = view === "signup", forgot = view === "forgot";
    const google = providers.google && !forgot
      ? `<button type="button" class="ta-google" id="ta-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button><div class="ta-or"><span>or with email</span></div>`
      : "";
    shell(`
      <h1 id="ta-h">${forgot ? "Reset your <em>password</em>" : up ? "Create your <em>account</em>" : "Welcome <em>back</em>"}</h1>
      <p class="ta-lead">${forgot ? "Enter your email and we'll send you a link to choose a new password." : up ? "Lessons, practice trainer, journal and live market data, in one place." : "Sign in to open your trading desk."}</p>
      ${forgot ? "" : `<div class="ta-tabs" role="tablist"><button type="button" role="tab" data-v="signin" aria-selected="${!up}">Sign in</button><button type="button" role="tab" data-v="signup" aria-selected="${up}">Create account</button></div>`}
      ${google}
      <form id="ta-form" novalidate>
        ${up ? `<label for="ta-name">Your name</label><input id="ta-name" autocomplete="name" maxlength="80" required placeholder="Full name">` : ""}
        <label for="ta-email">Email</label><input id="ta-email" type="email" autocomplete="email" required placeholder="you@example.com">
        ${forgot ? "" : `<label for="ta-pass">Password</label><div class="ta-pw"><input id="ta-pass" type="password" autocomplete="${up ? "new-password" : "current-password"}" minlength="8" required placeholder="${up ? "At least 8 characters" : "Your password"}"><button type="button" class="ta-eye" aria-label="Show password">Show</button></div>`}
        <button class="ta-primary" type="submit">${forgot ? "Send reset link" : up ? "Create account" : "Sign in"}</button>
      </form>
      <div id="ta-msg" class="ta-msg" role="status" aria-live="polite"></div>
      <p class="ta-alt">${forgot ? `<a href="#" data-v="signin">Back to sign in</a>` : up ? "" : `<a href="#" data-v="forgot">Forgot your password?</a>`}</p>`);

    gate.querySelectorAll("[data-v]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); view = b.dataset.v; showForm(); }));
    const eye = gate.querySelector(".ta-eye");
    if (eye) eye.onclick = () => { const p = gate.querySelector("#ta-pass"); const s = p.type === "password"; p.type = s ? "text" : "password"; eye.textContent = s ? "Hide" : "Show"; };
    const g = gate.querySelector("#ta-google");
    if (g) g.onclick = async () => {
      busy(true); msg("Opening Google…");
      const { error } = await A.client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
      if (error) { busy(false); msg(error.message, true); }
    };
    gate.querySelector("#ta-form").onsubmit = async (e) => {
      e.preventDefault();
      const email = gate.querySelector("#ta-email").value.trim();
      const pass = gate.querySelector("#ta-pass") ? gate.querySelector("#ta-pass").value : "";
      const name = gate.querySelector("#ta-name") ? gate.querySelector("#ta-name").value.trim() : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg("Enter a valid email address.", true);
      if (up && name.length < 2) return msg("Enter your name.", true);
      if (!forgot && pass.length < (up ? 8 : 1)) return msg(up ? "Use at least 8 characters for your password." : "Enter your password.", true);
      busy(true); msg(forgot ? "Sending…" : up ? "Creating your account…" : "Signing in…");
      try {
        if (forgot) {
          const { error } = await A.client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
          if (error) throw error;
          busy(false); msg("If that email has an account, a reset link is on its way. Check your inbox (and spam).");
        } else if (up) {
          const { data, error } = await A.client.auth.signUp({ email, password: pass, options: { data: { full_name: name, name }, emailRedirectTo: location.origin + "/" } });
          if (error) throw error;
          if (data.session) return; // auto-confirm: onAuthStateChange opens the Desk
          busy(false); view = "signin"; showForm();
          msg("Account created. We've emailed you a confirmation link. Open it, then sign in here.");
        } else {
          const { error } = await A.client.auth.signInWithPassword({ email, password: pass });
          if (error) throw error;
        }
      } catch (err) {
        busy(false);
        const m = String((err && err.message) || err || "Something went wrong.");
        msg(/invalid login/i.test(m) ? "Wrong email or password." : /not confirmed/i.test(m) ? "Please confirm your email first. Check your inbox for the link." : /rate limit|too many/i.test(m) ? "Too many attempts. Please wait a minute and try again." : m, true);
      }
    };
    setTimeout(() => { const f = gate.querySelector(up ? "#ta-name" : "#ta-email"); if (f) f.focus(); }, 30);
  }

  function showNewPassword() {
    shell(`<h1 id="ta-h">Choose a new <em>password</em></h1><p class="ta-lead">You're signed in from your reset link. Pick a new password to finish.</p>
      <form id="ta-form" novalidate><label for="ta-pass">New password</label><input id="ta-pass" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters">
      <button class="ta-primary" type="submit">Save password</button></form><div id="ta-msg" class="ta-msg" role="status"></div>`);
    gate.querySelector("#ta-form").onsubmit = async (e) => {
      e.preventDefault();
      const pass = gate.querySelector("#ta-pass").value;
      if (pass.length < 8) return msg("Use at least 8 characters.", true);
      busy(true); msg("Saving…");
      const { error } = await A.client.auth.updateUser({ password: pass });
      if (error) { busy(false); return msg(error.message, true); }
      recovery = false; msg("Password updated."); setTimeout(open, 600);
    };
  }

  /* ---------------------------------------------------------------- signed in */
  let opened = false;
  function open() {
    if (recovery) return showNewPassword();
    if (gate) { gate.remove(); gate = null; }
    html.classList.remove("ta-wait", "ta-locked");
    readyResolve();
    if (opened) { paintAccount(); return; }
    opened = true;
    try {
      if (typeof S !== "undefined" && S.settings && !S.settings.name) { S.settings.name = A.name(); if (typeof render === "function") render(); }
    } catch (e) {}
    paintAccount();
    document.dispatchEvent(new CustomEvent("ta-auth", { detail: { user: A.user } }));
  }
  function paintAccount() {
    const f = document.getElementById("ta-foot");
    if (!f) return;
    const who = f.querySelector(".ta-who");
    who.innerHTML = A.user ? `<span title="${esc(A.user.email || "")}">Signed in as <b>${esc(A.name())}</b></span><button type="button" id="ta-out">Sign out</button>` : "";
    const b = who.querySelector("#ta-out");
    if (b) b.onclick = () => A.signOut();
  }

  /* footer on every page of the Desk */
  onReady(() => {
    if (document.getElementById("ta-foot")) return;
    const f = document.createElement("footer");
    f.id = "ta-foot";
    f.innerHTML = `<span class="ta-who"></span><span class="ta-pb">Powered by <b>Kaushal Sapkota</b></span>`;
    document.body.appendChild(f);
    paintAccount();
  });

  /* ---------------------------------------------------------------- boot */
  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = SB_LIB; s.async = true;
      s.onload = res; s.onerror = () => rej(new Error("lib"));
      document.head.appendChild(s);
    });
  }

  async function boot() {
    const TDL = window.TDL || {};
    let cfg = TDL.config && TDL.config.auth && TDL.config.auth.supabaseUrl ? TDL.config : null;
    const fresh = TDL.getConfig ? TDL.getConfig(true) : Promise.resolve(null);
    if (!cfg) cfg = await fresh; else fresh.catch(() => {});
    const a = cfg && cfg.auth;
    if (!a || !a.supabaseUrl || !a.supabaseKey) {
      return onReady(() => showError("Sign-in is unavailable", navigator.onLine === false ? "You're offline. Connect to the internet to sign in." : "The sign-in service isn't set up on this site yet. Please try again shortly."));
    }
    const ref = (a.supabaseUrl.match(/https:\/\/([^.]+)\./) || [])[1];
    // Recovery links put "type=recovery" in the hash; remember it before supabase-js clears the URL.
    recovery = /type=recovery/.test(location.hash);
    try {
      await loadLib();
    } catch (e) {
      // Offline but signed in before: let the Desk open (lessons work offline; live data will wait).
      let cached = null;
      try { cached = JSON.parse(localStorage.getItem("sb-" + ref + "-auth-token") || "null"); } catch (x) {}
      if (cached && cached.access_token && cached.user) { A.session = cached; A.user = cached.user; return onReady(open); }
      return onReady(() => showError("Couldn't load sign-in", "Check your internet connection and try again."));
    }
    A.client = window.supabase.createClient(a.supabaseUrl, a.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    // Which providers are switched on (public endpoint)
    fetch(a.supabaseUrl + "/auth/v1/settings", { headers: { apikey: a.supabaseKey } })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s && s.external) { const g = !!s.external.google; if (g !== providers.google) { providers.google = g; if (gate && !recovery) showForm(); } } })
      .catch(() => {});

    A.client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
      A.session = session || null;
      A.user = (session && session.user) || null;
      if (session) onReady(open);
      else if (event === "SIGNED_OUT") onReady(() => { opened = false; view = "signin"; showForm(); });
    });
    const { data } = await A.client.auth.getSession();
    A.session = data.session || null;
    A.user = (data.session && data.session.user) || null;
    if (A.session) {
      // confirm the stored session is still valid (deleted users, revoked sessions)
      A.client.auth.getUser().then(({ data: u, error }) => {
        if (error && /invalid|expired|not found|jwt/i.test(error.message || "")) A.signOut();
        else if (u && u.user) { A.user = u.user; paintAccount(); }
      });
      onReady(open);
    } else {
      const err = new URLSearchParams(location.hash.slice(1)).get("error_description");
      onReady(() => { showForm(); if (err) msg(err.replace(/\+/g, " "), true); });
    }
  }
  boot().catch((e) => { console.error("auth boot", e); onReady(() => showError("Sign-in failed to start", "Please reload the page.")); });
})();
