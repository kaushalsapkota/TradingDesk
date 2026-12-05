// Vercel Node function: /api/rss. Same handler as Netlify (netlify/functions/rss.mjs), Web Request/Response.
import handler from "../netlify/functions/rss.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
