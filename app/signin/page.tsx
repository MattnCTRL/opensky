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
  // The standard four-color "G" mark.
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.46a5.53 5.53 0 0 1-2.4 3.62v3h3.88c2.27-2.1 3.58-5.17 3.58-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27a12 12 0 0 0 0 10.78l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77z"
      />
    </svg>
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    callbackUrl?: string;
    mode?: string;
    reset?: string;
  }>;
}) {
  const { callbackUrl, mode, reset } = await searchParams;
  const cb = safeCallback(callbackUrl);
  const session = await auth();
  if (session?.user) redirect(cb);

  const isSignup = mode === "signup";
  const justReset = reset === "success";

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
        {justReset && (
          <p className="mt-4 rounded-lg border border-green-600/30 bg-green-600/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
            Password updated. Sign in with your new password.
          </p>
        )}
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
