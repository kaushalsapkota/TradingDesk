// Vercel Node function: /api/billing. Same handler as Netlify (netlify/functions/billing.mjs), Web Request/Response.
import handler from "../netlify/functions/billing.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
