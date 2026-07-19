import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { isResetTokenValid } from "@/app/signin/reset-actions";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const valid = await isResetTokenValid(token);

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

        {valid ? (
          <>
            <h1 className="mt-10 mb-2 text-xl font-semibold">
              Set a new password
            </h1>
            <ResetPasswordForm token={token} />
          </>
        ) : (
          <>
            <h1 className="mt-10 text-xl font-semibold">Link expired</h1>
            <p className="text-muted-foreground mt-2 text-sm text-pretty">
              This reset link is invalid or has already been used. Reset links
              last one hour — request a fresh one to continue.
            </p>
            <Button
              className="mt-6"
              render={<Link href="/forgot-password" />}
            >
              Request a new link
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
