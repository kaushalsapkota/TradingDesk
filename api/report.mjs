// Vercel Node function: /api/report. Same handler as Netlify (netlify/functions/report.mjs), Web Request/Response.
import handler from "../netlify/functions/report.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
