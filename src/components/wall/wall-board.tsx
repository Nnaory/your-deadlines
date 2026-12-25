"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CircleHelp, Folder, Plus, X } from "lucide-react";
import { NoteForm } from "@/components/notes/note-form";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { useServerUpdate } from "@/components/ui/use-server-update";
import { createBoardNoteAction, placeNoteAction, storeNoteAction } from "@/app/(workspace)/profile/wall-actions";
import { deleteNoteAction, updateNoteAction } from "@/app/(workspace)/profile/note-actions";
import type { Note } from "@/lib/data/notes";
import { useT } from "@/lib/i18n/client";
import {
  BOARD,
  KEY_STEP,
  KEY_STEP_BIG,
  MAX_ON_BOARD,
  clampPosition,
  drawOrder,
  findFreeSpot,
  pointInRect,
  topZ,
} from "@/lib/notes/board";
import { localToday } from "@/lib/schedule/local";
import type { FormResult } from "@/lib/validation/form-result";
import { NotePaper } from "./note-paper";
import { WallManager } from "./wall-manager";

type Drag = {
  id: string;
  el: HTMLElement;
  pointerId: number;
  /** Where inside the note the pointer took hold, in board pixels. */
  grabX: number;
  grabY: number;
  startX: number;
  startY: number;
  /** The latest pointer position on screen. */
  cx: number;
  cy: number;
  moved: boolean;
  /** Where the note is now (while dragging) and where it came from. */
  x: number;
  y: number;
  z: number;
  originalTransform: string;
  raf: number;
};

type Editing = { mode: "new"; x: number; y: number } | { mode: "edit"; id: string } | null;

/**
 * The expanded wall: a full-screen board with a grid, notes that can be dragged and stacked,
 * and a folder (bottom right) that keeps notes without drawing them. docs/V1_1_PLAN.md section 5.
 *
 * Speed: while a note is dragged, its `transform` is set directly on the element once per frame.
 * React state is not touched until the note is dropped, so the other notes never re-render.
 * The position is saved once, on drop.
 */
