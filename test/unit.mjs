// Fast checks for the serverless handlers (no network). Run: node test/unit.mjs
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.TDL_STORE_DIR = mkdtempSync(path.join(tmpdir(), "tdl-store-"));
process.env.SESSION_SECRET = "x".repeat(40);
delete process.env.ANTHROPIC_API_KEY;
const { parseFeed } = await import("../netlify/lib/rss-parse.mjs");
const common = await import("../netlify/lib/common.mjs");
const fetchFn = (await import("../netlify/functions/fetch.mjs")).default;
const rssFn = (await import("../netlify/functions/rss.mjs")).default;
const syncFn = (await import("../netlify/functions/sync.mjs")).default;
const licFn = (await import("../netlify/functions/license.mjs")).default;
const cfgFn = (await import("../netlify/functions/config.mjs")).default;
const aiFn = (await import("../netlify/functions/ai.mjs")).default;
let n = 0;
const ok = (name) => { n++; console.log("ok", n, name); };
const req = (url, o = {}) => new Request("http://local" + url, o);
const J = (o) => ({ method: "POST", headers: { "content-type": "application/json", ...(o.headers || {}) }, body: JSON.stringify(o.body) });

// RSS parser
const xml = `<?xml version="1.0"?><rss><channel><title>Feed &amp; Co</title><item><title><![CDATA[Gold jumps 2% - Reuters]]></title><link>https://x.test/a</link><pubDate>Sun, 02 Nov 2026 01:00:00 GMT</pubDate><description>&lt;b&gt;Hi&lt;/b&gt; there</description><source url="https://reuters.com">Reuters</source></item><item><title>Second &#8217;one&#x27;</title><link>https://x.test/b</link></item></channel></rss>`;
const items = parseFeed(xml, "https://news.google.com/rss/search?q=gold");
assert.equal(items.length, 2); assert.equal(items[0].title, "Gold jumps 2% - Reuters"); assert.equal(items[0].source, "Reuters");
assert.equal(items[0].raw.source["#text"], "Reuters"); assert.equal(items[0].description, "Hi there"); assert.equal(items[0].feed_title, "Feed & Co");
assert.equal(items[1].title, "Second ’one'"); ok("rss parser (RSS 2.0)");
const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><title>A</title><entry><title>E1</title><link rel="alternate" href="https://x.test/e1"/><updated>2026-11-01T00:00:00Z</updated><summary>S</summary></entry></feed>`;
const ai = parseFeed(atom, "u"); assert.equal(ai[0].link, "https://x.test/e1"); assert.equal(ai[0].pubDate, "2026-11-01T00:00:00Z"); ok("rss parser (Atom)");

// tokens
const t = common.signToken({ k: "lic", sub: "abc", exp: Math.floor(Date.now() / 1000) + 60 });
assert.equal(common.verifyToken(t, "lic").sub, "abc"); assert.equal(common.verifyToken(t, "sync"), null);
const sig = t.slice(t.lastIndexOf(".") + 1);
assert.equal(common.verifyToken(t.slice(0, t.lastIndexOf(".") + 1) + (sig[0] === "A" ? "B" : "A") + sig.slice(1), "lic"), null);
assert.equal(common.verifyToken(common.signToken({ k: "lic", sub: "a", exp: 1 }), "lic"), null); ok("token sign / verify / tamper / expiry");

// fetch allowlist
let r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent("https://evil.example.com/x")));
assert.equal(r.status, 403);
r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent("http://query1.finance.yahoo.com/x"))); assert.equal(r.status, 400);
r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent("https://query1.finance.yahoo.com:8443/x"))); assert.equal(r.status, 400);
r = await rssFn(req("/api/rss", J({ body: { urls: ["https://evil.example.com/feed"] } }))); assert.equal(r.status, 403); ok("fetch/rss host allowlist");

// licence gate on the data endpoints
process.env.REQUIRE_LICENSE = "true"; process.env.LICENSE_PROVIDER = "dev"; process.env.LICENSE_DEV_KEYS = "TEST-KEY-123";
r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent("https://query1.finance.yahoo.com/v8/finance/chart/AAPL"))); assert.equal(r.status, 401);
r = await licFn(req("/api/license", J({ body: { key: "WRONG-KEY" } }))); assert.equal((await r.json()).valid, false);
r = await licFn(req("/api/license", J({ body: { key: "TEST-KEY-123" } }))); assert.equal(r.status, 200);
const lic = (await r.json()).token; assert.ok(common.verifyToken(lic, "lic"));
r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent("https://evil.example.com/"), { headers: { authorization: "Bearer " + lic } })); assert.equal(r.status, 403, "token accepted, host still blocked");
const cfg = await (await cfgFn(req("/api/config"))).json(); assert.equal(cfg.requireLicense, true); assert.equal(cfg.freePreview.enabled, true); assert.equal(cfg.ai.enabled, false);
ok("licence: dev provider, token, endpoint protection, config");

// AI without key -> 404 sampling_disabled
r = await aiFn(req("/api/ai", J({ body: { messages: [{ role: "user", content: "hi" }] }, headers: { authorization: "Bearer " + lic } }))); assert.equal(r.status, 404); ok("ai disabled without key");

// sync
const H = { authorization: "Bearer " + lic };
r = await syncFn(req("/api/sync", J({ body: { action: "login", passphrase: "short" }, headers: H }))); assert.equal(r.status, 400);
r = await syncFn(req("/api/sync", J({ body: { action: "login", passphrase: "amber-river-tango-quartz" }, headers: H })));
let j = await r.json(); assert.equal(j.created, true); const stok = j.token; const acct = j.account;
r = await syncFn(req("/api/sync", J({ body: { action: "push", docs: { ["data/users/" + acct + "/state"]: { d: { done: ["p1"] }, u: 100 } } }, headers: { ...H, "x-sync-token": stok } })));
j = await r.json(); assert.deepEqual(j.docs["data/users/" + acct + "/state"].d, { done: ["p1"] });
r = await syncFn(req("/api/sync", J({ body: { action: "push", docs: { ["data/users/" + acct + "/state"]: { d: { done: [] }, u: 50 } } }, headers: { ...H, "x-sync-token": stok } })));
j = await r.json(); assert.deepEqual(j.docs["data/users/" + acct + "/state"].d, { done: ["p1"] }, "older write loses");
r = await syncFn(req("/api/sync", J({ body: { action: "login", passphrase: "amber-river-tango-quartz" }, headers: H }))); j = await r.json();
assert.equal(j.created, false); assert.equal(j.account, acct);
r = await syncFn(req("/api/sync", { headers: { ...H, "x-sync-token": "bad" } })); assert.equal(r.status, 401);
r = await syncFn(req("/api/sync", { headers: { "x-sync-token": stok } })); assert.equal(r.status, 401, "licence still required");
ok("sync: login, push/merge LWW, re-login, auth");
// a signed-in member's sync space comes from their account token: same space on every device, private to them
{
  const now = Math.floor(Date.now() / 1000);
  const acctA = common.signToken({ k: "acct", sub: "user_A", e: "a@x.test", exp: now + 3600 });
  const acctB = common.signToken({ k: "acct", sub: "user_B", e: "b@x.test", exp: now + 3600 });
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: acctA }, headers: H }))); assert.equal(r.status, 200); const ma = await r.json();
  assert.match(ma.account, /^m[0-9a-f]{40}$/); assert.ok(!ma.account.includes("user_A")); assert.equal(ma.member, true);
  assert.ok(ma.exp <= now + 3600, "sync token never outlives the account token");
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: acctA }, headers: H }))); assert.equal((await r.json()).account, ma.account, "same account -> same space");
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: acctB }, headers: H }))); const mb = await r.json(); assert.notEqual(mb.account, ma.account);
  r = await syncFn(req("/api/sync", J({ body: { action: "push", docs: { ["data/users/" + ma.account + "/state"]: { d: { done: ["x"] }, u: 9 } } }, headers: { ...H, "x-sync-token": ma.token } }))); assert.equal(r.status, 200);
  r = await syncFn(req("/api/sync", { headers: { ...H, "x-sync-token": mb.token } })); assert.deepEqual((await r.json()).docs, {}, "member B can't see member A");
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: common.signToken({ k: "lic", sub: "user_A", exp: now + 3600 }) }, headers: H }))); assert.equal(r.status, 401, "only an account token");
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: common.signToken({ k: "acct", sub: "user_A", exp: now - 5 }) }, headers: H }))); assert.equal(r.status, 401, "expired");
  r = await syncFn(req("/api/sync", J({ body: { action: "account", acct: acctA.slice(0, -3) + "AAA" }, headers: H }))); assert.equal(r.status, 401, "tampered");
}
ok("sync: member spaces from the account token (isolated, expiring, tamper-proof)");
{
  const { sharedLimit } = await import("../netlify/lib/store.mjs");
  const k = "t|" + Math.random();
  assert.equal((await sharedLimit(k, 2, 60_000)).ok, true); assert.equal((await sharedLimit(k, 2, 60_000)).ok, true);
  const third = await sharedLimit(k, 2, 60_000); assert.equal(third.ok, false); assert.ok(third.retryAfterMs > 0);
  assert.equal((await sharedLimit(k + "x", 2, 60_000)).ok, true, "keys are separate");
}
ok("rate limits shared through the store");
// new market hub hosts: params pass through, Nasdaq gets browser-like headers, short cache
{
  const { mockFetch } = await import("./mock-upstream.mjs");
  const real = globalThis.fetch; globalThis.fetch = (u, o) => mockFetch(u, o, real);
  const get = async (url) => { const r = await fetchFn(req("/api/fetch?url=" + encodeURIComponent(url), { headers: H })); return [r.status, r.status === 200 ? (await r.json()).results[0] : null, r.headers.get("cache-control")]; };
  let [st, body, cc] = await get("https://api.nasdaq.com/api/quote/AAPL/option-chain?assetclass=stocks&limit=60");
  assert.equal(st, 200); assert.equal(body.data.symbol, "AAPL"); assert.equal(body.data.echo.assetclass, "stocks"); assert.match(cc, /max-age=15/);
  [st, body] = await get("https://publicreporting.cftc.gov/resource/gpe5-46if.json?$limit=5"); assert.equal(st, 200); assert.equal(body[0].echo.$limit, "5");
  [st, body] = await get("https://www.okx.com/api/v5/public/funding-rate?instId=ETH-USD-SWAP"); assert.equal(body.data[0].instId, "ETH-USD-SWAP");
  [st] = await get("https://query2.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=1d&interval=5m"); assert.equal(st, 200);
  globalThis.fetch = real;
  ok("fetch: nasdaq (browser headers), cftc, okx, yahoo query2 with params");
}
// Upstash backend (conditional writes) and Vercel without storage -> sync 501
{
  const saved = process.env.TDL_STORE_DIR; delete process.env.TDL_STORE_DIR;
  const kv = new Map(); const { createHash } = await import("node:crypto");
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    if (!String(u).startsWith("https://up.test")) return real(u, o);
    assert.equal(o.headers.authorization, "Bearer tok");
    const c = JSON.parse(o.body); let result = null;
    if (c[0] === "GET") result = kv.has(c[1]) ? kv.get(c[1]) : null;
    else if (c[0] === "SET") { kv.set(c[1], c[2]); result = "OK"; }
    else if (c[0] === "EVAL") { const cur = kv.get(c[3]); const okw = (cur === undefined && c[5] === "") || (cur !== undefined && createHash("sha1").update(cur).digest("hex") === c[5]); if (okw) kv.set(c[3], c[4]); result = okw ? 1 : 0; }
    return new Response(JSON.stringify({ result }), { status: 200 });
  };
  process.env.UPSTASH_REDIS_REST_URL = "https://up.test"; process.env.UPSTASH_REDIS_REST_TOKEN = "tok"; process.env.VERCEL = "1";
  const store = await import("../netlify/lib/store.mjs");
  assert.equal(store.backend(), "upstash");
  assert.equal(await store.setJSON("k", { a: 1 }, null), true);
  assert.equal(await store.setJSON("k", { a: 2 }, null), false, "onlyIfNew conflict");
  const g = await store.getJSON("k"); assert.equal(await store.setJSON("k", { a: 3 }, g.etag), true);
  assert.equal(await store.setJSON("k", { a: 4 }, g.etag), false, "stale etag");
  r = await syncFn(req("/api/sync", J({ body: { action: "login", passphrase: "amber-river-tango-quartz" }, headers: H }))); assert.equal(r.status, 200, "sync via upstash");
  delete process.env.UPSTASH_REDIS_REST_URL;
  r = await syncFn(req("/api/sync", J({ body: { action: "login", passphrase: "amber-river-tango-quartz" }, headers: H }))); assert.equal(r.status, 501);
  assert.equal((await (await cfgFn(req("/api/config"))).json()).sync.enabled, false);
  const vcfg = (await import("../api/config.mjs")).GET; assert.equal((await vcfg(req("/api/config"))).status, 200);
  delete process.env.VERCEL; process.env.TDL_STORE_DIR = saved; globalThis.fetch = real;
  ok("store: upstash CAS, vercel sync 501 without storage, vercel wrapper");
}
{
  // request bodies must be JSON objects
  const rq = (b) => new Request("https://x.test/", { method: "POST", body: b });
  for (const b of ["null", "[1]", "3", '"x"']) await assert.rejects(common.readJson(rq(b), 100), /object/);
  assert.deepEqual(await common.readJson(rq('{"a":1}'), 100), { a: 1 });
  // on Vercel a forged Netlify header is ignored
  const h = new Request("https://x.test/", { headers: { "x-nf-client-connection-ip": "6.6.6.6", "x-real-ip": "1.2.3.4" } });
  process.env.VERCEL = "1"; assert.equal(common.clientIp(h), "1.2.3.4"); delete process.env.VERCEL;
  assert.equal(common.clientIp(h), "6.6.6.6");
  // file store: two writes from the same version, only one wins
  const store = await import("../netlify/lib/store.mjs");
  const k = "cas/race" + Date.now();
  await store.setJSON(k, { v: 0 });
  const { etag } = await store.getJSON(k);
  const both = await Promise.all([store.setJSON(k, { v: 1 }, etag), store.setJSON(k, { v: 2 }, etag)]);
  assert.deepEqual(both.filter(Boolean).length, 1);
  ok("readJson objects only, trusted IP on Vercel, file store CAS under concurrency");
}
console.log(`\nall ${n} unit checks passed`);
