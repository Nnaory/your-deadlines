"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import type { Msg } from "@/lib/i18n";
import { LIMITS, type CourseDraft, type CourseErrors } from "@/lib/validation/academic";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { createSemesterAction } from "../actions";

type Row = CourseDraft & { key: number };

type CreateSemesterFormProps = {
  suggestedNumber: number;
  canCancel: boolean;
};

export function CreateSemesterForm({ suggestedNumber, canCancel }: CreateSemesterFormProps) {
  const { t, tp, tm } = useT();
  const nextKey = useRef(1);
  const [number, setNumber] = useState(String(suggestedNumber));
  const [rows, setRows] = useState<Row[]>([{ key: 0, name: "", code: "", sks: "" }]);
  const [numberError, setNumberError] = useState<Msg>();
  const [courseErrors, setCourseErrors] = useState<CourseErrors[]>([]);
  const [formError, setFormError] = useState<Msg>();
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLOListElement>(null);
  const router = useRouter();

  const totalSks = rows.reduce((sum, row) => sum + (Number.parseInt(row.sks, 10) || 0), 0);

  function updateRow(key: number, field: keyof CourseDraft, value: string) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  }

  function addRow() {
    const key = nextKey.current++;
    setRows((current) => [...current, { key, name: "", code: "", sks: "" }]);
    // Move focus to the new row's first input.
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLInputElement>(`[data-row="${key}"] input`)?.focus();
    });
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index));
    setCourseErrors((current) => current.filter((_, i) => i !== index));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await createSemesterAction({
          number,
          courses: rows.map(({ name, code, sks }) => ({ name, code, sks })),
        });
        if (result.ok) {
          router.replace("/");
        } else {
          setNumberError(result.numberError);
          setCourseErrors(result.courseErrors ?? []);
          setFormError(result.error);
        }
      } catch {
        setFormError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Field
        label={t("sem.numberLabel")}
        type="number"
        inputMode="numeric"
        min={LIMITS.semesterNumber.min}
        max={LIMITS.semesterNumber.max}
        required
        value={number}
        onChange={(event) => setNumber(event.target.value)}
        error={tm(numberError)}
        className="max-w-40"
      />

      <fieldset>
        <legend className="mb-1 font-display text-xl font-semibold">{t("sem.coursesLegend")}</legend>
        <p className="mb-4 text-sm text-ink-secondary">
          {t("sem.coursesHelp")}
        </p>

        <ol ref={listRef} className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const errors = courseErrors[index] ?? {};
            return (
              <li
                key={row.key}
                data-row={row.key}
                className="grid grid-cols-[1fr_6rem] gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[1fr_9rem_5rem_auto] sm:items-start"
              >
                <Field
                  label={t("sem.courseNameLabel", { n: index + 1 })}
                  placeholder={t("sem.coursePlaceholder")}
                  value={row.name}
                  maxLength={LIMITS.courseName}
                  required
                  onChange={(event) => updateRow(row.key, "name", event.target.value)}
                  error={tm(errors.name)}
                  className="col-span-2 sm:col-span-1"
                />
                <Field
                  label={t("sem.codeLabel")}
                  placeholder="IF201"
                  value={row.code}
                  maxLength={LIMITS.courseCode}
                  required
                  autoCapitalize="characters"
                  onChange={(event) => updateRow(row.key, "code", event.target.value)}
                  error={tm(errors.code)}
                />
                <Field
                  label={t("sem.sksLabel")}
                  type="number"
                  inputMode="numeric"
                  min={LIMITS.sks.min}
                  max={LIMITS.sks.max}
                  required
                  value={row.sks}
                  onChange={(event) => updateRow(row.key, "sks", event.target.value)}
                  error={tm(errors.sks)}
                />
                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  disabled={rows.length === 1}
                  aria-label={t("sem.removeAria", { n: index + 1 })}
                  className={buttonClasses("ghost", "col-span-2 px-3 sm:col-span-1 sm:mt-7")}
                >
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  <span className="sm:sr-only">{t("sem.remove")}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={addRow}
            disabled={rows.length >= LIMITS.coursesPerSemester}
            className={buttonClasses("secondary")}
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t("sem.addCourse")}
          </button>
          <p className="text-sm text-ink-secondary">
            {tp("sem.courseCount", rows.length)} ·{" "}
            <span className="font-mono text-ink">{totalSks}</span> SKS
          </p>
        </div>
      </fieldset>

      <div aria-live="polite">
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {tm(formError)}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:justify-end">
        {canCancel && (
          <Link href="/semesters" className={buttonClasses("secondary")}>
            {t("common.cancel")}
          </Link>
        )}
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? t("sem.creating") : t("sem.create")}
        </button>
      </div>
    </form>
  );
}
