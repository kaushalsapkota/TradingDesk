// Fake Yahoo Finance / Polymarket / Google News responses for offline testing.
// Used by dev-server.mjs when MOCK_UPSTREAM=1. Prices are deterministic and obviously synthetic
// (every last price ends in .42) so tests can recognise them on the page.
export const MOCK_LOG = [];

function series(seed, n, start) {
  let x = start, s = seed;
  const out = [];
  for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; x = x * (1 + ((s / 233280) - 0.5) * 0.004); out.push(+x.toFixed(2)); }
  out[out.length - 1] = Math.floor(out[out.length - 1]) + 0.42;
  return out;
}
const BASE = { "NQ=F": 21000, "MNQ=F": 21000, "ES=F": 5900, "YM=F": 43000, "GC=F": 2650, "MGC=F": 2650, "CL=F": 71, "SI=F": 31, "^GSPC": 5900, "^NDX": 21000, "^DJI": 43000, "^VIX": 15, "DX-Y.NYB": 104, "BTC-USD": 68000, "ETH-USD": 2600, "EURUSD=X": 1.08, "GBPUSD=X": 1.27, "USDJPY=X": 151, "AUDUSD=X": 0.66 };
const baseOf = (s) => BASE[s] || 100 + (s.charCodeAt(0) % 50);

function spark(symbols) {
  const now = Math.floor(Date.now() / 1000);
  const out = {};
  symbols.forEach((s, i) => {
    const close = series(i + 3, 40, baseOf(s));
    out[s] = { symbol: s, timestamp: close.map((_, k) => now - (39 - k) * 900), close, chartPreviousClose: +(close[0] * 0.995).toFixed(2), previousClose: +(close[0] * 0.995).toFixed(2), dataGranularity: 300, end: null, start: null };
  });
  return out;
}
function chart(sym, interval) {
  const now = Math.floor(Date.now() / 1000), step = { "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "60m": 3600, "1h": 3600, "1d": 86400, "1wk": 604800 }[interval] || 3600;
  const n = 120, close = series(sym.length + 11, n, baseOf(sym));
  const open = close.map((c, i) => (i ? close[i - 1] : c));
  return { chart: { result: [{ meta: { symbol: sym, shortName: "Mock " + sym, currency: "USD", regularMarketPrice: close[n - 1], previousClose: close[n - 2], chartPreviousClose: close[0], regularMarketTime: now, regularMarketDayHigh: Math.max(...close.slice(-20)), regularMarketDayLow: Math.min(...close.slice(-20)), exchangeTimezoneName: "America/New_York", dataGranularity: interval },
    timestamp: close.map((_, i) => now - (n - 1 - i) * step),
    indicators: { quote: [{ open, close, high: close.map((c, i) => +(Math.max(c, open[i]) * 1.002).toFixed(2)), low: close.map((c, i) => +(Math.min(c, open[i]) * 0.998).toFixed(2)), volume: close.map(() => 1000) }] } }], error: null } };
}
function poly() {
  return Array.from({ length: 6 }, (_, i) => ({ question: `Mock market question ${i + 1}?`, slug: "mock-" + (i + 1), outcomes: '["Yes","No"]', outcomePrices: JSON.stringify([String(0.3 + i * 0.1), String(0.7 - i * 0.1)]), volume24hr: 100000 - i * 1000, volume: 900000, endDate: "2026-12-31T00:00:00Z", active: true, closed: false, events: [{ title: `Mock event ${i + 1}`, slug: "mock-event-" + (i + 1) }] }));
}
function rss(u) {
  const q = new URL(u).searchParams.get("q") || "markets";
  const items = Array.from({ length: 5 }, (_, i) => `<item><title><![CDATA[Mock headline ${i + 1} about ${q.split(" ")[0]} - Mock Wire]]></title><link>https://example.com/mock/${i + 1}</link><pubDate>${new Date(Date.now() - i * 3600e3).toUTCString()}</pubDate><description>&lt;a href="x"&gt;Mock &amp;amp; story&lt;/a&gt;</description><source url="https://example.com">Mock Wire</source></item>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>"${q}" - Google News</title>${items}</channel></rss>`;
}

export async function mockFetch(url, opts, realFetch) {
  const u = new URL(typeof url === "string" ? url : url.url);
  const ok = (body, type = "application/json") => new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200, headers: { "content-type": type } });
  if (u.hostname.endsWith("finance.yahoo.com")) {
    MOCK_LOG.push(u.toString());
    if (u.pathname.includes("/spark")) return ok(spark((u.searchParams.get("symbols") || "").split(",").filter(Boolean)));
    const m = u.pathname.match(/\/chart\/(.+)$/);
    if (m) return ok(chart(decodeURIComponent(m[1]), u.searchParams.get("interval") || "1h"));
    return new Response("{}", { status: 404 });
  }
  if (u.hostname === "api.nasdaq.com") {
    const h = new Headers((opts && opts.headers) || {});
    MOCK_LOG.push(u.toString());
    if (h.get("origin") !== "https://www.nasdaq.com" || !/Mozilla/.test(h.get("user-agent") || "")) return new Response("Forbidden", { status: 403 });
    return ok({ data: { symbol: u.pathname.split("/")[3], echo: Object.fromEntries(u.searchParams), table: { rows: [{ strike: "100.42" }] } }, status: { rCode: 200 } });
  }
  if (u.hostname === "publicreporting.cftc.gov") { MOCK_LOG.push(u.toString()); return ok([{ market_and_exchange_names: "MOCK GOLD - COMEX", echo: Object.fromEntries(u.searchParams) }]); }
  if (u.hostname === "www.okx.com") { MOCK_LOG.push(u.toString()); return ok({ code: "0", data: [{ instId: u.searchParams.get("instId") || "BTC-USD-SWAP", fundingRate: "0.000142" }] }); }
  if (u.hostname === "gamma-api.polymarket.com") { MOCK_LOG.push(u.toString()); return ok(poly()); }
  if (u.hostname === "news.google.com") { MOCK_LOG.push(u.toString()); return ok(rss(u.toString()), "application/rss+xml"); }
  if (u.hostname === "api.anthropic.com" && process.env.MOCK_AI) return mockAnthropic(JSON.parse(opts.body));
  if (u.hostname === "api.lemonsqueezy.com" || u.hostname === "api.gumroad.com" || u.hostname === "api.anthropic.com")
    return new Response('{"error":"blocked in mock mode"}', { status: 503 });
  return realFetch(url, opts);
}

