import Link from "next/link";
import Image from "next/image";
import { Images, Play } from "lucide-react";

type WallPost = {
  id: string;
  caption: string | null;
  type: "photo" | "video" | "carousel";
  media: {
    url: string;
    kind: "image" | "video";
    posterUrl: string | null;
    blurData: string | null;
    alt: string | null;
  }[];
};

function cover(p: WallPost) {
  const m = p.media[0];
  if (!m) return null;
  return m.kind === "video" ? (m.posterUrl ?? m.url) : m.url;
}

export function PostsWall({
  posts,
  layout,
}: {
  posts: WallPost[];
  layout: "masonry" | "polaroid" | "grid";
}) {
  if (posts.length === 0) {
    return (
      <p className="text-sm text-white/50">No posts on the feed yet.</p>
    );
  }

  if (layout === "grid") {
    return (
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {posts.map((p) => {
          const src = cover(p);
          return (
            <Link
              key={p.id}
              href={`/p/${p.id}`}
              className="relative aspect-square overflow-hidden rounded-lg bg-black/40"
            >
              {src && (
                <Image
                  src={src}
                  alt={p.media[0]?.alt ?? ""}
                  fill
                  sizes="(max-width:640px) 33vw, 160px"
                  className="object-cover transition-transform hover:scale-110"
                />
              )}
            </Link>
          );
        })}
      </div>
    );
  }

  if (layout === "masonry") {
    return (
      <div className="columns-2 gap-2 sm:columns-3 [&>a]:mb-2">
        {posts.map((p) => {
          const src = cover(p);
          return (
            <Link
              key={p.id}
              href={`/p/${p.id}`}
              className="block overflow-hidden rounded-lg bg-black/40"
            >
              {src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt={p.media[0]?.alt ?? ""}
                  className="w-full transition-opacity hover:opacity-90"
                  loading="lazy"
                />
              )}
            </Link>
          );
        })}
      </div>
    );
  }

  // polaroid
  return (
    <div className="flex flex-wrap justify-center gap-4">
      {posts.map((p, i) => {
        const src = cover(p);
        const tilt = (i % 5) - 2;
        return (
          <Link
            key={p.id}
            href={`/p/${p.id}`}
            className="group block w-40 rounded-sm bg-white p-2 pb-8 shadow-xl transition-transform hover:z-10 hover:scale-105"
            style={{ rotate: `${tilt}deg` }}
          >
            <div className="relative aspect-square overflow-hidden bg-zinc-200">
              {src && (
                <Image
                  src={src}
                  alt={p.media[0]?.alt ?? ""}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              )}
              {p.type === "carousel" && (
                <Images className="absolute top-1 right-1 size-4 text-white drop-shadow" />
              )}
              {p.type === "video" && (
                <Play className="absolute top-1 right-1 size-4 fill-white text-white drop-shadow" />
              )}
            </div>
            <p className="mt-2 truncate text-center font-[cursive] text-xs text-zinc-700">
              {p.caption || "✦"}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
