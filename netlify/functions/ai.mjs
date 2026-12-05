// POST /api/ai — Anthropic Messages API proxy for the AI coach.
// Body: {messages:[{role, content}], tools?:[{name, description, input_schema}]}
// Streams NDJSON lines back to the browser:
//   {"t":"text","d":"..."}                         text delta
//   {"t":"done","stop_reason":"...","content":[...],"model":"..."}   final assistant blocks
//   {"t":"error","code":"...","message":"..."}
// Tool calls are NOT executed here: when stop_reason is "tool_use" the browser runs the
// page's own tool functions and calls this endpoint again with the tool results.
import { env, envInt, envBool, err, rateLimit, limited, requireAccess, accessSubject, readJson, licenseRequired } from "../lib/common.mjs";
import { clerkEnabled, verifyClerkToken, siteOrigins } from "../lib/clerk.mjs";
import { getJSON, setJSON, storeAvailable } from "../lib/store.mjs";

const SYSTEM = `You are the AI coach inside an educational trading app used mostly by beginners in Australia and Nepal.
You give general education only. You do not give personal financial advice: never tell the user to buy, sell or hold a specific product,
never recommend position sizes for their own money, and remind them briefly to consider their own circumstances or speak to a licensed adviser
when they ask what they personally should do. Be concise, plain and honest about uncertainty. When tools return live data, cite the source and time.`;

const ALLOWED_BLOCKS = new Set(["text", "tool_use", "tool_result"]);
function cleanMessages(msgs) {
  if (!Array.isArray(msgs) || !msgs.length || msgs.length > 60) throw new Error("messages must be a non-empty array (max 60)");
  return msgs.map((m) => {
    if (!m || (m.role !== "user" && m.role !== "assistant")) throw new Error("bad role");
    if (typeof m.content === "string") return { role: m.role, content: m.content.slice(0, 40000) || "." };
    if (!Array.isArray(m.content)) throw new Error("bad content");
    const content = m.content.filter((b) => b && ALLOWED_BLOCKS.has(b.type)).map((b) => {
      if (b.type === "text") return { type: "text", text: String(b.text || "").slice(0, 40000) || "." };
      if (b.type === "tool_use") return { type: "tool_use", id: String(b.id), name: String(b.name), input: b.input && typeof b.input === "object" ? b.input : {} };
      const c = typeof b.content === "string" ? b.content : JSON.stringify(b.content ?? "");
      return { type: "tool_result", tool_use_id: String(b.tool_use_id), content: c.slice(0, 60000), ...(b.is_error ? { is_error: true } : {}) };
    });
    if (!content.length) throw new Error("empty content");
    return { role: m.role, content };
  });
}
function cleanTools(tools) {
  if (!Array.isArray(tools)) return [];
  return tools.slice(0, 10).map((t) => ({
    name: String(t.name).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64),
    description: String(t.description || "").slice(0, 2000),
    input_schema: t.input_schema && t.input_schema.type === "object" ? t.input_schema : { type: "object", properties: {} },
  }));
}

// Questions and tool round-trips are counted separately: a question uses one unit of AI_DAILY_LIMIT,
// and tool follow-ups (which the client could fake) have their own cap of 4 per question allowance.
async function dailyQuota(subject, followUp) {
  const base = envInt("AI_DAILY_LIMIT", 80);
  if (base <= 0 || !storeAvailable()) return true;
  const limit = followUp ? base * 4 : base;
  const day = new Date().toISOString().slice(0, 10);
  const key = "ai-usage/" + day + "/" + subject.replace(/[^a-zA-Z0-9:._-]/g, "_") + (followUp ? "/tools" : "");
  try {
    for (let i = 0; i < 5; i++) {
      const { data, etag } = await getJSON(key);
      const n = (data && data.n) || 0;
      if (n >= limit) return false;
      if (await setJSON(key, { n: n + 1 }, etag)) return true;
    }
    return false; // heavy contention on one account: refuse rather than run uncounted
  } catch { /* storage unavailable: fall back to the per-IP limiter only */ }
  return true;
}

