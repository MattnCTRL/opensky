import type { DefaultSession } from "next-auth";

type Role = "owner" | "friend";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      banned: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: Role;
    banned?: boolean;
  }
}

declare module "@auth/core/adapters" {
  interface AdapterUser {
    role?: Role;
    banned?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
  }
}
