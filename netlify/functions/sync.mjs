// /api/sync — optional cloud sync so phone and laptop share progress.
//
// No email, no password database. The user picks a sync passphrase (12+ characters).
// The server turns it into an account id with scrypt + a server-side pepper and hands back
// a signed sync token; only the token is kept in the browser. Anyone who knows the
// passphrase can open the same sync space, so it must be long and private.
//
//   POST {action:"login", passphrase}           -> {token, account, created, exp}
//   POST {action:"account", acct}               -> the same, for a signed-in member (acct = their account token);
//                                                  their progress follows the account with no passphrase
//   GET  (header X-Sync-Token)                  -> {docs, rev}
//   POST {action:"push", docs:{path:{d,u,del}}} -> {docs, rev}   (merged, last-writer-wins per document)
//   POST {action:"wipe"}                        -> {ok:true}     (delete everything in this sync space)
import { env, envInt, json, err, rateLimit, limited, requireAccess, clientIp, readJson, signToken, verifyToken, syncAccountId, memberSyncId, secret } from "../lib/common.mjs";
import { getJSON, setJSON, storeAvailable, sharedLimit } from "../lib/store.mjs";
import { verifyAcct } from "../lib/users.mjs";
import { clerkEnabled } from "../lib/clerk.mjs";

const MAX_BYTES = () => envInt("SYNC_MAX_BYTES", 2_000_000);
const TOKEN_DAYS = () => envInt("SYNC_TOKEN_DAYS", 180);
const keyFor = (acct) => "sync/" + acct;

function mergeDocs(base, incoming) {
  const out = { ...(base || {}) };
  for (const [p, v] of Object.entries(incoming || {})) {
    if (typeof p !== "string" || p.length > 300 || !v || typeof v.u !== "number") continue;
    const cur = out[p];
    if (!cur || v.u >= cur.u) out[p] = v.del ? { u: v.u, del: true } : { u: v.u, d: v.d };
  }
  return out;
}

export default async (req, context) => {
  if (!secret() || env("SYNC_DISABLED") === "true") return err(404, "capability_disabled", "Sync isn't enabled on this site.");
  if (!storeAvailable()) return err(501, "capability_disabled", "Sync storage isn't set up on this site (add Upstash Redis on Vercel).");
  const denied = requireAccess(req);
  if (denied) return denied;
  const ip = clientIp(req, context);

  let body = {};
  if (req.method === "POST") {
    try { body = await readJson(req, MAX_BYTES() + 50_000); } catch (e) { return err(e.status || 400, e.status === 413 ? "too_large" : "bad_request", e.status === 413 ? "Sync data is over the size limit." : "Bad request body"); }
  } else if (req.method !== "GET") return err(405, "bad_request", "GET or POST");

  if (body.action === "login") {
    const rl = rateLimit("synclogin|" + ip, 10, 10 * 60_000);
    if (!rl.ok) return limited(rl);
    const rs = await sharedLimit("synclogin|" + ip, 10, 10 * 60_000);
    if (!rs.ok) return limited(rs);
    const pass = String(body.passphrase || "");
    if (pass.normalize("NFKC").trim().length < 12) return err(400, "bad_request", "Use a sync passphrase of at least 12 characters.");
    const account = syncAccountId(pass);
    const { data } = await getJSON(keyFor(account));
    const exp = Math.floor(Date.now() / 1000) + TOKEN_DAYS() * 86400;
    return json({ token: signToken({ k: "sync", sub: account, exp }), account, created: !data, exp, count: data ? Object.keys(data.docs || {}).length : 0 });
  }

  if (body.action === "account") {
    const rl = rateLimit("syncacct|" + ip, 30, 10 * 60_000);
    if (!rl.ok) return limited(rl);
    const a = verifyAcct(String(body.acct || ""));
    if (!a || !a.sub) return err(401, "not_signed", "Sign in again to sync.");
    const account = memberSyncId(a.sub);
    const { data } = await getJSON(keyFor(account));
    // the sync token never outlives the account sign-in it came from
    const exp = Math.min(a.exp, Math.floor(Date.now() / 1000) + TOKEN_DAYS() * 86400);
    return json({ token: signToken({ k: "sync", sub: account, ...(a.v ? { v: a.v } : {}), exp }), account, created: !data, exp, count: data ? Object.keys(data.docs || {}).length : 0, member: true });
  }

  const tok = verifyToken(req.headers.get("x-sync-token"), "sync");
  // with Clerk on, a member space ("m…") only opens with a sync token that came from a Clerk sign-in
  if (!tok || (String(tok.sub).startsWith("m") && clerkEnabled() && tok.v !== "clerk")) return err(401, "not_signed", "Sign in to sync again.");
  const rl = rateLimit("sync|" + tok.sub, 60, 60_000);
  if (!rl.ok) return limited(rl);
  const key = keyFor(tok.sub);

  if (req.method === "GET") {
    const { data } = await getJSON(key);
    return json({ docs: (data && data.docs) || {}, rev: (data && data.rev) || 0 });
  }
  if (body.action === "wipe") {
    await setJSON(key, { docs: {}, rev: Date.now() });
    return json({ ok: true });
  }
  if (body.action === "push") {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data, etag } = await getJSON(key);
      const docs = mergeDocs((data && data.docs) || {}, body.docs);
      const next = { docs, rev: Date.now() };
      if (JSON.stringify(next).length > MAX_BYTES()) return err(413, "too_large", "Sync data is over the size limit.");
      if (await setJSON(key, next, etag)) return json(next);
    }
    return err(409, "unavailable", "Another device was saving at the same time. Try again.", { retryable: true });
  }
  return err(400, "bad_request", "Unknown action");
};
export const config = { path: "/api/sync" };
