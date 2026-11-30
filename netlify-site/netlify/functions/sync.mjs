// /api/sync — passphrase cloud sync. Switched off on this site.
import { fail } from "../lib/util.mjs";
export default async () => fail(404, "capability_disabled", "Sync isn't enabled on this site.");
export const config = { path: "/api/sync" };
