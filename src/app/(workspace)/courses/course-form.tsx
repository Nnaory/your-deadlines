"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { LIMITS, type CourseDraft } from "@/lib/validation/academic";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";

type CourseFormProps = {
  initial?: CourseDraft;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (course: CourseDraft) => Promise<FormResult<keyof CourseDraft>>;
  onDone: () => void;
  onCancel: () => void;
};

export function CourseForm({ initial, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: CourseFormProps) {
  const { t, tm } = useT();
  const [course, setCourse] = useState<CourseDraft>(initial ?? { name: "", code: "", sks: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof CourseDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();

  const set = (field: keyof CourseDraft) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setCourse((current) => ({ ...current, [field]: event.target.value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit(course);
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
        label={t("course.nameLabel")}
        value={course.name}
        onChange={set("name")}
        maxLength={LIMITS.courseName}
        required
        error={tm(errors.name)}
      />
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field
          label={t("sem.codeLabel")}
          value={course.code}
          onChange={set("code")}
          maxLength={LIMITS.courseCode}
          required
          autoCapitalize="characters"
          error={tm(errors.code)}
        />
        <Field
          label={t("sem.sksLabel")}
          type="number"
          inputMode="numeric"
          min={LIMITS.sks.min}
          max={LIMITS.sks.max}
          value={course.sks}
          onChange={set("sks")}
          required
          error={tm(errors.sks)}
        />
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
