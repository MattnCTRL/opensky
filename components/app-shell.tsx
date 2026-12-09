"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn, initials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/brand/logo";
import { NewPost } from "@/components/studio/new-post";

type ShellUser = {
  name?: string | null;
  image?: string | null;
  role: "owner" | "friend";
} | null;

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const onProfile = pathname === "/profile" || pathname === "/me";

  /** Tapping the logo while on the feed scrolls to top and refreshes. */
  const onLogoClick = (e: React.MouseEvent) => {
    if (pathname === "/feed") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header
        className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur-md"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-3 px-4">
          <Link
            href="/feed"
            onClick={onLogoClick}
            className="text-foreground hover:text-foreground/80 -m-2 shrink-0 p-2 transition-colors"
            aria-label="OpenSky feed"
          >
            <BrandMark size={20} className="text-base" />
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            {user ? (
              <Link
                href="/profile"
                aria-label="Profile"
                aria-current={onProfile ? "page" : undefined}
                className="focus-visible:ring-ring grid size-9 place-items-center rounded-full outline-none focus-visible:ring-2"
              >
                <Avatar
                  className={cn(
                    "size-8",
                    onProfile && "ring-foreground ring-offset-background ring-2 ring-offset-2",
                  )}
                >
                  {user.image ? <AvatarImage src={user.image} alt="" /> : null}
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
              </Link>
            ) : (
              <Button
                render={<Link href="/signin" />}
                nativeButton={false}
                size="sm"
                variant="outline"
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-0 pb-24 sm:px-4">
        {children}
      </main>

      {user?.role === "owner" && <NewPost />}
    </div>
  );
}
