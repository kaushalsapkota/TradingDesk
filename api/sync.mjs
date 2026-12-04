// Vercel Node function: /api/sync. Same handler as Netlify (netlify/functions/sync.mjs), Web Request/Response.
import handler from "../netlify/functions/sync.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
