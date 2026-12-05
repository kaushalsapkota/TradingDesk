// Second price source for when Yahoo Finance refuses (it often answers cloud servers with 429).
// CNBC's public quote and chart feeds need no key. This module answers the same Yahoo
// requests the Desk makes (v8/finance/spark and v8/finance/chart) in Yahoo's shape, so every
// page keeps working; the answer carries dataSource: "CNBC" so the page can say where it came from.
import { fetchWithTimeout, UA } from "./common.mjs";

const FUT = { "NQ=F": "@ND.1", "MNQ=F": "@ND.1", "ES=F": "@SP.1", "MES=F": "@SP.1", "YM=F": "@DJ.1", "MYM=F": "@DJ.1", "RTY=F": "@TFS.1", "M2K=F": "@TFS.1",
  "GC=F": "@GC.1", "MGC=F": "@GC.1", "SI=F": "@SI.1", "CL=F": "@CL.1", "MCL=F": "@CL.1", "NG=F": "@NG.1", "HG=F": "@HG.1", "ZB=F": "@US.1", "ZN=F": "@TY.1", "6E=F": "@EC.1" };
const SPECIAL = { "^GSPC": ".SPX", "^TNX": "US10Y", "^FVX": "US5Y", "^TYX": "US30Y", "^IRX": "US3M", "DX-Y.NYB": ".DXY", "^NYA": ".NYA" };
/** The CNBC symbol for a Yahoo symbol, or null when there's no sensible match. */
export function cnbcSymbol(y) {
  y = String(y || "").trim().toUpperCase();
  if (FUT[y]) return FUT[y];
  if (SPECIAL[y]) return SPECIAL[y];
  if (/^\^[A-Z0-9]+$/.test(y)) return "." + y.slice(1); // ^NDX -> .NDX, ^VIX -> .VIX, ^DJI -> .DJI
  let m = y.match(/^([A-Z]{3})USD=X$/); if (m) return m[1] + "=";   // EURUSD=X -> EUR=
  m = y.match(/^USD([A-Z]{3})=X$/); if (m) return m[1] + "=";      // USDJPY=X -> JPY=
  m = y.match(/^([A-Z]{2,5})-USD$/); if (m) return m[1] + ".CB=";   // BTC-USD -> BTC.CB= (Coinbase)
  if (/^[A-Z.]{1,6}$/.test(y)) return y;                           // stocks and ETFs: same ticker
  return null;
}
const num = (v) => { if (v == null) return null; const n = parseFloat(String(v).replace(/[,%$]/g, "")); return Number.isFinite(n) ? n : null; };
const secs = (iso) => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? Math.floor(t / 1000) : Math.floor(Date.now() / 1000); };

async function getJSON(url, ms) {
  const r = await fetchWithTimeout(url, { headers: { "user-agent": UA, accept: "application/json,*/*" } }, ms || 10000);
  if (!r.ok) throw Object.assign(new Error("CNBC HTTP " + r.status), { status: r.status });
  return r.json();
}
/** Latest quotes for CNBC symbols: {sym: {last, prev, open, high, low, time, name, currency}} */
export async function cnbcQuotes(symbols) {
  const out = {};
  for (let i = 0; i < symbols.length; i += 25) {
    const part = symbols.slice(i, i + 25);
    const j = await getJSON("https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=" + encodeURIComponent(part.join("|")) +
      "&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1");
    const list = (j && j.FormattedQuoteResult && j.FormattedQuoteResult.FormattedQuote) || [];
    for (const q of [].concat(list)) {
      if (!q || q.code !== 0 || num(q.last) == null) continue;
      out[q.symbol] = { last: num(q.last), prev: num(q.previous_day_closing) ?? num(q.last), open: num(q.open), high: num(q.high), low: num(q.low), time: secs(q.last_time), name: q.name || q.shortName || q.symbol, currency: q.currencyCode || "USD" };
    }
  }
  return out;
}
const TF = { "1d": "1D", "5d": "5D", "1mo": "1M", "3mo": "3M", "6mo": "6M", "1y": "1Y", "ytd": "YTD", "2y": "1Y", "5y": "5Y", "max": "ALL" };
/** Price bars from CNBC's chart feed: [{t, o, h, l, c, v}] (empty when unavailable). */
export async function cnbcBars(sym, range) {
  try {
    const j = await getJSON(`https://ts-api.cnbc.com/harmony/app/charts/${TF[range] || "1D"}.json?symbol=${encodeURIComponent(sym)}`, 9000);
    const bars = (j && j.barData && j.barData.priceBars) || [];
    return bars.map((b) => ({ t: Math.floor(+(b.tradeTimeinMills || 0) / 1000) || secs(b.tradeTime), o: num(b.open), h: num(b.high), l: num(b.low), c: num(b.close), v: num(b.volume) || 0 }))
      .filter((b) => b.t && b.c != null);
  } catch { return []; }
}

