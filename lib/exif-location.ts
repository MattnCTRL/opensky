"use client";

/**
 * Reads GPS EXIF from an ORIGINAL photo file (the media pipeline re-encodes
 * through canvas, which strips EXIF — so this must run before prepareImage)
 * and turns it into a human place name.
 */

export type GpsPoint = { latitude: number; longitude: number };

export async function extractGps(file: File): Promise<GpsPoint | null> {
  try {
    const exifr = (await import("exifr")).default;
    const gps = await exifr.gps(file);
    if (
      !gps ||
      typeof gps.latitude !== "number" ||
      typeof gps.longitude !== "number" ||
      !Number.isFinite(gps.latitude) ||
      !Number.isFinite(gps.longitude) ||
      (gps.latitude === 0 && gps.longitude === 0)
    ) {
      return null;
    }
    return { latitude: gps.latitude, longitude: gps.longitude };
  } catch {
    return null;
  }
}

/** Key-free client reverse geocoder (bigdatacloud allows browser use). */
export async function reverseGeocode(point: GpsPoint): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(point.latitude),
      longitude: String(point.longitude),
      localityLanguage: "en",
    });
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`,
      // A hung lookup would otherwise block location autofill all session.
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
    };
    const place = data.city || data.locality;
    const region =
      data.countryCode === "US"
        ? data.principalSubdivision
        : data.principalSubdivision || data.countryName;
    const parts = [place, region].filter(
      (p): p is string => !!p && p.trim().length > 0,
    );
    // Avoid "Portland, Portland"-style dupes from sparse responses.
    const deduped = parts.filter((p, i) => parts.indexOf(p) === i);
    return deduped.length ? deduped.join(", ") : null;
  } catch {
    return null;
  }
}

/** GPS EXIF → "Depoe Bay, Oregon", or null when unavailable. */
export async function locationFromFile(file: File): Promise<string | null> {
  const gps = await extractGps(file);
  if (!gps) return null;
  return reverseGeocode(gps);
}
