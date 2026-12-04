// Vercel Node function: /api/fetch. Same handler as Netlify (netlify/functions/fetch.mjs), Web Request/Response.
import handler from "../netlify/functions/fetch.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
