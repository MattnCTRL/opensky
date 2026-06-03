import { getJourneySnapshot } from "@/lib/journey-queries";

/**
 * Public read API for the journey map. Returns the latest fix + recent track,
 * or `{ sharing: false }` when the owner has paused location sharing.
 * Polled by the client map every ~45s for a near-live feel.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getJourneySnapshot();
  return Response.json(snapshot, {
    headers: { "cache-control": "no-store" },
  });
}
