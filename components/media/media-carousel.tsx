"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/lib/media-types";

export type { MediaItem };

function aspect(m: MediaItem) {
  if (m.width && m.height) return `${m.width} / ${m.height}`;
  return "4 / 5";
}

function Slide({ m, priority }: { m: MediaItem; priority: boolean }) {
  return (
    <div
      className="bg-muted relative w-full shrink-0 snap-center overflow-hidden sm:rounded-xl"
      style={{ aspectRatio: aspect(m) }}
    >
      {m.kind === "video" ? (
        <video
          src={m.url}
          poster={m.posterUrl ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="absolute inset-0 size-full object-contain bg-black"
        />
      ) : (
        <Image
          src={m.url}
          alt={m.alt ?? ""}
          fill
          sizes="(max-width: 640px) 100vw, 576px"
          priority={priority}
          placeholder={m.blurData ? "blur" : "empty"}
          blurDataURL={m.blurData ?? undefined}
          className="object-cover"
        />
      )}
    </div>
  );
}

export function MediaCarousel({
  media,
  priority = false,
}: {
  media: MediaItem[];
  priority?: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);

  if (media.length === 0) return null;

  if (media.length === 1) {
    return <Slide m={media[0]} priority={priority} />;
  }

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {media.map((m, i) => (
          <Slide key={m.id} m={m} priority={priority && i === 0} />
        ))}
      </div>

      <div className="bg-foreground/60 text-background absolute top-3 right-3 rounded-full px-2 py-0.5 text-xs font-medium">
        {active + 1}/{media.length}
      </div>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {media.map((m, i) => (
          <span
            key={m.id}
            className={cn(
              "size-1.5 rounded-full transition-all",
              i === active ? "bg-white" : "bg-white/50",
            )}
          />
        ))}
      </div>
    </div>
  );
}
