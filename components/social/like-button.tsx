"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleLike } from "@/app/(app)/social-actions";
import {
  likeKey,
  setLikeOverride,
  clearLikeOverride,
  useLikeState,
} from "@/lib/like-store";

export function LikeButton({
  target,
  targetId,
  revalidate,
  initialLiked,
  initialCount,
  canInteract,
  size = "default",
  showCount = true,
}: {
  target: "post" | "comment";
  targetId: string;
  revalidate: string;
  initialLiked: boolean;
  initialCount: number;
  canInteract: boolean;
  size?: "default" | "sm";
  /** Hide the inline count (e.g. posts show it via a separate "N likes"). */
  showCount?: boolean;
}) {
  const [, start] = React.useTransition();
  const key = likeKey(target, targetId);
  const base = `${initialLiked}:${initialCount}`;
  // Shared optimistic state so the heart and any "N likes" label agree, and
  // both persist on frozen infinite-scroll cards. Server truth wins whenever
  // fresh props change `base`.
  const state = useLikeState(key, initialLiked, initialCount);

  function onClick() {
    if (!canInteract) {
      toast.error("Sign in to react.");
      return;
    }
    const nextLiked = !state.liked;
    setLikeOverride(key, {
      liked: nextLiked,
      count: state.count + (nextLiked ? 1 : -1),
      base,
    });
    start(async () => {
      const res = await toggleLike(target, targetId, revalidate);
      if (!res.ok) {
        clearLikeOverride(key);
        toast.error(res.error);
        return;
      }
      // Reconcile with the server's authoritative answer.
      const liked = res.liked ?? nextLiked;
      setLikeOverride(key, {
        liked,
        count: initialCount + (liked === initialLiked ? 0 : liked ? 1 : -1),
        base,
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
      {showCount && state.count > 0 && (
        <span className="tabular-nums">{state.count}</span>
      )}
    </button>
  );
}
