// POST /api/rss  { urls: [..up to 10 feed urls] }  — news headlines for the Desk.
// Reply: { results: [ {title, link, pubDate, isoDate, description, source, feed_url, feed_title, raw} ], failed: [urls] }
import { XMLParser } from "fast-xml-parser";
import { json, fail, requireUser, ttlCache, BROWSER_UA } from "../lib/util.mjs";

const ALLOWED = new Set(["news.google.com"]);
const cache = ttlCache(100);
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", trimValues: true });

const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const txt = (v) => (v == null ? "" : typeof v === "object" ? String(v["#text"] ?? "") : String(v));
const strip = (s) =>
  String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function parseFeed(xml, feedUrl) {
  const doc = parser.parse(xml);
  const out = [];
  if (doc.rss && doc.rss.channel) {
    const ch = doc.rss.channel;
    const feedTitle = txt(ch.title);
    for (const it of arr(ch.item)) {
      const src = it.source;
      const pub = txt(it.pubDate);
      const d = pub ? new Date(pub) : null;
      out.push({
        title: strip(txt(it.title)),
        link: txt(it.link),
        pubDate: pub,
        isoDate: d && !isNaN(d) ? d.toISOString() : "",
        description: strip(txt(it.description)),
        source: txt(src),
        feed_url: feedUrl,
        feed_title: feedTitle,
        raw: src ? { source: typeof src === "object" ? { "#text": txt(src), url: src["@url"] || "" } : { "#text": String(src) } } : {},
      });
    }
  } else if (doc.feed) {
    const feedTitle = txt(doc.feed.title);
    for (const it of arr(doc.feed.entry)) {
      const link = arr(it.link).map((l) => (typeof l === "object" ? l["@href"] : l)).find(Boolean) || "";
      const pub = txt(it.published || it.updated);
      const d = pub ? new Date(pub) : null;
      out.push({ title: strip(txt(it.title)), link, pubDate: pub, isoDate: d && !isNaN(d) ? d.toISOString() : "", description: strip(txt(it.summary || it.content)), source: feedTitle, feed_url: feedUrl, feed_title: feedTitle, raw: {} });
    }
  }
  return out;
}

async function getFeed(u) {
  const hit = cache.get(u);
  if (hit) return hit;
  const r = await fetch(u, { headers: { "user-agent": BROWSER_UA, accept: "application/rss+xml, application/xml, text/xml, */*" }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const items = parseFeed(await r.text(), u);
  cache.set(u, items, 4 * 60e3);
  return items;
}

export default async (req) => {
  if (req.method !== "POST") return fail(405, "bad_request", "POST only");
  const auth = await requireUser(req);
  if (auth.error) return auth.error;
  let body;
  try { body = await req.json(); } catch { return fail(400, "bad_request", "Invalid JSON"); }
  const urls = arr(body && body.urls).map(String).slice(0, 10);
  if (!urls.length) return fail(400, "bad_request", "No feed urls");
  for (const s of urls) {
    let u;
    try { u = new URL(s); } catch { return fail(400, "bad_request", "Invalid url"); }
    if (u.protocol !== "https:" || !ALLOWED.has(u.hostname)) return fail(400, "bad_request", "Host not allowed: " + u.hostname);
  }
  const settled = await Promise.allSettled(urls.map(getFeed));
  const results = [], failed = [];
  settled.forEach((s, i) => (s.status === "fulfilled" ? results.push(...s.value) : failed.push(urls[i])));
  if (!results.length && failed.length) return fail(502, "upstream_error", "News feeds didn't answer.", { retryable: true, retryAfterMs: 4000 });
  return json(200, { results, failed });
};

export const config = { path: "/api/rss" };
