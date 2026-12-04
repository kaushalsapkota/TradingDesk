// Vercel Node function: /api/stripe-webhook. Same handler as Netlify (netlify/functions/stripe-webhook.mjs), Web Request/Response.
import handler from "../netlify/functions/stripe-webhook.mjs";
const run = (request) => handler(request, {});
export const GET = run;
export const POST = run;
