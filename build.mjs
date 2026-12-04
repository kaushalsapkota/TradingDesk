#!/usr/bin/env node
// Build public/index.html from the Desk's single-file HTML.
//
//   node build.mjs                      uses src/desk.html (the copy kept in this project)
//   node build.mjs /path/to/desk.html   copies that file to src/desk.html first, then builds
//
// What it does:
//   1. strips the claude.ai publish wrapper and writes a proper <head> (SEO, Open Graph, icons, PWA manifest)
//   2. loads runtime-shim.js + gate.js before the page's first script, so window.claude.use() works off claude.ai
//   3. points lightweight-charts at the vendored copy in public/vendor/
//   4. rewrites user-facing copy that only made sense inside Claude (Zapier connector, "open in the Claude app")
//   5. writes public/sw.js with a cache version tied to this build
// Settings come from environment variables (or .env when present): PRODUCT_NAME, SITE_URL, PRODUCT_DESCRIPTION.
import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync, readdirSync, statSync, realpathSync } from "node:fs";
import { cpSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, "public");
const SRC = path.join(ROOT, "src", "desk.html");

// --- tiny .env loader (no dependency) ---
if (existsSync(path.join(ROOT, ".env"))) {
  for (const line of readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const NAME = process.env.PRODUCT_NAME || "Trading Desk";
const DESC = process.env.PRODUCT_DESCRIPTION || "Learn to trade step by step: animated candlestick and price action lessons, a practice trainer, journal, risk tools and live market data. General education, not financial advice.";
const SITE = (process.env.SITE_URL || process.env.URL || "").replace(/\/+$/, "");

const input = process.argv[2];
if (input) {
  mkdirSync(path.dirname(SRC), { recursive: true });
  copyFileSync(path.resolve(input), SRC);
  console.log("copied", input, "->", path.relative(ROOT, SRC));
}
// Narration audio: copy every .mp3 (keeping m1/, m2/ subfolders) from the source page's audio/ folder.
// Default source: the audio/ folder next to the input page, else AUDIO_DIR, else /home/claude/desk/audio.
{
  const cands = [process.env.AUDIO_DIR, input && path.join(path.dirname(path.resolve(input)), "audio"), "/home/claude/desk/audio"].filter(Boolean);
  const from = cands.find((d) => existsSync(d) && statSync(d).isDirectory());
  const same = from && existsSync(path.join(PUB, "audio")) && realpathSync(from) === realpathSync(path.join(PUB, "audio"));
  if (same) console.log("audio: already in public/audio");
  else if (from) {
    let n = 0;
    rmSync(path.join(PUB, "audio"), { recursive: true, force: true }); // drop clips removed from the source
    cpSync(from, path.join(PUB, "audio"), { recursive: true, filter: (f) => { if (statSync(f).isDirectory()) return true; const ok = f.endsWith(".mp3"); if (ok) n++; return ok; } });
    console.log(`audio: copied ${n} mp3 files from ${from}`);
  } else if (!existsSync(path.join(PUB, "audio"))) console.warn("WARNING: no audio folder found; narration will be silent");
}
if (!existsSync(SRC)) { console.error("No source page. Run: node build.mjs /path/to/desk.html"); process.exit(1); }
let src = readFileSync(SRC, "utf8");
// the artifact-only landing block (the site loads landing.js and gate.css as files instead)
src = src.replace(/<!--ART-ONLY-->[\s\S]*?<!--\/ART-ONLY-->\s*/g, "");
const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escText = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// ---------------------------------------------------------------- 1. unwrap
let wrapperStyle = "";
let body = src;
const wrap = src.match(/^\s*<!doctype html>\s*<html[^>]*>\s*<head>([\s\S]*?)<\/head>\s*<body[^>]*>/i);
if (wrap) {
  wrapperStyle = (wrap[1].match(/<style>[\s\S]*?<\/style>/gi) || []).join("\n");
  body = src.slice(wrap[0].length).replace(/<\/body>\s*<\/html>\s*$/i, "");
  console.log("unwrapped publish wrapper");
}
// The wrapper style gave the page its safe-area padding and base resets; keep it exactly.
if (!wrapperStyle) wrapperStyle = "<style>:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}</style>";

// pull head-ish elements out of the body
const headLinks = [];
body = body.replace(/<title>[\s\S]*?<\/title>\s*/i, "");
body = body.replace(/<meta\s+name="claude:[^"]*"[^>]*>\s*/gi, "");
body = body.replace(/<meta\s+charset[^>]*>\s*|<meta\s+name=["']?viewport["']?[^>]*>\s*/gi, "");
body = body.replace(/<link\s+rel="(?:preconnect|stylesheet)"\s+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/gi, (m) => { headLinks.push(m.trim()); return ""; });
if (!headLinks.some((l) => /preconnect/.test(l))) headLinks.unshift('<link rel="preconnect" href="https://fonts.googleapis.com">');
headLinks.splice(1, 0, '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');

// ---------------------------------------------------------------- 3. vendor lightweight-charts
const LWC = "vendor/lightweight-charts.standalone.production.js";
if (!existsSync(path.join(PUB, LWC))) console.warn("WARNING: public/" + LWC + " is missing (see README: Vendored libraries)");
let lwcCount = 0;
body = body.replace(/<script\s+src="https:\/\/unpkg\.com\/lightweight-charts@[^"]*"\s*>\s*<\/script>/gi, () => { lwcCount++; return `<script src="/${LWC}"></script>`; });
console.log("lightweight-charts script tags rewritten:", lwcCount);

// ---------------------------------------------------------------- 4. copy that only made sense inside Claude
// [find, replace]; strings are literal, RegExps run as-is. Misses are reported, not fatal, because the
// source page keeps evolving.
const COPY = [
  ["Saved on this device only (sign in to Claude to sync)", "Saved on this device"],
  [/The coach needs to run inside Claude while you're signed in\. Open this page (?:on claude\.ai or in the Claude app|in the Claude app or claude\.ai)\./g, "The AI coach isn't switched on for this site yet."],
  ["Live via Zapier · Yahoo Finance", "Live · Yahoo Finance"],
  [/(Yahoo Finance|Polymarket|Google News) via Zapier/g, "$1"],
  [/Live prices, news and odds come from your Zapier connector[^"`]*/g, "Live prices, news and odds come from the Desk's data service, which couldn't be reached just now or needs an active licence. Check your connection, then press Try again."],
  [/Live prices, charts, news and Polymarket odds are fetched by your Zapier connector[^"`]*/g, "Live prices, charts, news and Polymarket odds are fetched by the Desk's server. Press Try again to load them."],
  [/Add the Zapier connector in claude\.ai Settings[^"`]*/g, "The Desk's data service isn't reachable. Press Try again in a minute."],
  [/You have more than one Zapier connector[^"`]*/g, "Press Try again to reload live data."],
  [/Your Zapier sign-in has expired\. Reconnect it[^"`]*/g, "Your session has expired. Reload the page."],
  [/Your organisation's policy blocks the Zapier connector[^"`]*/g, "Live data is blocked on this network. Saved data still shows."],
  ["Connect Zapier to load live data", "Live data is unavailable"],
  ["Choose your Zapier connector", "Live data is unavailable"],
  ["Reconnect Zapier", "Session expired"],
  ["Zapier is blocked here", "Live data is blocked here"],
  ["Allow Zapier for this page", "Load live data"],
  [/>\$\{k==="denied"\?"Allow Zapier":"Open permissions"\}</g, '>${k==="denied"?"Load live data":"Retry"}<'],
  ["Zapier didn't answer just now. Try Refresh in a minute.", "The data service didn't answer just now. Try Refresh in a minute."],
  ["The data source returned an error through Zapier (the site may be limiting requests, or your Zapier plan may be out of tasks).", "The data source returned an error (it may be limiting requests). Try again in a few minutes."],
  ["This view can't reach your connectors.", "Live data isn't available right now."],
  ["The Zapier connector isn't connected.", "The data service isn't reachable."],
  ["Choose which Zapier connector to use.", "Live data isn't available right now."],
  ["Your Zapier sign-in has expired.", "Your session has expired."],
  ["Zapier isn't allowed for this page yet.", "Live data needs an active licence."],
  ["Open this page's Permissions menu and turn Zapier on, then press Try again.", "Press Try again to reload live data."],
  ["Open this page's Permissions menu and turn Zapier on.", "Press Try again to reload live data."],
  ["Headlines need your Zapier connector.", "Headlines couldn't load just now."],
  ["Odds need your Zapier connector.", "Odds couldn't load just now."],
  ["Needs your Zapier connector", "Live data unavailable"],
  ["Headlines appear here once Live news loads through your Zapier connector.", "Headlines appear here once Live news loads."],
  [/which need your Zapier connector \(see above\)/g, "(see above)"],
  ["Fetching via Zapier…", "Fetching…"],
  ["Zapier fetches the data, so the phone refreshes by itself", "The Desk's server fetches the data, so the phone refreshes by itself"],
  [/Fetched server-side by your Zapier connector/g, "Fetched server-side by the Desk"],
  [/ via your Zapier connector/g, ""],
  [/ via Zapier/g, ""],
  [/Live data needs the Zapier connector allowed for this page\./g, "Live data couldn't load just now."],
  [/ through your Zapier connector/g, ""],
  [/fetched by your Zapier connector/g, "fetched by the Desk's server"],
  [/by your Zapier connector/g, "by the Desk's server"],
  [/ \(one Zapier task per lookup\)/g, ""],
  [/ \(about \d+ Zapier tasks?, one per market\)/g, ""],
  [/Each (?:call|fetch) (?:is|uses) one Zapier task, so /g, "To stay light, "],
  [/Each tool call uses one task from the user's Zapier plan, so usually call one or two tools\./g, "Usually call one or two tools."],
  [/the user's Zapier connector/g, "the Desk's data service"],
  [/until the Zapier connector is allowed for this page/g, "right now"],
  [/ and suggest allowing the Zapier connector for this page/g, ""],
];
// Greet people as GREETING_NAME to GREETING_NAME (default "trader") until they set their name.
COPY.push([/\(S\.settings\.name\|\|"(?:Kaushal|trader)"\)/g, `(S.settings.name||${JSON.stringify(process.env.GREETING_NAME || "trader")})`]);
// The website is its own product, for everyone: no wording about Claude. These run after the specific
// rewrites above. Code uses lowercase `claude` (window.claude, claude.use), which these never touch.
COPY.push(
  [/You sign in with your Claude account\. The Desk never sees or stores a password\./g, "You sign in with your email or Google through our sign-in provider. The Desk never sees or stores a password."],
  [/Signed in with your Claude account/g, "Signed in"],
  [/Signed in with Claude/g, "Signed in"],
  [/Claude handles sign-in/g, "Sign-in is handled by our sign-in provider"],
  [/Claude sign-in/g, "Sign-in"],
  [/[Yy]our Claude password/g, "Your password"],
  [/From your Claude sign-in:/g, "From your sign-in:"],
  [/the Desk's storage on Claude/g, "the Desk's storage"],
  [/[Ss]ign in to Claude/g, (m) => (m[0] === "S" ? "Sign in" : "sign in")],
  [/signed in to Claude/g, "signed in"],
  [/(?:your|the) Claude desktop app's (?:built-in )?browser/g, "your browser"],
  [/(?:your|the) Claude app's (?:built-in )?browser/g, "your browser"],
  [/Claude's browser panel/g, "the browser panel"],
  [/(?:in |through |via )?(?:the |your )?Claude desktop app(?: on your (?:Mac|laptop))?/g, "in your browser"],
  [/(?:in |through |via )?(?:the |your )?Claude app/g, "in your browser"],
  [/(?:your|their) (?:own )?Claude account/g, "your account"],
  [/Claude account/g, "account"],
  [/Claude sync/g, "sync"],
  [/Anthropic's Claude artifact platform/g, "the web"],
  [/asking Claude directly in chat/g, "using the AI coach"],
  [/Claude needs your OK/g, "Your browser needs your OK"],
  [/processed by Claude\./g, "processed by our AI provider."],
  [/Sign-in is handled by Claude\./g, "Sign-in is handled by our sign-in provider."],
  [/Claude pages are blocked/g, "Embedded pages are blocked"],
  [/Open the Desk in Claude while signed in/g, "Sign in"],
  [/\bClaude's\b/g, "the Desk's"],
  [/(?<![\w./$"'`-])Claude\b(?![-.(])/g, "the Desk"],
  [/([.!?] |>)the Desk\b/g, "$1The Desk"],
  // late rules: they match text after the rewrites above
  ["Allow your Zapier connector (above) to load this panel.", "Press Try again to load this panel."],
  ["Each refresh uses one Zapier task, so the Desk only fetches when a page opens and the data is older than this.", "The Desk fetches again when a page opens and the data is older than this."],
  ["Fetching. Each fetch uses one Zapier task.", "Fetching."],
  ["Your Zapier plan has used all its tasks for this billing period, so nothing new can load until it resets or the plan is raised. Saved data still shows.", "The data service is busy right now, so nothing new can load for a few minutes. Saved data still shows."],
  [/, following your Settings interval, because inside (?:Claude|the Desk) each refresh uses one Zapier task\. The deployed web version of the Desk refreshes every 30 s\./g, ", following your Settings interval."],
);
const missed = [];
for (const [find, rep] of COPY) {
  const before = body;
  body = typeof find === "string" ? body.split(find).join(rep) : body.replace(find, rep);
  if (before === body) missed.push(String(find).slice(0, 70));
}
console.log(`copy rewrites: ${COPY.length - missed.length}/${COPY.length} applied` + (missed.length ? `; not found (fine if the page changed): ${missed.length}` : ""));
if (missed.length) console.log("  missed: " + missed.join(" | "));

// ---------------------------------------------------------------- 2. head
const ogImage = (SITE || "") + "/icons/og-image.png";
const head = `<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="object-src 'none'; base-uri 'self'; form-action 'self' https://*.clerk.accounts.dev https://*.clerk.com https://checkout.stripe.com https://billing.stripe.com">
<title>${escText(NAME)}</title>
<meta name="description" content="${escAttr(DESC)}">
<meta name="theme-color" content="#080A0D" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#F6F3EC" media="(prefers-color-scheme: light)">
<meta name="application-name" content="${escAttr(NAME)}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Trading Desk">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escAttr(NAME)}">
<meta property="og:title" content="${escAttr(NAME)}">
<meta property="og:description" content="${escAttr(DESC)}">
<meta property="og:image" content="${escAttr(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${SITE ? `<meta property="og:url" content="${escAttr(SITE + "/")}">\n<link rel="canonical" href="${escAttr(SITE + "/")}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escAttr(NAME)}">
<meta name="twitter:description" content="${escAttr(DESC)}">
<meta name="twitter:image" content="${escAttr(ogImage)}">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
${headLinks.join("\n")}
${wrapperStyle}
<link rel="stylesheet" href="/gate.css">
<script>window.TD_STANDALONE=true;</script>
<script src="/runtime-shim.js"></script>
<script src="/landing.js"></script>
<script src="/gate.js"></script>
</head>
<body>
`;
const out = (head + body.trim() + "\n</body>\n</html>\n")
  // relative links: the same build works at a domain root (Vercel) and under /<repo>/ (GitHub Pages)
  .replace(/(\b(?:href|src))="\/(?!\/)/g, '$1="./');

// sanity: shim must come before the first inline page script
const iShim = out.indexOf('<script src="./runtime-shim.js">');
const iFirst = out.indexOf("<script>", out.indexOf("<body>"));
if (iShim < 0 || (iFirst >= 0 && iShim > iFirst)) { console.error("shim is not before the first script"); process.exit(1); }
writeFileSync(path.join(PUB, "index.html"), out);
console.log("wrote public/index.html", (out.length / 1024).toFixed(0) + " KB");

// ---------------------------------------------------------------- 5. service worker with a build-specific cache name
const SHELL = ["/", "/index.html", "/runtime-shim.js", "/landing.js", "/gate.js", "/gate.css", "/" + LWC, "/manifest.webmanifest",
  "/icons/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png",
  "/legal/disclaimer.html", "/legal/privacy.html", "/legal/terms.html", "/legal/legal.css"];
const h = createHash("sha256");
for (const f of SHELL) { const p = path.join(PUB, f === "/" ? "index.html" : f.slice(1)); if (existsSync(p)) h.update(readFileSync(p)); }
const ver = h.digest("hex").slice(0, 12);
const sw = readFileSync(path.join(ROOT, "src", "sw.template.js"), "utf8").replace("__CACHE_VERSION__", ver).replace("__SHELL__", JSON.stringify(SHELL.filter((f) => f === "/" || existsSync(path.join(PUB, f.slice(1)))).map((f) => "." + f)));
writeFileSync(path.join(PUB, "sw.js"), sw);
console.log("wrote public/sw.js (cache", ver + ")");
