import type { Media } from "@/db/schema";

export type MediaItem = {
  id: string;
  kind: "image" | "video";
  url: string;
  posterUrl: string | null;
  width: number | null;
  height: number | null;
  blurData: string | null;
  alt: string | null;
};

/** Maps DB media rows to the serializable shape the carousel renders. */
export function toMediaItems(rows: Media[]): MediaItem[] {
  return rows.map((m) => ({
    id: m.id,
    kind: m.kind,
    url: m.url,
    posterUrl: m.posterUrl,
    width: m.width,
    height: m.height,
    blurData: m.blurData,
    alt: m.alt,
  }));
}
