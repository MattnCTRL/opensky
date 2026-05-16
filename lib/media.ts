"use client";

import imageCompression from "browser-image-compression";

export type PreparedImage = {
  file: File;
  width: number;
  height: number;
  blurData: string;
};

export type PreparedVideo = {
  file: File;
  poster: File;
  width: number;
  height: number;
  durationSec: number;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Tiny blurred base64 placeholder for instant-feel image loads. */
async function makeBlur(img: HTMLImageElement): Promise<string> {
  const w = 20;
  const h = Math.max(1, Math.round((img.height / img.width) * w));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.4);
}

/**
 * Converts HEIC → JPEG (iPhone photos), compresses/resizes, and produces a
 * blur placeholder + real dimensions. Keeps cellular uploads fast.
 */
export async function prepareImage(input: File): Promise<PreparedImage> {
  let file = input;

  // iPhone HEIC/HEIF — convert before anything else can choke on it.
  const isHeic =
    /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (isHeic) {
    const { heicTo } = await import("heic-to");
    const jpeg = await heicTo({
      blob: file,
      type: "image/jpeg",
      quality: 0.92,
    });
    file = new File([jpeg], file.name.replace(/\.[^.]+$/, ".jpg"), {
      type: "image/jpeg",
    });
  }

  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 2048,
    maxSizeMB: 2.5,
    useWebWorker: true,
    fileType: "image/jpeg",
    initialQuality: 0.85,
  });

  const finalFile = new File(
    [compressed],
    file.name.replace(/\.[^.]+$/, ".jpg"),
    { type: "image/jpeg" },
  );

  const url = URL.createObjectURL(finalFile);
  try {
    const img = await loadImage(url);
    const blurData = await makeBlur(img);
    return {
      file: finalFile,
      width: img.naturalWidth,
      height: img.naturalHeight,
      blurData,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Reads video metadata and grabs a poster frame client-side. */
export function prepareVideo(input: File): Promise<PreparedVideo> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const url = URL.createObjectURL(input);
    video.src = url;

    video.onloadedmetadata = () => {
      // Seek slightly in so the poster isn't a black first frame.
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    };

    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read video"));
        return;
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            reject(new Error("Could not create poster"));
            return;
          }
          resolve({
            file: input,
            poster: new File([blob], "poster.jpg", { type: "image/jpeg" }),
            width: video.videoWidth,
            height: video.videoHeight,
            durationSec: Math.round(video.duration || 0),
          });
        },
        "image/jpeg",
        0.8,
      );
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load video"));
    };
  });
}
