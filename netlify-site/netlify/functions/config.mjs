// GET /api/config — public site settings, including the (public) Supabase sign-in settings.
import { json, authConfig } from "../lib/util.mjs";

export default async () => {
  const a = authConfig();
  return json(200, {
    productName: "Kaushal's Trading Desk",
    requireLicense: false,
    licenseProvider: "none",
    misconfigured: !a.enabled,
    buyUrl: "",
    priceLabel: "",
    supportEmail: "",
    freePreview: { enabled: false, lessons: 3, pages: ["home", "path", "guide", "watch", "candles", "cards", "sources"] },
    ai: { enabled: false },
    sync: { enabled: false },
    auth: { required: true, enabled: a.enabled, supabaseUrl: a.url, supabaseKey: a.key },
  }, { "cache-control": "public, max-age=0, must-revalidate" });
};

export const config = { path: "/api/config" };
