import { redirect } from "next/navigation";

/** Convenience alias: /signup opens the sign-in page in create-account mode. */
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const cb = callbackUrl ? `&callbackUrl=${encodeURIComponent(callbackUrl)}` : "";
  redirect(`/signin?mode=signup${cb}`);
}
