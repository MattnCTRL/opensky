import { NextResponse } from "next/server";
import { encode } from "next-auth/jwt";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { redeemHandoffCode } from "@/lib/app-handoff";
import { clientIp, withinLimit, QUARTER_HOUR } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Auth.js's default session lifetime. */
const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;

/**
 * Runs in the app's web view: exchanges a handoff code for a session cookie
 * in this cookie store. The cookie is the same JWT Auth.js issues at sign-in,
 * so every later request is handled by Auth.js as usual.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const fail = () => NextResponse.redirect(new URL("/signin", url));

  if (!(await withinLimit(`app-session:ip:${await clientIp()}`, 20, QUARTER_HOUR))) {
    return fail();
  }

  const userId = await redeemHandoffCode(url.searchParams.get("code") ?? "");
  if (!userId) return fail();

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { id: true, email: true, name: true, image: true },
  });
  if (!user) return fail();

  // Auth.js names the cookie by scheme and uses that name as the JWT salt.
  const secure = url.protocol === "https:";
  const cookieName = secure
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";
  const token = await encode({
    token: {
      sub: user.id,
      id: user.id,
      email: user.email,
      name: user.name,
      picture: user.image,
    },
    secret: getEnv().AUTH_SECRET,
    salt: cookieName,
    maxAge: SESSION_MAX_AGE_S,
  });

  const response = NextResponse.redirect(new URL("/feed", url));
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
