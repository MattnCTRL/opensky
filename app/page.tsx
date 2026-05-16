import Link from "next/link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <div className="max-w-md">
        <p className="text-muted-foreground text-sm">@{siteConfig.handle}</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance">
          {siteConfig.name}
        </h1>
        <p className="text-muted-foreground mt-4 text-pretty">
          {siteConfig.tagline}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button render={<Link href="/feed" />} size="lg">
            View posts
          </Button>
          <Button
            render={<Link href="/signin" />}
            size="lg"
            variant="outline"
          >
            Sign in to comment
          </Button>
        </div>
        <p className="text-muted-foreground/70 mt-12 text-xs">
          Landing page placeholder — full design lands in Phase 4.
        </p>
      </div>
    </main>
  );
}
