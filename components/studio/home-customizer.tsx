"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ArrowUp, ArrowDown, X, Plus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BlobUploadField } from "@/components/studio/blob-upload-field";
import { saveProfileConfig } from "@/app/(app)/studio/profile-actions";
import {
  VIBE_PRESETS,
  type ProfileConfig,
  type Block,
  type BlockType,
} from "@/lib/profile-config";

const BLOCK_LABELS: Record<BlockType, string> = {
  about: "About",
  top8: "Top 8",
  postsWall: "Posts wall",
  embed: "Embed",
  guestbook: "Guestbook",
  marquee: "Marquee",
  links: "Links",
  html: "Custom HTML",
};

function newBlock(type: BlockType): Block {
  const id = crypto.randomUUID();
  switch (type) {
    case "about":
      return { id, type, title: "About me", body: "" };
    case "top8":
      return { id, type, title: "Top 8", items: [] };
    case "postsWall":
      return { id, type, title: "My posts", layout: "polaroid", limit: 18 };
    case "embed":
      return { id, type, title: "Embed", provider: "youtube", url: "" };
    case "guestbook":
      return { id, type, title: "Guestbook" };
    case "marquee":
      return { id, type, text: "✦ welcome ✦" };
    case "links":
      return { id, type, title: "Links", items: [] };
    case "html":
      return { id, type, title: "Custom", html: "" };
  }
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "border-input bg-background h-9 w-full rounded-md border px-3 text-sm";
const areaCls =
  "border-input bg-background w-full rounded-md border p-2 text-sm";

export function HomeCustomizer({ initial }: { initial: ProfileConfig }) {
  const router = useRouter();
  const [cfg, setCfg] = React.useState<ProfileConfig>(initial);
  const [saving, setSaving] = React.useState(false);

  const set = (patch: Partial<ProfileConfig>) =>
    setCfg((c) => ({ ...c, ...patch }));
  const setTheme = (patch: Partial<ProfileConfig["theme"]>) =>
    setCfg((c) => ({ ...c, theme: { ...c.theme, ...patch } }));
  const setBg = (patch: Partial<ProfileConfig["theme"]["background"]>) =>
    setCfg((c) => ({
      ...c,
      theme: { ...c.theme, background: { ...c.theme.background, ...patch } },
    }));
  const setMusic = (patch: Partial<ProfileConfig["music"]>) =>
    setCfg((c) => ({ ...c, music: { ...c.music, ...patch } }));

  function applyPreset(key: keyof typeof VIBE_PRESETS) {
    setCfg((c) => ({
      ...c,
      theme: { ...c.theme, ...VIBE_PRESETS[key].theme },
    }));
    toast.message(`${VIBE_PRESETS[key].label} applied. Save to keep it`);
  }

  function updateBlock(id: string, patch: Record<string, unknown>) {
    setCfg((c) => ({
      ...c,
      blocks: c.blocks.map((b) =>
        b.id === id ? ({ ...b, ...patch } as Block) : b,
      ),
    }));
  }
  function moveBlock(i: number, dir: -1 | 1) {
    setCfg((c) => {
      const j = i + dir;
      if (j < 0 || j >= c.blocks.length) return c;
      const b = [...c.blocks];
      [b[i], b[j]] = [b[j], b[i]];
      return { ...c, blocks: b };
    });
  }
  function removeBlock(id: string) {
    setCfg((c) => ({ ...c, blocks: c.blocks.filter((b) => b.id !== id) }));
  }
  function addBlock(type: BlockType) {
    setCfg((c) => ({ ...c, blocks: [...c.blocks, newBlock(type)] }));
  }

  async function save() {
    setSaving(true);
    const res = await saveProfileConfig(cfg);
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("Home saved ✦");
    router.refresh();
  }

  const bg = cfg.theme.background;

  return (
    <div className="space-y-6 px-4 py-4 pb-44 sm:pb-28">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Customize your Home</h2>
        <a
          href="/home"
          target="_blank"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ExternalLink className="size-3.5" /> View
        </a>
      </div>

      {/* Identity */}
      <section className="space-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold uppercase">
          Identity
        </h3>
        <Field label="Display name">
          <input
            className={inputCls}
            value={cfg.displayName}
            onChange={(e) => set({ displayName: e.target.value })}
          />
        </Field>
        <Field label="Headline">
          <input
            className={inputCls}
            value={cfg.headline}
            onChange={(e) => set({ headline: e.target.value })}
          />
        </Field>
        <Field label="Mood (optional)">
          <input
            className={inputCls}
            value={cfg.mood}
            onChange={(e) => set({ mood: e.target.value })}
          />
        </Field>
        <BlobUploadField
          label="Avatar"
          accept="image/*"
          prefix="profile"
          value={cfg.avatarUrl}
          onChange={(url) => set({ avatarUrl: url })}
        />
      </section>

      {/* Vibe presets */}
      <section className="space-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold uppercase">
          Vibe preset
        </h3>
        <div className="flex flex-wrap gap-2">
          {(
            Object.keys(VIBE_PRESETS) as (keyof typeof VIBE_PRESETS)[]
          ).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => applyPreset(k)}
              className="border-border rounded-full border px-3 py-1.5 text-sm hover:bg-muted"
            >
              {VIBE_PRESETS[k].label}
            </button>
          ))}
        </div>
      </section>

      {/* Theme */}
      <section className="space-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold uppercase">
          Theme
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Accent">
            <input
              type="color"
              className="h-9 w-full rounded-md"
              value={cfg.theme.accent}
              onChange={(e) => setTheme({ accent: e.target.value })}
            />
          </Field>
          <Field label="Font">
            <select
              className={inputCls}
              value={cfg.theme.font}
              onChange={(e) =>
                setTheme({ font: e.target.value as ProfileConfig["theme"]["font"] })
              }
            >
              <option value="system">System</option>
              <option value="retro">Retro</option>
              <option value="mono">Mono</option>
              <option value="serif">Serif</option>
            </select>
          </Field>
        </div>

        <Field label="Background type">
          <select
            className={inputCls}
            value={bg.type}
            onChange={(e) =>
              setBg({ type: e.target.value as Background["type"] })
            }
          >
            <option value="solid">Solid</option>
            <option value="gradient">Gradient</option>
            <option value="image">Image</option>
            <option value="pattern">Pattern</option>
            <option value="animated">Animated</option>
          </select>
        </Field>

        {(bg.type === "pattern") && (
          <Field label="Pattern">
            <select
              className={inputCls}
              value={bg.pattern}
              onChange={(e) =>
                setBg({ pattern: e.target.value as Background["pattern"] })
              }
            >
              <option value="stars">Stars</option>
              <option value="grid">Grid</option>
              <option value="dots">Dots</option>
              <option value="glitter">Glitter</option>
            </select>
          </Field>
        )}
        {bg.type === "animated" && (
          <Field label="Animation">
            <select
              className={inputCls}
              value={bg.animated}
              onChange={(e) =>
                setBg({ animated: e.target.value as Background["animated"] })
              }
            >
              <option value="aurora">Aurora</option>
              <option value="starfield">Starfield</option>
              <option value="vaporwave">Vaporwave</option>
              <option value="gradient">Gradient flow</option>
            </select>
          </Field>
        )}
        {bg.type === "image" ? (
          <BlobUploadField
            label="Background image"
            accept="image/*"
            prefix="profile"
            value={bg.imageUrl}
            onChange={(url) => setBg({ imageUrl: url })}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Color 1">
              <input
                type="color"
                className="h-9 w-full rounded-md"
                value={bg.color1}
                onChange={(e) => setBg({ color1: e.target.value })}
              />
            </Field>
            {bg.type !== "solid" && (
              <Field label="Color 2">
                <input
                  type="color"
                  className="h-9 w-full rounded-md"
                  value={bg.color2}
                  onChange={(e) => setBg({ color2: e.target.value })}
                />
              </Field>
            )}
          </div>
        )}

        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={cfg.theme.cursorSparkle}
              onChange={(e) => setTheme({ cursorSparkle: e.target.checked })}
            />
            Sparkle cursor
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={cfg.theme.crtOverlay}
              onChange={(e) => setTheme({ crtOverlay: e.target.checked })}
            />
            CRT scanlines
          </label>
        </div>
      </section>

      {/* Music */}
      <section className="space-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold uppercase">
          Profile song
        </h3>
        <BlobUploadField
          label="Audio (mp3/wav/ogg)"
          accept="audio/*"
          prefix="music"
          value={cfg.music.url}
          onChange={(url) => setMusic({ url })}
        />
        <Field label="Track title">
          <input
            className={inputCls}
            value={cfg.music.title}
            onChange={(e) => setMusic({ title: e.target.value })}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={cfg.music.autoplay}
            onChange={(e) => setMusic({ autoplay: e.target.checked })}
          />
          Autoplay on first interaction
        </label>
      </section>

      {/* Blocks */}
      <section className="space-y-3">
        <h3 className="text-muted-foreground text-xs font-semibold uppercase">
          Blocks
        </h3>
        {cfg.blocks.map((b, i) => (
          <div key={b.id} className="border-border rounded-lg border p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold">
                {BLOCK_LABELS[b.type]}
              </span>
              <div className="flex gap-1">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => moveBlock(i, -1)}
                  aria-label="Up"
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => moveBlock(i, 1)}
                  aria-label="Down"
                >
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => removeBlock(b.id)}
                  aria-label="Remove"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            </div>
            <BlockEditor block={b} update={(p) => updateBlock(b.id, p)} />
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          {(Object.keys(BLOCK_LABELS) as BlockType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addBlock(t)}
              className="border-border inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm hover:bg-muted"
            >
              <Plus className="size-3.5" /> {BLOCK_LABELS[t]}
            </button>
          ))}
        </div>
      </section>

      {/* Sits above the mobile bottom-nav (h-16 + safe area); flush to the
          bottom on desktop where the nav is hidden. */}
      <div className="bg-background/90 fixed inset-x-0 bottom-[calc(4rem_+_env(safe-area-inset-bottom))] z-40 border-t p-3 backdrop-blur sm:bottom-0 sm:px-4">
        <Button
          className="mx-auto flex h-11 w-full max-w-xl"
          onClick={save}
          disabled={saving}
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          Save Home
        </Button>
      </div>
    </div>
  );
}

