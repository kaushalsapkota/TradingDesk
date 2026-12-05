// POST /api/account — sign up, sign in, and "me" for the subscription mode (LICENSE_PROVIDER=stripe).
//   {action:"signup", email, password, name?}  -> {user, acct, lic?}
//   {action:"login",  email, password}         -> {user, acct, lic?}
//   {action:"me"}  with Authorization: Bearer <acct token> -> {user, acct, lic?}   (renews tokens, re-checks Stripe)
//   {action:"password", old, password} with the acct token -> {ok}
import { env, json, err, rateLimit, limited, clientIp, readJson, secret, verifyToken, bearer } from "../lib/common.mjs";
import { storeAvailable, sharedLimit } from "../lib/store.mjs";
import { normEmail, validEmail, userKey, hashPassword, checkPassword, getUser, updateUser, issueTokens, publicUser, refreshFromStripe, verifyAcct } from "../lib/users.mjs";
import { clerkEnabled, verifyClerkToken, clerkUser, siteOrigins } from "../lib/clerk.mjs";

const reply = (u) => json({ user: publicUser(u), ...issueTokens(u, clerkEnabled() ? "clerk" : undefined) });

export default async (req, context) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  if (env("LICENSE_PROVIDER", "").toLowerCase() !== "stripe") return err(404, "not_enabled", "Accounts aren't switched on for this site.");
  if (!secret()) return err(500, "misconfigured", "The site owner still needs to set SESSION_SECRET.");
  if (!storeAvailable()) return err(500, "misconfigured", "Accounts need storage: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (Vercel) or deploy on Netlify.");
  const ip = clientIp(req, context);
  let body;
  try { body = await readJson(req, 8000); } catch { return err(400, "bad_request", "Bad request"); }
  const action = String(body.action || "");

  // Clerk sign-in: exchange a Clerk session token for this site's account and licence tokens.
  if (action === "clerk") {
    if (!clerkEnabled()) return err(404, "not_enabled", "Clerk isn't switched on for this site.");
    const rl = rateLimit("acct-clerk|" + ip, 30, 10 * 60_000);
    if (!rl.ok) return limited(rl);
    let claims;
    try { claims = await verifyClerkToken(bearer(req), siteOrigins(req)); }
    catch (e) { return err(e.status || 503, "busy", "Couldn't check your sign-in just now. Try again."); }
    if (!claims) return err(401, "not_signed_in", "Please sign in again.");
    let cu;
    try { cu = await clerkUser(claims.sub); }
    catch (e) { return err(e.status === 500 ? 500 : 503, e.status === 500 ? "misconfigured" : "busy", e.status === 500 ? "The site owner still needs to set CLERK_SECRET_KEY." : "Couldn't load your account just now. Try again."); }
    if (!cu) return err(401, "not_signed_in", "Please sign in again.");
    if (!cu.verified || !validEmail(cu.email)) return err(403, "email_unverified", "Verify your email address with the sign-in screen first.");
    const key = userKey(cu.email);
    let rec = null;
    try {
      await updateUser(key, (cur) => {
        // same verified email = same member (keeps any Stripe subscription they already have)
        rec = cur ? { ...cur, clerkId: cu.id, name: cur.name || cu.name } : { id: key.slice(6, 30), email: cu.email, name: cu.name, clerkId: cu.id, created: Math.floor(Date.now() / 1000), sub: null };
        return rec;
      });
    } catch { return err(503, "busy", "Couldn't open your account just now. Try again."); }
    let fresh = rec;
    try { fresh = (await refreshFromStripe(rec)) || rec; } catch {}
    return reply(fresh);
  }

  if ((action === "signup" || action === "login" || action === "password") && clerkEnabled())
    return err(410, "use_clerk", "Sign in with the sign-in screen on the site.");

  if (action === "signup" || action === "login") {
    const rl = rateLimit("acct|" + ip, action === "signup" ? 8 : 15, 10 * 60_000);
    if (!rl.ok) return limited(rl);
    const email = normEmail(body.email), pw = String(body.password || "");
    if (!validEmail(email)) return err(400, "invalid", "Enter a valid email address.");
    // counted across every server instance: per address, and per email so one account can't be guessed at from many addresses
    const rs = await sharedLimit("acct|" + ip, action === "signup" ? 8 : 15, 10 * 60_000);
    if (!rs.ok) return limited(rs);
    const re = await sharedLimit("acct-email|" + action + "|" + email, 10, 15 * 60_000);
    if (!re.ok) return limited(re);
    if (action === "signup") {
      if (pw.length < 8 || pw.length > 200) return err(400, "invalid", "Use a password of at least 8 characters.");
      if (/^(.)\1+$/.test(pw) || /^(password|12345678|qwerty)/i.test(pw)) return err(400, "invalid", "Pick a less common password.");
      const key = userKey(email);
      let created = null;
      try {
        await updateUser(key, (cur) => {
          if (cur) { created = null; return null; }
          created = { id: key.slice(6, 30), email, name: String(body.name || "").trim().slice(0, 80), pw: hashPassword(pw), created: Math.floor(Date.now() / 1000), sub: null };
          return created;
        });
      } catch { return err(503, "busy", "Couldn't create the account just now. Try again."); }
      if (!created) return err(409, "exists", "There's already an account with this email. Sign in instead.");
      return reply(created);
    }
    const { data: u } = await getUser(email);
    // same message and similar time whether or not the email exists
    if (!u) { checkPassword(pw, { salt: "x", h: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }); return err(401, "invalid", "That email and password don't match."); }
    if (!checkPassword(pw, u.pw)) return err(401, "invalid", "That email and password don't match.");
    let fresh = u;
    try { fresh = (await refreshFromStripe(u)) || u; } catch {}
    return reply(fresh);
  }

  // everything else needs the account token
  const t = verifyAcct(bearer(req));
  if (!t) return err(401, "not_signed_in", "Please sign in again.");
  const rl = rateLimit("acct-me|" + t.sub, 60, 10 * 60_000);
  if (!rl.ok) return limited(rl);
  const { data: u } = await getUser(t.e);
  if (!u || u.id !== t.sub) return err(401, "not_signed_in", "Please sign in again.");

  if (action === "me") {
    let fresh = u;
    if (body.recheck || !u.sub || (u.sub.updated || 0) < Date.now() / 1000 - 6 * 3600) { try { fresh = (await refreshFromStripe(u)) || u; } catch {} }
    return reply(fresh);
  }
  if (action === "password") {
    if (!checkPassword(String(body.old || ""), u.pw)) return err(401, "invalid", "Your current password isn't right.");
    const pw = String(body.password || "");
    if (pw.length < 8 || pw.length > 200) return err(400, "invalid", "Use a password of at least 8 characters.");
    await updateUser(userKey(u.email), (cur) => (cur ? { ...cur, pw: hashPassword(pw) } : null));
    return json({ ok: true });
  }
  return err(400, "bad_request", "Unknown action");
};
export const config = { path: "/api/account" };
