// Key-value JSON store with conditional writes (etag). Backends, in order:
//   TDL_STORE_DIR set            -> JSON files on disk (dev-server.mjs, tests)
//   UPSTASH_REDIS_REST_URL/TOKEN -> Upstash Redis over its REST API (Vercel, or anywhere)
//   running on Vercel otherwise  -> none (sync answers 501, the app stays local-only)
//   otherwise                    -> Netlify Blobs (store "trading-desk")
import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fetchWithTimeout } from "./common.mjs";

const sha1 = (s) => createHash("sha1").update(s).digest("hex");
const upstash = () => (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? { url: process.env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, ""), token: process.env.UPSTASH_REDIS_REST_TOKEN } : null);
export function backend() {
  if (process.env.TDL_STORE_DIR) return "file";
  if (upstash()) return "upstash";
  if (process.env.VERCEL) return "none";
  return "blobs";
}
export const storeAvailable = () => backend() !== "none";

let blobStore = null;
async function blobs() {
  if (blobStore) return blobStore;
  const { getStore } = await import("@netlify/blobs");
  blobStore = getStore({ name: "trading-desk", consistency: "strong" });
  return blobStore;
}
async function redis(cmd) {
  const u = upstash();
  const r = await fetchWithTimeout(u.url, { method: "POST", headers: { authorization: "Bearer " + u.token, "content-type": "application/json" }, body: JSON.stringify(cmd) }, 8000);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error("upstash: " + (j.error || r.status));
  return j.result;
}
// Set only if the current value's sha1 matches ARGV[2] ("" = must not exist).
const CAS = "local c=redis.call('GET',KEYS[1]) if (c==false and ARGV[2]=='') or (c~=false and redis.sha1hex(c)==ARGV[2]) then redis.call('SET',KEYS[1],ARGV[1]) return 1 end return 0";

function fileFor(dir, key) {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) + "-" + sha1(key).slice(0, 10);
  return path.join(dir, safe + ".json");
}

/** Returns { data, etag } (data null when missing). */
export async function getJSON(key) {
  const b = backend();
  if (b === "none") throw new Error("no store configured");
  if (b === "file") {
    try { const raw = await fs.readFile(fileFor(process.env.TDL_STORE_DIR, key), "utf8"); return { data: JSON.parse(raw), etag: sha1(raw) }; }
    catch { return { data: null, etag: null }; }
  }
  if (b === "upstash") {
    const raw = await redis(["GET", "tdl:" + key]);
    return raw == null ? { data: null, etag: null } : { data: JSON.parse(raw), etag: sha1(raw) };
  }
  const s = await blobs();
  const r = await s.getWithMetadata(key, { type: "json" });
  return r ? { data: r.data, etag: r.etag || null } : { data: null, etag: null };
}

const fileLocks = new Map();
/** Write; when etag is given (null = must not exist) it is a conditional write. Returns false on conflict. */
export async function setJSON(key, data, etag) {
  const b = backend();
  if (b === "none") throw new Error("no store configured");
  const raw = JSON.stringify(data);
  if (b === "file") {
    const dir = process.env.TDL_STORE_DIR;
    await fs.mkdir(dir, { recursive: true });
    const f = fileFor(dir, key);
    // one write per file at a time, so two requests with the same etag can't both succeed
    const prev = fileLocks.get(f) || Promise.resolve();
    const run = prev.catch(() => {}).then(async () => {
      if (etag !== undefined) {
        let cur = null;
        try { cur = sha1(await fs.readFile(f, "utf8")); } catch {}
        if ((etag || null) !== cur) return false;
      }
      await fs.writeFile(f, raw);
      return true;
    });
    fileLocks.set(f, run);
    try { return await run; } finally { if (fileLocks.get(f) === run) fileLocks.delete(f); }
  }
  if (b === "upstash") {
    if (etag === undefined) { await redis(["SET", "tdl:" + key, raw]); return true; }
    return (await redis(["EVAL", CAS, "1", "tdl:" + key, raw, etag || ""])) === 1;
  }
  const s = await blobs();
  const opts = etag === undefined ? {} : etag ? { onlyIfMatch: etag } : { onlyIfNew: true };
  const r = await s.setJSON(key, data, opts);
  return !r || r.modified !== false;
}

// ---------- rate limits shared by every server instance ----------
// The in-memory limiter in common.mjs only sees one instance; sign-in and passphrase guessing
// are counted here too, in the store, so spreading requests over instances doesn't help.
// Fixed window. Fails open (the in-memory limiter still applies) if the store is unreachable.
const INCR = "local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end return {n,redis.call('PTTL',KEYS[1])}";
export async function sharedLimit(key, max, windowMs) {
  const b = backend();
  if (b === "none") return { ok: true };
  try {
    const k = "rl/" + sha1(key);
    if (b === "upstash") {
      const [n, ttl] = await redis(["EVAL", INCR, "1", "tdl:" + k, String(windowMs)]);
      return n > max ? { ok: false, retryAfterMs: Math.max(1000, ttl) } : { ok: true };
    }
    for (let i = 0; i < 4; i++) {
      const now = Date.now();
      const { data, etag } = await getJSON(k);
      const cur = data && now - data.s < windowMs ? data : { s: now, n: 0 };
      const next = { s: cur.s, n: cur.n + 1 };
      if (await setJSON(k, next, etag)) return next.n > max ? { ok: false, retryAfterMs: Math.max(1000, windowMs - (now - next.s)) } : { ok: true };
    }
    // four writes lost to other requests at the same moment: that is a burst, so hold this one back
    return { ok: false, retryAfterMs: 2000 };
  } catch { return { ok: true }; }
}
