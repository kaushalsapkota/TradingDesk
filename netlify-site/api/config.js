// Vercel adapter: same handler as the Netlify function at /api/config
import handler from "../netlify/functions/config.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
