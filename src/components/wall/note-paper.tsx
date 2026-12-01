"use client";

import { memo } from "react";
import { ArchiveRestore } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { paperIndex, tiltDegrees } from "@/lib/notes/board";

type NotePaperProps = {
  id: string;
  /** Position of the top-left corner on the board, and the stacking order. */
  x: number;
  y: number;
  z: number;
  /** YYYY-MM-DD */
  date: string;
  body: string;
};

/**
 * One note on the board. The same size for all notes. Paper color and tilt come from the id,
 * so a note always looks the same. It has no event handlers: the board handles pointer and keys for all
 * notes at once, and this component only re-renders when its own position, order, or text changes.
 */
export const NotePaper = memo(function NotePaper({ id, x, y, z, date, body }: NotePaperProps) {
  const { t, fmt } = useT();
  const tilt = tiltDegrees(id);
  const label = fmt.short(date);
  const preview = body.length > 90 ? `${body.slice(0, 90)}…` : body;

  return (
    <article
      data-note-id={id}
      data-tilt={tilt}
      tabIndex={0}
      aria-label={t("wall.noteAria", { date: label, preview })}
      className={`wall-note paper-${paperIndex(id)}`}
      style={{ transform: `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`, zIndex: z }}
    >
      <p className="wall-note-date" aria-hidden="true">
        {label}
      </p>
      <p className="wall-note-body" aria-hidden="true">
        {body}
      </p>
      <button type="button" data-store aria-label={t("wall.storeAria", { date: label })} className="wall-store">
        <ArchiveRestore aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </article>
  );
});