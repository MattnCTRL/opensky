import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <AppShell
      user={
        user
          ? { name: user.name, image: user.image, role: user.role }
          : null
      }
    >
      {children}
    </AppShell>
  );
}
