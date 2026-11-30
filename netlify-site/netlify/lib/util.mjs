// Shared helpers for the Trading Desk functions.

export const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

export const fail = (status, code, message, extra = {}) => json(status, { error: { code, message, ...extra } });

export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const env = (k) => {
  try {
    return (globalThis.Netlify && Netlify.env.get(k)) || process.env[k] || "";
  } catch {
    return process.env[k] || "";
  }
};

export function authConfig() {
  const url = (env("SUPABASE_URL") || "").replace(/\/$/, "");
  const key = env("SUPABASE_PUBLISHABLE_KEY") || env("SUPABASE_ANON_KEY");
  return { url, key, enabled: !!(url && key) };
}

/* ------------------------------------------------------------------ Supabase session check
   Every data endpoint requires a signed-in Supabase user. The browser sends the user's
   access token as "Authorization: Bearer <jwt>"; we ask Supabase Auth who it belongs to.
   Results are cached briefly per token so a page full of widgets costs one lookup. */
const seen = new Map(); // token -> { user, until }

export async function requireUser(req) {
  const cfg = authConfig();
  if (!cfg.enabled) return { error: fail(503, "server_unavailable", "Sign-in isn't configured on the server.") };
  const h = req.headers.get("authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token) return { error: fail(401, "not_granted", "Please sign in.") };
  const now = Date.now();
  const hit = seen.get(token);
  if (hit && hit.until > now) return { user: hit.user };
  try {
    const r = await fetch(cfg.url + "/auth/v1/user", {
      headers: { apikey: cfg.key, authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 401 || r.status === 403) return { error: fail(401, "not_granted", "Your session has expired. Please sign in again.") };
    if (!r.ok) return { error: fail(503, "server_unavailable", "Couldn't check your sign-in just now.", { retryable: true, retryAfterMs: 2000 }) };
    const user = await r.json();
    if (!user || !user.id) return { error: fail(401, "not_granted", "Please sign in.") };
    seen.set(token, { user, until: now + 60 * 1000 });
    if (seen.size > 500) seen.delete(seen.keys().next().value);
    return { user };
  } catch {
    return { error: fail(503, "server_unavailable", "Couldn't check your sign-in just now.", { retryable: true, retryAfterMs: 2000 }) };
  }
}

/* small in-memory TTL cache (lives as long as the function instance) */
export function ttlCache(max = 200) {
  const m = new Map();
  return {
    get(k) {
      const e = m.get(k);
      if (!e) return undefined;
      if (e.until < Date.now()) { m.delete(k); return undefined; }
      return e.v;
    },
    set(k, v, ms) {
      m.set(k, { v, until: Date.now() + ms });
      if (m.size > max) m.delete(m.keys().next().value);
    },
  };
}
