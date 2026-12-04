#!/usr/bin/env node
// Local test server with no dependencies beyond Node 20+.
// Serves public/ and runs the same /api/* handlers as Netlify, so you can try the Desk
// without the Netlify CLI. Storage goes to ./.dev-store/ instead of Netlify Blobs.
//
//   node dev-server.mjs                 http://localhost:8888
//   PORT=9000 node dev-server.mjs
//   MOCK_UPSTREAM=1 node dev-server.mjs serve fake Yahoo / Polymarket / Google News data (offline testing)
//
// Reads .env when present. The AI coach stays off unless ANTHROPIC_API_KEY is set.
import http from "node:http";
import { readFileSync, existsSync, statSync, createReadStream } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Readable } from "node:stream";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, "public");
if (existsSync(path.join(ROOT, ".env")) && !process.env.NO_DOTENV) {
  for (const line of readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
process.env.TDL_STORE_DIR = process.env.TDL_STORE_DIR || path.join(ROOT, ".dev-store");
if (!process.env.SESSION_SECRET) {
  process.env.SESSION_SECRET = randomBytes(32).toString("hex");
  console.log("(dev) using a temporary SESSION_SECRET; tokens reset when the server restarts");
}

if (process.env.MOCK_UPSTREAM) {
  const { mockFetch } = await import(pathToFileURL(path.join(ROOT, "test", "mock-upstream.mjs")).href);
  const real = globalThis.fetch;
  globalThis.fetch = (url, opts) => mockFetch(url, opts, real);
  console.log("(dev) upstream data is mocked");
}

const ROUTES = {};
for (const name of ["config", "fetch", "rss", "ai", "sync", "license", "account", "billing", "stripe-webhook", "health", "report"]) {
  const mod = await import(pathToFileURL(path.join(ROOT, "netlify", "functions", name + ".mjs")).href);
  ROUTES[mod.config.path] = mod.default;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".jpg": "image/jpeg" };

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, "http://" + (req.headers.host || "localhost")); } catch { res.writeHead(400).end("Bad request"); return; }
  const handler = ROUTES[url.pathname];
  if (handler) {
    try {
      const ctl = new AbortController();
      res.on("close", () => { if (!res.writableEnded) ctl.abort(); });
      const hasBody = !["GET", "HEAD"].includes(req.method);
      const request = new Request(url, { method: req.method, headers: req.headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: hasBody ? "half" : undefined, signal: ctl.signal });
      const r = await handler(request, { ip: req.socket.remoteAddress });
      const headers = {};
      r.headers.forEach((v, k) => (headers[k] = v));
      res.writeHead(r.status, headers);
      if (r.body) for await (const chunk of r.body) res.write(chunk);
      res.end();
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { code: "server_error", message: String(e && e.message) } }));
    }
    return;
  }
  if (url.pathname.startsWith("/api/")) { res.writeHead(404, { "content-type": "application/json" }); return res.end('{"error":{"code":"not_found"}}'); }
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { res.writeHead(400, { "content-type": "text/plain" }); return res.end("Bad request"); }
  if (p.endsWith("/")) p += "index.html";
  const file = path.normalize(path.join(PUB, p));
  if (!(file === PUB || file.startsWith(PUB + path.sep)) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("Not found"); }
  const type = TYPES[path.extname(file)] || "application/octet-stream", size = statSync(file).size;
  // byte ranges, like Vercel's static hosting, so audio can be seeked
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    const start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { "content-range": `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { "content-type": type, "cache-control": "no-cache", "accept-ranges": "bytes", "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "content-type": type, "cache-control": "no-cache", "accept-ranges": "bytes", "content-length": size });
  createReadStream(file).pipe(res);
});
const PORT = +(process.env.PORT || 8888);
server.listen(PORT, () => console.log(`Trading Desk dev server: http://localhost:${PORT}  (licence ${process.env.REQUIRE_LICENSE === "true" ? "required" : "off"}, AI ${process.env.ANTHROPIC_API_KEY ? "on" : "off"})`));
