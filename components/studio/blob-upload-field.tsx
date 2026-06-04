"use client";

import * as React from "react";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";
import { prepareImage } from "@/lib/media";

export function BlobUploadField({
  label,
  accept,
  value,
  onChange,
  prefix,
}: {
  label: string;
  accept: string;
  value: string;
  onChange: (url: string) => void;
  prefix: string;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);

  async function pick(file: File) {
    setBusy(true);
    try {
      // iPhone camera-roll photos are HEIC and the Blob token only accepts
      // jpeg/png/webp/avif — and browsers can't render HEIC anyway. Convert +
      // compress images client-side (same pipeline as the composer). Non-image
      // uploads (e.g. audio) pass through untouched.
      let toUpload = file;
      const isImage =
        file.type.startsWith("image/") ||
        /\.(hei[cf]|jpe?g|png|webp|avif|gif)$/i.test(file.name);
      if (isImage) {
        toUpload = (await prepareImage(file)).file;
      }
      const ext = toUpload.name.split(".").pop() || "bin";
      const blob = await upload(`${prefix}/${Date.now()}.${ext}`, toUpload, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
      });
      onChange(blob.url);
      toast.success(`${label} uploaded`);
    } catch (err) {
      const detail = err instanceof Error && err.message ? `: ${err.message}` : "";
      toast.error(`Couldn't upload ${label.toLowerCase()}${detail}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
          e.target.value = "";
        }}
      />
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="paste a URL or upload →"
          className="border-input bg-background h-9 flex-1 rounded-md border px-3 text-sm"
        />
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className="bg-secondary inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Upload className="size-4" />
          )}
          Upload
        </button>
      </div>
    </div>
  );
}
