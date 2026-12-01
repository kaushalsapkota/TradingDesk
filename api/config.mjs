// Vercel Node function: /api/config. Same handler as Netlify (netlify/functions/config.mjs), Web Request/Response.
import handler from "../netlify/functions/config.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
