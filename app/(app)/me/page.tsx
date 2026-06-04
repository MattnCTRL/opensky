import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { EditProfileForm } from "@/components/profile/edit-profile-form";

export const metadata: Metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function MyProfilePage() {
  const user = await requireUser("/me");
  const row = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    columns: { name: true, avatarUrl: true, link: true },
  });

  return (
    <EditProfileForm
      initial={{
        name: row?.name ?? "",
        avatarUrl: row?.avatarUrl ?? "",
        link: row?.link ?? "",
      }}
    />
  );
}
