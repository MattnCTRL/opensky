"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [pending, start] = React.useTransition();

  // Base state comes from the server; useOptimistic shows the new value
  // instantly and auto-reconciles when the action/refresh completes.
  const [state, setState] = React.useOptimistic(
    { liked: initialLiked, count: initialCount },
    (_prev, next: { liked: boolean; count: number }) => next,
  );

  function onClick() {
    if (!canInteract) {
      toast.error("Sign in to react.");
      return;
    }
    start(async () => {
      const nextLiked = !state.liked;
      setState({
        liked: nextLiked,
        count: state.count + (nextLiked ? 1 : -1),
      });
      const res = await toggleLike(target, targetId, revalidate);
      if (!res.ok) {
        toast.error(res.error);
      } else {
        router.refresh();
      }
    });
  }

  const iconSize = size === "sm" ? "size-4" : "size-6";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Unlike" : "Like"}
      className={cn(
        "text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors disabled:opacity-60",
        size === "sm" ? "text-xs" : "text-sm",
      )}
    >
      <Heart
        className={cn(
          iconSize,
          "transition-colors",
          state.liked && "fill-red-500 text-red-500",
        )}
      />
      {state.count > 0 && (
        <span className="tabular-nums">{state.count}</span>
      )}
    </button>
  );
}
