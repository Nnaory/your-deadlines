"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { NOTE_LIMITS, type NoteDraft } from "@/lib/validation/notes";

/** The form for one time note (date and text). Used in the profile list and on the wall. */
export function NoteForm({
  initial,
  submitLabel,
  pendingLabel,
  onSubmit,
  onDone,
  onCancel,
  extra,
}: {
  initial: NoteDraft;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (note: NoteDraft) => Promise<FormResult<keyof NoteDraft>>;
  onDone: () => void;
  onCancel: () => void;
  /** Something extra at the left of the buttons, for example a delete button. */
  extra?: React.ReactNode;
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
        <label htmlFor={bodyId} className="text-label">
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
        {errors.body && <p className="text-caption text-danger">{tm(errors.body)}</p>}
      </div>
      {formError && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
          {tm(formError)}
        </p>
      )}
      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {extra && <div className="sm:mr-auto">{extra}</div>}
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
