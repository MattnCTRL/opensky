import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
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
        <h1 className="mt-10 mb-2 text-xl font-semibold">Forgot your password?</h1>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
