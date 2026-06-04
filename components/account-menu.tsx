"use client";

import Link from "next/link";
import { LogOut, Shield, User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction } from "@/lib/session-actions";

type Props = {
  user:
    | { name?: string | null; image?: string | null; role: "owner" | "friend" }
    | null;
};

export function AccountMenu({ user }: Props) {
  if (!user) {
    return (
      <Button render={<Link href="/signin" />} size="sm" variant="outline">
        Sign in
      </Button>
    );
  }

  const initials =
    user.name
      ?.split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "?";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Account"
            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        }
      >
        <Avatar className="size-8">
          {user.image ? <AvatarImage src={user.image} alt="" /> : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="flex items-center gap-2">
          {user.role === "owner" ? (
            <Shield className="size-4" />
          ) : (
            <UserIcon className="size-4" />
          )}
          <span className="truncate">{user.name ?? "You"}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/me" />}>
          <UserIcon className="size-4" />
          Your profile
        </DropdownMenuItem>
        {user.role === "owner" && (
          <DropdownMenuItem render={<Link href="/studio" />}>
            Studio
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            void signOutAction();
          }}
        >
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
