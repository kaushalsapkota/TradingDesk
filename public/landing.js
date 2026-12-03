/*
 * The public landing page, shared by the website (gate.js shows it to signed-out visitors)
 * and the artifact preview (v9l.js shows it when the Desk opens).
 * Everything on it is the Desk's own content: real features, real lessons and narration,
 * real price settings, real sources. Example coaching and product panels are labelled.
 * TDLLanding.render(host, config, { go(kind, email), legal: "<a>…", health: false })
 */
(function () {
  "use strict";
  if (window.TDLLanding) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  /* the Desk's monogram: a gold T whose stem is a candle, and a D; strokes draw in, the candle fills */
  let markN = 0;
  const MARK = (s) => { const id = "tdlg" + (++markN);
    return `<svg class="tdl-logo" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="2" y1="4" x2="30" y2="28"><stop offset="0" stop-color="#E2C27E"/><stop offset=".55" stop-color="#B8893A"/><stop offset="1" stop-color="#8E6A2C"/></linearGradient></defs>` +
      `<path class="lg-t" d="M3.5 7.5h14" stroke="url(#${id})" stroke-width="2.6" stroke-linecap="round" fill="none"/>` +
      `<path class="lg-w" d="M10.5 7.5v18" stroke="url(#${id})" stroke-width="1.5" stroke-linecap="round" fill="none"/>` +
      `<rect class="lg-c" x="7.6" y="11" width="5.8" height="10.5" rx="1.4" fill="url(#${id})"/>` +
      `<path class="lg-d" d="M19 7.5h2.6a9.25 9.25 0 0 1 0 18.5H19z" stroke="url(#${id})" stroke-width="2.6" stroke-linejoin="round" fill="none"/>` +
      `<circle class="lg-s" cx="24.6" cy="11.4" r="1.1" fill="#fff" opacity="0"/></svg>`; };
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
  /* ---------------- public landing page (signed-out visitors) ----------------
     Everything on it is the Desk's own content: real features, real price settings, real sources. */
  const LAND_FAQ = [
    ["Is this financial advice?", "No. The Desk is general education. It explains how markets, candles, risk and prop firm rules work, and never tells you to buy or sell. Every scenario comes with the level that would prove it wrong."],
    ["What do I get for free?", "The free preview opens the first lessons and the course pages so you can try the teaching style. Membership unlocks every lesson, live prices and news, the AI research team, the trainer, the journal and sync."],
    ["Where does the market data come from?", "Yahoo Finance, Nasdaq, the CFTC, the Fed, the RBA, the ECB, Coinbase and TradingView. Each number shows its source and the Sydney time it was read. Futures quotes can be delayed by about 10 minutes."],
    ["Is there a free trial or refunds?", "No free trial: membership starts when you subscribe, at US$49 a month. Payments aren't refunded for a change of mind or unused time, so cancel before your next billing date if you don't want another month. Your rights under consumer law, including the Australian Consumer Law, still apply."],
    ["Can I cancel any time?", "Yes. In Settings, Plan & billing lets you change your card, download invoices or cancel, any time. Payments are processed by Stripe, and you keep access until the end of the period you paid for."],
    ["Does it work on my phone?", "Yes. The Desk is built for phone and laptop, keeps your progress in sync, and lessons keep playing when you switch apps while the narration is on."],
    ["I'm a complete beginner. Is that OK?", "That is who it is for. The path starts with what a candle is and builds one step at a time to market structure, risk and a written trading plan."],
  ];
  /* Hero scene: a sunset over ridges whose skyline is drawn from candles (an illustration, not data) */
  const LD_SCENE = (night) => {
    const W = 1440, H = 640, rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ridge = (seed, base, amp, step) => { const r = rnd(seed); let y = base, d = `M-80 ${H} L-80 ${base}`; for (let x = -80; x <= W + 80 + step; x += step) { y = Math.max(base - amp, Math.min(base + amp * 0.6, y + (r() - 0.52) * amp * 0.55)); d += ` L${x} ${y.toFixed(1)}`; } return d + ` L${W + 80} ${H} Z`; };
    const sr = rnd(4242), stars = night ? Array.from({ length: 110 }, () => { const r = sr; return `<circle class="ld-star" style="--t:${(r() * 4).toFixed(2)}s" cx="${(r() * W).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="${(r() * 1.3 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.25).toFixed(2)}"/>`; }).join("") : "";
    const sky = night ? `<stop offset="0" stop-color="#121a33"/><stop offset=".55" stop-color="#3a2f55"/><stop offset="1" stop-color="#7d5a73"/>` : `<stop offset="0" stop-color="#f3c977"/><stop offset=".5" stop-color="#e8a06a"/><stop offset="1" stop-color="#b9707a"/>`;
    const cols = night ? ["#2c2b4a", "#22223b", "#18182b", "#0f101c"] : ["#d89a7a", "#bf7c78", "#9c6474", "#6f4a5e"];
    return `<svg class="ld-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ldsky${night ? "n" : "d"}" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient>
      <radialGradient id="ldsun${night ? "n" : "d"}" cx=".62" cy=".46" r=".34"><stop offset="0" stop-color="${night ? "#c9b6ff" : "#fff3c4"}" stop-opacity="${night ? ".25" : ".95"}"/><stop offset="1" stop-color="${night ? "#c9b6ff" : "#fff3c4"}" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#ldsky${night ? "n" : "d"})"/><rect width="${W}" height="${H}" fill="url(#ldsun${night ? "n" : "d"})"/>${stars}
      <g class="ld-ridges">${[[11, 330, 70, 48], [29, 400, 80, 40], [47, 470, 70, 34], [83, 540, 60, 28]].map(([s, b, a, st], i) => `<g class="ld-par" style="--k:${i}"><path d="${ridge(s, b, a, st)}" fill="${cols[i]}" style="--d:${i}"/></g>`).join("")}</g>${night ? `<line class="ld-shoot" x1="1100" y1="60" x2="1180" y2="20" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` : ""}</svg>`;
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

  function render(g, c, opts) {
    c = c || {}; opts = opts || {};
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
      <header class="ld-nav"><i class="ld-prog" aria-hidden="true"></i><div class="ld-wrap ld-navin"><a class="ld-brand" href="#top">${MARK(28)}<b>Trading Desk</b></a>
        <nav class="ld-links" aria-label="Page sections">${navLinks.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}</nav>
        <span class="ld-act"><button class="ld-signin" type="button" data-ld="in">Sign in</button><button class="ld-pill" type="button" data-ld="up">Get started</button></span></div></header>

      <section class="ld-hero2" id="top"><div class="ld-wrap">
        <a class="ld-announce" href="#ld-how"><i></i><span>New: Macro and Calendar tab<span class="ld-anx">, with Fed, RBA and ECB news</span></span><b aria-hidden="true">›</b></a>
        <h1 class="ld-h1"><span class="ld-ln">${["Every", "candle,"].map((w, i) => `<span class="ld-wd" style="--i:${i}">${w}</span>`).join(" ")}</span><br><span class="ld-ln">${["explained", "<em>calmly.</em>"].map((w, i) => `<span class="ld-wd" style="--i:${i + 2}">${w}</span>`).join(" ")}</span></h1>
        <p class="ld-sub">Narrated lessons, a trainer that streams charts and an AI research team on real market data. For beginners trading NQ, ES and gold on prop firm accounts.</p>
        <div class="ld-ctas"><button class="ld-pill ld-lg" type="button" data-ld="up">Get started</button>${fp.enabled ? `<button class="ld-pill ld-lg ld-light" type="button" data-ld="preview">Try the free preview</button>` : ""}</div>
      </div>
      <div class="ld-stage"><div class="ld-scenebox">${LD_SCENE(false)}<div class="ld-embers" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--s:${2 + (i % 4)}px;--du:${7 + (i * 1.7) % 7}s;--de:${-(i * 0.9) % 9}s"></i>`).join("")}</div>
        <figure class="ld-born" aria-label="Illustration: a candle forming tick by tick"><figcaption><b>A candle is born</b><span>Illustration</span></figcaption><svg viewBox="0 0 200 110" id="ldBornSvg"></svg><p id="ldBornOhlc"></p></figure>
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
        <div class="ld-mq"><div class="ld-mqt">${[0, 1].map((k) => `<ul${k ? ' aria-hidden="true"' : ""}>${["Yahoo Finance", "Nasdaq", "CFTC", "Federal Reserve", "RBA", "ECB", "Coinbase", "TradingView"].map((s) => `<li>${s}</li>`).join("")}</ul>`).join("")}</div></div>
        <div class="ld-mq ld-mq2" aria-label="The 11 modules"><div class="ld-mqt">${[0, 1].map((k) => `<ul${k ? ' aria-hidden="true"' : ""}>${["How markets work", "Candlesticks", "Risk first", "Market structure", "Levels and zones", "Core strategies", "Liquidity", "Multi-timeframe and execution", "Indicators and context", "Psychology and process", "The prop firm path"].map((s, i) => `<li><span>${String(i + 1).padStart(2, "0")}</span>${s}</li>`).join("")}</ul>`).join("")}</div></div></section>

      <section class="ld-sec2" id="ld-how"><div class="ld-wrap">
        <p class="ld-kick"><i></i>The Desk way</p>
        <h2 class="ld-h2 ld-words">${ldWords("Built for traders who want to understand, not copy.")}</h2>
        <div class="ld-canvas">
          <div class="ld-canvas-l"><h3>One path, four habits</h3><p>Everything a beginner needs, in the order it makes sense.</p>
            <ol class="ld-steps2">${steps.map(([t, d], i) => `<li data-st="${i}"${i === 0 ? ' class="on"' : ""}><button type="button"><span>0${i + 1}</span><b>${t}</b></button><p>${d}</p></li>`).join("")}</ol></div>
          <div class="ld-canvas-r"><div class="ld-panelbg">${LD_SCENE(false)}</div><div class="ld-panel"><div class="ld-ph"><span>${MARK(16)} Trading Desk</span><span class="ld-pc"><b id="ldStepN">1</b>/4</span></div>
            <div class="ld-ptabs" role="tablist" aria-label="Show the Desk on">${["Phone", "Laptop", "Synced"].map((t, i) => `<button type="button" role="tab" data-dv="${t.toLowerCase()}" aria-selected="${i === 0}">${t}</button>`).join("")}</div>
            <p class="ld-syncnote" aria-live="polite"><i></i><span>Saved on your phone · on your laptop a moment later</span></p>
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
            <audio id="ldAudio" preload="none" src="audio/${LD_LESSON.id}.mp3"></audio>
          </div>
          <aside class="ld-side"><h4>Chapter</h4><p class="ld-chap" id="ldChap"><span>1/8</span>${LD_LESSON.names[0]}</p>
            <h4>Check yourself</h4><p class="ld-q">Close above open makes the candle…</p><div class="ld-qa"><button type="button" data-qa="1">Green</button><button type="button" data-qa="0">Red</button></div><p class="ld-qr" id="ldQr" aria-live="polite"></p></aside>
        </div></div></section>

      <section class="ld-sec2 ld-center" id="ld-studio"><div class="ld-wrap">
        <p class="ld-kick"><i></i>The lesson studio</p>
        <h2 class="ld-h2 ld-words">${ldWords("Every lesson is drawn live, one candle at a time.")}</h2>
        <p class="ld-lede">Charts build in front of you while the narrator explains them. Captions follow the voice, chapters mark each idea, and a quick check closes every lesson.</p>
        <div class="ld-studio" aria-label="Illustration of a lesson being drawn">
          <div class="ld-st-screen">
            <div class="ld-st-top"><span class="ld-st-rec"><i></i>Lesson 2.1 · How a candle is born</span><span class="ld-st-time" id="ldStT">0:00</span></div>
            <svg class="ld-st-chart" viewBox="0 0 640 260" id="ldStSvg" aria-hidden="true"></svg>
            <p class="ld-st-cap" id="ldStCap"></p>
            <div class="ld-st-bar"><i id="ldStBar"></i>${LD_LESSON.ch.map((c) => `<b style="left:${(c[0] / LD_LESSON.total * 100).toFixed(2)}%"></b>`).join("")}</div>
          </div>
          <ul class="ld-st-side">${["Drawn live", "Narrated", "Captions", "Chapters", "Quick check"].map((t, i) => `<li style="--i:${i}"><span>0${i + 1}</span>${t}</li>`).join("")}</ul>
          <span class="ld-illus ld-illus-d">Illustration</span>
        </div>
      </div></section>
      <section class="ld-sec2" id="ld-stats"><div class="ld-wrap">
        <p class="ld-kick"><i></i>The whole course</p>
        <h2 class="ld-h2 ld-words">${ldWords("From first candle to a written plan.")}</h2>
        <div class="ld-stats"><div><s>Scattered videos</s><b data-n="94">94</b><span>Lessons in one path</span></div><div><b data-n="11">11</b><span>Modules, in order</span></div><div><b data-n="105">105</b><span>Narrated recordings</span></div><div><b data-n="8">8</b><span>Free data sources, each named</span></div></div>
      </div></section>

      <section class="ld-sec2 ld-quotes"><div class="ld-wrap ld-qgrid">
        <div><p class="ld-kick"><i></i>From the lessons</p><blockquote id="ldQuote"><span class="ld-qm">“</span><p>${ldWords(LD_QUOTES[0][0])}</p></blockquote></div>
        <div class="ld-qwho" role="tablist" aria-label="Lesson quotes">${LD_QUOTES.map((q, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-q="${i}"><span class="ld-qav">${q[2].match(/\d+/)[0]}</span><span><b>${q[1]}</b><em>${q[2]}</em></span></button>`).join("")}</div>
      </div></section>

      <section class="ld-sec2 ld-center" id="ld-pricing"><div class="ld-wrap"><p class="ld-kick"><i></i>Pricing</p><h2 class="ld-h2 ld-words">${ldWords("Start free. Upgrade when it clicks.")}</h2>
        <div class="ld-plans">
          <article class="ld-plan"><h3>Free preview</h3><p class="ld-price">US$0</p><ul><li>${fp.enabled ? esc(fp.lessons) : "First"} narrated lessons</li><li>Course pages and flashcards</li><li>No card needed</li></ul>${fp.enabled ? `<button class="ld-pill ld-light block" type="button" data-ld="preview">Try the free preview</button>` : `<button class="ld-pill ld-light block" type="button" data-ld="up">Create a free account</button>`}</article>
          <article class="ld-plan ld-pro"><span class="tdl-offer-tag ld-badge">${c.offer ? esc(c.offer.label) : "Most popular"}</span><h3>Member</h3><p class="ld-price">${price}</p>
            <ul><li>All 94 lessons and the full path</li><li>Live prices, news, odds and calendar</li><li>AI research team and AI coach</li><li>Trainer, journal, sync and invoices</li></ul>
            <button class="ld-pill block" type="button" data-ld="up">${c.trialDays ? `Start your ${esc(c.trialDays)}-day free trial` : "Become a member"}</button><p class="ld-fine">Billed securely by Stripe. Cancel any time.</p></article></div></div></section>

      <section class="ld-sec2" id="ld-faq"><div class="ld-wrap ld-faqwrap"><p class="ld-kick"><i></i>Questions</p><h2 class="ld-h2 ld-words">${ldWords("Frequently asked")}</h2>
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
        <div><h5>Legal</h5>${opts.legal || ""}</div></div>
        <div class="ld-giant" aria-hidden="true">Trading Desk</div>
        <div class="ld-fbot"><span>© ${new Date().getFullYear()} Trading Desk · Sydney</span><span>US$ · Sydney time</span></div></div></footer>
    </div>`;
    g.scrollTop = 0;
    const $ = (s) => g.querySelector(s), $$ = (s) => g.querySelectorAll(s);
    if (opts.health === false) { const st = $("#ldStatus"); if (st) st.remove(); }
    const go = (k, email) => { stopAll(); if (opts.go) opts.go(k, email); };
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
    /* Phone / Laptop / Synced: the same screen in a phone frame, a laptop window, or both in step */
    const panel = $(".ld-panel");
    $$(".ld-ptabs [data-dv]").forEach((b) => b.addEventListener("click", () => {
      $$(".ld-ptabs [data-dv]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      if (panel) { panel.dataset.dv = b.dataset.dv; panel.classList.remove("ld-dvin"); void panel.offsetWidth; panel.classList.add("ld-dvin"); }
    }));
    if (panel) panel.dataset.dv = "phone";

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

    /* hero widget: one hourly candle forming tick by tick, like the first lesson (an illustration) */
    { const svg = $("#ldBornSvg"), out = $("#ldBornOhlc"), done = []; let o = 101, h = 101, l = 101, c = 101, n = 0;
      let y = (v) => v, draw = () => {
        const all = [...done, [o, h, l, c]].slice(-7), lo = Math.min(...all.map((k) => k[2])) - 0.15, hi = Math.max(...all.map((k) => k[1])) + 0.15, span = Math.max(1.2, hi - lo);
        y = (v) => 100 - ((v - lo) / span) * 90;
        svg.innerHTML = all.map(([O, H, L, C], i) => { const x = 18 + i * 27, up = C >= O, col = up ? "#13945F" : "#D24B59", last = i === all.length - 1;
          return `<g${last ? ' class="now"' : ""}><line x1="${x}" x2="${x}" y1="${y(H)}" y2="${y(L)}" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/><rect x="${x - 7}" y="${y(Math.max(O, C))}" width="14" height="${Math.max(1.5, Math.abs(y(O) - y(C)))}" rx="1.5" fill="${col}"/></g>`; }).join("") +
          `<line x1="0" x2="200" y1="${y(c)}" y2="${y(c)}" stroke="#9C7B3C" stroke-dasharray="2 3" stroke-width="1"/>`;
        out.innerHTML = `O ${o.toFixed(2)} <span>H ${h.toFixed(2)}</span> <span>L ${l.toFixed(2)}</span> <b class="${c >= o ? "up" : "dn"}">C ${c.toFixed(2)}</b>`;
      };
      const tick = () => { if (!alive()) return; if (++n > 28) { done.push([o, h, l, c]); o = h = l = c; n = 0; } else { c = Math.max(98.4, Math.min(104.6, c + (Math.random() - 0.48) * 0.35)); h = Math.max(h, c); l = Math.min(l, c); } draw(); };
      if (reduce) { done.push([100.4, 101.2, 100, 101], [101, 101.6, 100.6, 100.8], [100.8, 102.6, 100.3, 102.3]); o = 102.3; h = 102.5; l = 102.1; c = 102.4; draw(); } else { draw(); timers.push(setInterval(tick, 180)); } }

    /* a soft light follows the pointer over cards; the product panel tilts a little */
    if (!reduce && matchMedia("(hover: hover)").matches) {
      /* gold buttons lean towards the pointer; the hero scene has a light that follows it */
      $$(".ld-pill:not(.block)").forEach((b) => { b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1)}px)`; }); b.addEventListener("pointerleave", () => { b.style.transform = ""; }); });
      const sb = $(".ld-scenebox"); if (sb) sb.addEventListener("pointermove", (e) => { const r = sb.getBoundingClientRect(); sb.style.setProperty("--lx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%"); sb.style.setProperty("--ly", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%"); }, { passive: true });
      g.addEventListener("pointermove", (e) => { const el = e.target.closest && e.target.closest(".ld-plan, .ld-faq details, .ld-steps2 li, .ld-qwho button"); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px"); }, { passive: true });
      $$(".ld-panel, .ld-player").forEach((pn) => { const box = pn.parentNode;
        box.addEventListener("pointermove", (e) => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5; pn.style.transform = `perspective(1000px) rotateY(${(x * 6).toFixed(2)}deg) rotateX(${(-yy * 6).toFixed(2)}deg)`; });
        box.addEventListener("pointerleave", () => { pn.style.transform = ""; }); });
    }

    /* the lesson studio: a chart draws itself candle by candle with the real captions (an illustration) */
    { const svg = $("#ldStSvg"), cap = $("#ldStCap"), bar = $("#ldStBar"), tm = $("#ldStT");
      const C = [[60, 66, 57, 64], [64, 70, 62, 63], [63, 65, 55, 56], [56, 60, 52, 59], [59, 69, 58, 68], [68, 74, 66, 73], [73, 76, 69, 70], [70, 80, 69, 79], [79, 86, 77, 84], [84, 88, 80, 82], [82, 92, 81, 91], [91, 97, 89, 95]];
      const lo = 48, hi = 100, y = (v) => 240 - ((v - lo) / (hi - lo)) * 220, cw = 640 / C.length;
      let step = 0, t0 = performance.now();
      const draw = () => {
        if (!svg || !alive()) return;
        const n = Math.min(C.length, step + 1);
        svg.innerHTML = [0.25, 0.5, 0.75].map((f) => `<line x1="0" x2="640" y1="${260 * f}" y2="${260 * f}" stroke="#E7E1D4" stroke-dasharray="3 5"/>`).join("") +
          C.slice(0, n).map(([o, h, l, c], i) => { const x = i * cw + cw / 2, up = c >= o, col = up ? "#13945F" : "#D24B59", last = i === n - 1;
            return `<g class="${last ? "ld-st-new" : ""}"><line x1="${x}" x2="${x}" y1="${y(h)}" y2="${y(l)}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/><rect x="${x - cw * 0.26}" y="${y(Math.max(o, c))}" width="${cw * 0.52}" height="${Math.max(3, Math.abs(y(o) - y(c)))}" rx="3" fill="${col}"/></g>`; }).join("") +
          (n > 3 ? `<path d="${C.slice(0, n).map(([, , , c], i) => (i ? "L" : "M") + (i * cw + cw / 2).toFixed(1) + " " + y(c).toFixed(1)).join(" ")}" fill="none" stroke="#9C7B3C" stroke-width="2" stroke-dasharray="4 5" opacity=".7"/>` : "");
        const ch = Math.min(LD_LESSON.cap.length - 1, Math.floor(step / (C.length / LD_LESSON.cap.length)));
        if (cap.dataset.ch !== String(ch)) { cap.dataset.ch = String(ch); cap.textContent = LD_LESSON.cap[ch]; cap.classList.remove("in"); void cap.offsetWidth; cap.classList.add("in"); }
        const p = n / C.length; bar.style.width = (p * 100).toFixed(1) + "%";
        const secs = Math.round(p * LD_LESSON.total); tm.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      };
      draw();
      if (!reduce) timers.push(setInterval(() => { if (!alive()) return; step = (step + 1) % (C.length + 3); draw(); }, 1100));
      else { step = C.length - 1; draw(); } }

    /* status: the same health check an uptime monitor reads */
    let statusAsked = false;
    const askStatus = () => {
      if (statusAsked) return; statusAsked = true;
      const st = $("#ldStatus"); if (!st) return;
      (opts.health === false ? Promise.reject(new Error("off")) : fetch("/api/health", { cache: "no-store" })).then((r) => r.json().then((j) => ({ r, j }))).then(({ r, j }) => {
        const ok = r.ok && j.ok; st.classList.add(ok ? "ok" : "bad");
        st.querySelector("span").textContent = ok ? "All systems normal" : `${(j.checks || []).filter((x) => !x.ok).length || "Some"} part${(j.checks || []).filter((x) => !x.ok).length === 1 ? "" : "s"} degraded`;
      }).catch(() => { st.classList.add("bad"); st.querySelector("span").textContent = "Status unavailable"; });
    };

    /* scroll: sticky nav shadow, headline words light up, sections rise in, the step in view drives the panel */
    const nav = $(".ld-nav"), prog = $(".ld-prog"), wordsEls = [...$$(".ld-words")];
    function onScroll() {
      if (!alive()) return stopAll();
      nav.classList.toggle("sc", g.scrollTop > 12);
      const vh = g.clientHeight;
      prog.style.transform = `scaleX(${Math.min(1, g.scrollTop / Math.max(1, g.scrollHeight - vh)).toFixed(4)})`;
      if (!reduce) $$(".ld-scenebox, .ld-canvas-r, .ld-listen, .ld-finalbox").forEach((b) => { const r = b.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) b.style.setProperty("--py", ((vh / 2 - (r.top + r.height / 2)) / vh).toFixed(3)); });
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
      $$(".ld-st-side li").forEach((li) => li.classList.add("ld-pre"));
      $("#ldQuote").classList.add("in");
    }
    /* leaving the landing (sign-in form, or the Desk opening) stops its timers and audio */
    const mo = new MutationObserver(() => { if (!g.querySelector(".ld-ember")) { stopAll(); mo.disconnect(); } });
    mo.observe(g, { childList: true });
  }
  window.TDLLanding = { render };
})();
