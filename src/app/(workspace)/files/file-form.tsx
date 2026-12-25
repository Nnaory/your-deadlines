"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { Course } from "@/lib/data/courses";
import type { Meeting } from "@/lib/data/meetings";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, FILE_LIMITS, type FileDraft } from "@/lib/validation/file";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";

type FileFormProps = {
  initial: FileDraft;
  courses: Course[];
  meetings: Meeting[];
  submitLabel: string;
  pendingLabel: string;
  onSubmit: (file: FileDraft) => Promise<FormResult<keyof FileDraft>>;
  onDone: () => void;
  onCancel: () => void;
};

export function FileForm({ initial, courses, meetings, submitLabel, pendingLabel, onSubmit, onDone, onCancel }: FileFormProps) {
  const { t, tm } = useT();
  const [file, setFile] = useState<FileDraft>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof FileDraft, Msg>>>({});
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();

  const set = (field: keyof FileDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFile((current) => ({
      ...current,
      [field]: e.target.value,
      // A meeting belongs to one course, so changing the course clears it.
      ...(field === "course_id" ? { meeting_id: "" } : {}),
    }));
  const courseMeetings = meetings.filter((meeting) => meeting.course_id === file.course_id);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const result = await onSubmit(file);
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
        label={t("fl.fTitle")}
        value={file.title}
        onChange={set("title")}
        maxLength={FILE_LIMITS.title}
        required
        error={tm(errors.title)}
      />
      <Field
        label={t("fl.fLink")}
        type="url"
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="https://drive.google.com/…"
        value={file.url}
        onChange={set("url")}
        maxLength={FILE_LIMITS.url}
        required
        error={tm(errors.url)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label={t("fl.fCourse")} value={file.course_id} onChange={set("course_id")} error={tm(errors.course_id)}>
          <option value="">{t("fl.chooseCourse")}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code} · {course.name}
            </option>
          ))}
        </Select>
        <Select label={t("sch.fCategory")} value={file.category} onChange={set("category")} error={tm(errors.category)}>
          {FILE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(FILE_CATEGORY_LABELS[category])}
            </option>
          ))}
        </Select>
      </div>
      {courseMeetings.length > 0 && (
        <Select
          label={t("fl.fMeeting")}
          value={file.meeting_id}
          onChange={set("meeting_id")}
          error={tm(errors.meeting_id)}
        >
          <option value="">{t("fl.noMeeting")}</option>
          {courseMeetings.map((meeting) => (
            <option key={meeting.id} value={meeting.id}>
              {t("cd.meetingN", { number: meeting.number })}
            </option>
          ))}
        </Select>
      )}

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
