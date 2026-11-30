"use client";

import { useId, useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClasses } from "@/components/ui/field";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import type { Note } from "@/lib/data/notes";
import { localToday } from "@/lib/schedule/local";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { NOTE_LIMITS, type NoteDraft } from "@/lib/validation/notes";
import { createNoteAction, deleteNoteAction, updateNoteAction } from "./note-actions";

type Editing = { mode: "add"; date: string } | { mode: "edit"; note: Note } | null;

function NoteForm({
  initial,
  submitLabel,
  pendingLabel,
  onSubmit,
  onDone,
  onCancel,
}: {
  initial: NoteDraft;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (note: NoteDraft) => Promise<FormResult<keyof NoteDraft>>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t, tm } = useT();
  const [note, setNote] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof NoteDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const bodyId = useId();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit(note);
        if (result.ok) onDone();
        else {
          setErrors(result.fieldErrors ?? {});
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field
        label={t("pf.noteDate")}
        type="date"
        value={note.note_date}
        onChange={(e) => setNote((n) => ({ ...n, note_date: e.target.value }))}
        required
        error={tm(errors.note_date)}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={bodyId} className="text-sm font-medium">
          {t("pf.noteBody")}
        </label>
        <textarea
          id={bodyId}
          rows={6}
          value={note.body}
          onChange={(e) => setNote((n) => ({ ...n, body: e.target.value }))}
          maxLength={NOTE_LIMITS.body}
          required
          aria-invalid={errors.body ? true : undefined}
          className={`${inputClasses} py-2 ${errors.body ? "border-danger" : "border-line-input"}`}
        />
        {errors.body && <p className="text-xs text-danger">{tm(errors.body)}</p>}
      </div>
      {formError && (
        <p role="alert" className="text-sm text-danger">
          {tm(formError)}
        </p>
      )}
      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={pending} className={buttonClasses("secondary")}>
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function NotesList({ notes }: { notes: Note[] }) {
  const { t, tm, fmt } = useT();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(notes);

  async function mutate<T extends FormResult<string>>(action: () => Promise<T>): Promise<T> {
    const wait = serverUpdate.begin();
    const result = await action();
    if (result.ok) await wait();
    return result;
  }

  const addButton = (
    <button
      type="button"
      // Read the clock in the click, not while rendering.
      onClick={() => setEditing({ mode: "add", date: localToday() })}
      className={buttonClasses(notes.length === 0 ? "primary" : "secondary")}
    >
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t("pf.addNote")}
    </button>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          {t("pf.notesHelp")}
        </p>
        {addButton}
      </div>
      <StatusMessage message={status.message} />

      {notes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface-raised px-4 py-6 text-sm text-ink-secondary">
          {t("pf.noNotes")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-lg border border-line bg-surface-raised p-4">
              <div className="mb-1 flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold">{fmt.long(note.note_date)}</h3>
                <div className="-mt-2 -mr-2 flex shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditing({ mode: "edit", note })}
                    aria-label={t("pf.editNoteAria", { date: fmt.long(note.note_date) })}
                    className={buttonClasses("ghost", "px-3")}
                  >
                    <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(note)}
                    aria-label={t("pf.deleteNoteAria", { date: fmt.long(note.note_date) })}
                    className={buttonClasses("ghost", "px-3 hover:text-danger")}
                  >
                    <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
              <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{note.body}</p>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing?.mode === "edit" ? t("pf.editNote") : t("pf.addNote")}>
        {editing?.mode === "add" && (
          <NoteForm
            initial={{ note_date: editing.date, body: "" }}
            submitLabel={t("pf.addNote")}
            pendingLabel={t("common.adding")}
            onSubmit={(note) => mutate(() => createNoteAction(note))}
            onDone={() => {
              setEditing(null);
              status.show(t("pf.noteAdded"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
        {editing?.mode === "edit" && (
          <NoteForm
            initial={{ note_date: editing.note.note_date, body: editing.note.body }}
            submitLabel={t("common.saveChanges")}
            pendingLabel={t("common.saving")}
            onSubmit={(note) => mutate(() => updateNoteAction({ id: editing.note.id, note }))}
            onDone={() => {
              setEditing(null);
              status.show(t("common.changesSaved"));
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("pf.deleteNoteTitle")}
        description={t("sch.deleteBody")}
        confirmLabel={t("pf.deleteNoteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const note = deleting;
          const result = await mutate(() => deleteNoteAction(note.id));
          if (!result.ok) return result.error ? tm(result.error) : t("pf.noteDeleteFailed");
          status.show(t("pf.noteDeleted"));
        }}
      />
    </>
  );
}
