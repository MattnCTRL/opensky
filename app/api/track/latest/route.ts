import { getJourneySnapshot } from "@/lib/journey-queries";
import { getCurrentUser } from "@/lib/auth";

/**
 * Read API for the journey map. Returns the latest fix + recent track, or
 * `{ sharing: false }` when the owner has paused location sharing. Requires a
 * signed-in account (the map is private), and is polled by the client map
 * every ~45s for a near-live feel.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.banned) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const snapshot = await getJourneySnapshot();
  return Response.json(snapshot, {
    headers: { "cache-control": "no-store" },
  });
}
