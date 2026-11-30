// GET /api/fetch?url=<encoded>  — JSON proxy for the market data the Desk shows.
// Only allowlisted public market data hosts. Signed-in users only.
// Reply shape (what the page expects): { results: [ <upstream JSON> ] }
import { json, fail, requireUser, ttlCache, BROWSER_UA } from "../lib/util.mjs";

const HOSTS = {
  "query1.finance.yahoo.com": { ttl: 15e3, kind: "yahoo" },
  "query2.finance.yahoo.com": { ttl: 15e3, kind: "yahoo" },
  "api.nasdaq.com": { ttl: 30e3, kind: "nasdaq" },
  "gamma-api.polymarket.com": { ttl: 60e3 },
  "www.okx.com": { ttl: 30e3 },
  "publicreporting.cftc.gov": { ttl: 3600e3 },
};

const cache = ttlCache(300);

function headersFor(kind) {
  const h = { "user-agent": BROWSER_UA, accept: "application/json, text/plain, */*", "accept-language": "en-US,en;q=0.9" };
  if (kind === "nasdaq") Object.assign(h, { origin: "https://www.nasdaq.com", referer: "https://www.nasdaq.com/" });
  if (kind === "yahoo") Object.assign(h, { origin: "https://finance.yahoo.com", referer: "https://finance.yahoo.com/" });
  return h;
}

async function getJSON(u, kind) {
  const r = await fetch(u, { headers: headersFor(kind), redirect: "follow", signal: AbortSignal.timeout(12000) });
  const text = await r.text();
  return { status: r.status, text };
}

export default async (req) => {
  if (req.method !== "GET") return fail(405, "bad_request", "GET only");
  const auth = await requireUser(req);
  if (auth.error) return auth.error;

  let u;
  try { u = new URL(new URL(req.url).searchParams.get("url") || ""); } catch { return fail(400, "bad_request", "Missing or invalid url"); }
  if (u.protocol !== "https:") return fail(400, "bad_request", "https only");
  const rule = HOSTS[u.hostname];
  if (!rule) return fail(400, "bad_request", "Host not allowed: " + u.hostname);

  const key = u.toString();
  const hit = cache.get(key);
  if (hit) return json(200, { results: [hit], cached: true });

  // Yahoo throttles some cloud IPs per host: try the other Yahoo host before giving up.
  const tries = [u];
  if (rule.kind === "yahoo") {
    const alt = new URL(u);
    alt.hostname = u.hostname === "query1.finance.yahoo.com" ? "query2.finance.yahoo.com" : "query1.finance.yahoo.com";
    tries.push(alt);
  }

  let last = null;
  for (const t of tries) {
    try {
      last = await getJSON(t.toString(), rule.kind);
    } catch (e) {
      last = { status: 504, text: "" };
      continue;
    }
    if (last.status >= 200 && last.status < 300) {
      let body;
      try { body = JSON.parse(last.text); } catch { return fail(502, "bad_data", "The data source sent something that isn't JSON."); }
      cache.set(key, body, rule.ttl);
      return json(200, { results: [body] });
    }
    // 404 from Yahoo means an unknown symbol: pass the body through so the page can show "no data"
    if (last.status === 404 && rule.kind === "yahoo") {
      try { return json(200, { results: [JSON.parse(last.text)] }); } catch {}
    }
  }
  if (last && last.status === 429) return fail(429, "rate_limited", "The data source is limiting requests.", { retryable: true, retryAfterMs: 5000 });
  if (last && last.status === 504) return fail(504, "timeout", "The data source timed out.", { retryable: true, retryAfterMs: 2000 });
  return fail(502, "upstream_error", "The data source returned an error (" + (last ? last.status : "?") + ").", { retryable: true, retryAfterMs: 3000 });
};

export const config = { path: "/api/fetch" };
