import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MapPin, MessageCircle, Pin } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MediaCarousel } from "@/components/media/media-carousel";
import { LikeButton } from "@/components/social/like-button";
import { toMediaItems } from "@/lib/media-types";
import { siteConfig } from "@/lib/site-config";
import type { FeedPost } from "@/lib/queries";
import type { PostEngagement } from "@/lib/social-queries";

export function PostCard({
  post,
  engagement,
  canInteract,
  priority = false,
}: {
  post: FeedPost;
  engagement: PostEngagement;
  canInteract: boolean;
  priority?: boolean;
}) {
  const when = post.publishedAt ?? post.createdAt;
  const initials = siteConfig.name.slice(0, 2).toUpperCase();

  return (
    <article className="border-b py-3 sm:rounded-2xl sm:border sm:py-0">
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar className="size-9">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-tight font-semibold">
            {siteConfig.name}
          </p>
          <p className="text-muted-foreground flex items-center gap-1 text-xs">
            <time dateTime={new Date(when).toISOString()}>
              {formatDistanceToNow(new Date(when), { addSuffix: true })}
            </time>
            {post.location && (
              <>
                <span aria-hidden>·</span>
                <MapPin className="size-3" />
                <span className="truncate">{post.location}</span>
              </>
            )}
          </p>
        </div>
        {post.pinned && (
          <Pin className="text-muted-foreground size-4" aria-label="Pinned" />
        )}
      </header>

      <Link href={`/p/${post.id}`} className="block">
        <MediaCarousel media={toMediaItems(post.media)} priority={priority} />
      </Link>

      <div className="space-y-2 px-4 py-3">
        <div className="flex items-center gap-5">
          <LikeButton
            target="post"
            targetId={post.id}
            revalidate="/feed"
            initialLiked={engagement.viewerLiked}
            initialCount={engagement.likes}
            canInteract={canInteract}
          />
          <Link
            href={`/p/${post.id}#comments`}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
          >
            <MessageCircle className="size-5" />
            {engagement.comments > 0 && (
              <span className="tabular-nums">{engagement.comments}</span>
            )}
          </Link>
        </div>
        {post.caption && (
          <p className="text-sm whitespace-pre-wrap">
            <span className="font-semibold">{siteConfig.handle}</span>{" "}
            {post.caption}
          </p>
        )}
        <Link
          href={`/p/${post.id}`}
          className="text-muted-foreground hover:text-foreground block text-sm"
        >
          View post
        </Link>
      </div>
    </article>
  );
}
