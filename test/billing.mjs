// Accounts + Stripe subscription: unit/integration test against the real handlers with Stripe mocked.
// usage: node test/billing.mjs
import { createHmac } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.TDL_STORE_DIR = mkdtempSync(path.join(tmpdir(), "tdl-bill-"));
process.env.SESSION_SECRET = "x".repeat(48);
process.env.LICENSE_PROVIDER = "stripe";
process.env.REQUIRE_LICENSE = "true";
process.env.STRIPE_SECRET_KEY = "sk_test_mock";
process.env.STRIPE_PRICE_ID = "price_monthly";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.SITE_URL = "https://desk.example.com";

// ---- fake Stripe ----
const ST = { subs: {}, calls: [] };
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(url), body = new URLSearchParams(opts.body || "");
  ST.calls.push(opts.method + " " + u.pathname);
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (u.hostname !== "api.stripe.com") return J({}, 404);
  if (opts.headers.authorization !== "Bearer sk_test_mock") return J({ error: { message: "bad key" } }, 401);
  const p = u.pathname.replace("/v1/", "");
  if (p === "customers" && opts.method === "POST") { ST.customer = { id: "cus_1", metadata: { tdl_key: body.get("metadata[tdl_key]") } }; return J(ST.customer); }
  if (p === "customers/cus_1") return J(ST.customer);
  if (p === "checkout/sessions") { ST.checkout = Object.fromEntries(body); return J({ id: "cs_1", url: "https://checkout.stripe.com/c/cs_1" }); }
  if (p === "billing_portal/sessions") return J({ url: "https://billing.stripe.com/p/1" });
  if (p === "subscriptions") return J({ data: Object.values(ST.subs) });
  if (p === "invoices") { ST.invq = u.searchParams.get("customer"); return J({ data: [
    { id: "in_2", number: "TD-0002", created: 1764547200, status: "paid", amount_paid: 1900, amount_due: 1900, currency: "usd", hosted_invoice_url: "https://invoice.stripe.com/i/2", invoice_pdf: "https://pay.stripe.com/invoice/2/pdf" },
    { id: "in_d", number: null, created: 1764547300, status: "draft", amount_paid: 0, amount_due: 1900, currency: "usd" }] }); }
  if (p.startsWith("subscriptions/")) return J(ST.subs[p.split("/")[1]]);
  return J({ error: { message: "unknown " + p } }, 404);
};

const { default: account } = await import("../netlify/functions/account.mjs");
const { default: billing } = await import("../netlify/functions/billing.mjs");
const { default: hook, verifyStripeSignature } = await import("../netlify/functions/stripe-webhook.mjs");
const { default: ai } = await import("../netlify/functions/ai.mjs");
const { publicConfig } = await import("../netlify/functions/config.mjs");

let pass = 0, fail = 0;
const ok = (n, c, d = "") => { c ? pass++ : fail++; console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : "  " + JSON.stringify(d).slice(0, 300))); };
const call = async (h, body, tok, ip = "1.1.1.1") => {
  const r = await h(new Request("https://desk.example.com/api/x", { method: "POST", headers: { "content-type": "application/json", ...(tok ? { authorization: "Bearer " + tok } : {}) }, body: JSON.stringify(body) }), { ip });
  return { s: r.status, j: await r.json().catch(() => null) };
};
const sendHook = async (ev, secret = "whsec_test", t = Math.floor(Date.now() / 1000)) => {
  const raw = JSON.stringify(ev), sig = createHmac("sha256", secret).update(t + "." + raw).digest("hex");
  const r = await hook(new Request("https://desk.example.com/api/stripe-webhook", { method: "POST", headers: { "stripe-signature": `t=${t},v1=${sig}` }, body: raw }));
  return r.status;
};

const c = publicConfig();
ok("config: accounts on, not misconfigured", c.accounts === true && c.misconfigured === false, c);

// sign up
let r = await call(account, { action: "signup", email: "Krish@Example.com", password: "short" });
ok("weak password refused", r.s === 400, r);
r = await call(account, { action: "signup", email: "Krish@Example.com", password: "candles-and-wicks-9", name: "Krishna" });
ok("signup works, returns account token, no licence yet", r.s === 200 && r.j.acct && !r.j.lic && r.j.user.email === "krish@example.com" && r.j.user.paid === false, r);
const acct = r.j.acct;
r = await call(account, { action: "signup", email: "krish@example.com", password: "another-pass-123" });
ok("duplicate email refused", r.s === 409, r);
r = await call(account, { action: "login", email: "krish@example.com", password: "wrong-password" });
ok("wrong password refused", r.s === 401, r);
r = await call(account, { action: "login", email: "KRISH@example.com ", password: "candles-and-wicks-9" });
ok("login works (email case-insensitive)", r.s === 200 && r.j.acct, r);

