// Vercel Node function: /api/license. Same handler as Netlify (netlify/functions/license.mjs), Web Request/Response.
import handler from "../netlify/functions/license.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
