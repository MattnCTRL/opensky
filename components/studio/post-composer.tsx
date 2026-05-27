"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { toast } from "sonner";
import {
  Camera,
  ImagePlus,
  Loader2,
  X,
  ArrowLeft,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { prepareImage, prepareVideo } from "@/lib/media";
import { createPost } from "@/app/(app)/studio/actions";

type Item = {
  id: string;
  kind: "image" | "video";
  status: "preparing" | "ready" | "error";
  previewUrl: string;
  file?: File;
  poster?: File;
  width?: number;
  height?: number;
  blurData?: string;
  durationSec?: number;
  alt: string;
};

type Mode = "publish" | "draft" | "schedule";

const MAX = 10;

export function PostComposer() {
  const router = useRouter();
  const [items, setItems] = React.useState<Item[]>([]);
  const [caption, setCaption] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [mode, setMode] = React.useState<Mode>("publish");
  const [scheduleAt, setScheduleAt] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const cameraRef = React.useRef<HTMLInputElement>(null);
  const libraryRef = React.useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const dragDepth = React.useRef(0);

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const room = MAX - items.length;
    const files = Array.from(list).slice(0, room);
    if (list.length > room) {
      toast.warning(`You can attach up to ${MAX} items.`);
    }

    for (const file of files) {
      const id = crypto.randomUUID();
      const isVideo = file.type.startsWith("video/");
      const previewUrl = URL.createObjectURL(file);
      setItems((prev) => [
        ...prev,
        {
          id,
          kind: isVideo ? "video" : "image",
          status: "preparing",
          previewUrl,
          alt: "",
        },
      ]);

      try {
        if (isVideo) {
          const v = await prepareVideo(file);
          setItems((prev) =>
            prev.map((it) =>
              it.id === id
                ? {
                    ...it,
                    status: "ready",
                    file: v.file,
                    poster: v.poster,
                    width: v.width,
                    height: v.height,
                    durationSec: v.durationSec,
                  }
                : it,
            ),
          );
        } else {
          const img = await prepareImage(file);
          setItems((prev) =>
            prev.map((it) =>
              it.id === id
                ? {
                    ...it,
                    status: "ready",
                    file: img.file,
                    width: img.width,
                    height: img.height,
                    blurData: img.blurData,
                  }
                : it,
            ),
          );
        }
      } catch (err) {
        console.error(err);
        toast.error(`Couldn't process ${file.name}`);
        setItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...it, status: "error" } : it,
          ),
        );
      }
    }
  }

  function removeItem(id: string) {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
  }

  function move(id: string, dir: -1 | 1) {
    setItems((prev) => {
      const i = prev.findIndex((it) => it.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  const ready =
    items.length > 0 &&
    items.every((it) => it.status === "ready") &&
    !submitting &&
    (mode !== "schedule" || !!scheduleAt);

  async function onSubmit() {
    if (!ready) return;
    setSubmitting(true);
    const toastId = toast.loading("Uploading…");

    try {
      const media = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it.file) continue;

        const ext = it.kind === "video" ? "mp4" : "jpg";
        const blob = await upload(
          `posts/${Date.now()}-${i}.${ext}`,
          it.file,
          { access: "public", handleUploadUrl: "/api/blob/upload" },
        );

        let posterUrl: string | undefined;
        if (it.poster) {
          const p = await upload(
            `posts/${Date.now()}-${i}-poster.jpg`,
            it.poster,
            { access: "public", handleUploadUrl: "/api/blob/upload" },
          );
          posterUrl = p.url;
        }

        media.push({
          url: blob.url,
          kind: it.kind,
          width: it.width,
          height: it.height,
          blurData: it.blurData,
          posterUrl,
          durationSec: it.durationSec,
          alt: it.alt || undefined,
          position: i,
        });
      }

      const result = await createPost({
        caption: caption.trim() || undefined,
        location: location.trim() || undefined,
        status:
          mode === "publish"
            ? "published"
            : mode === "draft"
              ? "draft"
              : "scheduled",
        publishAt:
          mode === "schedule" && scheduleAt
            ? new Date(scheduleAt).toISOString()
            : undefined,
        media,
      });

      if (!result.ok) {
        toast.error(result.error, { id: toastId });
        setSubmitting(false);
        return;
      }

      toast.success(
        mode === "publish"
          ? "Posted!"
          : mode === "draft"
            ? "Saved as draft"
            : "Scheduled",
        { id: toastId },
      );
      items.forEach((it) => URL.revokeObjectURL(it.previewUrl));
      setItems([]);
      setCaption("");
      setLocation("");
      router.refresh();
      if (mode === "publish" && result.id) {
        router.push(`/p/${result.id}`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Upload failed. Please try again.", { id: toastId });
      setSubmitting(false);
    }
  }

  function isFileDrag(e: React.DragEvent) {
    return Array.from(e.dataTransfer?.types ?? []).includes("Files");
  }

  function handleDragEnter(e: React.DragEvent<HTMLDivElement>) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    if (!isFileDrag(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }

  return (
    <div
      className="space-y-5 px-4 py-4"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={cameraRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {items.length === 0 ? (
        <div
          className={cn(
            "flex flex-col items-center gap-4 rounded-2xl border border-dashed py-12 transition-colors",
            isDragging
              ? "border-foreground/50 bg-accent/40"
              : "border-border",
          )}
        >
          <p className="text-muted-foreground text-sm">
            {isDragging ? "Drop to upload" : "Add photos or video"}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => cameraRef.current?.click()}>
              <Camera className="size-4" /> Camera
            </Button>
            <Button
              variant="outline"
              onClick={() => libraryRef.current?.click()}
            >
              <ImagePlus className="size-4" /> Library
            </Button>
          </div>
          <p className="text-muted-foreground/70 hidden text-xs sm:block">
            or drop photos here
          </p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {items.map((it, i) => (
              <div
                key={it.id}
                className="bg-muted relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.previewUrl}
                  alt=""
                  className="size-full object-cover"
                />
                {it.status === "preparing" && (
                  <div className="absolute inset-0 grid place-items-center bg-black/40">
                    <Loader2 className="size-5 animate-spin text-white" />
                  </div>
                )}
                {it.status === "error" && (
                  <div className="absolute inset-0 grid place-items-center bg-red-500/50 text-xs text-white">
                    failed
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  aria-label="Remove"
                  className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white"
                >
                  <X className="size-3.5" />
                </button>
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  <button
                    type="button"
                    onClick={() => move(it.id, -1)}
                    disabled={i === 0}
                    aria-label="Move left"
                    className="grid size-6 place-items-center rounded-full bg-black/60 text-white disabled:opacity-30"
                  >
                    <ArrowLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(it.id, 1)}
                    disabled={i === items.length - 1}
                    aria-label="Move right"
                    className="grid size-6 place-items-center rounded-full bg-black/60 text-white disabled:opacity-30"
                  >
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {items.length < MAX && (
              <button
                type="button"
                onClick={() => libraryRef.current?.click()}
                className="border-border text-muted-foreground grid aspect-square w-28 shrink-0 place-items-center rounded-xl border border-dashed"
              >
                <ImagePlus className="size-5" />
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write something…"
                rows={3}
                maxLength={5000}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <div className="relative">
                <MapPin className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Where was this?"
                  className="pl-9"
                  maxLength={200}
                />
              </div>
            </div>

            <div className="flex gap-2">
              {(["publish", "draft", "schedule"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn(
                    "flex-1 rounded-lg border py-2 text-sm capitalize transition-colors",
                    mode === m
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "publish" ? "Post now" : m}
                </button>
              ))}
            </div>

            {mode === "schedule" && (
              <Input
                type="datetime-local"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
              />
            )}

            <Button
              className="h-12 w-full"
              disabled={!ready}
              onClick={onSubmit}
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {mode === "publish"
                ? "Share"
                : mode === "draft"
                  ? "Save draft"
                  : "Schedule"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
