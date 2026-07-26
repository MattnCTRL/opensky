"use client";

import { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import type { Map as MlMap, Marker } from "maplibre-gl";
import { BRAND } from "@/lib/logo";
import type { JourneySnapshot, TrackPoint } from "@/lib/journey-queries";
import "maplibre-gl/dist/maplibre-gl.css";

/**
 * Free vector tiles, no API key. Swap to a MapTiler style URL later if a
 * branded basemap is wanted (just change this constant).
 */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const POLL_MS = 45_000;
/** Continental-US fallback view when there's no location yet. */
const US_CENTER: [number, number] = [-98.5, 39.5];

function lineFeature(track: TrackPoint[]) {
  return {
    type: "Feature" as const,
    properties: {},
    geometry: {
      type: "LineString" as const,
      coordinates: track.map((p) => [p.lng, p.lat] as [number, number]),
    },
  };
}

function vanElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "journey-van";
  el.innerHTML = `<span class="journey-van-pulse"></span><span class="journey-van-dot">🚐</span>`;
  return el;
}

export function JourneyMap({ initial }: { initial: JourneySnapshot }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const markerCreatingRef = useRef(false);
  const [snapshot, setSnapshot] = useState<JourneySnapshot>(initial);
  const [mapError, setMapError] = useState(false);

  const sharing = snapshot.sharing;
  const current = snapshot.sharing ? snapshot.current : null;
  const track = snapshot.sharing ? snapshot.track : [];

  // Init map once.
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;

    (async () => {
     try {
      const mod = await import("maplibre-gl");
      // maplibre-gl ships a CommonJS bundle: Map/Marker live on the module
      // object itself, not on `.default` (which is undefined under Turbopack).
      const maplibregl = mod.default ?? mod;
      if (cancelled || !containerRef.current || mapRef.current) return;

      map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLE_URL,
        center: current ? [current.lng, current.lat] : US_CENTER,
        zoom: current ? 9 : 3.4,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.on("error", (e) => console.error("[journey-map]", e?.error ?? e));

      map.on("load", () => {
        if (!map) return;
        map.resize();
        map.addSource("track", { type: "geojson", data: lineFeature(track) });
        // soft glow underlay
        map.addLayer({
          id: "track-glow",
          type: "line",
          source: "track",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": BRAND.dawn, "line-width": 9, "line-opacity": 0.25 },
        });
        map.addLayer({
          id: "track-line",
          type: "line",
          source: "track",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": BRAND.ember, "line-width": 3 },
        });

        if (current) {
          const m = new maplibregl.Marker({ element: vanElement() })
            .setLngLat([current.lng, current.lat])
            .addTo(map);
          markerRef.current = m;
        }

        // Fit to the whole journey if we have one.
        if (track.length > 1) {
          const lons = track.map((p) => p.lng);
          const lats = track.map((p) => p.lat);
          map.fitBounds(
            [
              [Math.min(...lons), Math.min(...lats)],
              [Math.max(...lons), Math.max(...lats)],
            ],
            { padding: 64, maxZoom: 11, duration: 0 },
          );
        }
      });
     } catch (err) {
      console.error("[journey-map] failed to initialize map", err);
      if (!cancelled) setMapError(true);
     }
    })();

    return () => {
      cancelled = true;
      markerRef.current?.remove();
      markerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Init only once; live updates handled by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll for fresh data.
  useEffect(() => {
    if (!sharing) return;
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/track/latest", { cache: "no-store" });
        if (res.ok) setSnapshot(await res.json());
      } catch {
        /* transient network error — try again next tick */
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [sharing]);

  // Push fresh data into the live map (marker + line) when snapshot changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const next = snapshot.sharing ? snapshot.current : null;
    const nextTrack = snapshot.sharing ? snapshot.track : [];

    const apply = () => {
      const m = mapRef.current;
      if (!m) return;
      const src = m.getSource("track") as
        | { setData: (d: unknown) => void }
        | undefined;
      src?.setData(lineFeature(nextTrack));

      if (!next) return;
      if (markerRef.current) {
        markerRef.current.setLngLat([next.lng, next.lat]);
      } else if (!markerCreatingRef.current) {
        // Guard against concurrent updates creating two markers.
        markerCreatingRef.current = true;
        import("maplibre-gl")
          .then((mod) => {
            const maplibregl = mod.default ?? mod;
            markerCreatingRef.current = false;
            if (!mapRef.current || markerRef.current) return;
            markerRef.current = new maplibregl.Marker({ element: vanElement() })
              .setLngLat([next.lng, next.lat])
              .addTo(mapRef.current);
          })
          .catch(() => {
            markerCreatingRef.current = false;
          });
      }
    };

    // If the style isn't ready yet, retry on the next idle instead of
    // silently dropping this update until the next poll.
    if (map.isStyleLoaded()) apply();
    else map.once("idle", apply);
  }, [snapshot]);

  return (
    <div className="relative h-[100dvh] w-full">
      {/* h-full (not absolute inset-0): maplibre's own .maplibregl-map class
          forces position:relative, which would override `absolute` and collapse
          the box to 0 height. */}
      <div ref={containerRef} className="h-full w-full" />

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <p className="text-muted-foreground max-w-sm text-sm">
            The map couldn&apos;t load right now. Please refresh in a moment.
          </p>
        </div>
      )}

      {/* Status chip — hidden entirely while sharing is paused, so the map
          shows nothing rather than announcing a paused state. */}
      {sharing && (
        <div
          className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
          style={{ bottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
        >
          <div className="bg-background/85 text-foreground pointer-events-auto rounded-full border px-4 py-2 text-sm shadow-lg backdrop-blur-md">
            {current ? (
              <span className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                The van &middot; updated{" "}
                {formatDistanceToNow(new Date(current.recordedAt), {
                  addSuffix: true,
                })}
                {current.battery != null && (
                  <span className="text-muted-foreground">
                    {" "}
                    &middot; {current.battery}% battery
                  </span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">
                No location recorded yet. Check back soon.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
