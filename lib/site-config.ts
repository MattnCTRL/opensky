/**
 * Personalize your site here (or via NEXT_PUBLIC_* env vars).
 * This is the single source of truth for your public identity.
 */
export const siteConfig = {
  /** Your display name, shown on the landing page + profile. */
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "Matthew",
  /** Your handle, e.g. shown as @matthew. */
  handle: process.env.NEXT_PUBLIC_SITE_HANDLE ?? "matthew",
  /** One-line tagline for the hero / social previews. */
  tagline:
    process.env.NEXT_PUBLIC_SITE_TAGLINE ??
    "Photos, moments, and the occasional thought.",
  /** Longer bio for the About section. */
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ??
    "My personal corner of the internet. Follow along and say hi in the comments.",
  /** Optional external links shown on landing/about. */
  links: {
    instagram: process.env.NEXT_PUBLIC_LINK_INSTAGRAM ?? "",
    email: process.env.NEXT_PUBLIC_LINK_EMAIL ?? "",
  },
} as const;

export type SiteConfig = typeof siteConfig;
