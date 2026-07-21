"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/lib/media-types";

export type { MediaItem };

/* Session-wide sound preference shared by every video, Instagram-style. */
let soundOn = false;
const soundListeners = new Set<() => void>();
function subscribeSound(fn: () => void) {
  soundListeners.add(fn);
  return () => soundListeners.delete(fn);
}
function getSoundOn() {
  return soundOn;
}
function getSoundOnServer() {
  return false;
}
function setSoundOn(v: boolean) {
  soundOn = v;
  for (const fn of soundListeners) fn();
}

/* Only one video plays at a time. */
let playingVideo: HTMLVideoElement | null = null;
function claimPlayback(el: HTMLVideoElement) {
  if (playingVideo && playingVideo !== el) playingVideo.pause();
  playingVideo = el;
}
function releasePlayback(el: HTMLVideoElement) {
  if (playingVideo === el) playingVideo = null;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}
function getReducedMotionServer() {
  return false;
}

/**
 * Muted, looping autoplay while ≥50% visible; tap (or the corner button)
 * toggles sound. Users preferring reduced motion get plain controls instead.
 */
function AutoplayVideo({
  m,
  withControls,
}: {
  m: MediaItem;
  withControls: boolean;
}) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const sound = React.useSyncExternalStore(
    subscribeSound,
    getSoundOn,
    getSoundOnServer,
  );
  const reducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotionServer,
  );

  React.useEffect(() => {
    const el = ref.current;
    if (el && !withControls) el.muted = !sound;
  }, [sound, withControls]);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    if (withControls) {
      // Detail page: autoplay muted once, then get out of the way — the
      // native controls own play/pause/mute from there.
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          el.muted = true;
          claimPlayback(el);
          el.play().catch(() => {});
        },
        { threshold: 0.5 },
      );
      io.observe(el);
      return () => {
        io.disconnect();
        releasePlayback(el);
      };
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // The muted DOM property must be set before play() for mobile
          // autoplay policies — the React prop alone isn't reliable.
          el.muted = !getSoundOn();
          claimPlayback(el);
          el.play().catch(() => {
            // Unmuted programmatic play is blocked (iOS/Safari). Fall back
            // to muted so the video never freezes on its poster.
            el.muted = true;
            if (getSoundOn()) setSoundOn(false);
            el.play().catch(() => {});
          });
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.pause();
      releasePlayback(el);
    };
  }, [reducedMotion, withControls]);

  const interactive = !withControls && !reducedMotion;
  const onVideoClick = (e: React.MouseEvent) => {
    // The feed card wraps media in a Link — a tap should toggle sound (or,
    // in controls mode, operate the native controls), never navigate.
    e.preventDefault();
    e.stopPropagation();
    if (interactive) setSoundOn(!getSoundOn());
  };

  return (
    <>
      <video
        ref={ref}
        src={m.url}
        poster={m.posterUrl ?? undefined}
        loop
        muted
        playsInline
        preload="metadata"
        controls={withControls || reducedMotion}
        aria-label={m.alt ?? "Video"}
        className="absolute inset-0 size-full bg-black object-contain"
        onClick={interactive ? onVideoClick : undefined}
      />
      {interactive && (
        <button
          type="button"
          onClick={onVideoClick}
          aria-label={sound ? "Mute" : "Unmute"}
          className="absolute right-3 bottom-3 z-10 grid size-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-transform active:scale-90"
        >
          {sound ? (
            <Volume2 className="size-4" />
          ) : (
            <VolumeX className="size-4" />
          )}
        </button>
      )}
    </>
  );
}

/**
 * One aspect ratio for the whole carousel (from the first item) so the card
 * height never jumps mid-swipe. Clamped only at the extremes (taller than a
 * 3:4 phone portrait, or wider than 1.91:1) to keep cards a sane shape; images
 * are shown with object-contain, so this only affects the frame, never crops
 * the photo.
 */
function carouselAspect(media: MediaItem[]): string {
  const m = media[0];
  if (!m?.width || !m?.height) return "0.8";
  return String(Math.min(1.91, Math.max(0.75, m.width / m.height)));
}

function Slide({
  m,
  aspectRatio,
  priority,
  videoControls,
}: {
  m: MediaItem;
  aspectRatio: string;
  priority: boolean;
  videoControls: boolean;
}) {
  return (
    <div
      className="bg-muted relative w-full shrink-0 snap-center overflow-hidden sm:rounded-xl"
      style={{ aspectRatio }}
    >
      {m.kind === "video" ? (
        <AutoplayVideo m={m} withControls={videoControls} />
      ) : (
        <Image
          src={m.url}
          alt={m.alt ?? ""}
          fill
          sizes="(max-width: 640px) 100vw, 576px"
          preload={priority}
          placeholder={m.blurData ? "blur" : "empty"}
          blurDataURL={m.blurData ?? undefined}
          // Contain, not cover: show the whole photo as uploaded rather than
          // cropping/zooming it to fill a fixed frame. Set via `style` (not
          // just a class) so next/image sizes the blur placeholder to match,
          // avoiding a cover→contain "pop" when the sharp image loads.
          style={{ objectFit: "contain" }}
        />
      )}
    </div>
  );
}

export function MediaCarousel({
  media,
  priority = false,
  videoControls = false,
}: {
  media: MediaItem[];
  priority?: boolean;
  /** Show native video controls (post detail page). */
  videoControls?: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);

  if (media.length === 0) return null;

  const aspectRatio = carouselAspect(media);

  if (media.length === 1) {
    return (
      <Slide
        m={media[0]}
        aspectRatio={aspectRatio}
        priority={priority}
        videoControls={videoControls}
      />
    );
  }

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setActive(
      Math.max(
        0,
        Math.min(
          media.length - 1,
          Math.round(el.scrollLeft / el.clientWidth),
        ),
      ),
    );
  };

  // Inside the feed card's Link — swallow the click so it doesn't navigate.
  function scrollToSlide(e: React.MouseEvent, i: number) {
    e.preventDefault();
    e.stopPropagation();
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div
      className="group relative"
      role="group"
      aria-roledescription="carousel"
      aria-label={`Media, ${media.length} items`}
    >
      <div
        ref={ref}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {media.map((m, i) => (
          <Slide
            key={m.id}
            m={m}
            aspectRatio={aspectRatio}
            priority={priority && i === 0}
            videoControls={videoControls}
          />
        ))}
      </div>

      <div
        aria-live="polite"
        className="bg-foreground/60 text-background pointer-events-none absolute top-3 right-3 rounded-full px-2 py-0.5 text-xs font-medium"
      >
        {active + 1}/{media.length}
      </div>

      {active > 0 && (
        <button
          type="button"
          onClick={(e) => scrollToSlide(e, active - 1)}
          aria-label="Previous slide"
          className="absolute top-1/2 left-2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 sm:grid"
        >
          <ChevronLeft className="size-5" />
        </button>
      )}
      {active < media.length - 1 && (
        <button
          type="button"
          onClick={(e) => scrollToSlide(e, active + 1)}
          aria-label="Next slide"
          className="absolute top-1/2 right-2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 sm:grid"
        >
          <ChevronRight className="size-5" />
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {media.map((m, i) => (
          <button
            key={m.id}
            type="button"
            onClick={(e) => scrollToSlide(e, i)}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === active ? "true" : undefined}
            className="pointer-events-auto grid size-4 place-items-center"
          >
            <span
              className={cn(
                "size-1.5 rounded-full transition-all",
                i === active ? "bg-white" : "bg-white/50",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
