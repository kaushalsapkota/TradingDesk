// Vercel adapter: same handler as the Netlify function at /api/sync
import handler from "../netlify/functions/sync.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
