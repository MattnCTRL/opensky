import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div aria-busy>
      <div className="flex flex-col items-center gap-4 px-6 py-8">
        <Skeleton className="size-20 rounded-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-3.5 w-52" />
        <Skeleton className="h-3.5 w-24" />
      </div>
      <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
        {Array.from({ length: 9 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square rounded-none" />
        ))}
      </div>
    </div>
  );
}
