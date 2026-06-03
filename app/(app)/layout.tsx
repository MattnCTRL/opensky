import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Everything under (app) — feed, profile, post pages, studio — requires an
  // account. Studio additionally enforces requireOwner on its own.
  const user = await requireUser("/feed");
  return (
    <AppShell user={{ name: user.name, image: user.image, role: user.role }}>
      {children}
    </AppShell>
  );
}
