// Vercel Node function: /api/account. Same handler as Netlify (netlify/functions/account.mjs), Web Request/Response.
import handler from "../netlify/functions/account.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
