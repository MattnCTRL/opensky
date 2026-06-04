import type { Metadata } from "next";
import Link from "next/link";
import { signIn, auth } from "@/auth";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";
import { AuthForm } from "@/components/auth/auth-form";
import { safeCallback } from "@/lib/safe-callback";

export const metadata: Metadata = { title: "Sign in or create an account" };

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.74-6-6.2s2.7-6.2 6-6.2c1.88 0 3.14.8 3.86 1.49l2.63-2.54C16.9 2.9 14.7 2 12 2 6.98 2 2.9 6.07 2.9 11.1S6.98 20.2 12 20.2c5.8 0 9.64-4.07 9.64-9.8 0-.66-.07-1.16-.16-1.66H12z"
      />
    </svg>
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; mode?: string }>;
}) {
  const { callbackUrl, mode } = await searchParams;
  const cb = safeCallback(callbackUrl);
  const session = await auth();
  if (session?.user) redirect(cb);

  const isSignup = mode === "signup";

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <Link
          href="/"
          className="text-foreground hover:text-foreground/80 inline-flex flex-col items-center gap-3 transition-colors"
        >
          <Logo size={36} />
          <span className="font-serif text-2xl font-medium tracking-tight">
            {siteConfig.name}
          </span>
        </Link>
        <h1 className="mt-10 text-xl font-semibold">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">
          {isSignup
            ? "Join to follow the feed, see the profile, and track where the van is on the journey."
            : "Sign in to follow along and see where the van is."}
        </p>

        <form
          className="mt-8"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: cb });
          }}
        >
          <Button type="submit" size="lg" className="h-12 w-full gap-3">
            <GoogleIcon />
            {isSignup ? "Sign up with Google" : "Continue with Google"}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="bg-border h-px flex-1" />
          <span className="text-muted-foreground text-xs">or</span>
          <span className="bg-border h-px flex-1" />
        </div>

        <AuthForm callbackUrl={cb} initialMode={isSignup ? "signup" : "signin"} />
      </div>
    </main>
  );
}
