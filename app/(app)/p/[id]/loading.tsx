import { Skeleton } from "@/components/ui/skeleton";
import { PostSkeleton } from "@/components/feed/post-skeleton";

export default function PostLoading() {
  return (
    <div className="pb-6" aria-busy>
      <div className="px-4 py-3">
        <Skeleton className="h-4 w-16" />
      </div>
      <PostSkeleton />
    </div>
  );
}
