"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BlobUploadField } from "@/components/studio/blob-upload-field";
import { updateMyProfile } from "@/app/(app)/me/actions";

function initials(name: string): string {
  return (
    name
      .split(" ")
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

export function EditProfileForm({
  initial,
}: {
  initial: { name: string; avatarUrl: string; link: string };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl);
  const [link, setLink] = useState(initial.link);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await updateMyProfile({ name, avatarUrl, link });
      if (res.ok) {
        toast.success("Profile saved");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-6">
      <div>
        <h1 className="text-lg font-semibold">Your profile</h1>
        <p className="text-muted-foreground mt-1 text-sm text-pretty">
          Optional — set a photo, the name shown on your comments, and a link.
        </p>
      </div>

      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
          <AvatarFallback className="text-base">
            {initials(name || "?")}
          </AvatarFallback>
        </Avatar>
        <p className="text-muted-foreground text-xs text-pretty">
          Upload a photo (HEIC from your phone is fine) or paste an image URL.
        </p>
      </div>

      <BlobUploadField
        label="Avatar"
        accept="image/*"
        prefix="avatars"
        value={avatarUrl}
        onChange={setAvatarUrl}
      />

      <div className="space-y-1.5">
        <Label htmlFor="name">Display name</Label>
        <Input
          id="name"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder="The name shown on your comments"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="link">Link</Label>
        <Input
          id="link"
          value={link}
          maxLength={500}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://… (website or Instagram)"
        />
      </div>

      <Button onClick={save} disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </div>
  );
}