// Minimal Anthropic Messages streaming mock: asks for one tool call, then answers using its result.
export const AI_LOG = [];
function mockAnthropic(body) {
  AI_LOG.push(body);
  const last = body.messages[body.messages.length - 1];
  const results = Array.isArray(last.content) ? last.content.filter((b) => b.type === "tool_result") : [];
  const ev = [];
  const send = (type, data) => ev.push(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send("message_start", { message: { id: "msg_mock", model: "mock-model", content: [] } });
  if (!results.length && body.tools && body.tools.some((t) => t.name === "get_quotes")) {
    send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    send("content_block_delta", { index: 0, delta: { type: "text_delta", text: "Checking live prices." } });
    send("content_block_stop", { index: 0 });
    send("content_block_start", { index: 1, content_block: { type: "tool_use", id: "toolu_mock1", name: "get_quotes", input: {} } });
    send("content_block_delta", { index: 1, delta: { type: "input_json_delta", partial_json: '{"symbols":["NQ' } });
    send("content_block_delta", { index: 1, delta: { type: "input_json_delta", partial_json: '=F"]}' } });
    send("content_block_stop", { index: 1 });
    send("message_delta", { delta: { stop_reason: "tool_use" } });
  } else {
    let price = "unknown";
    try { const r = JSON.parse(results[0].content); price = r.quotes[0].price; } catch (e) {}
    const text = results.length ? `MOCK COACH ANSWER: NQ=F last price ${price} (from the tool).` : "MOCK COACH ANSWER without tools.";
    send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    for (const part of text.match(/.{1,12}/g)) send("content_block_delta", { index: 0, delta: { type: "text_delta", text: part } });
    send("content_block_stop", { index: 0 });
    send("message_delta", { delta: { stop_reason: "end_turn" } });
  }
  send("message_stop", {});
  return new Response(ev.join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
}
