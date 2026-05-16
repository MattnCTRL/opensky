import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";
import { getFeed, hasNextFeedPage } from "@/lib/queries";
import { getPostEngagement } from "@/lib/social-queries";
import { getCurrentUser } from "@/lib/auth";
import { PostCard } from "@/components/feed/post-card";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { title: "Feed" };
export const dynamic = "force-dynamic";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(0, Number(pageParam) || 0);

  const [posts, hasNext, user] = await Promise.all([
    getFeed(page),
    hasNextFeedPage(page),
    getCurrentUser(),
  ]);

  const engagement = await getPostEngagement(
    posts.map((p) => p.id),
    user?.id,
  );
  const canInteract = !!user && !user.banned;

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
        <Camera className="text-muted-foreground size-10" />
        <h2 className="mt-4 text-lg font-semibold">Nothing here yet</h2>
        <p className="text-muted-foreground mt-1 text-sm text-pretty">
          {user?.role === "owner"
            ? "Share your first post — it'll show up right here."
            : `${siteConfig.name} hasn't posted yet. Check back soon.`}
        </p>
        {user?.role === "owner" && (
          <Button render={<Link href="/studio" />} className="mt-6">
            Create a post
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 py-3 sm:space-y-5 sm:py-5">
      {posts.map((post, i) => (
        <PostCard
          key={post.id}
          post={post}
          engagement={
            engagement.get(post.id) ?? {
              comments: 0,
              likes: 0,
              viewerLiked: false,
            }
          }
          canInteract={canInteract}
          priority={page === 0 && i === 0}
        />
      ))}

      <div className="flex items-center justify-between px-4 pt-2">
        {page > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            render={<Link href={`/feed?page=${page - 1}`} />}
          >
            ← Newer
          </Button>
        ) : (
          <span />
        )}
        {hasNext && (
          <Button
            variant="ghost"
            size="sm"
            render={<Link href={`/feed?page=${page + 1}`} />}
          >
            Older →
          </Button>
        )}
      </div>
    </div>
  );
}
