// The AI coach costs money per answer: a signed-in user without a membership is turned away. Run: node test/ai-gate.mjs
import assert from "node:assert/strict";
import { generateKeyPairSync, createSign } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const FAPI = "test-app.clerk.accounts.dev";
process.env.TDL_STORE_DIR = mkdtempSync(path.join(tmpdir(), "tdl-ai-"));
process.env.SESSION_SECRET = "z".repeat(40);
process.env.REQUIRE_LICENSE = "false";
process.env.LICENSE_PROVIDER = "none";
process.env.SITE_URL = "https://desk.example.com";
process.env.CLERK_PUBLISHABLE_KEY = "pk_test_" + Buffer.from(FAPI + "$").toString("base64");
process.env.CLERK_SECRET_KEY = "sk_test_simulated";
process.env.ANTHROPIC_API_KEY = "test-key";
delete process.env.CLERK_BILLING_PLAN;

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "ins_test", alg: "RS256", use: "sig" };
let upstreamCalls = 0;
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u === `https://${FAPI}/.well-known/jwks.json`) return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
  if (u.startsWith("https://api.anthropic.com/")) { upstreamCalls++; return new Response(JSON.stringify({ content: [{ type: "text", text: "ok" }], stop_reason: "end_turn" }), { status: 200, headers: { "content-type": "application/json" } }); }
  throw new Error("unexpected fetch " + u);
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function token(claims = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = { iss: `https://${FAPI}`, sub: "user_a", sid: "sess_1", azp: "https://desk.example.com", iat: now, nbf: now - 5, exp: now + 60, ...claims };
  const head = b64({ alg: "RS256", kid: "ins_test", typ: "JWT" }), pay = b64(body);
  return head + "." + pay + "." + createSign("RSA-SHA256").update(head + "." + pay).sign(privateKey).toString("base64url");
}
const ai = (await import("../netlify/functions/ai.mjs")).default;
const ask = (tok) => ai(new Request("https://desk.example.com/api/ai", { method: "POST", headers: { "content-type": "application/json", origin: "https://desk.example.com", ...(tok ? { "x-clerk-token": tok } : {}) }, body: JSON.stringify({ messages: [{ role: "user", content: "What is a pullback?" }] }) }), {});
let n = 0; const ok = (m) => console.log("ok", ++n, m);

assert.equal((await ask(null)).status, 401); ok("signed out: 401");
assert.equal((await ask(token())).status, 403); ok("no plan configured: members-only by default (403)");
process.env.CLERK_BILLING_PLAN = "member";
assert.equal((await ask(token())).status, 403); ok("signed in without the plan: 403");
assert.equal((await ask(token({ pla: "u:free" }))).status, 403); ok("another plan: 403");
assert.equal(upstreamCalls, 0); ok("no paid AI call was made for any of them");
const r = await ask(token({ pla: "u:member" }));
assert.equal(r.status, 200, "member got " + r.status); assert.equal(upstreamCalls, 1); ok("member gets an answer, with exactly one AI call");
console.log(n + " passed");
