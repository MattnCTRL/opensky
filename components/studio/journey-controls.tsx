"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MapPin, MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setLocationSharing } from "@/app/(app)/studio/profile-actions";

export function JourneyControls({ initialSharing }: { initialSharing: boolean }) {
  const [sharing, setSharing] = useState(initialSharing);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !sharing;
    startTransition(async () => {
      const res = await setLocationSharing(next);
      if (res.ok) {
        setSharing(next);
        toast.success(
          next ? "Location sharing is on." : "Location sharing paused.",
        );
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="space-y-4 p-4">
      <div className="rounded-xl border p-4">
        <div className="flex items-start gap-3">
          {sharing ? (
            <MapPin className="mt-0.5 size-5 text-emerald-500" />
          ) : (
            <MapPinOff className="text-muted-foreground mt-0.5 size-5" />
          )}
          <div className="flex-1">
            <h3 className="font-semibold">Live location sharing</h3>
            <p className="text-muted-foreground mt-1 text-sm text-pretty">
              {sharing
                ? "Your latest location and route are visible on the public journey map."
                : "The journey map is paused. Visitors won't see your current location or route."}
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button
            onClick={toggle}
            disabled={pending}
            variant={sharing ? "outline" : "default"}
          >
            {sharing ? "Pause sharing" : "Resume sharing"}
          </Button>
          <Button variant="ghost" render={<Link href="/journey" />}>
            View map
          </Button>
        </div>
      </div>

      <div className="text-muted-foreground rounded-xl border p-4 text-sm">
        <p className="text-foreground font-medium">Sending location</p>
        <p className="mt-1 text-pretty">
          A free phone app (OwnTracks or Overland) posts your GPS to{" "}
          <code className="bg-muted rounded px-1 py-0.5 text-xs">
            /api/track
          </code>{" "}
          using your{" "}
          <code className="bg-muted rounded px-1 py-0.5 text-xs">
            TRACK_INGEST_SECRET
          </code>
          . Even while pausing, the kill-switch above keeps points off the public
          map.
        </p>
      </div>
    </div>
  );
}
