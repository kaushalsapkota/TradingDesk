// /api/fetch: viewers asking for the same prices at the same moment share one upstream call. Run: node test/fetch-dedupe.mjs
import assert from "node:assert/strict";
process.env.SESSION_SECRET = "f".repeat(40);
process.env.CNBC_FALLBACK = "false";
let calls = 0;
globalThis.fetch = async () => { calls++; await new Promise((r) => setTimeout(r, 60)); return new Response(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: 1 } }] } }), { status: 200, headers: { "content-type": "application/json" } }); };
const fetchFn = (await import("../netlify/functions/fetch.mjs")).default;
const url = "https://desk.example.com/api/fetch?url=" + encodeURIComponent("https://query1.finance.yahoo.com/v8/finance/chart/NQ=F");
const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => fetchFn(new Request(url), { ip: "10.0.0." + i })));
assert.ok(rs.every((r) => r.status === 200));
assert.equal(calls, 1, "8 simultaneous requests -> 1 upstream call");
console.log("ok 1 simultaneous requests share one upstream call");
console.log("1 passed");
