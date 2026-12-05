// Vercel Node function: /api/health. Same handler as Netlify (netlify/functions/health.mjs), Web Request/Response.
import handler from "../netlify/functions/health.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
