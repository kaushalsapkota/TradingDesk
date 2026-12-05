// POST /api/rss {urls:[...]} — fetch up to 10 RSS/Atom feeds and return their items.
// Replaces the Zapier "RSS multi_feed" call. Returns {"results":[item, ...]} where each item is
// {title, link, pubDate, isoDate, description, source, feed_url, feed_title, raw:{source}}.
import { env, json, err, rateLimit, limited, requireAccess, accessSubject, readJson, fetchWithTimeout, readCapped, UA } from "../lib/common.mjs";
import { parseFeed } from "../lib/rss-parse.mjs";

const DEFAULT_HOSTS = ["news.google.com", "www.federalreserve.gov", "www.rba.gov.au", "www.ecb.europa.eu"];
const allowed = () => new Set([...DEFAULT_HOSTS, ...env("RSS_EXTRA_HOSTS").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)]);
const cache = new Map(); // feed url -> {at, items}
const TTL = 5 * 60_000;

const STALE = 60 * 60_000; // a feed that fails keeps its last good items for up to an hour
const inflight = new Map();
function one(u) {
  const hit = cache.get(u);
  if (hit && Date.now() - hit.at < TTL) return Promise.resolve(hit.items);
  if (inflight.has(u)) return inflight.get(u);
  const p = load(u).catch((e) => { if (hit && Date.now() - hit.at < STALE) return hit.items; throw e; }).finally(() => inflight.delete(u));
  inflight.set(u, p);
  return p;
}
async function load(u) {
  // follow at most 3 redirects, and only to hosts on the allowlist
  // one time budget per feed, redirects included, so the request answers inside Vercel's 20 s limit
  let res, next = u;
  const until = Date.now() + 12000;
  for (let hop = 0; ; hop++) {
    const left = until - Date.now();
    if (left < 1000) throw new Error("timed out");
    res = await fetchWithTimeout(next, { headers: { "user-agent": UA, accept: "application/rss+xml,application/atom+xml,application/xml,text/xml,*/*" }, redirect: "manual" }, Math.min(10000, left));
    if (res.status < 300 || res.status > 399) break;
    let to; try { to = new URL(res.headers.get("location") || "", next); } catch { to = null; }
    if (!to || hop >= 3 || to.protocol !== "https:" || !allowed().has(to.hostname.toLowerCase())) throw new Error("redirected to a host that isn't allowed");
    next = to.toString();
  }
  if (!res.ok) throw new Error("HTTP " + res.status);
  const xml = await readCapped(res, 2_500_000);
  const items = parseFeed(xml, u);
  cache.set(u, { at: Date.now(), items });
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  return items;
}

export default async (req, context) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  const denied = requireAccess(req);
  if (denied) return denied;
  const rl = rateLimit("rss|" + accessSubject(req, context), +env("RSS_RATE_PER_MIN", "30"), 60_000);
  if (!rl.ok) return limited(rl);
  let body;
  try { body = await readJson(req, 20_000); } catch (e) { return err(e.status || 400, "bad_request", "Bad request body"); }
  const urls = (Array.isArray(body.urls) ? body.urls : []).slice(0, 10).map(String);
  if (!urls.length) return err(400, "bad_request", "urls is required");
  const hosts = allowed();
  for (const u of urls) {
    let p;
    try { p = new URL(u); } catch { return err(400, "bad_request", "Invalid feed URL"); }
    if (p.protocol !== "https:" || !hosts.has(p.hostname.toLowerCase())) return err(403, "bad_request", "Feed host not allowed: " + p.hostname);
  }
  const settled = await Promise.allSettled(urls.map(one));
  const results = [];
  const failed = [];
  settled.forEach((s, i) => (s.status === "fulfilled" ? results.push(...s.value) : failed.push(urls[i])));
  if (!results.length && failed.length) return err(502, "upstream_error", "No feed could be read just now.", { retryable: true });
  return json({ results, failed }, 200, { "cache-control": "private, max-age=120" });
};
export const config = { path: "/api/rss" };
