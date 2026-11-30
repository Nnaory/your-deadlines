"use client";

import { useId, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field, inputClasses } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { Course } from "@/lib/data/courses";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";
import { CATEGORIES, CATEGORY_LABELS, SCHEDULE_LIMITS, type ScheduleDraft } from "@/lib/validation/schedule";

type ScheduleFormProps = {
  initial: ScheduleDraft;
  courses: Course[];
  /** Shown when editing a repeating event, because the change applies to every week. */
  notice?: Msg;
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (event: ScheduleDraft) => Promise<FormResult<keyof ScheduleDraft>>;
  onDone: () => void;
  onCancel: () => void;
};

type Errors = Partial<Record<keyof ScheduleDraft, Msg>>;

export function ScheduleForm({ initial, courses, notice, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: ScheduleFormProps) {
  const { t, tm } = useT();
  const [event, setEvent] = useState<ScheduleDraft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<Msg>();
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
      {notice && <p className="rounded-lg bg-highlight px-3 py-2 text-sm">{tm(notice)}</p>}

      <Field
        label={t("sch.fTitle")}
        value={event.title}
        onChange={set("title")}
        maxLength={SCHEDULE_LIMITS.title}
        required
        error={tm(errors.title)}
      />

      <Select label={t("sch.fCourse")} value={event.course_id} onChange={set("course_id")} error={tm(errors.course_id)}>
        <option value="">{t("sch.noCourse")}</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.code} · {course.name}
          </option>
        ))}
      </Select>

      <div className="grid gap-3 sm:grid-cols-2">
        <Select label={t("sch.fCategory")} value={event.category} onChange={set("category")} error={tm(errors.category)}>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(CATEGORY_LABELS[category])}
            </option>
          ))}
        </Select>
        <Field label={t("sch.fDate")} type="date" value={event.date} onChange={set("date")} required error={tm(errors.date)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label={t("sch.fStart")}
          type="time"
          value={event.start_time}
          onChange={set("start_time")}
          required
          error={tm(errors.start_time)}
        />
        <Field
          label={t("sch.fEnd")}
          type="time"
          value={event.end_time}
          onChange={set("end_time")}
          required
          error={tm(errors.end_time)}
        />
      </div>

      <Field
        label={t("sch.fLocation")}
        value={event.location}
        onChange={set("location")}
        maxLength={SCHEDULE_LIMITS.location}
        error={tm(errors.location)}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Select label={t("sch.fRepeat")} value={event.repeat} onChange={set("repeat")} error={tm(errors.repeat)}>
          <option value="none">{t("sch.repeatNone")}</option>
          <option value="weekly">{t("sch.repeatWeekly")}</option>
        </Select>
        {event.repeat === "weekly" && (
          <Field
            label={t("sch.fUntil")}
            type="date"
            value={event.repeat_until}
            onChange={set("repeat_until")}
            min={event.date || undefined}
            hint={t("sch.untilHint")}
            error={tm(errors.repeat_until)}
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-sm font-medium">
          {t("sch.fNotes")}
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
        {errors.notes && <p className="text-xs text-danger">{tm(errors.notes)}</p>}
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
