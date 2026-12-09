import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Images, Play, Mail, ExternalLink } from "lucide-react";
import { getProfileGrid, getPublishedCount } from "@/lib/queries";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth";
import { ProfileActions } from "@/components/profile/profile-actions";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [grid, count, user] = await Promise.all([
    getProfileGrid(),
    getPublishedCount(),
    getCurrentUser(),
  ]);
  return (
    <div>
      <section className="flex flex-col items-center gap-4 px-6 py-8 text-center">
        <Avatar className="bg-muted size-20">
          <AvatarFallback className="bg-transparent">
            <Logo size={36} strokeWidth={5} className="text-foreground" />
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-serif text-2xl font-medium tracking-tight">
            {siteConfig.name}
          </h1>
          <p className="text-muted-foreground text-sm">@{siteConfig.handle}</p>
        </div>
        <p className="text-muted-foreground max-w-sm text-sm text-pretty">
          {siteConfig.description}
        </p>
        <div className="flex items-center gap-6 text-sm">
          <span>
            <strong>{count}</strong>{" "}
            <span className="text-muted-foreground">
              {count === 1 ? "post" : "posts"}
            </span>
          </span>
          {siteConfig.links.instagram && (
            <a
              href={siteConfig.links.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
              <ExternalLink className="size-4" /> Instagram
            </a>
          )}
          {siteConfig.links.email && (
            <a
              href={`mailto:${siteConfig.links.email}`}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
              <Mail className="size-4" /> Email
            </a>
          )}
        </div>
        {user && <ProfileActions isOwner={user.role === "owner"} />}
      </section>

      {grid.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center text-sm">
          No posts yet.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
          {grid.map((post) => {
            const cover = post.media[0];
            return (
              <Link
                key={post.id}
                href={`/p/${post.id}`}
                className="bg-muted relative aspect-square overflow-hidden"
              >
                {cover && (
                  <Image
                    src={
                      cover.kind === "video"
                        ? (cover.posterUrl ?? cover.url)
                        : cover.url
                    }
                    alt={cover.alt ?? ""}
                    fill
                    sizes="(max-width: 640px) 33vw, 192px"
                    placeholder={cover.blurData ? "blur" : "empty"}
                    blurDataURL={cover.blurData ?? undefined}
                    className="object-cover transition-opacity hover:opacity-90"
                  />
                )}
                {post.type === "carousel" && (
                  <Images className="absolute top-1.5 right-1.5 size-4 text-white drop-shadow" />
                )}
                {post.type === "video" && (
                  <Play className="absolute top-1.5 right-1.5 size-4 fill-white text-white drop-shadow" />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
