// Shared helpers for the Trading Desk serverless functions.
// Web-standard Request/Response only, so the same handlers run on Netlify
// Functions (v2) and in the local dev-server.mjs.
import { createHmac, timingSafeEqual, scryptSync, randomBytes } from "node:crypto";

export const env = (k, d = "") => {
  const v = process.env[k];
  return v === undefined || v === "" ? d : v;
};
export const envBool = (k, d = false) => {
  const v = env(k, "");
  if (!v) return d;
  return /^(1|true|yes|on)$/i.test(v);
};
export const envInt = (k, d) => {
  const n = parseInt(env(k, ""), 10);
  return Number.isFinite(n) ? n : d;
};

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
export const err = (status, code, message, extra = {}) => json({ error: { code, message, ...extra } }, status, extra.headers || {});

export function clientIp(req, context) {
  if (context && context.ip) return context.ip;
  const h = (n) => (req.headers.get(n) || "").split(",")[0].trim();
  // Vercel sets x-real-ip / x-vercel-forwarded-for itself and overwrites x-forwarded-for, but passes
  // other client headers through, so the Netlify header is ignored there (a visitor could forge it).
  if (process.env.VERCEL) return h("x-real-ip") || h("x-vercel-forwarded-for") || h("x-forwarded-for") || "unknown";
  return h("x-nf-client-connection-ip") || h("x-forwarded-for") || "unknown";
}

// ---------- best-effort in-memory rate limiter (per function instance) ----------
// Netlify may run several instances, so this is a speed bump, not a hard quota.
const buckets = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now - b.start > windowMs) {
    b = { start: now, n: 0 };
    buckets.set(key, b);
  }
  b.n++;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now - v.start > windowMs) buckets.delete(k);
  }
  if (b.n > max) return { ok: false, retryAfterMs: windowMs - (now - b.start) };
  return { ok: true };
}
export function limited(r) {
  const s = Math.max(1, Math.ceil(r.retryAfterMs / 1000));
  return err(429, "rate_limited", "Too many requests. Try again shortly.", {
    retryAfterMs: r.retryAfterMs,
    headers: { "retry-after": String(s) },
  });
}

// ---------- signed tokens (HMAC-SHA256 with SESSION_SECRET) ----------
const b64u = (buf) => Buffer.from(buf).toString("base64url");
export function secret() {
  const s = env("SESSION_SECRET");
  if (!s || s.length < 32) return null;
  return s;
}
export function signToken(payload) {
  const s = secret();
  if (!s) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  const body = b64u(JSON.stringify(payload));
  const mac = b64u(createHmac("sha256", s).update("v1." + body).digest());
  return "v1." + body + "." + mac;
}
export function verifyToken(tok, kind) {
  const s = secret();
  if (!s || typeof tok !== "string") return null;
  const p = tok.split(".");
  if (p.length !== 3 || p[0] !== "v1") return null;
  const want = createHmac("sha256", s).update("v1." + p[1]).digest();
  let got;
  try { got = Buffer.from(p[2], "base64url"); } catch { return null; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let data;
  try { data = JSON.parse(Buffer.from(p[1], "base64url").toString("utf8")); } catch { return null; }
  if (!data || (kind && data.k !== kind)) return null;
  if (typeof data.exp !== "number" || data.exp * 1000 < Date.now()) return null;
  return data;
}
export function bearer(req) {
  const h = req.headers.get("authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

// ---------- licence gate for the data / AI / sync endpoints ----------
export const licenseRequired = () => envBool("REQUIRE_LICENSE", false);
/** Returns null when access is fine, or a 401 Response. */
export function requireAccess(req) {
  if (!licenseRequired()) return null;
  const t = verifyToken(bearer(req), "lic");
  if (!t) return err(401, "not_granted", "A valid licence is needed for this feature.");
  return null;
}
export function accessSubject(req, context) {
  const t = licenseRequired() ? verifyToken(bearer(req), "lic") : null;
  return t ? "lic:" + t.sub : "ip:" + clientIp(req, context);
}

// ---------- passphrase hashing for sync spaces ----------
// scrypt with a server-side pepper: the stored key never contains the passphrase,
// and guessing needs both the pepper and real CPU per attempt.
export function syncAccountId(passphrase) {
  const pepper = env("SYNC_PEPPER") || secret();
  if (!pepper) throw new Error("SESSION_SECRET is missing");
  const norm = String(passphrase).normalize("NFKC").trim();
  const h = scryptSync(norm, "tdl-sync|" + pepper, 32, { N: 16384, r: 8, p: 1 });
  return "s" + h.toString("hex").slice(0, 40);
}

// a signed-in member's own sync space: derived from their account id with the server secret,
// so the id in storage never shows the account id and can't be guessed from it
export function memberSyncId(sub) {
  const pepper = env("SYNC_PEPPER") || secret();
  if (!pepper) throw new Error("SESSION_SECRET is missing");
  return "m" + createHmac("sha256", pepper).update("tdl-member|" + String(sub)).digest("hex").slice(0, 40);
}

export const randomId = (n = 12) => randomBytes(n).toString("base64url");

export async function readJson(req, maxBytes) {
  const len = +(req.headers.get("content-length") || 0);
  if (len && len > maxBytes) throw Object.assign(new Error("too large"), { status: 413 });
  const text = await req.text();
  if (text.length > maxBytes) throw Object.assign(new Error("too large"), { status: 413 });
  let v;
  try { v = JSON.parse(text || "{}"); } catch { throw Object.assign(new Error("bad json"), { status: 400 }); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw Object.assign(new Error("body must be a JSON object"), { status: 400 });
  return v;
}

// The deadline covers reading the body too, not just the headers: a server that sends headers and then
// stalls is cut off at the same time limit. The timer doesn't keep the process alive.
export function fetchWithTimeout(url, opts = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  if (t && t.unref) t.unref();
  return fetch(url, { ...opts, signal: ctl.signal }).catch((e) => { clearTimeout(t); throw e; });
}

export async function readCapped(res, maxBytes) {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > maxBytes) { try { reader.cancel(); } catch {} throw Object.assign(new Error("upstream too large"), { status: 502 }); }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

export const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
