"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Trash2, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  addGuestbookEntry,
  deleteGuestbookEntry,
} from "@/app/(app)/studio/profile-actions";
import { safeExternalUrl } from "@/lib/url";

export type GuestEntry = {
  id: string;
  body: string;
  createdAt: string | Date;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    avatarUrl: string | null;
    link: string | null;
  };
};

type Viewer = { id: string; role: "owner" | "friend" } | null;

export function Guestbook({
  entries,
  viewer,
}: {
  entries: GuestEntry[];
  viewer: Viewer;
}) {
  const router = useRouter();
  const [body, setBody] = React.useState("");
  const [pending, start] = React.useTransition();

  function sign() {
    const text = body.trim();
    if (!text) return;
    start(async () => {
      const res = await addGuestbookEntry(text);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBody("");
      toast.success("Signed! ✦");
      router.refresh();
    });
  }

  function remove(id: string) {
    start(async () => {
      const res = await deleteGuestbookEntry(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {viewer ? (
        <div className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Leave a note ✎"
            rows={2}
            maxLength={1000}
            className="flex-1 resize-none rounded-lg border border-white/20 bg-black/40 p-2 text-sm text-white outline-none placeholder:text-white/40"
          />
          <button
            type="button"
            onClick={sign}
            disabled={pending || !body.trim()}
            className="rounded-lg px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
            style={{ background: "var(--haccent)" }}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Sign"
            )}
          </button>
        </div>
      ) : (
        <p className="text-sm text-white/70">
          <Link
            href="/signin?callbackUrl=/"
            className="font-semibold underline"
          >
            Sign in
          </Link>{" "}
          to sign the guestbook.
        </p>
      )}

      <ul className="space-y-3">
        {entries.length === 0 && (
          <li className="text-sm text-white/50">
            No entries yet. Be the first ✦
          </li>
        )}
        {entries.map((e) => {
          const canDelete =
            viewer && (viewer.role === "owner" || viewer.id === e.author.id);
          return (
            <li key={e.id} className="flex gap-3 text-white">
              <Avatar className="size-8 shrink-0">
                {e.author.avatarUrl ?? e.author.image ? (
                  <AvatarImage
                    src={e.author.avatarUrl ?? e.author.image ?? ""}
                    alt=""
                  />
                ) : null}
                <AvatarFallback className="text-xs">
                  {(e.author.name ?? "?").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  {(() => {
                    const link = safeExternalUrl(e.author.link);
                    const name = e.author.name ?? "Someone";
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
                  })()}{" "}
                  <span className="text-white/50 text-xs">
                    {formatDistanceToNow(new Date(e.createdAt), {
                      addSuffix: true,
                    })}
                  </span>
                </p>
                <p className="text-sm break-words whitespace-pre-wrap">
                  {e.body}
                </p>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => remove(e.id)}
                  disabled={pending}
                  aria-label="Delete entry"
                  className="text-white/40 hover:text-red-400"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
