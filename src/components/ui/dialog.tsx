"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useT } from "@/lib/i18n/client";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** A wider dialog for tables and lists. */
  wide?: boolean;
  children: ReactNode;
};

/**
 * Modal built on the native <dialog> element: focus trap, Escape to close,
 * and inert background come from the browser.
 * Centered on larger screens, bottom sheet below 640 px. docs/DESIGN.md section 7.7
 */
export function Dialog({ open, onClose, title, description, wide = false, children }: DialogProps) {
  const { t } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable element (the close button).
      // Forms should start in their first field instead.
      dialog.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus();
    }
    if (!open && dialog.open) dialog.close();

    // Next.js keeps the previous page mounted (hidden) while the next one shows.
    // A modal <dialog> left open there would keep blocking the whole document, so
    // every page after it stays unclickable. Close it whenever this component is
    // hidden, unmounted, or changes state.
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={(event) => {
        // React passes the close event of a dialog opened inside this one (a confirmation) up to here too.
        // Only this dialog's own close should close it.
        if (event.target === event.currentTarget) onClose();
      }}
      onClick={(event) => {
        // Click on the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) onClose();
      }}
      className={`m-auto w-full ${wide ? "max-w-[47.5rem]" : "max-w-[30rem]"} dialog-in rounded-lg border border-line bg-surface-raised p-0 text-ink shadow-modal backdrop:bg-(--overlay) max-sm:mb-0 max-sm:max-w-none max-sm:rounded-b-none`}
    >
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-display text-h2">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-body text-ink-secondary">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-sm text-ink-secondary hover:bg-hover hover:text-ink"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
