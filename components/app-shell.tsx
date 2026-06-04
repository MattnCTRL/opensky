"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlusSquare, LayoutGrid, Newspaper, Map } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountMenu } from "@/components/account-menu";
import { BrandMark } from "@/components/brand/logo";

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
  const isOwner = user?.role === "owner";

  const navItems = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/feed", label: "Feed", icon: Newspaper },
    { href: "/journey", label: "Map", icon: Map },
    { href: "/profile", label: "Profile", icon: LayoutGrid },
    ...(isOwner
      ? [{ href: "/studio", label: "New", icon: PlusSquare }]
      : []),
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-3 px-4">
          <Link
            href="/home"
            className="text-foreground hover:text-foreground/80 shrink-0 transition-colors"
          >
            <BrandMark size={20} className="text-base" />
          </Link>
          {/* Desktop primary nav (mobile uses the bottom bar below). */}
          <nav className="hidden items-center gap-0.5 sm:flex">
            {navItems.map(({ href, label }) => {
              const active =
                pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-muted text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <AccountMenu user={user} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-0 pb-24 sm:px-4 sm:pb-10">
        {children}
      </main>

      <nav
        className="bg-background/90 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md sm:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex h-16 max-w-xl items-stretch justify-around">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("size-6", active && "fill-foreground/10")}
                />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
