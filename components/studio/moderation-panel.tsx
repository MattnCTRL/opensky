"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Trash2, Ban, ShieldCheck, ExternalLink } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { deleteComment, setBanned } from "@/app/(app)/social-actions";

export type ModComment = {
  id: string;
  body: string;
  createdAt: Date;
  deleted: boolean;
  postId: string;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    banned: boolean;
    role: "owner" | "friend";
  };
};

export type BannedUser = {
  id: string;
  name: string | null;
  image: string | null;
  email: string;
};

function initials(name: string | null) {
  return (
    name
      ?.split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "?"
  );
}

export function ModerationPanel({
  comments,
  bannedUsers,
}: {
  comments: ModComment[];
  bannedUsers: BannedUser[];
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  async function act(
    key: string,
    fn: () => Promise<{ ok: boolean; error?: string }>,
  ) {
    setBusy(key);
    try {
      const res = await fn();
      if (!res.ok) toast.error(res.error ?? "Something went wrong");
      else {
        toast.success("Done");
        router.refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-8 py-4">
      {bannedUsers.length > 0 && (
        <section>
          <h3 className="text-muted-foreground px-4 text-xs font-semibold tracking-wide uppercase">
            Banned ({bannedUsers.length})
          </h3>
          <div className="mt-2 divide-y">
            {bannedUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar className="size-8">
                  {u.image ? <AvatarImage src={u.image} alt="" /> : null}
                  <AvatarFallback className="text-xs">
                    {initials(u.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {u.name ?? "Someone"}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {u.email}
                  </p>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={busy === u.id}
                  onClick={() =>
                    act(u.id, () => setBanned(u.id, false))
                  }
                >
                  <ShieldCheck className="size-3.5" /> Unban
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="text-muted-foreground px-4 text-xs font-semibold tracking-wide uppercase">
          Recent comments
        </h3>
        {comments.length === 0 ? (
          <p className="text-muted-foreground px-4 py-8 text-center text-sm">
            No comments yet.
          </p>
        ) : (
          <div className="mt-2 divide-y">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3 px-4 py-3">
                <Avatar className="size-8 shrink-0">
                  {c.author.image ? (
                    <AvatarImage src={c.author.image} alt="" />
                  ) : null}
                  <AvatarFallback className="text-xs">
                    {initials(c.author.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-semibold">
                      {c.author.name ?? "Someone"}
                    </span>{" "}
                    {c.deleted ? (
                      <span className="text-muted-foreground italic">
                        (deleted)
                      </span>
                    ) : (
                      <span className="whitespace-pre-wrap">{c.body}</span>
                    )}
                  </p>
                  <div className="text-muted-foreground mt-1 flex items-center gap-3 text-xs">
                    <time>
                      {formatDistanceToNow(new Date(c.createdAt), {
                        addSuffix: true,
                      })}
                    </time>
                    <Link
                      href={`/p/${c.postId}#comments`}
                      className="hover:text-foreground inline-flex items-center gap-1"
                    >
                      <ExternalLink className="size-3" /> post
                    </Link>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {!c.deleted && (
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={busy === c.id}
                      onClick={() =>
                        act(c.id, () => deleteComment(c.id))
                      }
                    >
                      <Trash2 className="text-destructive size-3.5" />
                    </Button>
                  )}
                  {c.author.role !== "owner" && (
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={busy === `ban-${c.author.id}`}
                      onClick={() =>
                        act(`ban-${c.author.id}`, () =>
                          setBanned(c.author.id, !c.author.banned),
                        )
                      }
                    >
                      {c.author.banned ? (
                        <>
                          <ShieldCheck className="size-3.5" /> unban
                        </>
                      ) : (
                        <>
                          <Ban className="size-3.5" /> ban
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