export function WallBoard({ notes, from, onClose }: { notes: Note[]; from: DOMRect | null; onClose: () => void }) {
  const { t, tp, tm, fmt } = useT();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const folderRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null);
  const keyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // What is drawn: a copy of the server data that changes at once when the user acts.
  // New server data replaces it, unless a save is still on its way.
  const [items, setItems] = useState(notes);
  const [seen, setSeen] = useState(notes);
  const [pending, setPending] = useState(0);
  if (notes !== seen) {
    setSeen(notes);
    if (pending === 0) setItems(notes);
  }
  const itemsRef = useRef(items);
  const latestNotes = useRef(notes);
  useEffect(() => {
    itemsRef.current = items;
    latestNotes.current = notes;
  });

  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const helpId = useId();
  const serverUpdate = useServerUpdate(notes);

  // Open as a modal. The board grows out of the small card it was opened from.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    if (from && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Grow out of the small card: start at the card's place and size, end at the popup's.
      const to = dialog.getBoundingClientRect();
      dialog.style.setProperty("--fx", `${from.left - to.left}px`);
      dialog.style.setProperty("--fy", `${from.top - to.top}px`);
      dialog.style.setProperty("--fsx", String(from.width / to.width));
      dialog.style.setProperty("--fsy", String(from.height / to.height));
      dialog.classList.add("wall-expand");
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [from]);

  const board = items.filter((n) => n.on_board && n.board_x !== null && n.board_y !== null);
  const stored = items.filter((n) => !n.on_board);
  const ordered = drawOrder(board);

  /** Applies a change at once, then saves it. If saving fails, the board goes back to the server's version. */
  const run = useCallback(
    async (apply: () => void, save: () => Promise<FormResult>, announcement?: string) => {
      apply();
      setError(null);
      if (announcement) setAnnounce(announcement);
      setPending((p) => p + 1);
      try {
        const result = await save();
        if (!result.ok) {
          setItems(latestNotes.current);
          setError(result.error ? tm(result.error) : t("wall.errSave"));
        }
      } catch {
        setItems(latestNotes.current);
        setError(t("wall.errSave"));
      } finally {
        setPending((p) => p - 1);
      }
    },
    [t, tm],
  );

  /** Moves a note, brings it to the front, or adds it from storage. */
  const place = useCallback(
    (id: string, x: number, y: number, announcement?: string) => {
      const pos = clampPosition(x, y);
      const z = topZ(itemsRef.current.filter((n) => n.on_board && n.id !== id).map((n) => n.board_z));
      void run(
        () => setItems((list) => list.map((n) => (n.id === id ? { ...n, on_board: true, board_x: pos.x, board_y: pos.y, board_z: z } : n))),
        () => placeNoteAction({ id, x: pos.x, y: pos.y }),
        announcement,
      );
    },
    [run],
  );

  const store = useCallback(
    (id: string) => {
      void run(
        () => setItems((list) => list.map((n) => (n.id === id ? { ...n, on_board: false, board_x: null, board_y: null } : n))),
        () => storeNoteAction(id),
        t("wall.announceStored"),
      );
      folderRef.current?.focus();
    },
    [run, t],
  );

  /** A free place in the part of the board the user is looking at. */
  const freeSpot = useCallback(() => {
    const view = viewportRef.current;
    const taken = itemsRef.current.filter((n) => n.on_board && n.board_x !== null && n.board_y !== null).map((n) => ({ x: n.board_x as number, y: n.board_y as number }));
    return findFreeSpot(taken, { x: (view?.scrollLeft ?? 0) + 32, y: (view?.scrollTop ?? 0) + 32 });
  }, []);

  // ---- dragging with the pointer (mouse, pen, touch)

  function frame() {
    const d = drag.current;
    const boardEl = boardRef.current;
    if (!d || !boardEl) return;
    const view = viewportRef.current;
    if (d.moved && view) {
      // Scroll the board when the note is held near the edge of the screen.
      const r = view.getBoundingClientRect();
      const edge = 48;
      const dx = d.cx < r.left + edge ? -14 : d.cx > r.right - edge ? 14 : 0;
      const dy = d.cy < r.top + edge ? -14 : d.cy > r.bottom - edge ? 14 : 0;
      if (dx || dy) view.scrollBy(dx, dy);
    }
    const b = boardEl.getBoundingClientRect();
    const pos = clampPosition(d.cx - b.left - d.grabX, d.cy - b.top - d.grabY);
    d.x = pos.x;
    d.y = pos.y;
    d.el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${d.el.dataset.tilt}deg)`;
    const folder = folderRef.current;
    if (folder) {
      const over = pointInRect({ x: d.cx, y: d.cy }, folder.getBoundingClientRect());
      if ((folder.dataset.over === "true") !== over) folder.dataset.over = String(over);
    }
    d.raf = requestAnimationFrame(frame);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-store]")) return;
    const el = target.closest<HTMLElement>("[data-note-id]");
    const boardEl = boardRef.current;
    if (!el || !boardEl) return;
    const item = itemsRef.current.find((n) => n.id === el.dataset.noteId);
    if (!item || item.board_x === null || item.board_y === null) return;
    const b = boardEl.getBoundingClientRect();
    drag.current = {
      id: item.id,
      el,
      pointerId: event.pointerId,
      grabX: event.clientX - b.left - item.board_x,
      grabY: event.clientY - b.top - item.board_y,
      startX: event.clientX,
      startY: event.clientY,
      cx: event.clientX,
      cy: event.clientY,
      moved: false,
      x: item.board_x,
      y: item.board_y,
      z: item.board_z,
      originalTransform: el.style.transform,
      raf: 0,
    };
    el.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.pointerId !== event.pointerId) return;
    d.cx = event.clientX;
    d.cy = event.clientY;
    if (!d.moved && Math.hypot(d.cx - d.startX, d.cy - d.startY) > 4) {
      d.moved = true;
      d.el.dataset.dragging = "true";
      d.el.style.zIndex = "100000"; // above everything on the board while it is held
      d.raf = requestAnimationFrame(frame);
    }
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const d = drag.current;
    if (!d || d.pointerId !== event.pointerId) return;
    cancelAnimationFrame(d.raf);
    drag.current = null;
    d.el.removeAttribute("data-dragging");
    d.el.style.zIndex = String(d.z);
    if (folderRef.current) folderRef.current.dataset.over = "false";

    if (cancelled) {
      d.el.style.transform = d.originalTransform;
      return;
    }
    if (!d.moved) {
      setEditing({ mode: "edit", id: d.id }); // a click opens the note
      return;
    }
    const overFolder = folderRef.current ? pointInRect({ x: event.clientX, y: event.clientY }, folderRef.current.getBoundingClientRect()) : false;
    if (overFolder) store(d.id);
    else place(d.id, d.x, d.y);
  }

  // ---- keyboard: the alternative to dragging

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const el = event.target as HTMLElement;
    if (!el.matches("[data-note-id]")) return; // only when the note itself has focus, not its button
    const id = el.dataset.noteId as string;
    const item = itemsRef.current.find((n) => n.id === id);
    if (!item || item.board_x === null || item.board_y === null) return;
    const step = event.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    if (arrows[key]) {
      event.preventDefault();
      const pos = clampPosition(item.board_x + arrows[key][0], item.board_y + arrows[key][1]);
      setItems((list) => list.map((n) => (n.id === id ? { ...n, board_x: pos.x, board_y: pos.y } : n)));
      requestAnimationFrame(() => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
      // Save once, shortly after the last key press.
      clearTimeout(keyTimer.current);
      keyTimer.current = setTimeout(() => place(id, pos.x, pos.y), 600);
    } else if (key === "Enter") {
      event.preventDefault();
      setEditing({ mode: "edit", id });
    } else if (key === "s") {
      event.preventDefault();
      store(id);
    } else if (key === "f") {
      event.preventDefault();
      place(id, item.board_x, item.board_y);
    }
  }
  useEffect(() => () => clearTimeout(keyTimer.current), []);

  const editingNote = editing?.mode === "edit" ? items.find((n) => n.id === editing.id) ?? null : null;
  const full = board.length >= MAX_ON_BOARD;

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // A close that React's development double-run causes (close, then open again) must not unmount the board.
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      onClick={(event) => {
        // A click on the dark area around the popup closes it.
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="fixed inset-0 m-auto h-[calc(100dvh-2rem)] max-h-none w-[calc(100vw-2rem)] max-w-none bg-transparent p-0 text-ink backdrop:bg-black/60 sm:h-[calc(100dvh-4rem)] sm:w-[calc(100vw-4rem)] [&:not([open])]:hidden"
    >
      <div className="flex h-full flex-col gap-3 md:flex-row md:gap-4">
        {/* Left: the board, nothing else. It is bigger than the box, so the box scrolls (and can be focused, so the keyboard can scroll it). */}
        <div
          ref={viewportRef}
          role="region"
          aria-label={t("wall.board")}
          tabIndex={0}
          className="relative min-h-0 flex-1 overflow-auto overscroll-contain rounded-lg border border-line-strong bg-surface-muted shadow-pop"
        >
          <div
            ref={boardRef}
            className="wall-grid relative"
            style={{ width: BOARD.width, height: BOARD.height }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, false)}
            onPointerCancel={(e) => endDrag(e, true)}
            onKeyDown={onKeyDown}
          >
            {ordered.map((n) => (
              <NotePaper key={n.id} id={n.id} x={n.board_x as number} y={n.board_y as number} z={n.board_z} date={n.note_date} body={n.body} />
            ))}
          </div>
        </div>

        {/* Right: a narrow column with the title, help, adding a note, the folder, and closing. */}
        <div className="flex shrink-0 flex-col gap-3 md:w-60">
          <div className="rounded-lg border border-line bg-surface-raised p-4 shadow-pop">
            <h2 id={titleId} className="font-display text-h2">
              {t("wall.title")}
            </h2>
            <p className="mt-1 text-caption text-ink-secondary">{t("wall.counts", { board: board.length, stored: stored.length })}</p>
            <button
              type="button"
              aria-expanded={helpOpen}
              aria-controls={helpId}
              onClick={() => setHelpOpen((v) => !v)}
              className="mt-1 -ml-1 inline-flex min-h-11 items-center gap-1 rounded-sm px-1 text-caption font-medium text-accent underline underline-offset-2"
            >
              <CircleHelp aria-hidden="true" className="size-3.5" />
              {t("wall.help")}
            </button>
          </div>

          {helpOpen && (
            <div id={helpId} className="rounded-lg border border-line bg-surface-raised p-4 text-body text-ink-secondary shadow-pop">
              <p>{t("wall.helpDrag")}</p>
              <p className="mt-2">{t("wall.helpKeys")}</p>
            </div>
          )}

          {full && <p className="rounded-md bg-surface-raised p-3 text-body text-warning shadow-pop">{t("wall.boardFull", { max: MAX_ON_BOARD })}</p>}
          {error && (
            <p role="alert" className="rounded-md bg-surface-raised p-3 text-body text-danger shadow-pop">
              {error}
            </p>
          )}
          <p role="status" className="sr-only">
            {announce}
          </p>

          <div className="hidden flex-1 md:block" />

          <div className="flex flex-wrap items-end gap-3 md:flex-col md:items-start">
            <button
              type="button"
              disabled={full}
              onClick={() => setEditing({ mode: "new", ...freeSpot() })}
              className={buttonClasses("primary", "shadow-pop")}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("wall.newNote")}
            </button>

            <div className="ml-auto flex items-end gap-3 md:ml-0">
              {/* The folder: storage and manager. Drop a note here to keep it. */}
              <button
                ref={folderRef}
                type="button"
                onClick={() => setManagerOpen(true)}
                aria-label={tp("wall.folder", stored.length)}
                data-over="false"
                className="wall-folder relative flex min-h-20 min-w-24 flex-col items-center justify-center gap-0.5 rounded-md border-2 border-line-strong bg-surface-raised px-3 py-2 shadow-pop transition-transform duration-150 hover:border-accent"
              >
                <span aria-hidden="true" className="wall-drop pointer-events-none absolute bottom-full left-0 mb-2 hidden rounded-sm bg-ink px-2.5 py-1 text-caption font-semibold whitespace-nowrap text-surface">
                  {t("wall.dropHere")}
                </span>
                <Folder aria-hidden="true" className="size-8 text-accent" strokeWidth={1.5} />
                <span aria-hidden="true" className="text-caption font-semibold">
                  {t("wall.folderLabel")} · <span className="font-mono">{stored.length}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label={t("wall.close")}
                className="grid size-12 place-items-center rounded-full border-2 border-line-strong bg-surface-raised text-ink shadow-pop hover:border-accent"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <WallManager
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        stored={[...stored].sort((a, b) => b.note_date.localeCompare(a.note_date) || b.created_at.localeCompare(a.created_at))}
        onBoardCount={board.length}
        onAdd={(note) => {
          const spot = freeSpot();
          place(note.id, spot.x, spot.y, t("wall.announceAdded"));
          setManagerOpen(false);
        }}
        onEdit={(note) => setEditing({ mode: "edit", id: note.id })}
        onDelete={(note) => setDeleting(note)}
      />

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? t("pf.editNote") : t("wall.newNote")}
      >
        {editing?.mode === "new" && (
          <NoteForm
            initial={{ note_date: localToday(), body: "" }}
            submitLabel={t("pf.addNote")}
            pendingLabel={t("common.adding")}
            onSubmit={(note) => mutate(() => createBoardNoteAction({ note, x: editing.x, y: editing.y }))}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && editingNote && (
          <NoteForm
            key={editingNote.id}
            initial={{ note_date: editingNote.note_date, body: editingNote.body }}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(note) => mutate(() => updateNoteAction({ id: editingNote.id, note }))}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
            extra={
              <button
                type="button"
                onClick={() => {
                  setDeleting(editingNote);
                  setEditing(null);
                }}
                className={buttonClasses("ghost", "text-danger hover:text-danger")}
              >
                {t("wall.deleteNote")}
              </button>
            }
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("pf.deleteNoteTitle")}
        description={deleting ? fmt.long(deleting.note_date) : ""}
        confirmLabel={t("pf.deleteNoteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const note = deleting;
          const result = await mutate(() => deleteNoteAction(note.id));
          if (!result.ok) return result.error ? tm(result.error) : t("pf.noteDeleteFailed");
        }}
      />
    </dialog>
  );
}
