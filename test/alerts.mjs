// Telegram alerts, /api/health and /api/report (Telegram and upstream services simulated). Run: node test/alerts.mjs
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.TDL_STORE_DIR = mkdtempSync(path.join(tmpdir(), "tdl-alert-"));
process.env.SESSION_SECRET = "z".repeat(40);
process.env.TELEGRAM_BOT_TOKEN = "123:abc";
process.env.TELEGRAM_CHAT_ID = "999";
process.env.HEALTH_SECRET = "h-secret";
process.env.SITE_URL = "https://desk.example.com";

const W = { yahoo: 200, tg: [] };
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.startsWith("https://api.telegram.org/bot123:abc/sendMessage")) { W.tg.push(JSON.parse(opts.body)); return new Response('{"ok":true}', { status: 200 }); }
  if (u.includes("query1.finance.yahoo.com")) return W.yahoo === 200 ? new Response(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: 3638.9 } }] } }), { status: 200 }) : new Response("", { status: W.yahoo });
  if (u.includes("news.google.com")) return new Response("<rss><channel><item><title>x</title></item></channel></rss>", { status: 200 });
  throw new Error("unexpected fetch " + u);
};

process.env.HEALTH_CACHE_MS = "-1"; // every request re-checks, even within the same millisecond
const health = (await import("../netlify/functions/health.mjs")).default;
const report = (await import("../netlify/functions/report.mjs")).default;
let n = 0;
const ok = (name) => { n++; console.log("ok", n, name); };
const get = (q, h = {}) => health(new Request("https://desk.example.com/api/health" + q, { headers: h }));

let r = await get("");
let j = await r.json();
assert.equal(r.status, 200); assert.equal(j.ok, true); assert.equal(j.alerts, "on"); assert.equal(W.tg.length, 0);
ok("all healthy: 200, no Telegram message");

W.yahoo = 429;
r = await get("?alert=1");
j = await r.json();
assert.equal(r.status, 503); assert.equal(j.ok, false); assert.equal(j.alert.sent, false); assert.equal(W.tg.length, 0);
ok("an alert without HEALTH_SECRET is refused (no spam from strangers)");

r = await get("?alert=1", { authorization: "Bearer h-secret" });
j = await r.json();
assert.equal(j.alert.sent, true); assert.equal(W.tg.length, 1);
assert.equal(W.tg[0].chat_id, "999");
assert.match(W.tg[0].text, /CRITICAL: Live prices \(Yahoo Finance\) is down/);
assert.match(W.tg[0].text, /HTTP 429/); assert.match(W.tg[0].text, /Sydney time/);
ok("broken price feed -> one Telegram alert with what broke and when");

await get("?alert=1&key=h-secret");
assert.equal(W.tg.length, 1);
ok("the same problem isn't sent again within 30 minutes");

const post = (b, ip = "5.5.5.5") => report(new Request("https://desk.example.com/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }), { ip });
r = await post({ kind: "checkout", message: "Subscribe failed: Couldn't reach Stripe", page: "https://desk.example.com/?x=1#home" });
j = await r.json();
assert.equal(j.forwarded, true); assert.equal(W.tg.length, 2);
assert.match(W.tg[1].text, /CRITICAL: Checkout problem/); assert.match(W.tg[1].text, /desk\.example\.com\/#home/); assert.doesNotMatch(W.tg[1].text, /x=1/);
ok("a checkout error from the page reaches Telegram (query string dropped)");

await post({ kind: "checkout", message: "Subscribe failed: Couldn't reach Stripe", page: "https://desk.example.com/" }, "6.6.6.6");
assert.equal(W.tg.length, 2);
ok("many visitors hitting the same error -> one alert");

r = await post({ kind: "script", message: "<b>x</b> & y" });
assert.match(W.tg[2].text, /&lt;b&gt;x&lt;\/b&gt; &amp; y/);
ok("message text is escaped for Telegram");

for (let i = 0; i < 12; i++) r = await post({ kind: "script", message: "e" + i }, "7.7.7.7");
assert.equal(r.status, 429);
ok("reports are rate-limited per visitor");

delete process.env.TELEGRAM_BOT_TOKEN;
W.yahoo = 500;
r = await get("?alert=1", { authorization: "Bearer h-secret" });
j = await r.json();
assert.equal(j.alerts, "off"); assert.equal(j.alert.reason, "not_configured");
ok("without a bot token the health check still reports, and says alerts are off");

console.log(`\n${n} passed`);
