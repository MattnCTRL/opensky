"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, Check, Loader2, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  dismissJob,
  getServerUploadJobs,
  getUploadJobs,
  hasUnfinishedUploads,
  jobProgress,
  retryJob,
  subscribeUploads,
  type UploadJob,
} from "@/lib/upload-manager";

/**
 * Floating card(s) showing posts uploading in the background. Mounted once in
 * the ROOT layout so it survives every route — including /journey, which
 * renders outside the AppShell.
 */
export function UploadTray() {
  const jobs = React.useSyncExternalStore(
    subscribeUploads,
    getUploadJobs,
    getServerUploadJobs,
  );
  const router = useRouter();
  const handled = React.useRef(new Set<string>());

  React.useEffect(() => {
    for (const job of jobs) {
      if (job.status !== "done" || handled.current.has(job.id)) continue;
      handled.current.add(job.id);
      toast.success(
        job.mode === "publish"
          ? "Posted!"
          : job.mode === "draft"
            ? "Draft saved"
            : "Post scheduled",
        job.mode === "publish" && job.postId
          ? {
              action: {
                label: "View",
                onClick: () => router.push(`/p/${job.postId}`),
              },
            }
          : undefined,
      );
      router.refresh();
      const id = job.id;
      setTimeout(() => dismissJob(id), 3500);
    }
  }, [jobs, router]);

  // A reload would abandon in-memory uploads — including errored jobs, which
  // still hold the only copy of the post. Warn first.
  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (hasUnfinishedUploads()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (!jobs.length) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-40 px-4 sm:bottom-6"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      aria-live="polite"
    >
      <div className="mx-auto flex max-w-xl flex-col gap-2">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}

function JobCard({ job }: { job: UploadJob }) {
  const progress = jobProgress(job);
  const cover = job.items[0];
  const label =
    job.status === "uploading"
      ? job.mode === "publish"
        ? "Posting…"
        : job.mode === "draft"
          ? "Saving draft…"
          : "Scheduling…"
      : job.status === "saving"
        ? "Finishing up…"
        : job.status === "done"
          ? job.mode === "publish"
            ? "Posted"
            : "Saved"
          : (job.error ?? "Upload failed");

  return (
    <div className="bg-background/95 pointer-events-auto overflow-hidden rounded-2xl border shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3 p-3">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.previewUrl}
            alt=""
            className="bg-muted size-11 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-medium",
              job.status === "error" && "text-destructive",
            )}
          >
            {label}
          </p>
          {job.status === "uploading" && (
            <p className="text-muted-foreground text-xs tabular-nums">
              {Math.round(progress * 100)}%
              {job.items.length > 1 && ` · ${job.items.length} items`}
            </p>
          )}
          {job.status === "error" && (
            <p className="text-muted-foreground truncate text-xs">
              Your media is still here — retry when you&apos;re ready.
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {job.status === "uploading" || job.status === "saving" ? (
            <Loader2 className="text-muted-foreground size-4 animate-spin" />
          ) : job.status === "done" ? (
            <Check className="size-4 text-green-600" />
          ) : (
            <>
              <AlertCircle className="text-destructive size-4" />
              <button
                type="button"
                onClick={() => retryJob(job.id)}
                aria-label="Retry upload"
                className="hover:bg-muted grid size-8 place-items-center rounded-full transition-colors"
              >
                <RotateCcw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => dismissJob(job.id)}
                aria-label="Discard upload"
                className="hover:bg-muted text-muted-foreground grid size-8 place-items-center rounded-full transition-colors"
              >
                <X className="size-4" />
              </button>
            </>
          )}
        </div>
      </div>
      {(job.status === "uploading" || job.status === "saving") && (
        <div className="bg-muted h-1 w-full">
          <div
            className="bg-foreground h-full transition-[width] duration-300 ease-out"
            style={{
              width:
                job.status === "saving"
                  ? "100%"
                  : `${Math.max(4, Math.round(progress * 100))}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
