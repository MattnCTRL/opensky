import Link from "next/link";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: `${siteConfig.name} · ${siteConfig.tagline}`,
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.tagline,
  },
};

export default function Landing() {
  return (
    <main className="landing relative isolate flex min-h-[100dvh] flex-1 flex-col overflow-hidden text-white">
      <div aria-hidden className="landing-sky absolute inset-0 -z-20" />
      <div aria-hidden className="landing-stars absolute inset-0 -z-10" />
      <div aria-hidden className="landing-sun absolute -z-10" />
      <div aria-hidden className="landing-glow absolute inset-0 -z-10" />
      <div aria-hidden className="landing-clouds absolute inset-0 -z-10" />
      <div aria-hidden className="landing-birds absolute inset-0 -z-10" />
      <div aria-hidden className="landing-grain absolute inset-0 -z-10" />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.3em] text-white/80 uppercase">
          <Logo size={18} strokeWidth={5} className="text-white" />
          @{siteConfig.handle}
        </span>
        <Link
          href="/signin"
          className="text-sm text-white/85 transition hover:text-white"
        >
          Sign in →
        </Link>
      </header>

      <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 text-center">
        <Logo
          size={56}
          strokeWidth={4.5}
          className="text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.25)]"
          title={siteConfig.name}
        />
        <p className="mt-6 text-[11px] tracking-[0.4em] text-white/70 uppercase">
          A personal journal
        </p>
        <h1 className="landing-title mt-3 font-serif text-[clamp(2.75rem,9vw,6.5rem)] leading-[0.95] font-medium tracking-tight text-balance">
          {siteConfig.name}
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-base text-pretty text-white/85 sm:text-lg">
          {siteConfig.tagline}
        </p>
        <div className="mt-12 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/home"
            className="rounded-full bg-white px-9 py-3.5 text-sm font-semibold text-slate-900 shadow-lg shadow-black/20 transition hover:bg-white/90"
          >
            Step inside
          </Link>
          <Link
            href="/feed"
            className="rounded-full border border-white/50 px-9 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/10"
          >
            Read the feed
          </Link>
          <Link
            href="/journey"
            className="rounded-full border border-white/50 px-9 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/10"
          >
            Where&apos;s the van?
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-center gap-2 px-6 py-6 text-center text-xs text-white/60">
        <span>© {new Date().getFullYear()} {siteConfig.name}</span>
        <span aria-hidden>·</span>
        <span>openskyjourney.com</span>
      </footer>
    </main>
  );
}
