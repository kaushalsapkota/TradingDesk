// POST /api/license — licence keys aren't used on this site (access is by Supabase sign-in).
import { fail } from "../lib/util.mjs";
export default async () => fail(404, "capability_disabled", "Licence keys aren't used on this site. Sign in instead.");
export const config = { path: "/api/license" };
