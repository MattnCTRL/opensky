"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Goes back to wherever the user came from (feed, profile grid, studio),
 * falling back to /feed on a fresh tab or deep link.
 */
export function BackButton({ fallback = "/feed" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="text-muted-foreground hover:text-foreground -m-2 inline-flex items-center gap-1 p-2 text-sm"
    >
      <ArrowLeft className="size-4" /> Back
    </button>
  );
}
