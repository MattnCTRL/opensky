"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleLike } from "@/app/(app)/social-actions";

export function LikeButton({
  target,
  targetId,
  revalidate,
  initialLiked,
  initialCount,
  canInteract,
  size = "default",
}: {
  target: "post" | "comment";
  targetId: string;
  revalidate: string;
  initialLiked: boolean;
  initialCount: number;
  canInteract: boolean;
  size?: "default" | "sm";
}) {
  const [, start] = React.useTransition();

  // Local override keyed to the props it was derived from. Infinite-scroll
  // cards keep frozen props forever, so the override must persist there;
  // when the server DOES deliver fresh props (page-0 refresh), the key
  // changes and server truth wins automatically. (useOptimistic would snap
  // back to the frozen props the moment the action settles.)
  const baseKey = `${initialLiked}:${initialCount}`;
  const [override, setOverride] = React.useState<{
    liked: boolean;
    count: number;
    base: string;
  } | null>(null);

  const state =
    override && override.base === baseKey
      ? override
      : { liked: initialLiked, count: initialCount };

  function onClick() {
    if (!canInteract) {
      toast.error("Sign in to react.");
      return;
    }
    const nextLiked = !state.liked;
    setOverride({
      liked: nextLiked,
      count: state.count + (nextLiked ? 1 : -1),
      base: baseKey,
    });
    start(async () => {
      const res = await toggleLike(target, targetId, revalidate);
      if (!res.ok) {
        setOverride(null);
        toast.error(res.error);
        return;
      }
      // Reconcile with the server's answer (double-taps, races).
      const liked = res.liked ?? nextLiked;
      setOverride({
        liked,
        count:
          initialCount + (liked === initialLiked ? 0 : liked ? 1 : -1),
        base: baseKey,
      });
    });
  }

  const iconSize = size === "sm" ? "size-4" : "size-6";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Unlike" : "Like"}
      className={cn(
        "text-muted-foreground hover:text-foreground -m-2 inline-flex items-center gap-1.5 p-2 transition-colors",
        size === "sm" ? "text-xs" : "text-sm",
      )}
    >
      <Heart
        // Remount on state flip so the pop animation restarts every like.
        key={state.liked ? "liked" : "unliked"}
        className={cn(
          iconSize,
          "transition-colors",
          state.liked && "heart-pop fill-red-500 text-red-500",
        )}
      />
      {state.count > 0 && (
        <span className="tabular-nums">{state.count}</span>
      )}
    </button>
  );
}
