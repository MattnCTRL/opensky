import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-sm">
        <Logo size={36} className="mx-auto" />
        <h1 className="mt-8 text-xl font-semibold">Lost the trail</h1>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">
          This page isn&apos;t on the map. Let&apos;s get you back.
        </p>
        <div className="mt-6">
          <Button render={<Link href="/feed" />}>Back to the feed</Button>
        </div>
      </div>
    </main>
  );
}
