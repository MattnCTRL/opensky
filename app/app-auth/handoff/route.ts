import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createHandoffCode } from "@/lib/app-handoff";
import { APP_CALLBACK_SCHEME } from "@/lib/site-config";

export const dynamic = "force-dynamic";

/**
 * Runs in the system browser right after sign-in: issues a single-use code
 * and returns to the app through its URL scheme.
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
  const code = await createHandoffCode(session.user.id);
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${APP_CALLBACK_SCHEME}://auth?code=${encodeURIComponent(code)}`,
      "Cache-Control": "no-store",
    },
  });
}
