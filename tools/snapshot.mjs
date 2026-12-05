// Market data for the static copy of the site (GitHub Pages), where there is no /api server.
//
// It runs the real data service (dev-server.mjs, the same code Vercel runs), opens every page of the
// Desk in a headless browser, and saves each answer the Desk asked for (/api/fetch, /api/rss) into
// public/data/<key>.json, plus public/data/index.json with the time it was taken. On GitHub Pages,
// runtime-shim.js answers the same requests from these files and the Desk shows how old they are.
//
// Usage (needs Playwright with Chromium): node tools/snapshot.mjs
// In GitHub Actions: .github/workflows/pages.yml runs it every 30 minutes and on every push.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "data");
const PORT = +(process.env.SNAPSHOT_PORT || 9411);
const BASE = `http://127.0.0.1:${PORT}/`;

// the same key runtime-shim.js computes in the browser
export const snapKey = (kind, target) => createHash("sha256").update(kind + " " + target).digest("hex").slice(0, 24);
export const keyFor = (pathname, search, body) => {
  if (pathname === "/api/fetch") return snapKey("fetch", new URLSearchParams(search).get("url") || "");
  if (pathname === "/api/rss") { let urls = []; try { urls = JSON.parse(body || "{}").urls || []; } catch {} return snapKey("rss", urls.join("\n")); }
  return null;
};

async function main() {
  // Playwright from the project, or a global install (NODE_PATH)
  let pw; try { pw = await import("playwright"); } catch { pw = createRequire(import.meta.url)("playwright"); }
  const { chromium } = pw;
  const server = spawn(process.execPath, [path.join(ROOT, "dev-server.mjs")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), REQUIRE_LICENSE: "false", LICENSE_PROVIDER: "none", CLERK_PUBLISHABLE_KEY: "", CLERK_SECRET_KEY: "", FETCH_CACHE_SECONDS: "60" },
    stdio: ["ignore", "inherit", "inherit"],
  });
  const stop = () => { try { server.kill(); } catch {} };
  process.on("exit", stop);
  for (let i = 0; i < 50; i++) { try { const r = await fetch(BASE + "api/config"); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }

  const saved = new Map(); // key -> {kind, target, body}
  let failed = 0; const errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("response", async (res) => {
    try {
      const u = new URL(res.url());
      if (u.pathname !== "/api/fetch" && u.pathname !== "/api/rss") return;
      const req = res.request(), key = keyFor(u.pathname, u.search, req.postData());
      if (!key) return;
      if (res.status() !== 200) { failed++; if (errors.length < 30) { let t = ""; try { t = (await res.text()).slice(0, 200); } catch {} errors.push({ status: res.status(), url: (u.pathname === "/api/fetch" ? new URLSearchParams(u.search).get("url") : "rss").slice(0, 140), body: t }); } return; }
      const body = await res.text();
      const target = u.pathname === "/api/fetch" ? new URLSearchParams(u.search).get("url") : "rss";
      saved.set(key, { kind: u.pathname.slice(5), target, body });
    } catch {}
  });
  const visit = async (hash, wait) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(wait); };
  await page.goto(BASE + "#home", { waitUntil: "load" });
  await page.waitForTimeout(5000);
  const hashes = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")))]
    .filter((h) => h.length > 1 && !/^#(w-|p-|ld-|top$)/.test(h)).slice(0, 90));
  for (const h of hashes) await visit(h, 2500);
  // every tab of Market Intelligence
  await visit("#intel", 3000);
  const tabCount = await page.evaluate(() => document.querySelectorAll('[role="tab"]').length);
  for (let i = 0; i < tabCount; i++) {
    await page.evaluate((i) => { const b = document.querySelectorAll('[role="tab"]')[i]; if (b) b.click(); }, i);
    await page.waitForTimeout(3500);
  }
  // Real chart examples: the daily and the 1-hour charts of the four markets the rules scan
  await visit("#real", 15000);
  await page.evaluate(() => { const b = document.querySelector('#rxTFs [data-rtf="1h"]'); if (b) b.click(); });
  await page.waitForTimeout(15000);
  await visit("#home", 3000);
  await browser.close();
  stop();

  const MIN = +(process.env.SNAPSHOT_MIN || 5);
  if (saved.size < MIN) { console.error(`snapshot: only ${saved.size} answers saved (minimum ${MIN}); keeping the previous snapshot`); process.exit(1); }
  if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const index = { at: new Date().toISOString(), count: saved.size, failed, items: {}, errors };
  for (const [key, v] of saved) {
    writeFileSync(path.join(OUT, key + ".json"), v.body);
    index.items[key] = v.kind === "fetch" ? v.target.slice(0, 160) : "rss";
  }
  writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index, null, 1) + "\n");
  console.log(`snapshot: ${saved.size} answers saved, ${failed} failed, at ${index.at}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch((e) => { console.error(e); process.exit(1); });
