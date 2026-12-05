// POST /api/billing (Authorization: Bearer <acct token>)
//   {action:"checkout"} -> {url}  Stripe Checkout for the monthly plan (STRIPE_PRICE_ID)
//   {action:"portal"}   -> {url}  Stripe customer portal: change card, cancel, invoices
//   {action:"invoices"} -> {invoices:[{id, number, date, status, amount, currency, url, pdf}]}  the member's Stripe invoices
// Optional launch offer: OFFER_COUPON (a Stripe coupon id, e.g. 50% off the first month) is applied at checkout,
// and OFFER_LABEL / OFFER_ENDS (YYYY-MM-DD) are shown on the plan screen.
import { env, envInt, json, err, rateLimit, limited, readJson, verifyToken, bearer } from "../lib/common.mjs";
import { getUser, updateUser, userKey, stripe, stripeKey, isPaid, refreshFromStripe, verifyAcct } from "../lib/users.mjs";

const ACTIONS = new Set(["checkout", "portal", "invoices"]);

// the launch offer runs until OFFER_ENDS (inclusive, Sydney date) when OFFER_COUPON is set
export function offerActive() {
  if (!env("OFFER_COUPON")) return false;
  const ends = env("OFFER_ENDS");
  if (!ends) return true;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" });
  return today <= ends;
}

function origin(req) {
  const site = env("SITE_URL");
  if (site) return site.replace(/\/+$/, "");
  const u = new URL(req.url);
  return u.origin;
}

export default async (req) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  if (!stripeKey() || !env("STRIPE_PRICE_ID")) return err(500, "misconfigured", "Payments aren't set up yet (STRIPE_SECRET_KEY and STRIPE_PRICE_ID).");
  const t = verifyAcct(bearer(req));
  if (!t) return err(401, "not_signed_in", "Please sign in first.");
  const rl = rateLimit("bill|" + t.sub, 20, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  let body;
  try { body = await readJson(req, 2000); } catch { return err(400, "bad_request", "Bad request"); }
  if (!ACTIONS.has(body.action)) return err(400, "bad_request", "Unknown action");
  const { data: u } = await getUser(t.e);
  if (!u || u.id !== t.sub) return err(401, "not_signed_in", "Please sign in again.");
  const base = origin(req);
  try {
    if (body.action === "invoices") {
      if (!u.stripeCustomer) return json({ invoices: [] });
      const list = await stripe("GET", "invoices", { customer: u.stripeCustomer, limit: 24 });
      const invoices = (list.data || []).filter((i) => i.status !== "draft").map((i) => ({
        id: i.id, number: i.number || "", date: i.created, status: i.status, amount: (i.status === "paid" ? i.amount_paid : i.amount_due) / 100,
        currency: String(i.currency || "usd").toUpperCase(), url: i.hosted_invoice_url || "", pdf: i.invoice_pdf || "",
      }));
      return json({ invoices });
    }
    // one Stripe customer per account, created on first checkout
    let customer = u.stripeCustomer;
    if (!customer) {
      const c = await stripe("POST", "customers", { email: u.email, name: u.name || undefined, metadata: { tdl_user: u.id, tdl_key: userKey(u.email) } });
      customer = c.id;
      await updateUser(userKey(u.email), (cur) => (cur ? { ...cur, stripeCustomer: customer } : null));
    }
    if (body.action === "portal") {
      const p = await stripe("POST", "billing_portal/sessions", { customer, return_url: base + "/#settings", ...(env("STRIPE_PORTAL_CONFIG") ? { configuration: env("STRIPE_PORTAL_CONFIG") } : {}) });
      return json({ url: p.url });
    }
    if (body.action === "checkout") {
      // ask Stripe, not only our copy: a webhook may still be on its way from a checkout a moment ago
      const fresh = (await refreshFromStripe({ ...u, stripeCustomer: customer })) || u;
      if (isPaid(fresh)) return err(409, "already_paid", "Your subscription is already active.");
      // the free trial is for a first subscription only
      const trial = fresh.sub || u.hadSub ? 0 : envInt("TRIAL_DAYS", 0);
      const s = await stripe("POST", "checkout/sessions", {
        mode: "subscription",
        customer,
        client_reference_id: userKey(u.email),
        line_items: [{ price: env("STRIPE_PRICE_ID"), quantity: 1 }],
        ...(offerActive() ? { discounts: [{ coupon: env("OFFER_COUPON") }] } : { allow_promotion_codes: "true" }),
        subscription_data: { metadata: { tdl_key: userKey(u.email) }, ...(trial > 0 ? { trial_period_days: trial } : {}) },
        success_url: base + "/?checkout=success#home",
        cancel_url: base + "/?checkout=cancelled",
      });
      return json({ url: s.url });
    }
  } catch (e) {
    console.error("billing", e.message);
    return err(e.status || 502, "upstream_error", "Couldn't reach Stripe. Try again in a minute.");
  }
  return err(400, "bad_request", "Unknown action");
};
export const config = { path: "/api/billing" };
