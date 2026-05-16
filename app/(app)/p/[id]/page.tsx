import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, MapPin } from "lucide-react";
import { getPostById } from "@/lib/queries";
import { getThread, getPostEngagement } from "@/lib/social-queries";
import { getCurrentUser } from "@/lib/auth";
import { MediaCarousel } from "@/components/media/media-carousel";
import { toMediaItems } from "@/lib/media-types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LikeButton } from "@/components/social/like-button";
import { CommentForm } from "@/components/social/comment-form";
import { CommentThread } from "@/components/social/comment-thread";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

function caption(text?: string | null, max = 140) {
  if (!text) return "";
  return text.length > max ? text.slice(0, max) + "…" : text;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) return { title: "Post not found" };
  const firstImage = post.media.find((m) => m.kind === "image");
  const title = caption(post.caption) || `A post by ${siteConfig.name}`;
  return {
    title,
    description: caption(post.caption, 200) || siteConfig.tagline,
    openGraph: {
      title,
      images: firstImage ? [{ url: firstImage.url }] : undefined,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const post = await getPostById(id, user?.role === "owner");
  if (!post) notFound();

  const [engagementMap, thread] = await Promise.all([
    getPostEngagement([post.id], user?.id),
    getThread(post.id, user?.id),
  ]);
  const eng = engagementMap.get(post.id) ?? {
    comments: 0,
    likes: 0,
    viewerLiked: false,
  };

  const canInteract = !!user && !user.banned;
  const formState = !user ? "signin" : user.banned ? "banned" : "ok";
  const signinHref = `/signin?callbackUrl=${encodeURIComponent(`/p/${post.id}`)}`;

  const when = post.publishedAt ?? post.createdAt;
  const initials = siteConfig.name.slice(0, 2).toUpperCase();

  return (
    <div className="pb-6">
      <div className="flex items-center gap-2 px-4 py-3">
        <Link
          href="/feed"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>
        {post.status !== "published" && (
          <span className="bg-muted text-muted-foreground ml-auto rounded-full px-2 py-0.5 text-xs">
            {post.status}
          </span>
        )}
      </div>

      <header className="flex items-center gap-3 px-4 pb-3">
        <Avatar className="size-9">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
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
                {post.location}
              </>
            )}
          </p>
        </div>
      </header>

      <MediaCarousel media={toMediaItems(post.media)} priority />

      <div className="flex items-center gap-5 px-4 py-3">
        <LikeButton
          target="post"
          targetId={post.id}
          revalidate={`/p/${post.id}`}
          initialLiked={eng.viewerLiked}
          initialCount={eng.likes}
          canInteract={canInteract}
        />
        <span className="text-muted-foreground text-sm">
          {eng.comments} {eng.comments === 1 ? "comment" : "comments"}
        </span>
      </div>

      {post.caption && (
        <p className="px-4 pb-4 text-sm whitespace-pre-wrap">
          <span className="font-semibold">{siteConfig.handle}</span>{" "}
          {post.caption}
        </p>
      )}

      <section id="comments" className="mt-2 border-t px-4 py-5">
        <h2 className="text-sm font-semibold">
          Comments {eng.comments > 0 && `(${eng.comments})`}
        </h2>
        <div className="mt-4">
          <CommentForm
            postId={post.id}
            state={formState}
            signinHref={signinHref}
          />
        </div>
        <CommentThread
          postId={post.id}
          nodes={thread}
          viewer={user ? { id: user.id, role: user.role } : null}
          canInteract={canInteract}
          formState={formState}
          signinHref={signinHref}
        />
      </section>
    </div>
  );
}