export default async (req, context) => {
  if (req.method !== "POST") return err(405, "bad_request", "POST only");
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return err(404, "sampling_disabled", "The AI coach isn't configured on this site.");
  const denied = requireAccess(req);
  if (denied) return denied;
  let subject = accessSubject(req, context);
  // a sign-in-only site (Clerk, no licence): the AI coach costs money per answer, so it needs a signed-in
  // account, and an active membership when the site sells one through Clerk Billing
  if (!licenseRequired() && clerkEnabled() && envBool("REQUIRE_SIGN_IN", true)) {
    let claims = null;
    try { claims = await verifyClerkToken(req.headers.get("x-clerk-token") || "", siteOrigins(req)); } catch (e) { return err(503, "server_unavailable", "Sign-in check is unavailable. Try again in a minute.", { retryable: true }); }
    if (!claims) return err(401, "not_granted", "Sign in to use the AI coach.");
    const plan = env("CLERK_BILLING_PLAN");
    // fail closed: without a plan name the coach stays members-only unless the owner opens it on purpose
    if (!plan && !envBool("AI_OPEN_TO_SIGNED_IN", false)) return err(403, "not_granted", "The AI coach is part of the membership.");
    if (plan && !(typeof claims.pla === "string" && claims.pla.split(",").some((p) => p.split(":").pop() === plan))) return err(403, "not_granted", "The AI coach is part of the membership.");
    subject = "clerk:" + claims.sub;
  }
  const rl = rateLimit("ai|" + subject, envInt("AI_RATE_PER_10MIN", 30), 10 * 60_000);
  if (!rl.ok) return limited(rl);

  let body, messages, tools;
  try {
    body = await readJson(req, 400_000);
    messages = cleanMessages(body.messages);
    tools = cleanTools(body.tools);
  } catch (e) { return err(e.status || 400, "invalid_request", String(e.message || e)); }
  // Count one quota unit per question, not per tool round-trip.
  const isFollowUp = messages[messages.length - 1].role === "user" && Array.isArray(messages[messages.length - 1].content) && messages[messages.length - 1].content.some((b) => b.type === "tool_result");
  if (!(await dailyQuota(subject, isFollowUp))) return err(429, "rate_limited", "Daily coach limit reached. It resets at midnight UTC.", { retryAfterMs: 3600_000 });

  const model = env("ANTHROPIC_MODEL", "claude-sonnet-5-5");
  const maxTokens = Math.min(envInt("AI_MAX_TOKENS", 2200), 4000);
  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system: SYSTEM, messages, stream: true, ...(tools.length ? { tools } : {}) }),
    signal: req.signal,
  }).catch((e) => ({ ok: false, status: 599, text: async () => String(e) }));
  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    const code = upstream.status === 429 || upstream.status === 529 ? "rate_limited" : upstream.status === 400 ? "invalid_request" : "upstream_error";
    console.error("anthropic error", upstream.status, detail.slice(0, 500));
    return err(upstream.status === 429 || upstream.status === 529 ? 429 : 502, code, "The AI service returned an error (" + upstream.status + ").");
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o) => ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      const blocks = [];
      let stop = null, modelUsed = model, buf = "", finished = false, failed = false;
      const dec = new TextDecoder();
      const reader = upstream.body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf("\n\n")) >= 0) {
            const evt = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const line = evt.split("\n").find((l) => l.startsWith("data:"));
            if (!line) continue;
            let d;
            try { d = JSON.parse(line.slice(5).trim()); } catch { continue; }
            if (d.type === "message_start" && d.message) modelUsed = d.message.model || modelUsed;
            else if (d.type === "content_block_start") {
              const b = d.content_block || {};
              blocks[d.index] = b.type === "tool_use" ? { type: "tool_use", id: b.id, name: b.name, _json: "" } : b.type === "text" ? { type: "text", text: b.text || "" } : { type: b.type, _skip: true };
            } else if (d.type === "content_block_delta") {
              const b = blocks[d.index];
              if (!b) continue;
              if (d.delta.type === "text_delta") { b.text += d.delta.text; send({ t: "text", d: d.delta.text }); }
              else if (d.delta.type === "input_json_delta") b._json += d.delta.partial_json || "";
            } else if (d.type === "message_delta" && d.delta) stop = d.delta.stop_reason || stop;
            else if (d.type === "message_stop") finished = true;
            else if (d.type === "error") { failed = true; send({ t: "error", code: "upstream_error", message: (d.error && d.error.message) || "AI error" }); }
          }
        }
        const content = blocks.filter((b) => b && !b._skip).map((b) => {
          if (b.type !== "tool_use") return b;
          let input = {};
          try { input = b._json ? JSON.parse(b._json) : {}; } catch {}
          return { type: "tool_use", id: b.id, name: b.name, input };
        });
        if (finished && !failed) send({ t: "done", stop_reason: stop, content, model: modelUsed });
        else if (!failed) send({ t: "error", code: "upstream_error", message: "The answer was cut off. Try again." });
      } catch (e) {
        try { send({ t: "error", code: req.signal && req.signal.aborted ? "cancelled" : "upstream_error", message: "Stream interrupted" }); } catch {}
      } finally {
        try { ctrl.close(); } catch {}
      }
    },
  });
  return new Response(stream, { status: 200, headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
};
export const config = { path: "/api/ai" };
