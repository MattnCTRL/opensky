import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/schema";
import { isOwnerEmail } from "@/lib/env";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "database" },
  providers: [Google],
  pages: { signIn: "/signin" },
  callbacks: {
    /**
     * Role is derived from email on every request — the OWNER_EMAIL is the
     * only source of truth. A non-owner can never hold the owner role even
     * if the DB row is tampered with.
     */
    session({ session, user }) {
      const isOwner = isOwnerEmail(user.email);
      session.user.id = user.id;
      session.user.role = isOwner ? "owner" : "friend";
      session.user.banned = user.banned ?? false;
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
