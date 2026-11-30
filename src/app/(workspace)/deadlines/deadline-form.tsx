"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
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

type Errors = Partial<Record<keyof DeadlineDraft, string>>;

export function DeadlineForm({ initial, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: DeadlineFormProps) {
  const [deadline, setDeadline] = useState<DeadlineDraft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();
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
        label="Deadline name"
        value={deadline.title}
        onChange={set("title")}
        maxLength={DEADLINE_LIMITS.title}
        required
        error={errors.title}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Due date"
          type="date"
          value={deadline.due_date}
          onChange={set("due_date")}
          required
          error={errors.due_date}
        />
        <Field
          label="Time (optional)"
          type="time"
          value={deadline.due_time}
          onChange={set("due_time")}
          error={errors.due_time}
        />
      </div>

      <Select label="Priority" value={deadline.priority} onChange={set("priority")} error={errors.priority}>
        {PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {PRIORITY_LABELS[priority]}
          </option>
        ))}
      </Select>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-sm font-medium">
          Notes (optional)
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
        {errors.notes && <p className="text-xs text-danger">{errors.notes}</p>}
      </div>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={pending} className={buttonClasses("secondary")}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
