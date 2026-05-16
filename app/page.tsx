import Link from "next/link";
import Image from "next/image";
import { Mail, ExternalLink, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { getLandingMedia, getPublishedCount } from "@/lib/queries";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [media, count] = await Promise.all([
    getLandingMedia(8),
    getPublishedCount(),
  ]);
  const initials = siteConfig.name.slice(0, 2).toUpperCase();

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-6 py-5">
        <span className="text-sm font-semibold tracking-tight">
          @{siteConfig.handle}
        </span>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 pb-16">
        <section className="flex flex-col items-center text-center">
          <Avatar className="size-24">
            <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
          </Avatar>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {siteConfig.name}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-md text-lg text-pretty">
            {siteConfig.tagline}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              render={<Link href="/feed" />}
              size="lg"
              className="h-12 px-8"
            >
              View posts <ArrowRight className="size-4" />
            </Button>
            <Button
              render={<Link href="/signin" />}
              size="lg"
              variant="outline"
              className="h-12 px-8"
            >
              Sign in to comment
            </Button>
          </div>

          {count > 0 && (
            <p className="text-muted-foreground mt-4 text-xs">
              {count} {count === 1 ? "post" : "posts"} and counting
            </p>
          )}
        </section>

        {media.length > 0 && (
          <section className="mt-14">
            <div className="grid grid-cols-4 gap-1 sm:gap-2">
              {media.map((post) => {
                const cover = post.media[0];
                if (!cover) return null;
                const src =
                  cover.kind === "video"
                    ? (cover.posterUrl ?? cover.url)
                    : cover.url;
                return (
                  <Link
                    key={post.id}
                    href={`/p/${post.id}`}
                    className="bg-muted relative aspect-square overflow-hidden rounded-lg"
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 25vw, 160px"
                      placeholder={cover.blurData ? "blur" : "empty"}
                      blurDataURL={cover.blurData ?? undefined}
                      className="object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </Link>
                );
              })}
            </div>
            <Link
              href="/feed"
              className="text-muted-foreground hover:text-foreground mt-4 inline-flex items-center gap-1 text-sm"
            >
              See everything <ArrowRight className="size-3.5" />
            </Link>
          </section>
        )}

        <section className="mt-16 border-t pt-8">
          <p className="text-muted-foreground max-w-lg text-sm leading-relaxed text-pretty">
            {siteConfig.description}
          </p>
          {(siteConfig.links.instagram || siteConfig.links.email) && (
            <div className="mt-5 flex items-center gap-5 text-sm">
              {siteConfig.links.instagram && (
                <a
                  href={siteConfig.links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="size-4" /> Instagram
                </a>
              )}
              {siteConfig.links.email && (
                <a
                  href={`mailto:${siteConfig.links.email}`}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
                >
                  <Mail className="size-4" /> Email
                </a>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="text-muted-foreground/60 mx-auto w-full max-w-2xl px-6 py-8 text-xs">
        © {new Date().getFullYear()} {siteConfig.name}
      </footer>
    </div>
  );
}
