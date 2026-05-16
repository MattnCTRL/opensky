"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pin, PinOff, Trash2, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  deletePost,
  togglePin,
  setPostStatus,
} from "@/app/(app)/studio/actions";

export type ManagerPost = {
  id: string;
  status: "draft" | "scheduled" | "published" | "archived";
  pinned: boolean;
  caption: string | null;
  cover: { url: string; kind: "image" | "video"; posterUrl: string | null } | null;
};

export function PostManager({ posts }: { posts: ManagerPost[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState<ManagerPost | null>(null);

  async function run(id: string, fn: () => Promise<unknown>) {
    setBusy(id);
    try {
      await fn();
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  if (posts.length === 0) {
    return (
      <p className="text-muted-foreground px-4 py-8 text-center text-sm">
        Your posts will appear here once you create one.
      </p>
    );
  }

  return (
    <div className="divide-y">
      {posts.map((post) => {
        const thumb =
          post.cover?.kind === "video"
            ? (post.cover.posterUrl ?? post.cover.url)
            : post.cover?.url;
        return (
          <div key={post.id} className="flex items-center gap-3 px-4 py-3">
            <div className="bg-muted relative size-14 shrink-0 overflow-hidden rounded-lg">
              {thumb && (
                <Image
                  src={thumb}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                {post.caption || (
                  <span className="text-muted-foreground italic">
                    No caption
                  </span>
                )}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge
                  variant={
                    post.status === "published" ? "default" : "secondary"
                  }
                  className="capitalize"
                >
                  {post.status}
                </Badge>
                {post.pinned && (
                  <Badge variant="outline" className="gap-1">
                    <Pin className="size-3" /> Pinned
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {busy === post.id ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="View"
                    render={<Link href={`/p/${post.id}`} />}
                  >
                    <Eye className="size-4" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={post.pinned ? "Unpin" : "Pin"}
                    onClick={() => run(post.id, () => togglePin(post.id))}
                  >
                    {post.pinned ? (
                      <PinOff className="size-4" />
                    ) : (
                      <Pin className="size-4" />
                    )}
                  </Button>
                  {post.status === "published" ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() =>
                        run(post.id, () =>
                          setPostStatus(post.id, "archived"),
                        )
                      }
                    >
                      Archive
                    </Button>
                  ) : (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() =>
                        run(post.id, () =>
                          setPostStatus(post.id, "published"),
                        )
                      }
                    >
                      Publish
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Delete"
                    onClick={() => setConfirm(post)}
                  >
                    <Trash2 className="text-destructive size-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        );
      })}

      <Dialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              This permanently removes the post, its media, and all comments.
              This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={<Button variant="outline">Cancel</Button>}
            />
            <Button
              variant="destructive"
              onClick={() => {
                const target = confirm;
                setConfirm(null);
                if (target) run(target.id, () => deletePost(target.id));
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
