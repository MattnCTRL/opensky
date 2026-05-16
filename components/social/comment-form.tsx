"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, SendHorizontal } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { addComment } from "@/app/(app)/social-actions";

type State = "ok" | "signin" | "banned";

export function CommentForm({
  postId,
  parentId,
  state,
  signinHref,
  placeholder = "Add a comment…",
  autoFocus = false,
  onDone,
}: {
  postId: string;
  parentId?: string;
  state: State;
  signinHref: string;
  placeholder?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [body, setBody] = React.useState("");
  const [pending, start] = React.useTransition();

  if (state === "signin") {
    return (
      <div className="bg-muted/50 text-muted-foreground rounded-xl px-4 py-3 text-sm">
        <Link
          href={signinHref}
          className="text-foreground font-medium underline underline-offset-4"
        >
          Sign in
        </Link>{" "}
        to leave a comment.
      </div>
    );
  }

  if (state === "banned") {
    return (
      <div className="bg-muted/50 text-muted-foreground rounded-xl px-4 py-3 text-sm">
        Your account can&apos;t comment on this site.
      </div>
    );
  }

  function submit() {
    const text = body.trim();
    if (!text) return;
    start(async () => {
      const res = await addComment({ postId, body: text, parentId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBody("");
      router.refresh();
      onDone?.();
    });
  }

  return (
    <div className="flex items-end gap-2">
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={1}
        autoFocus={autoFocus}
        maxLength={2000}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
        }}
        className="max-h-40 min-h-10 flex-1 resize-none"
      />
      <Button
        size="icon"
        aria-label="Post comment"
        disabled={pending || !body.trim()}
        onClick={submit}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <SendHorizontal className="size-4" />
        )}
      </Button>
    </div>
  );
}
