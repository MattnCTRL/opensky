"use client";

import { upload } from "@vercel/blob/client";
import { createPost } from "@/app/(app)/studio/actions";

/**
 * Module-level upload queue so posting survives navigation: the composer
 * enqueues a fully-prepared post and can unmount immediately; uploads and the
 * createPost call continue here, with progress surfaced via UploadTray.
 * Jobs live in memory only — a full page reload cancels them (the tray warns
 * via beforeunload while anything is active).
 */

export type PostMode = "publish" | "draft" | "schedule";

export type PendingItem = {
  kind: "image" | "video";
  file: File;
  poster?: File;
  width?: number;
  height?: number;
  blurData?: string;
  durationSec?: number;
  alt?: string;
  /** Object URL owned by the manager once enqueued; revoked on dismiss. */
  previewUrl: string;
  bytesSent: number;
  bytesTotal: number;
  uploadedUrl?: string;
  uploadedPosterUrl?: string;
};

export type UploadJob = {
  id: string;
  status: "uploading" | "saving" | "done" | "error";
  error?: string;
  postId?: string;
  mode: PostMode;
  caption?: string;
  location?: string;
  publishAt?: string;
  items: PendingItem[];
  /** Increments per run() so a retry can invalidate the previous attempt. */
  runToken: number;
  abort?: AbortController;
};

let jobs: UploadJob[] = [];
const listeners = new Set<() => void>();

function emit() {
  jobs = [...jobs];
  for (const fn of listeners) fn();
}

let lastProgressEmit = 0;
function emitProgress() {
  const now = performance.now();
  if (now - lastProgressEmit < 150) return;
  lastProgressEmit = now;
  emit();
}

export function subscribeUploads(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getUploadJobs(): UploadJob[] {
  return jobs;
}

const EMPTY: UploadJob[] = [];
export function getServerUploadJobs(): UploadJob[] {
  return EMPTY;
}

export function hasActiveUploads(): boolean {
  return jobs.some((j) => j.status === "uploading" || j.status === "saving");
}

/** Errored jobs still hold the only copy of the post — a reload loses them. */
export function hasUnfinishedUploads(): boolean {
  return jobs.some((j) => j.status !== "done");
}

/** 0..1 across every byte in the job (posters are small; ignored). */
export function jobProgress(job: UploadJob): number {
  const total = job.items.reduce((sum, it) => sum + it.bytesTotal, 0);
  if (!total) return 0;
  const sent = job.items.reduce((sum, it) => sum + it.bytesSent, 0);
  return Math.min(1, sent / total);
}

export function enqueuePost(input: {
  mode: PostMode;
  caption?: string;
  location?: string;
  publishAt?: string;
  items: Array<Omit<PendingItem, "bytesSent" | "bytesTotal" | "uploadedUrl" | "uploadedPosterUrl">>;
}): string {
  const job: UploadJob = {
    id: crypto.randomUUID(),
    status: "uploading",
    mode: input.mode,
    caption: input.caption,
    location: input.location,
    publishAt: input.publishAt,
    runToken: 0,
    items: input.items.map((it) => {
      // A raw-video object URL can't render in the tray's <img>; swap in the
      // poster frame and release the video URL we were handed.
      let previewUrl = it.previewUrl;
      if (it.kind === "video" && it.poster) {
        URL.revokeObjectURL(it.previewUrl);
        previewUrl = URL.createObjectURL(it.poster);
      }
      return { ...it, previewUrl, bytesSent: 0, bytesTotal: it.file.size };
    }),
  };
  jobs.push(job);
  emit();
  void run(job);
  return job.id;
}

export function retryJob(id: string) {
  const job = jobs.find((j) => j.id === id);
  if (!job || job.status !== "error") return;
  // Stop any upload still in flight from the failed run before restarting,
  // so the same file never uploads twice concurrently.
  job.abort?.abort();
  job.error = undefined;
  job.status = "uploading";
  emit();
  void run(job);
}

export function dismissJob(id: string) {
  const job = jobs.find((j) => j.id === id);
  if (!job) return;
  for (const it of job.items) URL.revokeObjectURL(it.previewUrl);
  jobs = jobs.filter((j) => j.id !== id);
  emit();
}

async function run(job: UploadJob) {
  const token = ++job.runToken;
  const ctrl = new AbortController();
  job.abort = ctrl;
  const stale = () => job.runToken !== token;
  try {
    const stamp = Date.now();
    // Parallel uploads; already-uploaded items are skipped on retry.
    await Promise.all(
      job.items.map(async (it, i) => {
        if (!it.uploadedUrl) {
          const ext = it.kind === "video" ? "mp4" : "jpg";
          const blob = await upload(`posts/${stamp}-${i}.${ext}`, it.file, {
            access: "public",
            handleUploadUrl: "/api/blob/upload",
            multipart: it.kind === "video",
            abortSignal: ctrl.signal,
            onUploadProgress: ({ loaded, total }) => {
              if (stale()) return;
              it.bytesSent = loaded;
              if (total) it.bytesTotal = total;
              emitProgress();
            },
          });
          if (stale()) return;
          it.uploadedUrl = blob.url;
          it.bytesSent = it.bytesTotal;
          emit();
        }
        if (it.poster && !it.uploadedPosterUrl) {
          const p = await upload(
            `posts/${stamp}-${i}-poster.jpg`,
            it.poster,
            {
              access: "public",
              handleUploadUrl: "/api/blob/upload",
              abortSignal: ctrl.signal,
            },
          );
          if (stale()) return;
          it.uploadedPosterUrl = p.url;
        }
      }),
    );
    if (stale()) return;

    job.status = "saving";
    emit();

    const result = await createPost({
      caption: job.caption,
      location: job.location,
      status:
        job.mode === "publish"
          ? "published"
          : job.mode === "draft"
            ? "draft"
            : "scheduled",
      publishAt: job.publishAt,
      media: job.items.map((it, i) => ({
        url: it.uploadedUrl!,
        kind: it.kind,
        width: it.width,
        height: it.height,
        blurData: it.blurData,
        posterUrl: it.uploadedPosterUrl,
        durationSec: it.durationSec,
        alt: it.alt,
        position: i,
      })),
    });

    if (stale()) return;

    if (!result.ok) {
      job.status = "error";
      job.error = result.error;
      emit();
      return;
    }

    job.status = "done";
    job.postId = result.id;
    emit();
  } catch (err) {
    if (stale()) return;
    console.error(err);
    job.status = "error";
    job.error = "Upload failed — check your connection and retry.";
    emit();
  }
}
