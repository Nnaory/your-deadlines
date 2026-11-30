"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "./button";
import { Dialog } from "./dialog";

type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  /** Return an error message to keep the dialog open, or nothing on success. */
  onConfirm: () => Promise<string | void>;
};

/** Confirmation before destructive actions. docs/DESIGN.md §9.2 */
export function ConfirmDialog({ open, onClose, title, description, confirmLabel, onConfirm }: ConfirmDialogProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (pending) return;
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} title={title} description={description}>
      {error && (
        <p role="alert" className="mb-4 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={close} disabled={pending} className={buttonClasses("secondary")}>
          Cancel
        </button>
        <button
          type="button"
          disabled={pending}
          className={buttonClasses("destructive")}
          onClick={() =>
            startTransition(async () => {
              try {
                const message = await onConfirm();
                if (message) setError(message);
                else {
                  setError(null);
                  onClose();
                }
              } catch {
                setError("Couldn’t delete. Check your connection and try again.");
              }
            })
          }
        >
          {pending ? "Deleting…" : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
