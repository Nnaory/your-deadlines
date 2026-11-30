"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { MEETING_LIMITS, type MeetingDraft } from "@/lib/validation/meeting";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";

type FormShellProps<Fields extends string> = {
  submitLabel: string;
  pendingLabel: string;
  onSubmit: () => Promise<FormResult<Fields>>;
  onDone: () => void;
  onCancel: () => void;
  onErrors: (errors: Partial<Record<Fields, Msg>>) => void;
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
  const { t, tm } = useT();
  const [formError, setFormError] = useState<Msg>();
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
  const { t, tm } = useT();
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<Msg>();

  return (
    <FormShell
      submitLabel={t("at.addMeetings")}
      pendingLabel={t("common.adding")}
      onSubmit={() => onSubmit(count)}
      onDone={onDone}
      onCancel={onCancel}
      onErrors={(errors) => setError(errors.count)}
    >
      <Field
        label={t("at.howMany")}
        type="number"
        inputMode="numeric"
        min={MEETING_LIMITS.addAtOnce.min}
        max={MEETING_LIMITS.addAtOnce.max}
        value={count}
        onChange={(e) => setCount(e.target.value)}
        hint={t("at.howManyHint")}
        required
        error={tm(error)}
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
  const { t, tm } = useT();
  const [meeting, setMeeting] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof MeetingDraft, Msg>>>({});

  return (
    <FormShell
      submitLabel={t("common.saveChanges")}
      pendingLabel={t("common.saving")}
      onSubmit={() => onSubmit(meeting)}
      onDone={onDone}
      onCancel={onCancel}
      onErrors={setErrors}
    >
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <Field
          label={t("at.number")}
          type="number"
          inputMode="numeric"
          min={MEETING_LIMITS.number.min}
          max={MEETING_LIMITS.number.max}
          value={meeting.number}
          onChange={(e) => setMeeting((m) => ({ ...m, number: e.target.value }))}
          required
          error={tm(errors.number)}
        />
        <Field
          label={t("at.dateOpt")}
          type="date"
          value={meeting.date}
          onChange={(e) => setMeeting((m) => ({ ...m, date: e.target.value }))}
          error={tm(errors.date)}
        />
      </div>
    </FormShell>
  );
}