// unpaid user cannot use paid APIs
const aiReq = (tok) => ai(new Request("https://desk.example.com/api/ai", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) }), {});
process.env.ANTHROPIC_API_KEY = "sk-ant-test";
ok("account token alone can't use AI (needs subscription)", (await aiReq(acct)).status === 401);

// checkout
r = await call(billing, { action: "checkout" });
ok("checkout needs sign-in", r.s === 401, r);
r = await call(billing, { action: "checkout" }, acct);
ok("checkout returns Stripe URL", r.s === 200 && /checkout\.stripe\.com/.test(r.j.url), r);
ok("checkout is a monthly subscription for this user", ST.checkout.mode === "subscription" && ST.checkout["line_items[0][price]"] === "price_monthly" && /^users\//.test(ST.checkout.client_reference_id) && ST.checkout.success_url.startsWith("https://desk.example.com/"), ST.checkout);

// webhook: bad signature, then real events
ok("webhook rejects bad signature", (await sendHook({ type: "x" }, "whsec_wrong")) === 400);
ok("webhook rejects old timestamp", (await sendHook({ type: "x" }, "whsec_test", Math.floor(Date.now() / 1000) - 3600)) === 400);
const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400;
ST.subs.sub_1 = { id: "sub_1", customer: "cus_1", status: "active", current_period_end: periodEnd, cancel_at_period_end: false, created: 1, items: { data: [{ price: { id: "price_monthly", recurring: { interval: "month" } } }] }, metadata: { tdl_key: ST.checkout.client_reference_id } };
ok("checkout.session.completed accepted", (await sendHook({ type: "checkout.session.completed", data: { object: { mode: "subscription", customer: "cus_1", subscription: "sub_1", client_reference_id: ST.checkout.client_reference_id } } })) === 200);
r = await call(account, { action: "me" }, acct);
ok("after payment: paid + licence token", r.s === 200 && r.j.user.paid === true && r.j.lic && r.j.user.plan.status === "active", r.j && r.j.user);
const lic = r.j.lic;
const ar = await aiReq(lic);
ok("licence token passes the AI gate", ar.status !== 401, ar.status);

// cancellation
ST.subs.sub_1 = { ...ST.subs.sub_1, status: "canceled" };
ok("subscription.deleted accepted", (await sendHook({ type: "customer.subscription.deleted", data: { object: ST.subs.sub_1 } })) === 200);
r = await call(account, { action: "me" }, acct);
ok("after cancel: not paid, no licence", r.j.user.paid === false && !r.j.lic, r.j.user);

// portal
r = await call(billing, { action: "portal" }, acct);
ok("customer portal URL", r.s === 200 && /billing\.stripe\.com/.test(r.j.url), r);

// invoices
r = await call(billing, { action: "invoices" }, acct);
ok("invoices: member's paid invoices with view and PDF links, drafts hidden", r.s === 200 && ST.invq === "cus_1" && r.j.invoices.length === 1 && r.j.invoices[0].number === "TD-0002" && r.j.invoices[0].amount === 19 && r.j.invoices[0].currency === "USD" && /pdf/.test(r.j.invoices[0].pdf), r.j);
r = await call(billing, { action: "invoices" });
ok("invoices need sign-in", r.s === 401, r);

// launch offer: the coupon replaces promotion codes at checkout and shows on the plan screen
process.env.OFFER_COUPON = "launch50"; process.env.OFFER_LABEL = "50% off your first month"; process.env.OFFER_ENDS = "2999-12-31";
r = await call(billing, { action: "checkout" }, acct);
ok("offer coupon applied at checkout", r.s === 200 && ST.checkout["discounts[0][coupon]"] === "launch50" && !("allow_promotion_codes" in ST.checkout), ST.checkout);
ok("offer shown in config", publicConfig().offer && publicConfig().offer.label === "50% off your first month");
process.env.OFFER_ENDS = "2000-01-01";
ok("expired offer is not shown", publicConfig().offer === null);
delete process.env.OFFER_COUPON;

// signature helper edge cases
ok("signature: missing header false", verifyStripeSignature("{}", null, "s") === false);
console.log(`${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
