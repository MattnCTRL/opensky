/**
 * Personalize your site here (or via NEXT_PUBLIC_* env vars).
 * This is the single source of truth for your public identity.
 */
export const siteConfig = {
  /** Canonical site URL — used for absolute OG/social-share image URLs. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://openskyjourney.com",
  /** Brand name, shown in chrome, titles, and social previews. */
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "OpenSky",
  /** Handle, e.g. shown as @openskyjourney. */
  handle: process.env.NEXT_PUBLIC_SITE_HANDLE ?? "openskyjourney",
  /** One-line tagline for the hero / social previews. */
  tagline:
    process.env.NEXT_PUBLIC_SITE_TAGLINE ??
    "Come along for the journey. Moments, stories, and the open road ahead.",
  /** Longer bio for the About section. */
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ??
    "An open invitation to follow along, share the ride, and say hi in the comments. Pull up a seat. The sky's wide open.",
  /** Optional external links shown on landing/about. */
  links: {
    instagram: process.env.NEXT_PUBLIC_LINK_INSTAGRAM ?? "",
    email: process.env.NEXT_PUBLIC_LINK_EMAIL ?? "",
  },
} as const;

export type SiteConfig = typeof siteConfig;

/** URL scheme the iPhone app registers; sign-in hands back to it. */
export const APP_CALLBACK_SCHEME = "opensky";
