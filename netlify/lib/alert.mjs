// Telegram alerts for the site owner.
// Env: TELEGRAM_BOT_TOKEN (from @BotFather) and TELEGRAM_CHAT_ID (your chat with the bot).
// The same problem is sent at most once every ALERT_REPEAT_MIN minutes (default 30) per function instance.
import { env, envInt, fetchWithTimeout } from "./common.mjs";

const sent = new Map(); // key -> last sent ms

export const alertsOn = () => !!(env("TELEGRAM_BOT_TOKEN") && env("TELEGRAM_CHAT_ID"));

const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

/**
 * Send one alert. level: "critical" | "warning" | "info". key groups repeats of the same problem.
 * Returns {sent:true} or {sent:false, reason}. Never throws.
 */
export async function alertOwner({ level = "critical", title, detail = "", url = "", key }) {
  if (!alertsOn()) return { sent: false, reason: "not_configured" };
  const k = key || level + "|" + title;
  const now = Date.now(), gap = envInt("ALERT_REPEAT_MIN", 30) * 60e3;
  if (sent.has(k) && now - sent.get(k) < gap) return { sent: false, reason: "repeat" };
  sent.set(k, now);
  if (sent.size > 300) sent.delete(sent.keys().next().value);
  const when = new Date().toLocaleString("en-AU", { timeZone: "Australia/Sydney", dateStyle: "medium", timeStyle: "medium" });
  const mark = level === "critical" ? "CRITICAL" : level === "warning" ? "WARNING" : "INFO";
  const site = env("SITE_URL") || "";
  const text = [`<b>${mark}: ${escHtml(title)}</b>`, detail && escHtml(String(detail).slice(0, 900)), url && `Page: ${escHtml(url)}`, site && `Site: ${escHtml(site)}`, `Sydney time: ${escHtml(when)}`].filter(Boolean).join("\n");
  try {
    const r = await fetchWithTimeout(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env("TELEGRAM_CHAT_ID"), text, parse_mode: "HTML", disable_web_page_preview: true }),
    }, 8000);
    if (!r.ok) { sent.delete(k); return { sent: false, reason: "telegram_" + r.status }; }
    return { sent: true };
  } catch {
    sent.delete(k);
    return { sent: false, reason: "telegram_unreachable" };
  }
}
