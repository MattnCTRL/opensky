import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export type SessionUser = Session["user"];

/** The signed-in user, or null. Safe to call from any server component. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();
  return session?.user ?? null;
}

export async function isOwner(): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === "owner";
}

/** Gate a page/action to the owner only. Redirects otherwise. */
export async function requireOwner(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?callbackUrl=/studio");
  if (user.banned) redirect("/suspended");
  if (user.role !== "owner") redirect("/");
  return user;
}

/** Require any signed-in, non-banned user. Banned users are sent to /suspended. */
export async function requireUser(callbackUrl = "/"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  if (user.banned) redirect("/suspended");
  return user;
}
