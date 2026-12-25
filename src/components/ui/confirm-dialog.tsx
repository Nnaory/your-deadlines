"use client";

import { useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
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

/** Confirmation before destructive actions. docs/DESIGN.md section 7.7 (the first focus is on Cancel) */
export function ConfirmDialog({ open, onClose, title, description, confirmLabel, onConfirm }: ConfirmDialogProps) {
  const { t } = useT();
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
        <p role="alert" className="mb-4 text-body text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" autoFocus onClick={close} disabled={pending} className={buttonClasses("secondary")}>
          {t("common.cancel")}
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
                setError(t("confirm.deleteFailed"));
              }
            })
          }
        >
          {pending ? t("confirm.deleting") : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
