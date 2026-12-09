"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Camera,
  ImagePlus,
  Loader2,
  X,
  ArrowLeft,
  ArrowRight,
  MapPin,
  RotateCcw,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { prepareImage, prepareVideo } from "@/lib/media";
import { locationFromFile } from "@/lib/exif-location";
import { enqueuePost } from "@/lib/upload-manager";

type Item = {
  id: string;
  kind: "image" | "video";
  status: "preparing" | "ready" | "error";
  previewUrl: string;
  /** The untouched picked file — kept for retry (and EXIF reads). */
  original: File;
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

/** Local-time `datetime-local` value for "now", for the schedule min. */
function localDatetimeNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export type PostComposerHandle = {
  /** Add picked or dropped files to the post being composed. */
  addFiles: (files: File[]) => void;
};

export function PostComposer({
  ref,
  onItemCount,
  onSubmitted,
}: {
  ref?: React.Ref<PostComposerHandle>;
  /** Reports how many items the composition holds, on every change. */
  onItemCount?: (count: number) => void;
  /** Called once the post has been handed to the background uploader. */
  onSubmitted?: () => void;
}) {
  const [items, setItems] = React.useState<Item[]>([]);
  const [caption, setCaption] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [locationAuto, setLocationAuto] = React.useState(false);
  const [mode, setMode] = React.useState<Mode>("publish");
  const [scheduleAt, setScheduleAt] = React.useState("");
  const [showOptions, setShowOptions] = React.useState(false);

  const cameraRef = React.useRef<HTMLInputElement>(null);
  const libraryRef = React.useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const dragDepth = React.useRef(0);
  const locationTouched = React.useRef(false);
  const locationLookup = React.useRef(false);
  // Bumped on submit/removal so an in-flight geocode can't write a previous
  // composition's location into the next one.
  const lookupGen = React.useRef(0);
  // Mirrors items for synchronous MAX checks and unmount cleanup.
  const itemsRef = React.useRef<Item[]>([]);

  React.useEffect(() => {
    itemsRef.current = items;
    onItemCount?.(items.length);
  }, [items, onItemCount]);

  // Anything never handed to the upload manager must be revoked on unmount,
  // or abandoned compositions pin their files for the whole session.
  React.useEffect(
    () => () => {
      for (const it of itemsRef.current) URL.revokeObjectURL(it.previewUrl);
    },
    [],
  );

  /** Pull GPS EXIF off the original files and prefill the location field. */
  async function maybeFillLocation(files: File[]) {
    if (locationTouched.current || locationLookup.current) return;
    locationLookup.current = true;
    const gen = lookupGen.current;
    try {
      for (const file of files) {
        if (file.type.startsWith("video/")) continue;
        const name = await locationFromFile(file);
        if (lookupGen.current !== gen || locationTouched.current) return;
        if (!name) continue;
        setLocation((prev) => {
          if (prev) return prev;
          setLocationAuto(true);
          return name;
        });
        return;
      }
    } finally {
      locationLookup.current = false;
    }
  }

  async function prepare(id: string, file: File) {
    const isVideo = file.type.startsWith("video/");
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
        prev.map((it) => (it.id === id ? { ...it, status: "error" } : it)),
      );
    }
  }

  async function addFiles(list: FileList | File[] | null) {
    if (!list?.length) return;
    const files = Array.from(list);

    // EXIF must be read from the originals — the prep pipeline re-encodes
    // through canvas and strips it. Fire-and-forget alongside prep.
    void maybeFillLocation(files);

    let warned = false;
    for (const file of files) {
      // Re-check against the ref each iteration: overlapping addFiles calls
      // (drop + picker while a batch is still preparing) must share the cap.
      if (itemsRef.current.length >= MAX) {
        if (!warned) toast.warning(`You can attach up to ${MAX} items.`);
        warned = true;
        break;
      }
      const id = crypto.randomUUID();
      const isVideo = file.type.startsWith("video/");
      const previewUrl = URL.createObjectURL(file);
      const item: Item = {
        id,
        kind: isVideo ? "video" : "image",
        status: "preparing",
        previewUrl,
        original: file,
        alt: "",
      };
      itemsRef.current = [...itemsRef.current, item];
      setItems((prev) => [...prev, item]);
      await prepare(id, file);
    }
  }

  React.useImperativeHandle(ref, () => ({
    addFiles: (files) => void addFiles(files),
  }));

  function retryItem(id: string) {
    const target = items.find((it) => it.id === id);
    if (!target) return;
    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, status: "preparing" } : it,
      ),
    );
    void prepare(id, target.original);
  }

  function removeItem(id: string) {
    // The removed photo may be the GPS source — drop any pending lookup.
    lookupGen.current++;
    locationLookup.current = false;
    itemsRef.current = itemsRef.current.filter((it) => it.id !== id);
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
    (mode !== "schedule" || !!scheduleAt);

  /**
   * Hands the post to the background upload manager and gets out of the way —
   * no waiting on this screen while media uploads.
   */
  function onSubmit() {
    if (!ready) return;
    if (mode === "schedule") {
      // Validate NOW — createPost only runs after the background upload, so
      // this is the last moment the user can adjust the time.
      if (!scheduleAt || new Date(scheduleAt).getTime() <= Date.now()) {
        toast.error("Pick a schedule time in the future.");
        return;
      }
    }

    enqueuePost({
      mode,
      caption: caption.trim() || undefined,
      location: location.trim() || undefined,
      publishAt:
        mode === "schedule" && scheduleAt
          ? new Date(scheduleAt).toISOString()
          : undefined,
      // Preview URLs transfer to the manager (revoked when the job is
      // dismissed), so no revoke here.
      items: items
        .filter((it) => it.status === "ready" && it.file)
        .map((it) => ({
          kind: it.kind,
          file: it.file!,
          poster: it.poster,
          width: it.width,
          height: it.height,
          blurData: it.blurData,
          durationSec: it.durationSec,
          alt: it.alt || undefined,
          previewUrl: it.previewUrl,
        })),
    });

    // Invalidate any in-flight EXIF lookup so it can't fill the next post.
    lookupGen.current++;
    locationLookup.current = false;
    itemsRef.current = [];
    setItems([]);
    setCaption("");
    setLocation("");
    setLocationAuto(false);
    setScheduleAt("");
    setMode("publish");
    setShowOptions(false);
    locationTouched.current = false;

    onSubmitted?.();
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
      className="space-y-4 px-4 pb-4"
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
                  <button
                    type="button"
                    onClick={() => retryItem(it.id)}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 text-xs text-white"
                  >
                    <RotateCcw className="size-4" />
                    Tap to retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  aria-label="Remove"
                  className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-black/60 text-white"
                >
                  <X className="size-4" />
                </button>
                <div
                  className={cn(
                    "absolute inset-x-1 bottom-1 flex justify-between",
                    items.length < 2 && "hidden",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => move(it.id, -1)}
                    disabled={i === 0}
                    aria-label="Move left"
                    className="grid size-8 place-items-center rounded-full bg-black/60 text-white disabled:opacity-30"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(it.id, 1)}
                    disabled={i === items.length - 1}
                    aria-label="Move right"
                    className="grid size-8 place-items-center rounded-full bg-black/60 text-white disabled:opacity-30"
                  >
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            ))}
            {items.length < MAX && (
              <button
                type="button"
                onClick={() => libraryRef.current?.click()}
                aria-label="Add more media"
                className="border-border text-muted-foreground grid aspect-square w-28 shrink-0 place-items-center rounded-xl border border-dashed"
              >
                <ImagePlus className="size-5" />
              </button>
            )}
          </div>

          <div className="space-y-3">
            <Textarea
              id="caption"
              aria-label="Caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption…"
              rows={3}
              maxLength={5000}
              className="text-base"
            />

            <div className="space-y-1.5">
              <div className="relative">
                <MapPin className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  id="location"
                  value={location}
                  onChange={(e) => {
                    locationTouched.current = true;
                    setLocationAuto(false);
                    setLocation(e.target.value);
                  }}
                  aria-label="Location"
                  placeholder="Add a location"
                  className="pl-9"
                  maxLength={200}
                />
              </div>
              {locationAuto && (
                <p className="text-muted-foreground flex items-center gap-1 text-xs">
                  <Sparkles className="size-3" /> From your photo — edit if it
                  looks off
                </p>
              )}
            </div>

            <Button className="h-12 w-full" disabled={!ready} onClick={onSubmit}>
              {items.some((it) => it.status === "preparing")
                ? "Getting your media ready…"
                : mode === "publish"
                  ? "Share"
                  : mode === "draft"
                    ? "Save draft"
                    : "Schedule"}
            </Button>

            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              className="text-muted-foreground hover:text-foreground mx-auto flex items-center gap-1 text-xs"
            >
              Save as draft or schedule
              <ChevronDown
                className={cn("size-3 transition-transform", showOptions && "rotate-180")}
              />
            </button>

            {showOptions && (
              <>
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
                <div className="space-y-1.5">
                  <Label htmlFor="schedule-at">Goes live</Label>
                  <Input
                    id="schedule-at"
                    type="datetime-local"
                    value={scheduleAt}
                    min={localDatetimeNow()}
                    onChange={(e) => setScheduleAt(e.target.value)}
                  />
                </div>
              )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
