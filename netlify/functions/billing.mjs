// POST /api/billing (Authorization: Bearer <acct token>)
//   {action:"checkout"} -> {url}  Stripe Checkout for the monthly plan (STRIPE_PRICE_ID)
//   {action:"portal"}   -> {url}  Stripe customer portal: change card, cancel, invoices
import { env, envInt, json, err, rateLimit, limited, readJson, verifyToken, bearer } from "../lib/common.mjs";
import { getUser, updateUser, userKey, stripe, stripeKey, isPaid } from "../lib/users.mjs";

function origin(req) {
  const site = env("SITE_URL");
  if (site) return site.replace(/\/+$/, "");
  const u = new URL(req.url);
  return u.origin;
}

export default async (req) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  if (!stripeKey() || !env("STRIPE_PRICE_ID")) return err(500, "misconfigured", "Payments aren't set up yet (STRIPE_SECRET_KEY and STRIPE_PRICE_ID).");
  const t = verifyToken(bearer(req), "acct");
  if (!t) return err(401, "not_signed_in", "Please sign in first.");
  const rl = rateLimit("bill|" + t.sub, 20, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  let body;
  try { body = await readJson(req, 2000); } catch { return err(400, "bad_request", "Bad request"); }
  const { data: u } = await getUser(t.e);
  if (!u || u.id !== t.sub) return err(401, "not_signed_in", "Please sign in again.");
  const base = origin(req);
  try {
    // one Stripe customer per account, created on first checkout
    let customer = u.stripeCustomer;
    if (!customer) {
      const c = await stripe("POST", "customers", { email: u.email, name: u.name || undefined, metadata: { tdl_user: u.id, tdl_key: userKey(u.email) } });
      customer = c.id;
      await updateUser(userKey(u.email), (cur) => (cur ? { ...cur, stripeCustomer: customer } : null));
    }
    if (body.action === "portal") {
      const p = await stripe("POST", "billing_portal/sessions", { customer, return_url: base + "/#settings" });
      return json({ url: p.url });
    }
    if (body.action === "checkout") {
      if (isPaid(u)) return err(409, "already_paid", "Your subscription is already active.");
      const trial = envInt("TRIAL_DAYS", 0);
      const s = await stripe("POST", "checkout/sessions", {
        mode: "subscription",
        customer,
        client_reference_id: userKey(u.email),
        line_items: [{ price: env("STRIPE_PRICE_ID"), quantity: 1 }],
        allow_promotion_codes: "true",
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
