import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getProfileConfig, getWallPosts, getGuestbook } from "@/lib/profile-queries";
import { requireUser } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";
import { AccountMenu } from "@/components/account-menu";
import { SparkleCursor } from "@/components/home/sparkle-cursor";
import { MusicPlayer } from "@/components/home/music-player";
import { BlockView, FeedLink, type BlockContext } from "@/components/home/blocks";
import { Logo } from "@/components/brand/logo";
import type { Background } from "@/lib/profile-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: siteConfig.tagline,
};

function bgClass(b: Background): string {
  switch (b.type) {
    case "solid":
      return "home-bg-solid";
    case "gradient":
      return "home-bg-gradient";
    case "image":
      return "home-bg-image";
    case "pattern":
      return `home-bg-pattern-${b.pattern}`;
    case "animated":
      return b.animated === "gradient"
        ? "home-bg-gradient-anim"
        : `home-bg-${b.animated}`;
    default:
      return "home-bg-solid";
  }
}

const FONT_CLASS: Record<string, string> = {
  retro: "home-font-retro",
  mono: "home-font-mono",
  serif: "home-font-serif",
  system: "",
};

export default async function Home() {
  const [config, wallPosts, guest, user] = await Promise.all([
    getProfileConfig(),
    getWallPosts(60),
    getGuestbook(100),
    requireUser("/home"),
  ]);

  const { theme } = config;
  const viewer = user ? { id: user.id, role: user.role } : null;

  const ctx: BlockContext = {
    wallPosts,
    guestEntries: guest.map((g) => ({
      id: g.id,
      body: g.body,
      createdAt: g.createdAt,
      author: g.author,
    })),
    viewer,
  };

  const rootStyle = {
    "--hb1": theme.background.color1,
    "--hb2": theme.background.color2,
    "--haccent": theme.accent,
  } as React.CSSProperties;

  const bgStyle =
    theme.background.type === "image" && theme.background.imageUrl
      ? { backgroundImage: `url(${theme.background.imageUrl})` }
      : undefined;

  return (
    <div
      className={`home-root ${FONT_CLASS[theme.font] ?? ""} ${
        theme.crtOverlay ? "home-crt" : ""
      }`}
      style={rootStyle}
    >
      <div className={`home-bg ${bgClass(theme.background)}`} style={bgStyle} />

      {theme.cursorSparkle && <SparkleCursor color={theme.accent} />}

      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2 px-4 py-4">
        <Link
          href="/"
          aria-label={`Back to ${siteConfig.name}`}
          title={`Back to ${siteConfig.name}`}
          className="inline-flex items-center gap-2 rounded-full border border-white/30 px-3 py-1.5 text-sm text-white transition-colors hover:bg-white/10"
        >
          <Logo size={16} strokeWidth={6} className="text-white" />
          <span className="hidden sm:inline">{siteConfig.name}</span>
          <span className="sm:hidden">Home</span>
        </Link>
        <div className="flex items-center gap-2">
          <FeedLink />
          {user?.role === "owner" && (
            <Link
              href="/studio?tab=home"
              className="rounded-full border border-white/30 px-3 py-1.5 text-sm text-white hover:bg-white/10"
            >
              Customize
            </Link>
          )}
          <AccountMenu
            user={
              user
                ? { name: user.name, image: user.image, role: user.role }
                : null
            }
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-28">
        <section className="home-panel flex flex-col items-center gap-3 p-6 text-center text-white sm:flex-row sm:text-left">
          <div className="relative size-28 shrink-0 overflow-hidden rounded-xl border-2 border-white/30 bg-black/40">
            {config.avatarUrl ? (
              <Image
                src={config.avatarUrl}
                alt={config.displayName}
                fill
                sizes="112px"
                className="object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center text-3xl">
                {config.displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold break-words">
              {config.displayName}
            </h1>
            <p className="mt-1 text-sm text-white/80">{config.headline}</p>
            {config.mood && (
              <p className="mt-2 text-xs text-white/60">
                mood: {config.mood}
              </p>
            )}
          </div>
        </section>

        {config.blocks.map((block) => (
          <BlockView key={block.id} block={block} ctx={ctx} />
        ))}

        <footer className="pt-4 text-center text-xs text-white/50">
          © {new Date().getFullYear()} {config.displayName} ·{" "}
          <Link href="/feed" className="underline">
            the feed
          </Link>
        </footer>
      </main>

      <MusicPlayer
        url={config.music.url}
        title={config.music.title}
        autoplay={config.music.autoplay}
      />
    </div>
  );
}
