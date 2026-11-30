// Vercel adapter: same handler as the Netlify function at /api/fetch
import handler from "../netlify/functions/fetch.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
