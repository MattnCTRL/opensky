import { db } from "@/db";
import { desc, gte } from "drizzle-orm";
import { locations } from "@/db/schema";
import { getProfileConfig } from "@/lib/profile-queries";

/** A single map-ready location point (no internal ids leaked). */
export type TrackPoint = {
  lat: number;
  lng: number;
  recordedAt: string; // ISO
  battery: number | null;
  speedMps: number | null;
};

/** Default lookback window for the route line. */
const TRACK_DAYS = 60;
/** Hard cap on points returned for the route line. */
const TRACK_LIMIT = 1000;

function toPoint(row: {
  lat: number;
  lng: number;
  recordedAt: Date;
  battery: number | null;
  speedMps: number | null;
}): TrackPoint {
  return {
    lat: row.lat,
    lng: row.lng,
    recordedAt: row.recordedAt.toISOString(),
    battery: row.battery,
    speedMps: row.speedMps,
  };
}

/** Whether the owner is currently sharing live location. */
export async function isSharingEnabled(): Promise<boolean> {
  const config = await getProfileConfig();
  return config.tracking.sharing;
}

/** Most recent fix, or null if none recorded yet. */
export async function getLatestLocation(): Promise<TrackPoint | null> {
  const row = await db.query.locations.findFirst({
    orderBy: [desc(locations.recordedAt)],
  });
  return row ? toPoint(row) : null;
}

/** Recent points (oldest→newest) for drawing the route line. */
export async function getRecentTrack(): Promise<TrackPoint[]> {
  const since = new Date(Date.now() - TRACK_DAYS * 24 * 60 * 60 * 1000);
  const rows = await db.query.locations.findMany({
    where: gte(locations.recordedAt, since),
    orderBy: [desc(locations.recordedAt)],
    limit: TRACK_LIMIT,
  });
  // fetched newest-first for the limit; reverse so the line draws in order.
  return rows.reverse().map(toPoint);
}

export type JourneySnapshot =
  | { sharing: false }
  | { sharing: true; current: TrackPoint | null; track: TrackPoint[] };

/** Everything the map needs in one call, honoring the sharing kill-switch. */
export async function getJourneySnapshot(): Promise<JourneySnapshot> {
  if (!(await isSharingEnabled())) return { sharing: false };
  const [current, track] = await Promise.all([
    getLatestLocation(),
    getRecentTrack(),
  ]);
  return { sharing: true, current, track };
}
