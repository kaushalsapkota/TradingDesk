// GET /api/fetch?url=<https URL> — server-side JSON GET for allowlisted market data hosts.
// Replaces the Zapier "Webhooks GET" call the page used inside Claude.
// Returns {"results":[<upstream JSON>]} (the envelope the page already parses).
import { env, json, err, rateLimit, limited, requireAccess, accessSubject, licenseRequired, fetchWithTimeout, readCapped, UA } from "../lib/common.mjs";
import { cnbcForYahoo } from "../lib/cnbc.mjs";

const DEFAULT_HOSTS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com", "quote.cnbc.com", "ts-api.cnbc.com", "gamma-api.polymarket.com", "api.nasdaq.com", "publicreporting.cftc.gov", "www.okx.com"];
// Some hosts refuse bare server requests; send what a browser on their own site would.
const HOST_HEADERS = {
  "api.nasdaq.com": { accept: "application/json, text/plain, */*", "accept-language": "en-US,en;q=0.9", origin: "https://www.nasdaq.com", referer: "https://www.nasdaq.com/" },
};
const allowed = () => new Set([...DEFAULT_HOSTS, ...env("FETCH_EXTRA_HOSTS").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)]);
const cache = new Map(); // url -> {at, status, body}
const TTL = +env("FETCH_CACHE_SECONDS", "20") * 1000; // short: the page auto-refreshes prices every 30 s
const MAX_BYTES = 3_000_000;
const STALE_MS = 5 * 60_000; // when a source refuses, the last good answer (up to 5 min old) keeps the page filled
const COOLDOWN_MS = 30_000; // after a 429, leave that host alone for 30 s
const cooldown = new Map(); // host -> ms until which we don't call it
const inflight = new Map(); // url -> promise settled when its upstream call finishes
const failed = new Map(); // url -> {at, status, body} of the last failed shared call

