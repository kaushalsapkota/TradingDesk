// GET /api/config — public, non-secret settings the page needs before it loads.
import { env, envBool, envInt, json, licenseRequired, secret } from "../lib/common.mjs";
import { storeAvailable } from "../lib/store.mjs";
import { offerActive } from "./billing.mjs";
import { clerkEnabled, clerkPublishableKey, clerkSecretKey, frontendApi } from "../lib/clerk.mjs";

export function publicConfig() {
  const provider = env("LICENSE_PROVIDER", "none").toLowerCase();
  const previewLessons = envInt("FREE_PREVIEW_LESSONS", 3);
  return {
    productName: env("PRODUCT_NAME", "Trading Desk"),
    requireLicense: licenseRequired(),
    licenseProvider: provider,
    misconfigured: licenseRequired() && (!secret() || !["lemonsqueezy", "gumroad", "dev", "stripe"].includes(provider) || (provider === "stripe" && !(env("STRIPE_SECRET_KEY") && env("STRIPE_PRICE_ID") && storeAvailable())) || (clerkEnabled() && (!clerkSecretKey() || !frontendApi()))),
    accounts: provider === "stripe",
    // Clerk sign-in (public key only; the secret key stays on the server)
    clerk: clerkEnabled() ? { publishableKey: clerkPublishableKey(), frontendApi: frontendApi() } : null,
    // with Clerk keys set, visitors sign in before the Desk opens, even without a paid plan (REQUIRE_SIGN_IN=false turns that off)
    // membership through Clerk Billing (plan slug from the Clerk Dashboard); works with or without Stripe here
    clerkBilling: clerkEnabled() && env("CLERK_BILLING_PLAN") ? { plan: env("CLERK_BILLING_PLAN"), label: env("PRICE_LABEL", ""), trialDays: envInt("TRIAL_DAYS", 0) } : null,
    socialLogin: envBool("CLERK_SOCIAL_LOGIN", false),
    signInRequired: clerkEnabled() && !licenseRequired() && envBool("REQUIRE_SIGN_IN", true),
    trialDays: envInt("TRIAL_DAYS", 0),
    offer: provider === "stripe" && offerActive() ? { label: env("OFFER_LABEL", "Launch offer"), ends: env("OFFER_ENDS", "") } : null,
    buyUrl: env("BUY_URL", ""),
    priceLabel: env("PRICE_LABEL", ""),
    supportEmail: env("SUPPORT_EMAIL", ""),
    freePreview: {
      enabled: (licenseRequired() || (clerkEnabled() && !!env("CLERK_BILLING_PLAN"))) && envBool("FREE_PREVIEW", true) && previewLessons > 0,
      lessons: previewLessons,
      pages: env("FREE_PREVIEW_PAGES", "home,path,guide,watch,candles,cards,sources,settings,profile,privacy,terms,disclaimer").split(",").map((s) => s.trim()).filter(Boolean),
    },
    ai: { enabled: !!env("ANTHROPIC_API_KEY") && !envBool("AI_DISABLED", false) },
    sync: { enabled: !!secret() && !envBool("SYNC_DISABLED", false) && storeAvailable() },
  };
}

export default async () => json(publicConfig(), 200, { "cache-control": "public, max-age=60" });
export const config = { path: "/api/config" };
