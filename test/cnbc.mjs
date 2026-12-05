// /api/fetch falls back to CNBC when Yahoo refuses (Yahoo and CNBC simulated). Run: node test/cnbc.mjs
import assert from "node:assert/strict";
process.env.SESSION_SECRET = "c".repeat(40);
process.env.FETCH_CACHE_SECONDS = "0";
const { cnbcSymbol } = await import("../netlify/lib/cnbc.mjs");

const calls = [];
const quote = (symbol, last, prev, name) => ({ symbol, code: 0, name, last: last.toLocaleString("en-US"), previous_day_closing: prev.toLocaleString("en-US"), open: String(prev), high: String(last + 5), low: String(prev - 5), last_time: "2026-12-02T11:38:56.000-0500", currencyCode: "USD" });
const QUOTES = { "@ND.1": quote("@ND.1", 27351.5, 27563.25, "NASDAQ 100 Fut (Dec'26)"), "@GC.1": quote("@GC.1", 3655.9, 3614.7, "Gold COMEX (Jan'27)"), ".VIX": quote(".VIX", 18.82, 19.26, "CBOE Volatility Index") };
globalThis.fetch = async (url) => {
  const u = new URL(String(url)); calls.push(u.hostname);
  if (u.hostname.endsWith("finance.yahoo.com")) return new Response("Too Many Requests", { status: 429 });
  if (u.hostname === "quote.cnbc.com") {
    const syms = (u.searchParams.get("symbols") || "").split("|");
    return Response.json({ FormattedQuoteResult: { FormattedQuote: syms.map((s) => QUOTES[s] || { symbol: s, code: 1 }) } });
  }
  if (u.hostname === "ts-api.cnbc.com") {
    const t0 = Date.parse("2026-12-02T14:30:00Z");
    return Response.json({ barData: { priceBars: [0, 1, 2, 3].map((i) => ({ tradeTimeinMills: String(t0 + i * 300000), open: "100", high: "101", low: "99", close: String(100 + i), volume: "10" })) } });
  }
  return new Response("nf", { status: 404 });
};
const fetchFn = (await import("../netlify/functions/fetch.mjs")).default;
const call = async (target) => { const r = await fetchFn(new Request("https://desk.example.com/api/fetch?url=" + encodeURIComponent(target)), { ip: "8.8.8.8" }); return { s: r.status, src: r.headers.get("x-source"), j: await r.json() }; };
let n = 0; const ok = (m) => { n++; console.log("ok", n, m); };

assert.equal(cnbcSymbol("NQ=F"), "@ND.1"); assert.equal(cnbcSymbol("^VIX"), ".VIX"); assert.equal(cnbcSymbol("^GSPC"), ".SPX");
assert.equal(cnbcSymbol("EURUSD=X"), "EUR="); assert.equal(cnbcSymbol("USDJPY=X"), "JPY="); assert.equal(cnbcSymbol("BTC-USD"), "BTC.CB="); assert.equal(cnbcSymbol("AAPL"), "AAPL"); assert.equal(cnbcSymbol("DX-Y.NYB"), ".DXY");
ok("Yahoo symbols map to CNBC symbols (futures, indices, FX, crypto, stocks)");

let r = await call("https://query1.finance.yahoo.com/v8/finance/spark?symbols=NQ%3DF%2CGC%3DF%2C%5EVIX%2CZZZZZ%3DF&range=1d&interval=15m");
assert.equal(r.s, 200); assert.equal(r.src, "cnbc");
const sp = r.j.results[0];
assert.equal(sp["NQ=F"].close.at(-1), 103); assert.equal(sp["NQ=F"].chartPreviousClose, 27563.25); assert.equal(sp["NQ=F"].dataSource, "CNBC");
assert.equal(sp["GC=F"].regularMarketPrice, 3655.9); assert.ok(!sp["ZZZZZ=F"]);
ok("spark: Yahoo 429 -> CNBC prices and sparkline bars in Yahoo's shape; unknown symbols left out");

r = await call("https://query1.finance.yahoo.com/v8/finance/chart/GC=F?range=5d&interval=5m");
const meta = r.j.results[0].chart.result[0].meta, q = r.j.results[0].chart.result[0].indicators.quote[0];
assert.equal(r.s, 200); assert.equal(meta.regularMarketPrice, 3655.9); assert.equal(meta.previousClose, 3614.7); assert.equal(meta.dataSource, "CNBC"); assert.equal(q.close.length, 4);
ok("chart: Yahoo 429 -> CNBC candles with the live quote in meta");

console.log(`\n${n} passed`);
