import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

const baseBlock = { id: z.string().min(1), title: z.string().max(80).optional() };

export const blockSchema = z.discriminatedUnion("type", [
  z.object({
    ...baseBlock,
    type: z.literal("about"),
    body: z.string().max(5000).default(""),
  }),
  z.object({
    ...baseBlock,
    type: z.literal("top8"),
    items: z
      .array(
        z.object({
          name: z.string().max(60),
          url: z.string().max(500).optional(),
          imageUrl: z.string().max(1000).optional(),
        }),
      )
      .max(8)
      .default([]),
  }),
  z.object({
    ...baseBlock,
    type: z.literal("postsWall"),
    layout: z.enum(["masonry", "polaroid", "grid"]).default("polaroid"),
    limit: z.number().int().min(3).max(60).default(18),
  }),
  z.object({
    ...baseBlock,
    type: z.literal("embed"),
    provider: z
      .enum(["youtube", "spotify", "soundcloud", "map", "iframe"])
      .default("youtube"),
    url: z.string().max(1000).default(""),
  }),
  z.object({ ...baseBlock, type: z.literal("guestbook") }),
  z.object({
    ...baseBlock,
    type: z.literal("marquee"),
    text: z.string().max(300).default("✦ welcome to my corner of the web ✦"),
  }),
  z.object({
    ...baseBlock,
    type: z.literal("links"),
    items: z
      .array(z.object({ label: z.string().max(60), url: z.string().max(500) }))
      .max(20)
      .default([]),
  }),
  z.object({
    ...baseBlock,
    type: z.literal("html"),
    html: z.string().max(20000).default(""),
  }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

export const backgroundSchema = z.object({
  type: z
    .enum(["solid", "gradient", "image", "pattern", "animated"])
    .default("animated"),
  color1: z.string().max(32).default("#0a0a0a"),
  color2: z.string().max(32).default("#3b0764"),
  imageUrl: z.string().max(1000).default(""),
  pattern: z.enum(["stars", "grid", "dots", "glitter"]).default("stars"),
  animated: z
    .enum(["aurora", "starfield", "vaporwave", "gradient"])
    .default("aurora"),
});

export const themeSchema = z.object({
  preset: z
    .enum(["myspace2006", "y2k", "vaporwave", "neon", "minimal", "custom"])
    .default("vaporwave"),
  accent: z.string().max(32).default("#ff4fd6"),
  font: z.enum(["system", "retro", "mono", "serif"]).default("retro"),
  background: backgroundSchema.default(backgroundSchema.parse({})),
  cursorSparkle: z.boolean().default(true),
  crtOverlay: z.boolean().default(false),
});

export const musicSchema = z.object({
  url: z.string().max(1000).default(""),
  title: z.string().max(120).default(""),
  autoplay: z.boolean().default(true),
});

/** Live journey-map location sharing. `sharing` is the owner kill-switch. */
export const trackingSchema = z.object({
  sharing: z.boolean().default(true),
});

/* ------------------------------------------------------------------ */
/* Full profile config                                                 */
/* ------------------------------------------------------------------ */

export const profileConfigSchema = z.object({
  displayName: z.string().max(80).default("Matthew"),
  headline: z.string().max(160).default("✦ welcome to my space ✦"),
  avatarUrl: z.string().max(1000).default(""),
  mood: z.string().max(80).default(""),
  theme: themeSchema.default(themeSchema.parse({})),
  music: musicSchema.default(musicSchema.parse({})),
  tracking: trackingSchema.default(trackingSchema.parse({})),
  blocks: z.array(blockSchema).max(30).default([]),
});

export type ProfileConfig = z.infer<typeof profileConfigSchema>;
export type Background = z.infer<typeof backgroundSchema>;
export type ThemeConfig = z.infer<typeof themeSchema>;
export type TrackingConfig = z.infer<typeof trackingSchema>;

/** A fresh default config with a tasteful starter layout. */
export function defaultProfileConfig(): ProfileConfig {
  return profileConfigSchema.parse({
    blocks: [
      { id: "b-about", type: "about", title: "About me", body: "" },
      { id: "b-marquee", type: "marquee", text: "✦ thanks for visiting ✦" },
      {
        id: "b-wall",
        type: "postsWall",
        title: "My latest",
        layout: "polaroid",
        limit: 18,
      },
      { id: "b-guestbook", type: "guestbook", title: "Sign my guestbook" },
    ],
  });
}

/** One-click vibe presets — only override theme + sensible extras. */
export const VIBE_PRESETS: Record<
  Exclude<ThemeConfig["preset"], "custom">,
  { label: string; theme: Partial<ThemeConfig> }
> = {
  myspace2006: {
    label: "2006 MySpace",
    theme: {
      preset: "myspace2006",
      accent: "#0044cc",
      font: "system",
      cursorSparkle: true,
      crtOverlay: false,
      background: backgroundSchema.parse({
        type: "pattern",
        pattern: "glitter",
        color1: "#1a1a2e",
        color2: "#0044cc",
      }),
    },
  },
  y2k: {
    label: "Y2K",
    theme: {
      preset: "y2k",
      accent: "#c0c0ff",
      font: "retro",
      cursorSparkle: true,
      background: backgroundSchema.parse({
        type: "animated",
        animated: "gradient",
        color1: "#b3e5fc",
        color2: "#f8bbd0",
      }),
    },
  },
  vaporwave: {
    label: "Vaporwave",
    theme: {
      preset: "vaporwave",
      accent: "#ff4fd6",
      font: "retro",
      crtOverlay: true,
      background: backgroundSchema.parse({
        type: "animated",
        animated: "vaporwave",
        color1: "#2b1055",
        color2: "#7597de",
      }),
    },
  },
  neon: {
    label: "Neon",
    theme: {
      preset: "neon",
      accent: "#39ff14",
      font: "mono",
      background: backgroundSchema.parse({
        type: "animated",
        animated: "aurora",
        color1: "#0a0a0a",
        color2: "#003b00",
      }),
    },
  },
  minimal: {
    label: "Minimal",
    theme: {
      preset: "minimal",
      accent: "#111111",
      font: "system",
      cursorSparkle: false,
      crtOverlay: false,
      background: backgroundSchema.parse({
        type: "solid",
        color1: "#fafafa",
      }),
    },
  },
};
