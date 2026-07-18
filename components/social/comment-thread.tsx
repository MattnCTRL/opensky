"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Trash2, Ban, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LikeButton } from "@/components/social/like-button";
import { CommentForm } from "@/components/social/comment-form";
import { deleteComment, setBanned } from "@/app/(app)/social-actions";
import { safeExternalUrl } from "@/lib/url";
import { initials } from "@/lib/utils";
import type { CommentNode } from "@/lib/social-queries";

type Viewer = { id: string; role: "owner" | "friend" } | null;

function Comment({
  node,
  postId,
  viewer,
  canInteract,
  formState,
  signinHref,
  isReply = false,
}: {
  node: CommentNode;
  postId: string;
  viewer: Viewer;
  canInteract: boolean;
  formState: "ok" | "signin" | "banned";
  signinHref: string;
  isReply?: boolean;
}) {
  const router = useRouter();
  const [replying, setReplying] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const isOwner = viewer?.role === "owner";
  const isAuthor = viewer?.id === node.author.id;
  const canDelete = !node.deleted && (isOwner || isAuthor);
  const canBan =
    isOwner && node.author.role !== "owner" && !isAuthor;

  async function act(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    try {
      const res = await fn();
      if (!res.ok) toast.error(res.error ?? "Something went wrong");
      else router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-3">
      <Avatar className="size-8 shrink-0">
        {node.author.avatarUrl ?? node.author.image ? (
          <AvatarImage
            src={node.author.avatarUrl ?? node.author.image ?? ""}
            alt=""
          />
        ) : null}
        <AvatarFallback className="text-xs">
          {initials(node.author.name)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="text-sm">
          {(() => {
            const link = safeExternalUrl(node.author.link);
            const name = node.author.name ?? "Someone";
            return link ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="font-semibold hover:underline"
              >
                {name}
              </a>
            ) : (
              <span className="font-semibold">{name}</span>
            );
          })()}
          {node.author.role === "owner" && (
            <span className="bg-foreground text-background ml-1.5 rounded px-1 py-0.5 text-[10px] align-middle">
              author
            </span>
          )}
          {node.author.banned && isOwner && (
            <span className="text-destructive ml-1.5 text-[10px]">
              banned
            </span>
          )}{" "}
          <span className="whitespace-pre-wrap">
            {node.deleted ? (
              <span className="text-muted-foreground italic">
                comment deleted
              </span>
            ) : (
              node.body
            )}
          </span>
        </div>

        <div className="text-muted-foreground mt-1 flex items-center gap-4 text-xs">
          <time dateTime={new Date(node.createdAt).toISOString()}>
            {formatDistanceToNow(new Date(node.createdAt), {
              addSuffix: true,
            })}
          </time>
          {!node.deleted && (
            <LikeButton
              target="comment"
              targetId={node.id}
              revalidate={`/p/${postId}`}
              initialLiked={node.viewerLiked}
              initialCount={node.likeCount}
              canInteract={canInteract}
              size="sm"
            />
          )}
          {!isReply && canInteract && (
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => setReplying((v) => !v)}
            >
              Reply
            </button>
          )}
          {canDelete && (
            <>
              <button
                type="button"
                disabled={busy}
                aria-label="Delete comment"
                className="hover:text-destructive inline-flex items-center gap-1 disabled:opacity-50"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" />
              </button>
              <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete this comment?</DialogTitle>
                    <DialogDescription>
                      It will be removed for everyone. This can&apos;t be
                      undone.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose
                      render={<Button variant="outline">Cancel</Button>}
                    />
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setConfirmDelete(false);
                        act(() => deleteComment(node.id));
                      }}
                    >
                      Delete
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
          {canBan && (
            <button
              type="button"
              disabled={busy}
              className="hover:text-foreground inline-flex items-center gap-1 disabled:opacity-50"
              onClick={() =>
                act(() => setBanned(node.author.id, !node.author.banned))
              }
            >
              {node.author.banned ? (
                <>
                  <ShieldCheck className="size-3.5" /> unban
                </>
              ) : (
                <>
                  <Ban className="size-3.5" /> ban
                </>
              )}
            </button>
          )}
        </div>

        {replying && (
          <div className="mt-3">
            <CommentForm
              postId={postId}
              parentId={node.id}
              state={formState}
              signinHref={signinHref}
              placeholder={`Reply to ${node.author.name ?? "comment"}…`}
              autoFocus
              onDone={() => setReplying(false)}
            />
          </div>
        )}

        {node.replies.length > 0 && (
          <div className="mt-4 space-y-4 border-l pl-4">
            {node.replies.map((r) => (
              <Comment
                key={r.id}
                node={r}
                postId={postId}
                viewer={viewer}
                canInteract={canInteract}
                formState={formState}
                signinHref={signinHref}
                isReply
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommentThread({
  postId,
  nodes,
  viewer,
  canInteract,
  formState,
  signinHref,
}: {
  postId: string;
  nodes: CommentNode[];
  viewer: Viewer;
  canInteract: boolean;
  formState: "ok" | "signin" | "banned";
  signinHref: string;
}) {
  if (nodes.length === 0) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        No comments yet. Be the first.
      </p>
    );
  }
  return (
    <div className="space-y-5 py-2">
      {nodes.map((n) => (
        <Comment
          key={n.id}
          node={n}
          postId={postId}
          viewer={viewer}
          canInteract={canInteract}
          formState={formState}
          signinHref={signinHref}
        />
      ))}
    </div>
  );
}
