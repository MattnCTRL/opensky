"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadFeedAfter } from "@/app/(app)/feed/actions";
import type { FeedCursor } from "@/lib/queries";

/**
 * Module-level cache so navigating into a post and back restores the
 * already-loaded pages (and the scroll height with them). Keyed by the
 * initial cursor: when page 0 changes (new post published, refresh), the
 * key changes and stale pages are dropped instead of duplicated.
 */
type CachedFeed = {
  key: string;
  pages: React.ReactNode[];
  cursor: FeedCursor | null;
  hasNext: boolean;
};
let feedCache: CachedFeed | null = null;

/**
 * Appends server-rendered feed pages as the sentinel nears the viewport.
 * The first page arrives server-rendered from the route itself; subsequent
 * pages are keyset-paginated so mid-scroll publishes can't duplicate posts.
 */
export function FeedInfinite({
  initialCursor,
  initialHasNext,
}: {
  initialCursor: FeedCursor;
  initialHasNext: boolean;
}) {
  const key = `${initialCursor.id}:${initialCursor.publishedAt ?? ""}`;
  const cached = feedCache?.key === key ? feedCache : null;

  const [pages, setPages] = React.useState<React.ReactNode[]>(
    cached?.pages ?? [],
  );
  const [hasNext, setHasNext] = React.useState(
    cached?.hasNext ?? initialHasNext,
  );
  const [error, setError] = React.useState(false);
  const cursorRef = React.useRef<FeedCursor | null>(
    cached?.cursor ?? initialCursor,
  );
  const loading = React.useRef(false);
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  const loadMore = React.useCallback(async () => {
    if (loading.current || !cursorRef.current) return;
    loading.current = true;
    try {
      const res = await loadFeedAfter(cursorRef.current);
      cursorRef.current = res.nextCursor;
      setPages((prev) => {
        const next = [...prev, res.nodes];
        feedCache = {
          key,
          pages: next,
          cursor: res.nextCursor,
          hasNext: res.hasNext,
        };
        return next;
      });
      setHasNext(res.hasNext);
      setError(false);
    } catch {
      setError(true);
    } finally {
      loading.current = false;
    }
  }, [key]);

  React.useEffect(() => {
    if (!hasNext || error) return;
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNext, error, loadMore]);

  return (
    <>
      {pages.map((nodes, i) => (
        <React.Fragment key={i}>{nodes}</React.Fragment>
      ))}
      {error ? (
        <div className="flex justify-center py-6">
          <Button variant="ghost" size="sm" onClick={() => void loadMore()}>
            Couldn&apos;t load more — tap to retry
          </Button>
        </div>
      ) : hasNext ? (
        <div ref={sentinelRef} className="flex justify-center py-6">
          <Loader2 className="text-muted-foreground size-5 animate-spin" />
        </div>
      ) : null}
    </>
  );
}
