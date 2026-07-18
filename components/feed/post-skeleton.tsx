import { Skeleton } from "@/components/ui/skeleton";

export function PostSkeleton() {
  return (
    <div className="border-b py-3 sm:rounded-2xl sm:border sm:py-0">
      <div className="flex items-center gap-3 px-4 py-3">
        <Skeleton className="size-9 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
      <Skeleton className="aspect-[4/5] w-full rounded-none sm:rounded-xl" />
      <div className="space-y-2 px-4 py-3">
        <div className="flex items-center gap-5">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="size-6 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-3/4" />
      </div>
    </div>
  );
}
