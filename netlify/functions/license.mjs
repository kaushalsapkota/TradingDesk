// POST /api/license {key} — check a licence key with Lemon Squeezy or Gumroad and
// return a signed session token the browser keeps in localStorage.
// LICENSE_PROVIDER = lemonsqueezy | gumroad | dev   (dev = keys listed in LICENSE_DEV_KEYS, for testing only)
import { env, envInt, json, err, rateLimit, limited, clientIp, readJson, signToken, secret, fetchWithTimeout } from "../lib/common.mjs";
import { sharedLimit } from "../lib/store.mjs";
import { createHash } from "node:crypto";

async function lemonSqueezy(key) {
  const res = await fetchWithTimeout("https://api.lemonsqueezy.com/v1/licenses/validate", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ license_key: key }),
  });
  if (res.status >= 500 || res.status === 429) { try { await res.body?.cancel(); } catch {} throw new Error("licence service " + res.status); }
  const d = await res.json().catch((e) => { if (e && e.name === "AbortError") throw e; return {}; });
  if (!d || !d.valid) return { ok: false, reason: (d && d.error) || "This licence key isn't valid." };
  const meta = d.meta || {};
  const want = env("LICENSE_PRODUCT_ID");
  if (!want) return { ok: false, reason: "The shop isn't set up yet (missing product id)." };
  if (String(meta.product_id) !== String(want)) return { ok: false, reason: "This key is for a different product." };
  const store = env("LEMONSQUEEZY_STORE_ID");
  if (store && String(meta.store_id) !== String(store)) return { ok: false, reason: "This key is for a different store." };
  const st = d.license_key && d.license_key.status;
  if (st && !["active", "inactive"].includes(st)) return { ok: false, reason: "This licence is " + st + "." };
  return { ok: true, email: meta.customer_email || null };
}

async function gumroad(key) {
  const product = env("LICENSE_PRODUCT_ID");
  if (!product) return { ok: false, reason: "The shop isn't set up yet (missing product id)." };
  const res = await fetchWithTimeout("https://api.gumroad.com/v2/licenses/verify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ product_id: product, license_key: key, increment_uses_count: "false" }),
  });
  if (res.status >= 500 || res.status === 429) { try { await res.body?.cancel(); } catch {} throw new Error("licence service " + res.status); }
  const d = await res.json().catch((e) => { if (e && e.name === "AbortError") throw e; return {}; });
  if (!d || !d.success) return { ok: false, reason: (d && d.message) || "This licence key isn't valid." };
  const p = d.purchase || {};
  if (p.refunded || p.chargebacked || p.disputed) return { ok: false, reason: "This purchase was refunded or disputed." };
  if (p.subscription_ended_at || p.subscription_cancelled_at || p.subscription_failed_at) return { ok: false, reason: "This subscription isn't active." };
  return { ok: true, email: p.email || null };
}

export default async (req, context) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  if (!secret()) return err(500, "misconfigured", "The site owner still needs to set SESSION_SECRET.");
  const rl = rateLimit("lic|" + clientIp(req, context), 12, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  const rs = await sharedLimit("lic|" + clientIp(req, context), 12, 10 * 60_000);
  if (!rs.ok) return limited(rs);
  let body;
  try { body = await readJson(req, 4000); } catch { return err(400, "bad_request", "Bad request"); }
  const key = String(body.key || "").trim();
  if (key.length < 6 || key.length > 200) return json({ valid: false, error: { code: "invalid", message: "Enter the licence key from your receipt email." } });

  const provider = env("LICENSE_PROVIDER", "none").toLowerCase();
  let r;
  try {
    if (provider === "lemonsqueezy") r = await lemonSqueezy(key);
    else if (provider === "gumroad") r = await gumroad(key);
    else if (provider === "dev") r = env("LICENSE_DEV_KEYS").split(",").map((s) => s.trim()).filter(Boolean).includes(key) ? { ok: true } : { ok: false, reason: "Unknown test key." };
    else return err(500, "misconfigured", "The site owner still needs to set LICENSE_PROVIDER.");
  } catch (e) {
    return err(502, "upstream_error", "Couldn't reach the licence service. Try again in a minute.");
  }
  // 200 with valid:false (not a 4xx) so a mistyped key doesn't show up as a browser console error.
  if (!r.ok) return json({ valid: false, error: { code: "invalid", message: r.reason } });
  const days = envInt("LICENSE_TOKEN_DAYS", 14);
  const exp = Math.floor(Date.now() / 1000) + days * 86400;
  const sub = createHash("sha256").update(provider + "|" + key).digest("hex").slice(0, 24);
  return json({ valid: true, token: signToken({ k: "lic", sub, p: provider, exp }), exp });
};
export const config = { path: "/api/license" };
