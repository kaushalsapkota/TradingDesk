// POST /api/ai — the AI coach. Switched off on this site (no Anthropic API key configured).
import { fail } from "../lib/util.mjs";
export default async () => fail(404, "sampling_disabled", "The AI coach isn't enabled on this site.");
export const config = { path: "/api/ai" };
