// Vercel adapter: same handler as the Netlify function at /api/rss
import handler from "../netlify/functions/rss.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
