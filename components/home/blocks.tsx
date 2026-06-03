import Link from "next/link";
import Image from "next/image";
import type { Block } from "@/lib/profile-config";
import { PostsWall } from "@/components/home/posts-wall";
import { Embed } from "@/components/home/embed";
import { HtmlBlock } from "@/components/home/html-block";
import { Guestbook, type GuestEntry } from "@/components/home/guestbook";

type WallPost = React.ComponentProps<typeof PostsWall>["posts"][number];

export type BlockContext = {
  wallPosts: WallPost[];
  guestEntries: GuestEntry[];
  viewer: { id: string; role: "owner" | "friend" } | null;
};

function Panel({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="home-panel overflow-hidden">
      {title && (
        <div className="home-panel-title px-4 py-1.5 text-sm">{title}</div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function BlockView({
  block,
  ctx,
}: {
  block: Block;
  ctx: BlockContext;
}) {
  switch (block.type) {
    case "about":
      return (
        <Panel title={block.title ?? "About"}>
          <p className="text-sm whitespace-pre-wrap text-white/90">
            {block.body || "…"}
          </p>
        </Panel>
      );

    case "marquee":
      return (
        <div className="home-marquee home-panel px-0 py-2 text-sm text-white">
          <span>{block.text}</span>
        </div>
      );

    case "top8":
      return (
        <Panel title={block.title ?? "Top 8"}>
          <div className="grid grid-cols-4 gap-3">
            {block.items.length === 0 && (
              <p className="col-span-4 text-sm text-white/50">
                No friends added yet.
              </p>
            )}
            {block.items.map((it, i) => {
              const inner = (
                <>
                  <div className="relative aspect-square overflow-hidden rounded-md bg-black/40">
                    {it.imageUrl ? (
                      <Image
                        src={it.imageUrl}
                        alt={it.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-lg">
                        ✦
                      </div>
                    )}
                  </div>
                  <p className="mt-1 truncate text-center text-xs text-white">
                    {it.name}
                  </p>
                </>
              );
              return it.url ? (
                <a
                  key={i}
                  href={it.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {inner}
                </a>
              ) : (
                <div key={i}>{inner}</div>
              );
            })}
          </div>
        </Panel>
      );

    case "links":
      return (
        <Panel title={block.title ?? "Links"}>
          <div className="flex flex-wrap gap-2">
            {block.items.map((l, i) => (
              <a
                key={i}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-white/25 px-3 py-1 text-sm text-white hover:bg-white/10"
              >
                {l.label}
              </a>
            ))}
          </div>
        </Panel>
      );

    case "postsWall":
      return (
        <Panel title={block.title ?? "My posts"}>
          <PostsWall
            posts={ctx.wallPosts.slice(0, block.limit)}
            layout={block.layout}
          />
        </Panel>
      );

    case "embed":
      return (
        <Panel title={block.title}>
          <Embed provider={block.provider} url={block.url} />
        </Panel>
      );

    case "guestbook":
      return (
        <Panel title={block.title ?? "Guestbook"}>
          <Guestbook entries={ctx.guestEntries} viewer={ctx.viewer} />
        </Panel>
      );

    case "html":
      return (
        <Panel title={block.title}>
          <HtmlBlock html={block.html} />
        </Panel>
      );

    default:
      return null;
  }
}

export { Panel };
export function FeedLink() {
  return (
    <Link
      href="/feed"
      className="rounded-full px-4 py-1.5 text-sm font-bold text-black"
      style={{ background: "var(--haccent)" }}
    >
      Enter the feed →
    </Link>
  );
}