type Background = ProfileConfig["theme"]["background"];

function BlockEditor({
  block,
  update,
}: {
  block: Block;
  update: (patch: Record<string, unknown>) => void;
}) {
  const titleField =
    "title" in block ? (
      <Field label="Title">
        <input
          className={inputCls}
          value={block.title ?? ""}
          onChange={(e) => update({ title: e.target.value })}
        />
      </Field>
    ) : null;

  switch (block.type) {
    case "about":
      return (
        <div className="space-y-2">
          {titleField}
          <textarea
            className={areaCls}
            rows={4}
            value={block.body}
            onChange={(e) => update({ body: e.target.value })}
          />
        </div>
      );
    case "marquee":
      return (
        <input
          className={inputCls}
          value={block.text}
          onChange={(e) => update({ text: e.target.value })}
        />
      );
    case "postsWall":
      return (
        <div className="space-y-2">
          {titleField}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Layout">
              <select
                className={inputCls}
                value={block.layout}
                onChange={(e) => update({ layout: e.target.value })}
              >
                <option value="polaroid">Polaroid</option>
                <option value="masonry">Masonry</option>
                <option value="grid">Grid</option>
              </select>
            </Field>
            <Field label="How many">
              <input
                type="number"
                min={3}
                max={60}
                className={inputCls}
                value={block.limit}
                onChange={(e) =>
                  update({ limit: Number(e.target.value) || 18 })
                }
              />
            </Field>
          </div>
        </div>
      );
    case "embed":
      return (
        <div className="space-y-2">
          {titleField}
          <Field label="Provider">
            <select
              className={inputCls}
              value={block.provider}
              onChange={(e) => update({ provider: e.target.value })}
            >
              <option value="youtube">YouTube</option>
              <option value="spotify">Spotify</option>
              <option value="soundcloud">SoundCloud</option>
              <option value="map">Map</option>
              <option value="iframe">Other (https)</option>
            </select>
          </Field>
          <Field label="URL">
            <input
              className={inputCls}
              value={block.url}
              onChange={(e) => update({ url: e.target.value })}
              placeholder="https://…"
            />
          </Field>
        </div>
      );
    case "links":
      return (
        <div className="space-y-2">
          {titleField}
          <ListEditor
            items={block.items}
            cols={["label", "url"]}
            onChange={(items) => update({ items })}
            blank={{ label: "", url: "" }}
          />
        </div>
      );
    case "top8":
      return (
        <div className="space-y-2">
          {titleField}
          <ListEditor
            items={block.items}
            cols={["name", "url", "imageUrl"]}
            onChange={(items) => update({ items })}
            blank={{ name: "", url: "", imageUrl: "" }}
            max={8}
          />
        </div>
      );
    case "html":
      return (
        <div className="space-y-2">
          {titleField}
          <textarea
            className={`${areaCls} font-mono`}
            rows={5}
            value={block.html}
            onChange={(e) => update({ html: e.target.value })}
            placeholder="<marquee>hi</marquee> (scripts/iframes are stripped)"
          />
        </div>
      );
    case "guestbook":
      return titleField;
    default:
      return null;
  }
}

function ListEditor<T extends Record<string, string | undefined>>({
  items,
  cols,
  onChange,
  blank,
  max = 20,
}: {
  items: T[];
  cols: (keyof T & string)[];
  onChange: (items: T[]) => void;
  blank: T;
  max?: number;
}) {
  return (
    <div className="space-y-2">
      {items.map((it, idx) => (
        <div key={idx} className="flex gap-1.5">
          {cols.map((c) => (
            <input
              key={c}
              className={inputCls}
              placeholder={c}
              value={it[c] ?? ""}
              onChange={(e) =>
                onChange(
                  items.map((x, i) =>
                    i === idx ? { ...x, [c]: e.target.value } : x,
                  ),
                )
              }
            />
          ))}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            aria-label="Remove"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ))}
      {items.length < max && (
        <button
          type="button"
          onClick={() => onChange([...items, { ...blank }])}
          className="border-border inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs"
        >
          <Plus className="size-3" /> Add
        </button>
      )}
    </div>
  );
}
