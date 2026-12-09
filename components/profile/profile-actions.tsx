"use client";

import Link from "next/link";
import { LogOut, Pencil, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/session-actions";

/** Account shortcuts for whoever is signed in, shown on the profile page. */
export function ProfileActions({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        render={<Link href="/me" />}
        nativeButton={false}
        variant="outline"
        size="sm"
      >
        <Pencil className="size-4" /> Edit your profile
      </Button>
      {isOwner && (
        <Button
          render={<Link href="/studio" />}
          nativeButton={false}
          variant="outline"
          size="sm"
        >
          <SlidersHorizontal className="size-4" /> Manage posts
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        onClick={() => {
          void signOutAction();
        }}
      >
        <LogOut className="size-4" /> Sign out
      </Button>
    </div>
  );
}
