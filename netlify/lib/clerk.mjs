// Clerk sign-in for the website (https://clerk.com).
//
// The browser signs people in with Clerk's own components, then sends the Clerk session token
// (a short-lived RS256 JWT) to /api/account. Here we check that token against Clerk's public
// signing keys (JWKS), then read the person's verified email from Clerk's Backend API with
// CLERK_SECRET_KEY. Everything after that (Stripe subscription, licence token, sync) is unchanged.
//
// Env: CLERK_PUBLISHABLE_KEY (public, also sent to the page), CLERK_SECRET_KEY (server only, never sent).
import { createPublicKey, createVerify } from "node:crypto";
import { env, fetchWithTimeout } from "./common.mjs";

export const clerkPublishableKey = () => env("CLERK_PUBLISHABLE_KEY") || env("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY");
export const clerkSecretKey = () => env("CLERK_SECRET_KEY");
export const clerkEnabled = () => !!clerkPublishableKey();

/** pk_test_ZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk -> "example.clerk.accounts.dev" */
export function frontendApi(pk = clerkPublishableKey()) {
  const m = /^pk_(test|live)_(.+)$/.exec(String(pk || "").trim());
  if (!m) return "";
  try {
    const host = Buffer.from(m[2], "base64").toString("utf8").replace(/\$$/, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? host : "";
  } catch { return ""; }
}

const b64json = (s) => JSON.parse(Buffer.from(s, "base64url").toString("utf8"));

let jwks = { at: 0, keys: [] };
async function signingKey(kid) {
  const fresh = Date.now() - jwks.at < 3600e3;
  let k = fresh && jwks.keys.find((x) => x.kid === kid);
  if (k) return k;
  // unknown kid: Clerk rotated keys, refetch (at most every 30 s)
  if (Date.now() - jwks.at > 30e3 || !fresh) {
    const host = frontendApi();
    if (!host) throw new Error("no_clerk");
    const r = await fetchWithTimeout(`https://${host}/.well-known/jwks.json`, { headers: { accept: "application/json" } }, 8000);
    if (!r.ok) throw new Error("jwks " + r.status);
    const j = await r.json();
    jwks = { at: Date.now(), keys: Array.isArray(j.keys) ? j.keys : [] };
  }
  return jwks.keys.find((x) => x.kid === kid) || null;
}

/**
 * Verify a Clerk session token. Returns its claims, or null when it isn't valid.
 * origins: the site origins allowed in the token's `azp` claim (the page that asked for it).
 */
export async function verifyClerkToken(token, origins = []) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let head, claims;
  try { head = b64json(parts[0]); claims = b64json(parts[1]); } catch { return null; }
  if (head.alg !== "RS256" || !head.kid) return null;
  let jwk;
  try { jwk = await signingKey(head.kid); } catch { throw Object.assign(new Error("Clerk keys unavailable"), { status: 503 }); }
  if (!jwk) return null;
  const ok = createVerify("RSA-SHA256").update(parts[0] + "." + parts[1]).verify(createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(parts[2], "base64url"));
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000), skew = 30;
  if (typeof claims.exp !== "number" || claims.exp + skew < now) return null;
  if (typeof claims.nbf === "number" && claims.nbf - skew > now) return null;
  if (claims.iss !== `https://${frontendApi()}`) return null;
  if (!claims.sub || !claims.sid) return null;
  // azp = the origin that requested the token; reject tokens minted for some other site
  if (claims.azp && origins.length && !origins.includes(claims.azp)) return null;
  return claims;
}

/** The person's primary verified email and name, from Clerk's Backend API. */
export async function clerkUser(id) {
  const key = clerkSecretKey();
  if (!key) throw Object.assign(new Error("CLERK_SECRET_KEY missing"), { status: 500 });
  const r = await fetchWithTimeout(`https://api.clerk.com/v1/users/${encodeURIComponent(id)}`, { headers: { authorization: "Bearer " + key, accept: "application/json" } }, 8000);
  if (r.status === 404) return null;
  if (!r.ok) throw Object.assign(new Error("Clerk API " + r.status), { status: 503 });
  const u = await r.json();
  const primary = (u.email_addresses || []).find((e) => e.id === u.primary_email_address_id) || (u.email_addresses || [])[0];
  if (!primary || !(primary.verification && primary.verification.status === "verified")) return { id: u.id, email: "", verified: false };
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username || "";
  return { id: u.id, email: String(primary.email_address || "").trim().toLowerCase(), verified: true, name };
}

/**
 * Origins the site is served from: SITE_URL, ALLOWED_ORIGINS (comma-separated, e.g. a preview URL)
 * and the host this function answers on. The browser's Origin header is not used: a caller controls it.
 */
export function siteOrigins(req) {
  const out = new Set();
  for (const s of [env("SITE_URL"), ...env("ALLOWED_ORIGINS").split(",")]) {
    try { if (s && s.trim()) out.add(new URL(s.trim()).origin); } catch {}
  }
  try { out.add(new URL(req.url).origin); } catch {}
  return [...out];
}
