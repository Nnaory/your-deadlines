"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

type Placement = "below" | "above" | "right" | "rightUp";

type PopoverProps = {
  /** Content of the trigger button. */
  trigger: ReactNode;
  /** Accessible name of the trigger when its content is not enough (icon only, rail). */
  triggerLabel?: string;
  triggerClassName: string;
  /** Where the panel opens. "right" is for the 64 px rail. */
  placement?: Placement | { base: Placement; rail: Placement };
  panelClassName?: string;
  /** The panel content. Receives `close` so a choice can close the popover. */
  children: (close: () => void) => ReactNode;
  disabled?: boolean;
};

const PLACE: Record<Placement, string> = {
  below: "top-full left-0 mt-1.5",
  above: "bottom-full left-0 mb-1.5",
  right: "top-0 left-full ml-2",
  rightUp: "bottom-0 left-full ml-2",
};
// In the rail the sidebar is 64 px wide, so panels open to the right of it (DESIGN_NEW.md section 5.2).
const RAIL_PLACE: Record<Placement, string> = {
  below: "max-desk:group-data-[expanded=false]/side:top-full max-desk:group-data-[expanded=false]/side:left-0",
  above: "max-desk:group-data-[expanded=false]/side:bottom-full max-desk:group-data-[expanded=false]/side:left-0",
  right:
    "max-desk:group-data-[expanded=false]/side:top-0 max-desk:group-data-[expanded=false]/side:bottom-auto max-desk:group-data-[expanded=false]/side:left-full max-desk:group-data-[expanded=false]/side:mt-0 max-desk:group-data-[expanded=false]/side:mb-0 max-desk:group-data-[expanded=false]/side:ml-2",
  rightUp:
    "max-desk:group-data-[expanded=false]/side:top-auto max-desk:group-data-[expanded=false]/side:bottom-0 max-desk:group-data-[expanded=false]/side:left-full max-desk:group-data-[expanded=false]/side:mt-0 max-desk:group-data-[expanded=false]/side:mb-0 max-desk:group-data-[expanded=false]/side:ml-2",
};

/**
 * A small panel attached to a button: the semester switcher and the profile menu. docs/DESIGN_NEW.md section 7.8.
 * Escape or a click outside closes it and returns focus to the button. It is not modal, so Tab can leave it,
 * and leaving it closes it. Surface, 1 px border, 8 px radius, `shadow-pop`.
 */
export function Popover({ trigger, triggerLabel, triggerClassName, placement = "below", panelClassName = "", children, disabled }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const buttonId = useId();
  const { base, rail } = typeof placement === "string" ? { base: placement, rail: null } : placement;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    const panel = document.getElementById(panelId);
    (panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel?.querySelector<HTMLElement>("a, button:not([disabled])"))?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, panelId]);

  // Looked up by id, not through the ref, because close is handed to the panel content during render.
  const close = () => {
    setOpen(false);
    document.getElementById(buttonId)?.focus();
  };

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (open && !root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={panelId}
          className={`popover-in absolute z-40 rounded-md border border-line bg-surface-raised p-2 text-ink shadow-pop ${PLACE[base]} ${
            rail ? RAIL_PLACE[rail] : ""
          } ${panelClassName}`}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

/** One row of a popover menu: 44 px high, icon and text. */
export const popoverItem =
  "flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-body text-ink transition-colors hover:bg-hover";