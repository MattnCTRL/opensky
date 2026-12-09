"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Plus, X } from "lucide-react";
import {
  PostComposer,
  type PostComposerHandle,
} from "@/components/studio/post-composer";

/**
 * The owner's floating "new post" button. One tap opens the system photo
 * picker; the composer sheet appears once something is picked. The composer
 * stays mounted while the sheet is closed, so a half-written post survives
 * closing it and the button reopens that post instead of the picker.
 */
export function NewPost() {
  const [open, setOpen] = React.useState(false);
  const [itemCount, setItemCount] = React.useState(0);
  const composer = React.useRef<PostComposerHandle>(null);
  const picker = React.useRef<HTMLInputElement>(null);

  const inProgress = itemCount > 0;

  return (
    <>
      <input
        ref={picker}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (!files.length) return;
          composer.current?.addFiles(files);
          setOpen(true);
        }}
      />

      <button
        type="button"
        aria-label={inProgress ? "Continue your post" : "New post"}
        onClick={() => {
          if (inProgress) setOpen(true);
          else picker.current?.click();
        }}
        className="bg-foreground text-background focus-visible:ring-ring fixed right-5 z-30 grid size-14 place-items-center rounded-full shadow-lg outline-none transition-transform focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-95 sm:right-[max(2rem,calc(50%-23.5rem))]"
        style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
      >
        <Plus className="size-7" strokeWidth={2.25} />
        {inProgress && (
          <span className="border-background absolute top-0.5 right-0.5 size-3.5 rounded-full border-2 bg-[#ef8b6e]" />
        )}
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal keepMounted>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup
            className="bg-background text-foreground fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl border-t shadow-2xl outline-none transition duration-200 ease-out data-ending-style:translate-y-8 data-ending-style:opacity-0 data-starting-style:translate-y-8 data-starting-style:opacity-0 sm:border-x"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="bg-background/95 sticky top-0 z-10 flex items-center justify-between px-4 py-3 backdrop-blur-md">
              <Dialog.Title className="text-base font-semibold">
                New post
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="hover:bg-muted -mr-1 grid size-9 place-items-center rounded-full transition-colors"
              >
                <X className="size-5" />
              </Dialog.Close>
            </div>
            <PostComposer
              ref={composer}
              onItemCount={setItemCount}
              onSubmitted={() => setOpen(false)}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
