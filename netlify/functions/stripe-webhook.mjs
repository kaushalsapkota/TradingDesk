// POST /api/stripe-webhook — Stripe tells us when a subscription starts, renews, fails or ends.
// Add this URL in Stripe Dashboard > Developers > Webhooks with the events:
//   checkout.session.completed, customer.subscription.created, customer.subscription.updated,
//   customer.subscription.deleted, invoice.payment_failed
// and put its signing secret in STRIPE_WEBHOOK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, json, err } from "../lib/common.mjs";
import { updateUser, subFromStripe, stripe } from "../lib/users.mjs";
import { alertOwner } from "../lib/alert.mjs";

export function verifyStripeSignature(raw, header, secret, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v]));
  const t = parseInt(parts.t, 10);
  if (!t || Math.abs(nowSec - t) > toleranceSec) return false;
  const want = createHmac("sha256", secret).update(t + "." + raw).digest();
  return header.split(",").filter((p) => p.trim().startsWith("v1=")).some((p) => {
    const got = Buffer.from(p.trim().slice(3), "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

async function keyForCustomer(customer, hinted) {
  if (hinted && /^users\/[a-f0-9]{40}$/.test(hinted)) return hinted;
  if (!customer) return null;
  const c = await stripe("GET", "customers/" + customer);
  const k = c && c.metadata && c.metadata.tdl_key;
  return k && /^users\/[a-f0-9]{40}$/.test(k) ? k : null;
}

export default async (req) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret) return err(500, "misconfigured", "STRIPE_WEBHOOK_SECRET is missing");
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature"), secret)) return err(400, "bad_signature", "Signature check failed");
  let ev;
  try { ev = JSON.parse(raw); } catch { return err(400, "bad_request", "Bad JSON"); }
  const o = ev.data && ev.data.object;
  // Each event is a nudge: the subscription is read back from Stripe, so an older event arriving late
  // can't overwrite newer state. A known account whose record is missing is an error (Stripe retries);
  // events for customers this site doesn't know are acknowledged and skipped.
  const apply = async (key, subId, extra = {}) => {
    let found = false;
    await updateUser(key, async (cur) => {
      if (!cur) return null;
      found = true;
      const s = await stripe("GET", "subscriptions/" + subId);
      if (!s || !s.id) throw new Error("subscription " + subId + " not readable");
      const fresh = subFromStripe(s);
      // a different subscription that is still live wins over one that has ended
      if (cur.sub && cur.sub.id && cur.sub.id !== fresh.id && ["active", "trialing"].includes(cur.sub.status) && !["active", "trialing"].includes(fresh.status)) return null;
      return { ...cur, ...extra, sub: fresh, hadSub: true };
    });
    if (!found) throw new Error("account record missing for " + key);
  };
  try {
    if (ev.type === "checkout.session.completed" && o && o.mode === "subscription") {
      const key = await keyForCustomer(o.customer, o.client_reference_id);
      if (key && o.subscription) await apply(key, o.subscription, { stripeCustomer: o.customer });
      else console.warn("stripe webhook: checkout for an unknown account skipped", o.id);
    } else if (ev.type && ev.type.startsWith("customer.subscription.") && o && o.id) {
      const key = await keyForCustomer(o.customer, o.metadata && o.metadata.tdl_key);
      if (key) await apply(key, o.id, { stripeCustomer: o.customer });
    } else if (ev.type === "invoice.payment_failed" && o && o.subscription) {
      const key = await keyForCustomer(o.customer);
      if (key) await apply(key, o.subscription);
      await alertOwner({ level: "warning", title: "A member's payment failed", detail: `Invoice ${o.number || o.id}, US$${((o.amount_due || 0) / 100).toFixed(2)}. Stripe will retry; they keep access for the grace period.`, key: "payfail|" + o.id });
    }
  } catch (e) {
    console.error("stripe webhook", ev.type, e.message);
    await alertOwner({ level: "critical", title: "Stripe webhook failed", detail: `${ev.type}: ${e.message}. Paid members may not be unlocked until Stripe retries.`, key: "hook|" + ev.type });
    return err(500, "retry", "Temporary error; Stripe will retry");
  }
  return json({ received: true });
};
export const config = { path: "/api/stripe-webhook" };
