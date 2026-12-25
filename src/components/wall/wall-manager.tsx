"use client";

import { Pencil, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Note } from "@/lib/data/notes";
import { useT } from "@/lib/i18n/client";
import { MAX_ON_BOARD, paperIndex } from "@/lib/notes/board";

type WallManagerProps = {
  open: boolean;
  onClose: () => void;
  /** Notes kept in storage. */
  stored: Note[];
  /** How many notes are on the board right now. */
  onBoardCount: number;
  onAdd: (note: Note) => void;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
};

/** The storage folder: notes that are kept but not drawn. From here a note goes back to the board. */
export function WallManager({ open, onClose, stored, onBoardCount, onAdd, onEdit, onDelete }: WallManagerProps) {
  const { t, fmt } = useT();
  const full = onBoardCount >= MAX_ON_BOARD;

  return (
    <Dialog open={open} onClose={onClose} title={t("wall.managerTitle")} description={t("wall.managerBody")} wide>
      {full && stored.length > 0 && (
        <p role="status" className="mb-3 text-body text-warning">
          {t("wall.boardFull", { max: MAX_ON_BOARD })}
        </p>
      )}
      {stored.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong bg-surface px-4 py-6 text-body text-ink-secondary">
          {t("wall.managerEmpty")}
        </p>
      ) : (
        <ul className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
          {stored.map((note) => {
            const date = fmt.short(note.note_date);
            return (
              <li key={note.id} className="flex items-stretch gap-3 rounded-sm border border-line bg-surface-raised p-3">
                <span aria-hidden="true" className={`paper-${paperIndex(note.id)} w-2 shrink-0 rounded-sm`} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-body font-semibold">{fmt.long(note.note_date)}</h3>
                  <p className="line-clamp-3 text-body break-words whitespace-pre-wrap text-ink-secondary">{note.body}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                  <button
                    type="button"
                    disabled={full}
                    onClick={() => onAdd(note)}
                    aria-label={t("wall.addToBoardAria", { date })}
                    className={buttonClasses("primary", "px-3")}
                  >
                    {t("wall.addToBoard")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(note)}
                    aria-label={t("pf.editNoteAria", { date: fmt.long(note.note_date) })}
                    className={buttonClasses("ghost", "px-3")}
                  >
                    <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(note)}
                    aria-label={t("pf.deleteNoteAria", { date: fmt.long(note.note_date) })}
                    className={buttonClasses("ghost", "px-3 hover:text-danger")}
                  >
                    <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}