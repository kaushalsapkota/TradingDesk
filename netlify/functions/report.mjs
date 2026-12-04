// POST /api/report — the page reports its own errors here (script errors, a failing API, a broken checkout).
// Critical ones are forwarded to the owner's Telegram. Rate-limited per visitor; nothing personal is kept.
import { json, err, rateLimit, limited, clientIp, readJson } from "../lib/common.mjs";
import { alertOwner } from "../lib/alert.mjs";

const KINDS = { script: "warning", api: "critical", checkout: "critical", signin: "critical", video: "warning" };
const TITLES = { script: "Error on the website", api: "A website service is failing", checkout: "Checkout problem", signin: "Sign-in problem", video: "Lesson video problem" };

export default async (req, context) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  const rl = rateLimit("report|" + clientIp(req, context), 10, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  let b;
  try { b = await readJson(req, 4000); } catch { return err(400, "bad_request", "Bad request"); }
  const kind = Object.hasOwn(KINDS, b.kind) ? b.kind : "script";
  const msg = String(b.message || "").replace(/\s+/g, " ").slice(0, 300);
  if (!msg) return err(400, "bad_request", "Empty report");
  let page = "";
  try { const p = new URL(String(b.page || "")); page = p.origin + p.pathname + p.hash.slice(0, 40); } catch {}
  // the same message from many visitors is one alert, and the whole site sends at most 30 per 10 minutes
  if (!rateLimit("report|global", 30, 10 * 60_000).ok) return json({ received: true, forwarded: false });
  const r = await alertOwner({ level: KINDS[kind], title: TITLES[kind], detail: msg, url: page, key: "report|" + kind + "|" + msg.slice(0, 80) });
  return json({ received: true, forwarded: !!r.sent });
};
export const config = { path: "/api/report" };
