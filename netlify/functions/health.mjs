// GET /api/health — checks everything the site depends on and reports each part.
//   ?alert=1 (with Authorization: Bearer HEALTH_SECRET, or ?key=HEALTH_SECRET) also sends a Telegram
//   message to the owner when something is broken. Point an outside monitor (Zapier, UptimeRobot,
//   cron-job.org) at it every 5 to 15 minutes: it then also catches the site being down or an SSL error,
//   because the monitor itself sees the request fail.
import { env, json, err, fetchWithTimeout, UA, rateLimit, limited, clientIp } from "../lib/common.mjs";
import { timingSafeEqual } from "node:crypto";
import { storeAvailable, getJSON } from "../lib/store.mjs";
import { clerkEnabled, frontendApi } from "../lib/clerk.mjs";
import { alertOwner, alertsOn } from "../lib/alert.mjs";

async function check(name, fn) {
  const t0 = Date.now();
  try { const detail = await fn(); return { name, ok: true, ms: Date.now() - t0, ...(detail ? { detail } : {}) }; }
  catch (e) { return { name, ok: false, ms: Date.now() - t0, error: String((e && e.message) || e).slice(0, 200) }; }
}
const must = (cond, msg) => { if (!cond) throw new Error(msg); };

export async function runChecks() {
  const checks = [
    check("Live prices (Yahoo Finance)", async () => {
      const r = await fetchWithTimeout("https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1d&range=5d", { headers: { "user-agent": UA, accept: "application/json" } }, 9000);
      must(r.ok, "HTTP " + r.status);
      const j = await r.json();
      const m = j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
      must(m && m.regularMarketPrice, "no price in the reply");
      return "Gold " + m.regularMarketPrice;
    }),
    check("News feed (Google News)", async () => {
      const r = await fetchWithTimeout("https://news.google.com/rss/search?q=stock+market&hl=en-US&gl=US&ceid=US:en", { headers: { "user-agent": UA } }, 9000);
      must(r.ok, "HTTP " + r.status);
      must((await r.text()).includes("<item>"), "the feed has no items");
    }),
  ];
  if (env("STRIPE_SECRET_KEY")) checks.push(check("Payments (Stripe)", async () => {
    const id = env("STRIPE_PRICE_ID");
    const r = await fetchWithTimeout("https://api.stripe.com/v1/" + (id ? "prices/" + encodeURIComponent(id) : "balance"), { headers: { authorization: "Bearer " + env("STRIPE_SECRET_KEY") } }, 9000);
    must(r.ok, r.status === 401 ? "the Stripe key was rejected" : r.status === 404 ? "STRIPE_PRICE_ID was not found" : "HTTP " + r.status);
    if (id) { const p = await r.json(); must(p.active !== false, "the monthly price is archived"); }
  }));
  if (clerkEnabled()) checks.push(check("Sign-in (Clerk)", async () => {
    const r = await fetchWithTimeout(`https://${frontendApi()}/.well-known/jwks.json`, {}, 9000);
    must(r.ok, "HTTP " + r.status);
    must(env("CLERK_SECRET_KEY"), "CLERK_SECRET_KEY is missing");
  }));
  if (env("LICENSE_PROVIDER").toLowerCase() === "stripe") checks.push(check("Account storage", async () => {
    must(storeAvailable(), "no storage configured (Upstash Redis on Vercel)");
    await getJSON("health/ping");
  }));
  return Promise.all(checks);
}

let cached = null;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export default async (req, context) => {
  const u = new URL(req.url);
  const rl = rateLimit("health|" + clientIp(req, context), 30, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  const secret = env("HEALTH_SECRET");
  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || u.searchParams.get("key") || "";
  const owner = !!secret && same(auth, secret);
  // checks run at most every 30 s; the outside services are not hit on every request
  if (owner || !cached || Date.now() - cached.at > +env("HEALTH_CACHE_MS", "30000")) cached = { at: Date.now(), p: runChecks() };
  let results;
  try { results = await cached.p; } catch { cached = null; return err(503, "busy", "Health check failed to run"); }
  const ok = results.every((c) => c.ok);
  let alert = null;
  if (u.searchParams.get("alert") === "1" && !ok) {
    if (!owner) alert = { sent: false, reason: "HEALTH_SECRET required" };
    else {
      const bad = results.filter((c) => !c.ok);
      alert = await alertOwner({
        level: "critical",
        title: bad.length === 1 ? bad[0].name + " is down" : bad.length + " parts of the site are down",
        detail: bad.map((c) => `${c.name}: ${c.error}`).join("\n"),
        key: "health|" + bad.map((c) => c.name).join(","),
      });
    }
  }
  return json({ ok, checkedAt: new Date().toISOString(), alerts: alertsOn() ? "on" : "off", checks: owner ? results : results.map((c) => ({ name: c.name, ok: c.ok })), ...(alert ? { alert } : {}) }, ok ? 200 : 503, { "cache-control": "no-store" });
};
export const config = { path: "/api/health" };
