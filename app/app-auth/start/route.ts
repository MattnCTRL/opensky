import { signIn } from "@/auth";

export const dynamic = "force-dynamic";

/**
 * Entry point the iPhone app opens in the system browser. Always goes through
 * Google's account chooser, then lands on the handoff route.
 */
export async function GET() {
  return signIn("google", { redirectTo: "/app-auth/handoff" });
}
