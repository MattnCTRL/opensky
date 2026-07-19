"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/app/signin/reset-actions";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("email");
    const address = String(value ?? "").trim();
    startTransition(async () => {
      // The action always succeeds generically (no account enumeration).
      await requestPasswordReset({ email: address });
      setEmail(address);
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="bg-muted mx-auto grid size-12 place-items-center rounded-full">
          <MailCheck className="size-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold">Check your email</h2>
        <p className="text-muted-foreground mt-2 text-sm text-pretty">
          If an account exists for{" "}
          <span className="text-foreground font-medium">{email}</span>, we sent
          a link to reset your password. It expires in an hour.
        </p>
        <p className="text-muted-foreground mt-4 text-sm">
          Didn&apos;t get it? Check spam, or{" "}
          <button
            type="button"
            className="text-foreground font-medium underline underline-offset-4"
            onClick={() => setSent(false)}
          >
            try again
          </button>
          .
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-6"
          render={<Link href="/signin" />}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="text-left">
      <p className="text-muted-foreground mb-6 text-center text-sm text-pretty">
        Enter your email and we&apos;ll send you a link to reset your password.
      </p>
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={pending}
        >
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <p className="text-muted-foreground mt-4 text-center text-sm">
        Remembered it?{" "}
        <Link
          href="/signin"
          className="text-foreground font-medium underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
