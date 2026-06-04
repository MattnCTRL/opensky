import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/schema";
import { isOwnerEmail } from "@/lib/env";
import { verifyPassword } from "@/lib/password";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  // JWT (not database) sessions: required for the Credentials provider.
  // Google still creates user/account rows via the adapter; the sessions
  // table simply goes unused.
  session: { strategy: "jwt" },
  providers: [
    Google,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const email = parsed.data.email.toLowerCase();
        // The owner authenticates via Google only — never password.
        if (isOwnerEmail(email)) return null;
        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });
        if (!user?.passwordHash) return null;
        const ok = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  pages: { signIn: "/signin" },
  callbacks: {
    /** Carry the DB user id into the token on first sign-in. */
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    /**
     * Role is derived from email on every request — OWNER_EMAIL is the only
     * source of truth, so a non-owner can never hold the owner role. `banned`
     * is read live from the DB (a JWT can't carry a fresh value).
     */
    async session({ session, token }) {
      // token.sub is the user id by default; token.id is set in the jwt cb.
      const id = typeof token.id === "string" ? token.id : token.sub;
      if (id) session.user.id = id;
      session.user.role = isOwnerEmail(session.user.email) ? "owner" : "friend";
      const row = id
        ? await db.query.users.findFirst({
            where: eq(users.id, id),
            columns: { banned: true, avatarUrl: true, name: true, image: true },
          })
        : null;
      session.user.banned = row?.banned ?? false;
      // Reflect the user's edited avatar/name immediately (no re-login).
      if (row) {
        session.user.image = row.avatarUrl ?? row.image ?? session.user.image;
        session.user.name = row.name ?? session.user.name;
      }
      return session;
    },
  },
  events: {
    /** Keep the DB role column in sync with the derived role. */
    async signIn({ user }) {
      if (!user?.id) return;
      const desired = isOwnerEmail(user.email) ? "owner" : "friend";
      if (user.role !== desired) {
        await db
          .update(users)
          .set({ role: desired })
          .where(eq(users.id, user.id));
      }
    },
  },
});
