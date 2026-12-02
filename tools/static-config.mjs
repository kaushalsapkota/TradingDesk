// Writes public/config.json for a static copy of the site (GitHub Pages), where there is no /api.
// Only public values: the Clerk publishable key is meant to be shown to browsers.
// Usage: CLERK_PUBLISHABLE_KEY=pk_... node tools/static-config.mjs
import { writeFileSync } from "node:fs";
const pk = (process.env.CLERK_PUBLISHABLE_KEY || "").trim();
let fapi = "";
if (/^pk_(test|live)_/.test(pk)) { try { fapi = Buffer.from(pk.replace(/^pk_(test|live)_/, ""), "base64").toString("utf8").replace(/\$$/, ""); } catch {} }
const cfg = {
  productName: process.env.PRODUCT_NAME || "Trading Desk",
  requireLicense: false,
  licenseProvider: "none",
  accounts: false,
  clerk: fapi ? { publishableKey: pk, frontendApi: fapi } : null,
  signInRequired: !!fapi,
  trialDays: 0, offer: null, buyUrl: "", priceLabel: process.env.PRICE_LABEL || "", supportEmail: process.env.SUPPORT_EMAIL || "",
  freePreview: { enabled: false, lessons: 0, pages: [] },
  ai: { enabled: false },
  sync: { enabled: false },
};
writeFileSync(new URL("../public/config.json", import.meta.url), JSON.stringify(cfg, null, 2) + "\n");
console.log(fapi ? `config.json: Clerk sign-in on (${fapi})` : "config.json: no CLERK_PUBLISHABLE_KEY, the Desk opens without sign-in");
