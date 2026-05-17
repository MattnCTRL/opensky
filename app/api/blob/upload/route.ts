import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Issues short-lived client upload tokens — only to the owner. Friends can
 * never get a token, so only you can put media in Blob storage.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const session = await auth();
        if (session?.user?.role !== "owner") {
          throw new Error("Only the owner can upload media.");
        }
        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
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
          tokenPayload: JSON.stringify({ uid: session.user.id }),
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
