"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { MEETING_LIMITS, type MeetingDraft } from "@/lib/validation/meeting";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";

type FormShellProps<Fields extends string> = {
  submitLabel: string;
  pendingLabel: string;
  onSubmit: () => Promise<FormResult<Fields>>;
  onDone: () => void;
  onCancel: () => void;
  onErrors: (errors: Partial<Record<Fields, string>>) => void;
  children: React.ReactNode;
};

function FormShell<Fields extends string>({
  submitLabel,
  pendingLabel,
  onSubmit,
  onDone,
  onCancel,
  onErrors,
  children,
}: FormShellProps<Fields>) {
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit();
        if (result.ok) onDone();
        else {
          onErrors(result.fieldErrors ?? {});
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {children}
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

export function AddMeetingsForm({
  initialCount,
  onSubmit,
  onDone,
  onCancel,
}: {
  initialCount: string;
  onSubmit: (count: string) => Promise<FormResult<"count">>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string>();

  return (
    <FormShell
      submitLabel="Add meetings"
      pendingLabel="Adding…"
      onSubmit={() => onSubmit(count)}
      onDone={onDone}
      onCancel={onCancel}
      onErrors={(errors) => setError(errors.count)}
    >
      <Field
        label="How many meetings"
        type="number"
        inputMode="numeric"
        min={MEETING_LIMITS.addAtOnce.min}
        max={MEETING_LIMITS.addAtOnce.max}
        value={count}
        onChange={(e) => setCount(e.target.value)}
        hint="They are numbered after the last meeting of this course."
        required
        error={error}
      />
    </FormShell>
  );
}

export function EditMeetingForm({
  initial,
  onSubmit,
  onDone,
  onCancel,
}: {
  initial: MeetingDraft;
  onSubmit: (meeting: MeetingDraft) => Promise<FormResult<keyof MeetingDraft>>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [meeting, setMeeting] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof MeetingDraft, string>>>({});

  return (
    <FormShell
      submitLabel="Save changes"
      pendingLabel="Saving…"
      onSubmit={() => onSubmit(meeting)}
      onDone={onDone}
      onCancel={onCancel}
      onErrors={setErrors}
    >
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <Field
          label="Number"
          type="number"
          inputMode="numeric"
          min={MEETING_LIMITS.number.min}
          max={MEETING_LIMITS.number.max}
          value={meeting.number}
          onChange={(e) => setMeeting((m) => ({ ...m, number: e.target.value }))}
          required
          error={errors.number}
        />
        <Field
          label="Date (optional)"
          type="date"
          value={meeting.date}
          onChange={(e) => setMeeting((m) => ({ ...m, date: e.target.value }))}
          error={errors.date}
        />
      </div>
    </FormShell>
  );
}
