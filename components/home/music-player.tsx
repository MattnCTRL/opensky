"use client";

import * as React from "react";
import { Play, Pause, Music2 } from "lucide-react";

export function MusicPlayer({
  url,
  title,
  autoplay,
}: {
  url: string;
  title: string;
  autoplay: boolean;
}) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);

  React.useEffect(() => {
    if (!autoplay) return;
    // Browsers block autoplay until a user gesture — start on first interaction.
    const start = () => {
      audioRef.current
        ?.play()
        .then(() => setPlaying(true))
        .catch(() => {});
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, [autoplay]);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      a.pause();
      setPlaying(false);
    }
  }

  if (!url) return null;

  return (
    <div className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/20 bg-black/70 px-4 py-2 text-white backdrop-blur-md">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause music" : "Play music"}
        className="grid size-8 place-items-center rounded-full"
        style={{ background: "var(--haccent)", color: "#000" }}
      >
        {playing ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4" />
        )}
      </button>
      <Music2 className="size-4 shrink-0 opacity-70" />
      <span className="max-w-[40vw] truncate text-xs">
        {title || "now playing"}
      </span>
      <audio ref={audioRef} src={url} loop preload="none" />
    </div>
  );
}
