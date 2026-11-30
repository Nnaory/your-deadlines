"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { CATEGORIES, CATEGORY_LABELS, SCHEDULE_LIMITS, type ScheduleDraft } from "@/lib/validation/schedule";

type ScheduleFormProps = {
  initial: ScheduleDraft;
  /** Shown when editing a repeating event, because the change applies to every week. */
  notice?: string;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (event: ScheduleDraft) => Promise<FormResult<keyof ScheduleDraft>>;
  onDone: () => void;
  onCancel: () => void;
};

type Errors = Partial<Record<keyof ScheduleDraft, string>>;

function Select({
  label,
  error,
  children,
  ...props
}: { label: string; error?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClasses} ${error ? "border-danger" : "border-line-input"}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function ScheduleForm({ initial, notice, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: ScheduleFormProps) {
  const [event, setEvent] = useState<ScheduleDraft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const notesId = useId();

  const set =
    (field: keyof ScheduleDraft) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setEvent((current) => ({ ...current, [field]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit(event);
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
      {notice && <p className="rounded-lg bg-highlight px-3 py-2 text-sm">{notice}</p>}

      <Field
        label="Event name"
        value={event.title}
        onChange={set("title")}
        maxLength={SCHEDULE_LIMITS.title}
        required
        error={errors.title}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Category" value={event.category} onChange={set("category")} error={errors.category}>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </Select>
        <Field label="Date" type="date" value={event.date} onChange={set("date")} required error={errors.date} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Start"
          type="time"
          value={event.start_time}
          onChange={set("start_time")}
          required
          error={errors.start_time}
        />
        <Field
          label="End"
          type="time"
          value={event.end_time}
          onChange={set("end_time")}
          required
          error={errors.end_time}
        />
      </div>

      <Field
        label="Location (optional)"
        value={event.location}
        onChange={set("location")}
        maxLength={SCHEDULE_LIMITS.location}
        error={errors.location}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Repeat" value={event.repeat} onChange={set("repeat")} error={errors.repeat}>
          <option value="none">Does not repeat</option>
          <option value="weekly">Every week</option>
        </Select>
        {event.repeat === "weekly" && (
          <Field
            label="Repeat until (optional)"
            type="date"
            value={event.repeat_until}
            onChange={set("repeat_until")}
            min={event.date || undefined}
            hint="Leave empty to repeat without an end."
            error={errors.repeat_until}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-sm font-medium">
          Notes (optional)
        </label>
        <textarea
          id={notesId}
          rows={3}
          value={event.notes}
          onChange={set("notes")}
          maxLength={SCHEDULE_LIMITS.notes}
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
