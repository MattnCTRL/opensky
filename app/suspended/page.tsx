import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = { title: "Account suspended" };

export default function SuspendedPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-sm">
        <Logo size={36} className="mx-auto" />
        <h1 className="mt-8 text-xl font-semibold">Your account is suspended</h1>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">
          This account no longer has access to {siteConfig.name}. If you think
          this is a mistake, reach out to the owner.
        </p>
      </div>
    </main>
  );
}
