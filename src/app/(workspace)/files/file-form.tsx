"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { Course } from "@/lib/data/courses";
import type { Meeting } from "@/lib/data/meetings";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, FILE_LIMITS, type FileDraft } from "@/lib/validation/file";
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
  const [file, setFile] = useState<FileDraft>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof FileDraft, string>>>({});
  const [formError, setFormError] = useState<string>();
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
        label="Title"
        value={file.title}
        onChange={set("title")}
        maxLength={FILE_LIMITS.title}
        required
        error={errors.title}
      />
      <Field
        label="Link"
        type="url"
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="https://drive.google.com/…"
        value={file.url}
        onChange={set("url")}
        maxLength={FILE_LIMITS.url}
        required
        error={errors.url}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Course" value={file.course_id} onChange={set("course_id")} error={errors.course_id}>
          <option value="">Choose a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code} · {course.name}
            </option>
          ))}
        </Select>
        <Select label="Category" value={file.category} onChange={set("category")} error={errors.category}>
          {FILE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {FILE_CATEGORY_LABELS[category]}
            </option>
          ))}
        </Select>
      </div>
      {courseMeetings.length > 0 && (
        <Select
          label="Meeting (optional)"
          value={file.meeting_id}
          onChange={set("meeting_id")}
          error={errors.meeting_id}
        >
          <option value="">Not tied to a meeting</option>
          {courseMeetings.map((meeting) => (
            <option key={meeting.id} value={meeting.id}>
              Meeting {meeting.number}
            </option>
          ))}
        </Select>
      )}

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
