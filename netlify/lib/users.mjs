// Accounts for the subscription mode (LICENSE_PROVIDER=stripe).
// A user record lives at users/<sha256(email)> in the same store as sync (Upstash on Vercel, Netlify Blobs on Netlify).
// Passwords are scrypt-hashed with a per-user salt; the record never holds the password.
// The subscription part of the record is written only by the Stripe webhook (and a direct
// re-check against Stripe on sign-in), so a browser can never mark itself as paid.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { env, envInt, signToken, verifyToken, fetchWithTimeout } from "./common.mjs";
import { clerkEnabled } from "./clerk.mjs";
import { getJSON, setJSON } from "./store.mjs";

export const normEmail = (e) => String(e || "").trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(e) && e.length <= 254;
export const userKey = (email) => "users/" + createHash("sha256").update(normEmail(email)).digest("hex").slice(0, 40);

const SCRYPT = { N: 16384, r: 8, p: 1 };
export function hashPassword(pw) {
  const salt = randomBytes(16).toString("base64url");
  const h = scryptSync(String(pw).normalize("NFKC"), salt, 32, SCRYPT).toString("base64url");
  return { salt, h, v: 1 };
}
export function checkPassword(pw, rec) {
  if (!rec || !rec.salt || !rec.h) return false;
  const want = Buffer.from(rec.h, "base64url");
  const got = scryptSync(String(pw).normalize("NFKC"), rec.salt, 32, SCRYPT);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function getUser(email) { return getJSON(userKey(email)); }
/** Read-modify-write with retries on etag conflict. fn(user) returns the new user (or null to skip). */
export async function updateUser(key, fn) {
  for (let i = 0; i < 5; i++) {
    const { data, etag } = await getJSON(key);
    const next = await fn(data ? JSON.parse(JSON.stringify(data)) : null);
    if (!next) return data;
    if (await setJSON(key, next, etag)) return next;
  }
  throw new Error("busy, try again");
}

const ACTIVE = new Set(["active", "trialing"]);
/** Subscription counts as paid while active/trialing, and for a short grace period after a failed renewal. */
export function isPaid(u) {
  const s = u && u.sub;
  if (!s) return false;
  if (ACTIVE.has(s.status)) return true;
  if (s.status === "past_due" && s.periodEnd && s.periodEnd * 1000 + envInt("PAST_DUE_GRACE_DAYS", 3) * 86400e3 > Date.now()) return true;
  return false;
}

/** Check an account token. With Clerk switched on, only tokens issued after a Clerk sign-in count, so tokens
 *  from the old built-in sign-in (whose email was never verified) stop working the moment Clerk is turned on. */
export function verifyAcct(tok) {
  const t = verifyToken(tok, "acct");
  if (!t || (clerkEnabled() && t.v !== "clerk")) return null;
  return t;
}
/** Account session token (who you are) and, when paid, the licence token the data/AI/sync endpoints check. */
export function issueTokens(u, via) {
  const now = Math.floor(Date.now() / 1000);
  const days = envInt("ACCOUNT_TOKEN_DAYS", 30);
  const out = { acct: signToken({ k: "acct", sub: u.id, e: u.email, ...(via ? { v: via } : {}), exp: now + days * 86400 }), acctExp: now + days * 86400 };
  if (isPaid(u)) {
    // short-lived so cancellations take effect quickly; the browser renews it with the account token
    const exp = Math.min(now + envInt("LICENSE_TOKEN_DAYS", 3) * 86400, (u.sub.periodEnd || now) + 3 * 86400);
    out.lic = signToken({ k: "lic", sub: u.id, p: "stripe", exp: Math.max(exp, now + 3600) });
    out.licExp = Math.max(exp, now + 3600);
  }
  return out;
}
export function publicUser(u) {
  const s = u.sub || null;
  return {
    email: u.email, name: u.name || "", created: u.created,
    plan: s ? { status: s.status, periodEnd: s.periodEnd || null, cancelAtPeriodEnd: !!s.cancelAtPeriodEnd, interval: s.interval || "month" } : null,
    paid: isPaid(u),
  };
}

/* ---------- Stripe REST (no SDK: form-encoded fetch) ---------- */
export const stripeKey = () => env("STRIPE_SECRET_KEY");
function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object" && !Array.isArray(v)) form(v, key, out);
    else if (Array.isArray(v)) v.forEach((x, i) => (typeof x === "object" ? form(x, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(x))));
    else out.append(key, String(v));
  }
  return out;
}
export async function stripe(method, path, params) {
  const key = stripeKey();
  if (!key) throw Object.assign(new Error("Stripe isn't set up (STRIPE_SECRET_KEY)."), { status: 500 });
  const url = "https://api.stripe.com/v1/" + path + (method === "GET" && params ? "?" + form(params).toString() : "");
  const r = await fetchWithTimeout(url, {
    method,
    headers: { authorization: "Bearer " + key, "content-type": "application/x-www-form-urlencoded", "stripe-version": "2024-06-20" },
    body: method === "GET" ? undefined : form(params || {}).toString(),
  }, 10000);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || "Stripe error " + r.status), { status: 502, stripe: j.error });
  return j;
}
/** The subscription fields we keep, from a Stripe subscription object. */
export function subFromStripe(s) {
  const item = s.items && s.items.data && s.items.data[0];
  return {
    id: s.id, status: s.status, customer: typeof s.customer === "string" ? s.customer : s.customer && s.customer.id,
    periodEnd: s.current_period_end || (item && item.current_period_end) || null,
    cancelAtPeriodEnd: !!s.cancel_at_period_end,
    price: item && item.price && item.price.id, interval: item && item.price && item.price.recurring && item.price.recurring.interval,
    updated: Math.floor(Date.now() / 1000),
  };
}
/** Re-check the newest subscription of a customer directly with Stripe (used on sign-in and after checkout). */
export async function refreshFromStripe(u) {
  if (!stripeKey() || !u || !u.stripeCustomer) return u;
  const asked = Math.floor(Date.now() / 1000);
  const list = await stripe("GET", "subscriptions", { customer: u.stripeCustomer, status: "all", limit: 5 });
  const subs = (list.data || []).sort((a, b) => (b.created || 0) - (a.created || 0));
  const best = subs.find((s) => ACTIVE.has(s.status)) || subs[0];
  if (!best) return u;
  // Keep the stored status when it is newer than our read: another refresh that read Stripe after us
  // (compare read times), or a webhook that stored its status after we asked (compare its stored time).
  const newer = (s) => s && (s.read != null ? s.read > asked : (s.updated || 0) >= asked);
  return updateUser(userKey(u.email), (cur) => (!cur || newer(cur.sub) ? null : { ...cur, sub: { ...subFromStripe(best), read: asked } }));
}
