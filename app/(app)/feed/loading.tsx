import { PostSkeleton } from "@/components/feed/post-skeleton";

export default function FeedLoading() {
  return (
    <div className="space-y-3 py-3 sm:space-y-5 sm:py-5" aria-busy>
      <PostSkeleton />
      <PostSkeleton />
    </div>
  );
}
