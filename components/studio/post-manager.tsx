"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pin, PinOff, Trash2, Eye, Loader2, Pencil, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  updatePost,
} from "@/app/(app)/studio/actions";

export type ManagerPost = {
  id: string;
  status: "draft" | "scheduled" | "published" | "archived";
  pinned: boolean;
  caption: string | null;
  location: string | null;
  cover: { url: string; kind: "image" | "video"; posterUrl: string | null } | null;
};

export function PostManager({ posts }: { posts: ManagerPost[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState<ManagerPost | null>(null);
  const [editing, setEditing] = React.useState<ManagerPost | null>(null);
  const [editCaption, setEditCaption] = React.useState("");
  const [editLocation, setEditLocation] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  function openEdit(post: ManagerPost) {
    setEditCaption(post.caption ?? "");
    setEditLocation(post.location ?? "");
    setEditing(post);
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await updatePost({
        id: editing.id,
        caption: editCaption.trim() || undefined,
        location: editLocation.trim() || undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setEditing(null);
      toast.success("Post updated");
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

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
                    aria-label="Edit caption and location"
                    onClick={() => openEdit(post)}
                  >
                    <Pencil className="size-4" />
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

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit post</DialogTitle>
            <DialogDescription>
              Fix the caption or location without losing likes and comments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-caption">Caption</Label>
              <Textarea
                id="edit-caption"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                rows={3}
                maxLength={5000}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-location">Location</Label>
              <div className="relative">
                <MapPin className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  id="edit-location"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="pl-9"
                  maxLength={200}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
            <Button onClick={saveEdit} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
