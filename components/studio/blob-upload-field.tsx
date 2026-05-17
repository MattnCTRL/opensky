"use client";

import * as React from "react";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";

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
      const ext = file.name.split(".").pop() || "bin";
      const blob = await upload(`${prefix}/${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
      });
      onChange(blob.url);
      toast.success(`${label} uploaded`);
    } catch {
      toast.error(`Couldn't upload ${label.toLowerCase()}`);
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
