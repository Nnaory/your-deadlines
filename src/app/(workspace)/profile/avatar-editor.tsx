"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Avatar } from "@/components/profile/avatar";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { AVATAR_LIMITS } from "@/lib/validation/profile";
import { removeAvatarAction, uploadAvatarAction } from "./actions";

type AvatarEditorProps = { url: string | null; label: string };

/** Scales the picked picture to a centered square so the upload stays small. */
async function toSquareBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(AVATAR_LIMITS.size, side);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();

  // Try a few qualities until it fits the limit.
  for (const quality of [0.86, 0.72, 0.58, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.type === "image/webp" && blob.size <= AVATAR_LIMITS.maxBytes) return blob;
  }
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.7));
  if (jpeg && jpeg.size <= AVATAR_LIMITS.maxBytes) return jpeg;
  throw new Error("too large");
}

export function AvatarEditor({ url, label }: AvatarEditorProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const status = useStatusMessage();

  function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same file again
    if (!file) return;
    setError(null);

    if (!file.type.startsWith("image/")) return setError("Choose an image file.");
    if (file.size > AVATAR_LIMITS.maxPickBytes) {
      return setError(`That picture is too large. Choose one under ${AVATAR_LIMITS.maxPickBytes / 1024 / 1024} MB.`);
    }

    startTransition(async () => {
      try {
        const blob = await toSquareBlob(file);
        const form = new FormData();
        form.append("avatar", blob, "avatar");
        const result = await uploadAvatarAction(form);
        if (result.ok) status.show("Photo saved.");
        else setError(result.error ?? "Couldn’t save the photo.");
      } catch {
        setError("Couldn’t use that picture. Try another one (JPG, PNG, or WebP).");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Avatar url={url} label={label} size="lg" />
      <div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onPick} />
          <button type="button" disabled={pending} onClick={() => input.current?.click()} className={buttonClasses("secondary")}>
            <Camera aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {pending ? "Saving…" : url ? "Change photo" : "Add photo"}
          </button>
          {url && (
            <button type="button" disabled={pending} onClick={() => setConfirmRemove(true)} className={buttonClasses("ghost", "hover:text-danger")}>
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Remove
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-ink-secondary">
          JPG, PNG, or WebP. It is scaled to a square in your browser and kept under {AVATAR_LIMITS.maxBytes / 1024} KB. Changing
          or removing the photo deletes the old file.
        </p>
        {error && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {error}
          </p>
        )}
        <StatusMessage message={status.message} />
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title="Remove your photo?"
        description="The file is deleted from storage. You can add a new one any time."
        confirmLabel="Remove photo"
        onConfirm={async () => {
          const result = await removeAvatarAction();
          if (!result.ok) return result.error ?? "Couldn’t remove the photo.";
          status.show("Photo removed.");
        }}
      />
    </div>
  );
}
