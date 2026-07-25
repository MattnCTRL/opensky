import type { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { locations, type NewLocation } from "@/db/schema";
import { isSharingEnabled } from "@/lib/journey-queries";

/**
 * Location ingest. A phone GPS app (OwnTracks or Overland) POSTs fixes here on
 * a schedule; we append them to the `locations` log. Gated by a shared secret
 * (TRACK_INGEST_SECRET) passed as `?secret=` or `Authorization: Bearer <s>`.
 *
 * Push-driven — never cached.
 */
export const dynamic = "force-dynamic";

const LAT = z.number().min(-90).max(90);
const LNG = z.number().min(-180).max(180);

/** OwnTracks "location" message. Other `_type`s (e.g. transitions) are ignored. */
const ownTracksSchema = z.object({
  _type: z.string(),
  lat: LAT.optional(),
  lon: LNG.optional(),
  tst: z.number().optional(), // unix seconds
  acc: z.number().optional(), // meters
  vel: z.number().optional(), // km/h
  batt: z.number().optional(), // percent
});

/** Overland batch: GeoJSON Features with a `properties` bag. */
const overlandSchema = z.object({
  locations: z
    .array(
      z.object({
        geometry: z.object({
          coordinates: z.tuple([z.number(), z.number()]), // [lng, lat]
        }),
        properties: z
          .object({
            timestamp: z.string().optional(),
            speed: z.number().optional(), // m/s
            battery_level: z.number().optional(), // 0..1
            horizontal_accuracy: z.number().optional(), // meters
          })
          .partial()
          .optional(),
      }),
    )
    .max(500), // bound a single batch
});

/** Apple/OwnTracks report -1 for "unknown" speed; treat that as null. */
function cleanSpeed(v: number | undefined): number | null {
  return v != null && v >= 0 ? v : null;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function authorized(req: NextRequest): boolean {
  const expected = process.env.TRACK_INGEST_SECRET;
  if (!expected) return false; // not configured → reject everything
  const fromHeader = (req.headers.get("authorization") ?? "").replace(
    /^Bearer\s+/i,
    "",
  );
  const fromQuery = req.nextUrl.searchParams.get("secret") ?? "";
  return (
    (!!fromHeader && safeEqual(fromHeader, expected)) ||
    (!!fromQuery && safeEqual(fromQuery, expected))
  );
}

function kmhToMps(kmh: number): number {
  return (kmh * 1000) / 3600;
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  // Honor the owner's pause switch: while sharing is off, record nothing.
  // We still return 200 so the phone GPS app doesn't error or retry-storm.
  if (!(await isSharingEnabled())) {
    return Response.json({ result: "ok", stored: 0, paused: true });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const rows: NewLocation[] = [];

  // Overland batch?
  const overland = overlandSchema.safeParse(body);
  if (overland.success) {
    for (const f of overland.data.locations) {
      const [lng, lat] = f.geometry.coordinates;
      if (LAT.safeParse(lat).success && LNG.safeParse(lng).success) {
        const p = f.properties ?? {};
        rows.push({
          lat,
          lng,
          recordedAt: p.timestamp ? new Date(p.timestamp) : new Date(),
          accuracy:
            p.horizontal_accuracy != null
              ? Math.round(p.horizontal_accuracy)
              : null,
          speedMps: cleanSpeed(p.speed),
          battery:
            p.battery_level != null ? Math.round(p.battery_level * 100) : null,
          source: "overland",
        });
      }
    }
  } else {
    // OwnTracks single message.
    const ot = ownTracksSchema.safeParse(body);
    if (
      ot.success &&
      ot.data._type === "location" &&
      ot.data.lat != null &&
      ot.data.lon != null
    ) {
      rows.push({
        lat: ot.data.lat,
        lng: ot.data.lon,
        recordedAt: ot.data.tst ? new Date(ot.data.tst * 1000) : new Date(),
        accuracy: ot.data.acc != null ? Math.round(ot.data.acc) : null,
        speedMps: cleanSpeed(ot.data.vel != null ? kmhToMps(ot.data.vel) : undefined),
        battery: ot.data.batt ?? null,
        source: "owntracks",
      });
    }
  }

  if (rows.length > 0) {
    // Dedupe phone-app retries (same fix re-POSTed) via the unique index.
    await db.insert(locations).values(rows).onConflictDoNothing();
  }

  // OwnTracks expects a JSON array body; Overland just wants 200 { result: "ok" }.
  return Response.json({ result: "ok", stored: rows.length });
}
