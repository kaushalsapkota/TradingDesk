// /api/fetch when Yahoo limits requests (Yahoo simulated). Run: node test/fetch-resilience.mjs
import assert from "node:assert/strict";
process.env.SESSION_SECRET = "f".repeat(40);
process.env.FETCH_CACHE_SECONDS = "0"; // every call goes upstream unless the source is refusing
process.env.CNBC_FALLBACK = "false"; // this file checks Yahoo alone; test/cnbc.mjs covers the CNBC fallback

const Y = { q1: 200, q2: 200, calls: [] };
globalThis.fetch = async (url) => {
  const u = new URL(String(url)); const h = u.hostname.startsWith("query1") ? "q1" : "q2";
  Y.calls.push(h);
  const s = Y[h];
  return new Response(s === 200 ? JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: 3638.9, from: h } }] } }) : "Too Many Requests", { status: s, headers: { "content-type": "application/json" } });
};
const fetchFn = (await import("../netlify/functions/fetch.mjs")).default;
const call = async () => { const r = await fetchFn(new Request("https://desk.example.com/api/fetch?url=" + encodeURIComponent("https://query1.finance.yahoo.com/v8/finance/chart/GC=F")), { ip: "9.9.9.9" }); return { s: r.status, cache: r.headers.get("x-cache"), j: await r.json() }; };
let n = 0; const ok = (m) => { n++; console.log("ok", n, m); };

let r = await call();
assert.equal(r.s, 200); assert.equal(r.j.results[0].chart.result[0].meta.from, "q1");
ok("normal: answer from query1");

Y.q1 = 429; Y.calls = [];
r = await call();
assert.equal(r.s, 200); assert.equal(r.j.results[0].chart.result[0].meta.from, "q2"); assert.deepEqual(Y.calls, ["q1", "q2"]);
ok("query1 limited -> the same data from query2");

Y.q2 = 429; Y.calls = [];
r = await call();
assert.equal(r.s, 200); assert.equal(r.cache, "stale"); assert.equal(r.j.results[0].chart.result[0].meta.regularMarketPrice, 3638.9);
ok("both limited -> last good prices (marked stale) instead of an empty page");

Y.calls = [];
r = await call();
assert.equal(r.cache, "stale"); assert.equal(Y.calls.length, 0);
ok("cool-down: Yahoo isn't called again for 30 s");

console.log(`\n${n} passed`);
