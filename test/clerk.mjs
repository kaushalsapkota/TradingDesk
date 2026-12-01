// Clerk sign-in checks (no network: Clerk's JWKS and Backend API are simulated). Run: node test/clerk.mjs
import assert from "node:assert/strict";
import { generateKeyPairSync, createSign } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const FAPI = "test-app.clerk.accounts.dev";
process.env.TDL_STORE_DIR = mkdtempSync(path.join(tmpdir(), "tdl-clerk-"));
process.env.SESSION_SECRET = "y".repeat(40);
process.env.LICENSE_PROVIDER = "stripe";
process.env.REQUIRE_LICENSE = "true";
process.env.SITE_URL = "https://desk.example.com";
process.env.CLERK_PUBLISHABLE_KEY = "pk_test_" + Buffer.from(FAPI + "$").toString("base64");
process.env.CLERK_SECRET_KEY = "sk_test_simulated";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "ins_test", alg: "RS256", use: "sig" };
const other = generateKeyPairSync("rsa", { modulusLength: 2048 });

const users = {
  user_ok: { id: "user_ok", first_name: "Kaushal", last_name: "S", primary_email_address_id: "e1", email_addresses: [{ id: "e1", email_address: "Member@Example.com", verification: { status: "verified" } }] },
  user_unverified: { id: "user_unverified", primary_email_address_id: "e2", email_addresses: [{ id: "e2", email_address: "new@example.com", verification: { status: "unverified" } }] },
};
const calls = [];
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  calls.push(u);
  if (u === `https://${FAPI}/.well-known/jwks.json`) return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
  const m = /^https:\/\/api\.clerk\.com\/v1\/users\/(.+)$/.exec(u);
  if (m) {
    assert.equal(opts.headers.authorization, "Bearer sk_test_simulated");
    const x = users[decodeURIComponent(m[1])];
    return new Response(JSON.stringify(x || { errors: [] }), { status: x ? 200 : 404 });
  }
  throw new Error("unexpected fetch " + u);
};

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function token(claims = {}, { key = privateKey, kid = "ins_test" } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = { iss: `https://${FAPI}`, sub: "user_ok", sid: "sess_1", azp: "https://desk.example.com", iat: now, nbf: now - 5, exp: now + 60, ...claims };
  const head = b64({ alg: "RS256", kid, typ: "JWT" }), pay = b64(body);
  const sig = createSign("RSA-SHA256").update(head + "." + pay).sign(key).toString("base64url");
  return head + "." + pay + "." + sig;
}

const account = (await import("../netlify/functions/account.mjs")).default;
const { publicConfig } = await import("../netlify/functions/config.mjs");
const { frontendApi } = await import("../netlify/lib/clerk.mjs");
const { verifyToken } = await import("../netlify/lib/common.mjs");
let n = 0;
const ok = (name) => { n++; console.log("ok", n, name); };
const post = (body, tok) => account(new Request("https://desk.example.com/api/account", { method: "POST", headers: { "content-type": "application/json", ...(tok ? { authorization: "Bearer " + tok } : {}) }, body: JSON.stringify(body) }), {});

assert.equal(frontendApi(), FAPI); ok("publishable key -> Clerk frontend API host");
const cfg = publicConfig();
assert.deepEqual(cfg.clerk, { publishableKey: process.env.CLERK_PUBLISHABLE_KEY, frontendApi: FAPI });
assert.ok(!JSON.stringify(cfg).includes("sk_test")); ok("config sends the publishable key, never the secret key");

let r = await post({ action: "clerk" }, token());
assert.equal(r.status, 200);
let j = await r.json();
assert.equal(j.user.email, "member@example.com");
assert.equal(j.user.name, "Kaushal S");
assert.equal(verifyToken(j.acct, "acct").e, "member@example.com");
assert.equal(j.lic, undefined); ok("valid Clerk token -> site account (not paid yet, so no licence token)");

r = await post({ action: "clerk" }, token());
assert.equal(((await r.json()).user).email, "member@example.com"); ok("signing in again reuses the same account");

r = await post({ action: "me" }, j.acct); assert.equal(r.status, 200); ok("site account token still works for 'me'");

const t = token();
r = await post({ action: "clerk" }, t.slice(0, -4) + (t.slice(-4) === "AAAA" ? "BBBB" : "AAAA")); assert.equal(r.status, 401); ok("tampered signature rejected");
r = await post({ action: "clerk" }, token({}, { key: other.privateKey })); assert.equal(r.status, 401); ok("token signed by another key rejected");
r = await post({ action: "clerk" }, token({ exp: Math.floor(Date.now() / 1000) - 120 })); assert.equal(r.status, 401); ok("expired token rejected");
r = await post({ action: "clerk" }, token({ iss: "https://other-app.clerk.accounts.dev" })); assert.equal(r.status, 401); ok("token from another Clerk app rejected");
r = await post({ action: "clerk" }, token({ azp: "https://evil.example.net" })); assert.equal(r.status, 401); ok("token requested by another website rejected");
r = await post({ action: "clerk" }, token({}, { kid: "unknown" })); assert.equal(r.status, 401); ok("unknown signing key rejected");
r = await post({ action: "clerk" }); assert.equal(r.status, 401); ok("no token rejected");
r = await post({ action: "clerk" }, token({ sub: "user_unverified" })); assert.equal(r.status, 403); ok("unverified email can't open an account");
r = await post({ action: "clerk" }, token({ sub: "user_gone" })); assert.equal(r.status, 401); ok("deleted Clerk user rejected");

for (const action of ["signup", "login"]) {
  r = await post({ action, email: "x@example.com", password: "a-long-password" });
  assert.equal(r.status, 410);
}
ok("old email/password sign-up and sign-in are switched off");

delete process.env.CLERK_SECRET_KEY;
assert.equal(publicConfig().misconfigured, true);
r = await post({ action: "clerk" }, token()); assert.equal(r.status, 500); ok("missing CLERK_SECRET_KEY is reported, not silently allowed");

console.log(`\n${n} passed`);