/** A Yahoo-shaped answer for a Yahoo spark or chart URL, from CNBC; null if it can't be answered. */
export async function cnbcForYahoo(target) {
  let u; try { u = new URL(target); } catch { return null; }
  if (!/^query[12]\.finance\.yahoo\.com$/.test(u.hostname)) return null;
  const range = u.searchParams.get("range") || "1d";
  if (/\/v8\/finance\/spark$/.test(u.pathname)) {
    const ys = [...new Set((u.searchParams.get("symbols") || "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 50);
    const map = Object.fromEntries(ys.map((y) => [y, cnbcSymbol(y)]).filter(([, c]) => c));
    const quotes = await cnbcQuotes([...new Set(Object.values(map))]);
    const out = {};
    // sparklines: up to 24 symbols get real bars, four at a time; the rest get prev -> last
    const ysWithQuote = ys.filter((y) => map[y] && quotes[map[y]]);
    const bars = {};
    for (let i = 0; i < Math.min(ysWithQuote.length, 24); i += 4) {
      await Promise.all(ysWithQuote.slice(i, i + 4).map(async (y) => { bars[y] = await cnbcBars(map[y], range); }));
    }
    for (const y of ysWithQuote) {
      const q = quotes[map[y]], b = bars[y] || [];
      const ts = b.length > 1 ? b.map((x) => x.t) : [q.time - 86400, q.time];
      const close = b.length > 1 ? b.map((x) => x.c) : [q.prev, q.last];
      out[y] = { symbol: y, timestamp: ts, close, chartPreviousClose: q.prev, previousClose: q.prev, regularMarketPrice: q.last, dataGranularity: 300, end: null, start: null, dataSource: "CNBC" };
    }
    return Object.keys(out).length ? out : null;
  }
  const m = u.pathname.match(/\/v8\/finance\/chart\/([^/]+)$/);
  if (m) {
    const y = decodeURIComponent(m[1]), c = cnbcSymbol(y);
    if (!c) return null;
    const q = (await cnbcQuotes([c]))[c];
    if (!q) return null;
    const b = await cnbcBars(c, range);
    const rows = b.length > 1 ? b : [{ t: q.time - 86400, o: q.prev, h: q.prev, l: q.prev, c: q.prev, v: 0 }, { t: q.time, o: q.open ?? q.prev, h: q.high ?? q.last, l: q.low ?? q.last, c: q.last, v: 0 }];
    return { chart: { result: [{ meta: { symbol: y, shortName: q.name, currency: q.currency, regularMarketPrice: q.last, previousClose: q.prev, chartPreviousClose: rows[0].c, regularMarketTime: q.time,
      regularMarketDayHigh: q.high, regularMarketDayLow: q.low, exchangeTimezoneName: "America/New_York", dataGranularity: u.searchParams.get("interval") || "1d", dataSource: "CNBC" },
      timestamp: rows.map((r) => r.t),
      indicators: { quote: [{ open: rows.map((r) => r.o ?? r.c), high: rows.map((r) => r.h ?? r.c), low: rows.map((r) => r.l ?? r.c), close: rows.map((r) => r.c), volume: rows.map((r) => r.v || 0) }] } }], error: null } };
  }
  return null;
}
