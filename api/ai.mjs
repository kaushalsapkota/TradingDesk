// Vercel Node function: /api/ai. Same handler as Netlify (netlify/functions/ai.mjs), Web Request/Response.
import handler from "../netlify/functions/ai.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
