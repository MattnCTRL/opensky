"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-sm">
        <Logo size={36} className="mx-auto" />
        <h1 className="mt-8 text-xl font-semibold">Something went off-route</h1>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">
          We hit a bump loading this. Try again in a moment.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" render={<Link href="/feed" />}>
            Go to the feed
          </Button>
        </div>
      </div>
    </main>
  );
}
