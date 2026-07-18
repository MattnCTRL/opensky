import Link from "next/link";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";
import { requireUser } from "@/lib/auth";
import { getJourneySnapshot } from "@/lib/journey-queries";
import { JourneyMap } from "@/components/journey/journey-map";

export const metadata: Metadata = {
  title: "The Journey",
  description: `Follow ${siteConfig.name} across the country. See where the van is right now.`,
};

// Always reflect the latest fix.
export const dynamic = "force-dynamic";

export default async function JourneyPage() {
  await requireUser("/journey");
  const snapshot = await getJourneySnapshot();

  return (
    <main className="relative isolate h-[100dvh] w-full overflow-hidden">
      <JourneyMap initial={snapshot} />

      {/* Brand chrome floating over the map */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
      >
        <Link
          href="/feed"
          className="bg-background/85 text-foreground hover:bg-background pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium shadow-md backdrop-blur-md transition"
        >
          <Logo size={18} strokeWidth={5} className="text-foreground" />
          {siteConfig.name}
        </Link>
        <Link
          href="/feed"
          className="bg-background/85 text-foreground hover:bg-background pointer-events-auto rounded-full border px-3 py-1.5 text-sm shadow-md backdrop-blur-md transition"
        >
          The feed →
        </Link>
      </header>
    </main>
  );
}
