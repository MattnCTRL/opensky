import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/**
 * Issues short-lived client upload tokens. The owner can upload full post media
 * (images/video/audio, large cap); any other signed-in, non-banned user can
 * upload an avatar image only, with a small cap. Banned/anonymous get nothing.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await auth();
        const user = session?.user;
        if (!user || user.banned) {
          throw new Error("Sign in to upload.");
        }
        if (user.role === "owner") {
          return {
            allowedContentTypes: [
              ...IMAGE_TYPES,
              "video/mp4",
              "video/quicktime",
              "video/webm",
              "audio/mpeg",
              "audio/mp3",
              "audio/wav",
              "audio/ogg",
              "audio/aac",
            ],
            maximumSizeInBytes: 200 * 1024 * 1024, // 200MB (video headroom)
            addRandomSuffix: true,
            tokenPayload: JSON.stringify({ uid: user.id }),
          };
        }
        // Friends: avatar images only.
        return {
          allowedContentTypes: IMAGE_TYPES,
          maximumSizeInBytes: 10 * 1024 * 1024, // 10MB
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ uid: user.id }),
        };
      },
      onUploadCompleted: async () => {
        // No-op: the client passes the resulting URL to the createPost
        // server action, which is the source of truth.
      },
    });

    return NextResponse.json(json);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
