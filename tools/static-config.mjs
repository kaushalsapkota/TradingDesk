// Writes public/config.json for a static copy of the site (GitHub Pages), where there is no /api.
// Only public values: the Clerk publishable key is meant to be shown to browsers.
// Usage: CLERK_PUBLISHABLE_KEY=pk_... node tools/static-config.mjs
import { writeFileSync, readFileSync, existsSync } from "node:fs";
// the key comes from the CLERK_PUBLISHABLE_KEY repository variable, or from site.json in the repo
// (the publishable key is public by design, so it may be committed; the secret key never is)
const site = existsSync(new URL("../site.json", import.meta.url)) ? JSON.parse(readFileSync(new URL("../site.json", import.meta.url), "utf8")) : {};
const pk = (process.env.CLERK_PUBLISHABLE_KEY || site.clerkPublishableKey || "").trim();
let fapi = "";
if (/^pk_(test|live)_/.test(pk)) { try { fapi = Buffer.from(pk.replace(/^pk_(test|live)_/, ""), "base64").toString("utf8").replace(/\$$/, ""); } catch {} }
const cfg = {
  productName: process.env.PRODUCT_NAME || "Trading Desk",
  requireLicense: false,
  licenseProvider: "none",
  accounts: false,
  clerk: fapi ? { publishableKey: pk, frontendApi: fapi } : null,
  signInRequired: !!fapi,
  socialLogin: !!site.socialLogin, // Google/Apple buttons only once they use the site's own name and logo
  trialDays: (site.billing && +site.billing.trialDays) || 0, offer: null, buyUrl: "", priceLabel: process.env.PRICE_LABEL || (site.billing && site.billing.label) || "", supportEmail: process.env.SUPPORT_EMAIL || "",
  // membership through Clerk Billing (plans live in the Clerk Dashboard); site.json "billing"
  clerkBilling: fapi && site.billing && site.billing.plan ? { plan: String(site.billing.plan), label: site.billing.label || "", trialDays: +site.billing.trialDays || 0 } : null,
  freePreview: fapi && site.billing && site.billing.plan
    ? { enabled: true, lessons: +(site.billing.previewLessons || 3), pages: site.billing.previewPages || ["home", "path", "guide", "watch", "candles", "cards", "sources", "settings", "profile", "privacy", "terms", "disclaimer"] }
    : { enabled: false, lessons: 0, pages: [] },
  ai: { enabled: false },
  sync: { enabled: false },
};
writeFileSync(new URL("../public/config.json", import.meta.url), JSON.stringify(cfg, null, 2) + "\n");
console.log(fapi ? `config.json: Clerk sign-in on (${fapi})` : "config.json: no CLERK_PUBLISHABLE_KEY, the Desk opens without sign-in");
