"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { DEADLINE_LIMITS, PRIORITIES, PRIORITY_LABELS, type DeadlineDraft } from "@/lib/validation/deadline";

type DeadlineFormProps = {
  initial: DeadlineDraft;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (deadline: DeadlineDraft) => Promise<FormResult<keyof DeadlineDraft>>;
  onDone: () => void;
  onCancel: () => void;
};

type Errors = Partial<Record<keyof DeadlineDraft, Msg>>;

export function DeadlineForm({ initial, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: DeadlineFormProps) {
  const { t, tm } = useT();
  const [deadline, setDeadline] = useState<DeadlineDraft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const notesId = useId();

  const set =
    (field: keyof DeadlineDraft) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setDeadline((current) => ({ ...current, [field]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit(deadline);
        if (result.ok) {
          onDone();
        } else {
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
        label={t("dl.fTitle")}
        value={deadline.title}
        onChange={set("title")}
        maxLength={DEADLINE_LIMITS.title}
        required
        error={tm(errors.title)}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t("dl.fDue")}
          type="date"
          value={deadline.due_date}
          onChange={set("due_date")}
          required
          error={tm(errors.due_date)}
        />
        <Field
          label={t("dl.fTime")}
          type="time"
          value={deadline.due_time}
          onChange={set("due_time")}
          error={tm(errors.due_time)}
        />
      </div>

      <Select label={t("dl.fPriority")} value={deadline.priority} onChange={set("priority")} error={tm(errors.priority)}>
        {PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {t(PRIORITY_LABELS[priority])}
          </option>
        ))}
      </Select>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-label">
          {t("sch.fNotes")}
        </label>
        <textarea
          id={notesId}
          rows={3}
          value={deadline.notes}
          onChange={set("notes")}
          maxLength={DEADLINE_LIMITS.notes}
          aria-invalid={errors.notes ? true : undefined}
          className={`${inputClasses} py-2 ${errors.notes ? "border-danger" : "border-line-input"}`}
        />
        {errors.notes && <p className="text-small text-danger">{tm(errors.notes)}</p>}
      </div>

      {formError && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-body text-danger">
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