export default async (req, context) => {
  if (req.method !== "GET") return err(405, "bad_request", "GET only");
  const denied = requireAccess(req);
  if (denied) return denied;
  const rl = rateLimit("fetch|" + accessSubject(req, context), +env("FETCH_RATE_PER_MIN", "90"), 60_000);
  if (!rl.ok) return limited(rl);

  const q = new URL(req.url).searchParams;
  let target;
  try { target = new URL(q.get("url") || ""); } catch { return err(400, "bad_request", "Missing or invalid url"); }
  // Extra query params (besides url) are appended to the target, so ?url=...&range=1d also works.
  for (const [k, v] of q) if (k !== "url") target.searchParams.append(k, v);
  if (target.protocol !== "https:" || target.username || target.password || (target.port && target.port !== "443"))
    return err(400, "bad_request", "Only plain https URLs are allowed");
  if (!allowed().has(target.hostname.toLowerCase())) return err(403, "bad_request", "Host not allowed: " + target.hostname);

  const key = target.toString();
  const cacheHeaders = licenseRequired()
    ? { "cache-control": "private, max-age=15" }
    : { "cache-control": "public, max-age=15", "netlify-cdn-cache-control": "public, s-maxage=20, stale-while-revalidate=40" };
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return new Response(hit.body, { status: 200, headers: { "content-type": "application/json", "x-cache": "hit", ...cacheHeaders } });

  // When a source is limiting us, don't hammer it: serve the last good answer (if recent) or back off.
  const host = target.hostname.toLowerCase();
  const stale = () => (hit && Date.now() - hit.at < STALE_MS
    ? new Response(hit.body, { status: 200, headers: { "content-type": "application/json", "x-cache": "stale", "x-data-age": String(Math.round((Date.now() - hit.at) / 1000)), ...cacheHeaders } })
    : null);
  // Yahoo refusing or failing: answer the same request from CNBC's public feed (same shape, dataSource "CNBC")
  const isYahoo = /^query[12]\.finance\.yahoo\.com$/.test(host);
  // the whole request, fallback included, must answer inside Vercel's 20 s limit
  const deadline = Date.now() + 17000;
  const fallback = async () => {
    if (!isYahoo || env("CNBC_FALLBACK") === "false") return null;
    const left = deadline - Date.now();
    if (left < 1000) return null;
    try {
      let timer;
      const data = await Promise.race([cnbcForYahoo(key), new Promise((r) => { timer = setTimeout(() => r(null), left); })]).finally(() => clearTimeout(timer));
      if (!data) return null;
      const body = JSON.stringify({ results: [data] });
      cache.set(key, { at: Date.now(), body });
      return new Response(body, { status: 200, headers: { "content-type": "application/json", "x-cache": "miss", "x-source": "cnbc", ...cacheHeaders } });
    } catch { return null; }
  };
  // many viewers asking for the same prices at once share one upstream call
  if (inflight.has(key)) {
    const from = Date.now();
    try { await inflight.get(key); } catch {}
    const h2 = cache.get(key);
    if (h2 && (h2.at >= from || Date.now() - h2.at < TTL)) return new Response(h2.body, { status: 200, headers: { "content-type": "application/json", "x-cache": "hit", ...cacheHeaders } });
    // the shared call just failed: give the same answer instead of a burst of new upstream calls
    const f = failed.get(key);
    if (f && f.at >= from) return new Response(f.body, { status: f.status, headers: { "content-type": "application/json", "x-cache": "shared-error" } });
  }
  let release;
  const mine = new Promise((r) => (release = r));
  inflight.set(key, mine);
  try {
    const res = await upstream();
    if (!res.ok) { try { failed.set(key, { at: Date.now(), status: res.status, body: await res.clone().text() }); if (failed.size > 500) failed.delete(failed.keys().next().value); } catch {} }
    else failed.delete(key);
    return res;
  } finally { if (inflight.get(key) === mine) inflight.delete(key); release(); }

  async function upstream() {
    if ((cooldown.get(host) || 0) > Date.now()) return (await fallback()) || stale() || err(429, "rate_limited", "The data source is limiting requests.", { retryable: true, retryAfterMs: 5000 });

    // Yahoo serves the same data from two hosts that are limited separately
    const tries = [key];
    if (/^query[12]\.finance\.yahoo\.com$/.test(host)) { const alt = new URL(key); alt.hostname = host.startsWith("query1") ? "query2.finance.yahoo.com" : "query1.finance.yahoo.com"; tries.push(alt.toString()); }
    let res, text;
    // all attempts share one budget, leaving time for the CNBC fallback / stale copy within the 20 s function limit
    const until = Math.min(Date.now() + 11000, deadline - 3000);
    for (const u of tries) {
      if (until - Date.now() < 1500) break;
      try {
        // follow redirects by hand, and only to allowed https hosts, so a redirect can't send this server elsewhere
        let next = u;
        for (let hop = 0; ; hop++) {
          res = await fetchWithTimeout(next, { headers: { "user-agent": UA, accept: "application/json,text/plain,*/*", ...(HOST_HEADERS[host] || {}) }, redirect: "manual" }, Math.max(1000, Math.min(8000, until - Date.now())));
          if (res.status < 300 || res.status > 399) break;
          const loc = res.headers.get("location");
          let to; try { to = new URL(loc || "", next); } catch { to = null; }
          if (!to || hop >= 3 || to.protocol !== "https:" || !allowed().has(to.hostname.toLowerCase())) return err(403, "bad_request", "Redirected to a host that isn't allowed");
          next = to.toString();
        }
        text = await readCapped(res, MAX_BYTES);
      } catch (e) {
        res = null;
        continue;
      }
      if (res.status !== 429 && res.status < 500) break;
    }
    if (!res) return (await fallback()) || stale() || err(504, "upstream_error", "The data source didn't answer in time.", { retryable: true });
    if (res.status === 429) { cooldown.set(host, Date.now() + COOLDOWN_MS); return (await fallback()) || stale() || err(429, "rate_limited", "The data source is limiting requests.", { retryable: true, retryAfterMs: 5000 }); }
    if (!res.ok && isYahoo && (res.status >= 500 || res.status === 401 || res.status === 403)) { const fb = await fallback(); if (fb) return fb; }
    if (!res.ok) return (res.status >= 500 && stale()) || err(502, "tool_error", `The data source returned HTTP ${res.status}.`, { upstreamStatus: res.status, detail: text.slice(0, 300) });
    let data;
    try { data = JSON.parse(text); } catch { return err(502, "tool_error", "The data source didn't return JSON."); }
    const body = JSON.stringify({ results: [data] });
    cache.set(key, { at: Date.now(), body });
    if (cache.size > 300) cache.delete(cache.keys().next().value);
    return new Response(body, { status: 200, headers: { "content-type": "application/json", "x-cache": "miss", ...cacheHeaders } });
  }
};
export const config = { path: "/api/fetch" };
