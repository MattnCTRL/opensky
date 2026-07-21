"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { initials } from "@/lib/utils";
import { safeExternalUrl } from "@/lib/url";
import { likeKey, useLikeState } from "@/lib/like-store";
import { listPostLikers } from "@/app/(app)/social-actions";
import type { Liker } from "@/lib/social-queries";

/**
 * Instagram-style "N likes" label. The count shares optimistic state with the
 * heart (via the like store), so liking a post updates it instantly. Tapping
 * it opens the list of who liked (re-fetched each open so it stays fresh).
 */
export function LikedBy({
  postId,
  initialLiked,
  initialCount,
}: {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
}) {
  const { count } = useLikeState(
    likeKey("post", postId),
    initialLiked,
    initialCount,
  );
  const [open, setOpen] = React.useState(false);
  const [likers, setLikers] = React.useState<Liker[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function load() {
    // Only show the spinner on the very first load; later opens refresh
    // silently under the already-shown list.
    if (likers === null) setLoading(true);
    setError(null);
    try {
      const res = await listPostLikers(postId);
      if (res.ok) setLikers(res.likers);
      else setError(res.error);
    } catch {
      setError("Couldn't load likes.");
    } finally {
      setLoading(false);
    }
  }

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) void load();
  }

  if (count <= 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className="hover:text-muted-foreground text-sm font-semibold transition-colors"
      >
        {count.toLocaleString()} {count === 1 ? "like" : "likes"}
      </button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Likes</DialogTitle>
          </DialogHeader>

          {loading && (
            <div className="flex justify-center py-8">
              <Loader2 className="text-muted-foreground size-5 animate-spin" />
            </div>
          )}

          {error && <p className="text-destructive py-4 text-sm">{error}</p>}

          {likers && likers.length === 0 && !loading && (
            <p className="text-muted-foreground py-4 text-sm">No likes yet.</p>
          )}

          {likers && likers.length > 0 && (
            <ul className="-mx-1 max-h-[60vh] space-y-1 overflow-y-auto">
              {likers.map((u) => {
                const href = safeExternalUrl(u.link);
                const avatar = u.avatarUrl ?? u.image;
                const name = u.name ?? "Someone";
                return (
                  <li
                    key={u.id}
                    className="flex items-center gap-3 rounded-lg px-1 py-1.5"
                  >
                    <Avatar className="size-9 shrink-0">
                      {avatar ? <AvatarImage src={avatar} alt="" /> : null}
                      <AvatarFallback className="text-xs">
                        {initials(u.name)}
                      </AvatarFallback>
                    </Avatar>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {name}
                      </a>
                    ) : (
                      <span className="truncate text-sm font-medium">
                        {name}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
