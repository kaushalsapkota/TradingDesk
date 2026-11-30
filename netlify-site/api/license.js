// Vercel adapter: same handler as the Netlify function at /api/license
import handler from "../netlify/functions/license.mjs";
export const GET = (req) => handler(req);
export const POST = (req) => handler(req);
