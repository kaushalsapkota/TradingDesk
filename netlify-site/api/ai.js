// Vercel adapter: same handler as the Netlify function at /api/ai
import handler from "../netlify/functions/ai.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
