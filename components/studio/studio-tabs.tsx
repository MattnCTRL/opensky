"use client";

import { useRouter } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";

/** Tabs that write the active tab back to ?tab= so refresh/back remember it. */
export function StudioTabs({
  defaultTab,
  children,
}: {
  defaultTab: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <Tabs
      defaultValue={defaultTab}
      onValueChange={(value) => {
        router.replace(`/studio?tab=${String(value)}`, { scroll: false });
      }}
    >
      {children}
    </Tabs>
  );
}
