/**
 * Input validation for semesters and courses.
 * Limits mirror the CHECK constraints in supabase/migrations, so the database
 * stays the final guard and these give friendly, field-level messages first.
 */

import { msg, type Msg } from "@/lib/i18n";

export const LIMITS = {
  semesterNumber: { min: 1, max: 20 },
  courseName: 200,
  courseCode: 50,
  sks: { min: 0, max: 24 },
  coursesPerSemester: 30,
} as const;

export type CourseInput = { name: string; code: string; sks: number };
export type CourseDraft = { name: string; code: string; sks: string };
export type CourseErrors = Partial<Record<keyof CourseInput, Msg>>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function toInteger(value: unknown): number | null {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  return Number(text);
}

export function parseSemesterNumber(value: unknown): { value?: number; error?: Msg } {
  const { min, max } = LIMITS.semesterNumber;
  const number = toInteger(value);
  if (number === null) return { error: msg("v.semesterNumber") };
  if (number < min || number > max) return { error: msg("v.numberRange", { min, max }) };
  return { value: number };
}

export function validateCourse(draft: Partial<CourseDraft>): {
  value?: CourseInput;
  errors: CourseErrors;
} {
  const errors: CourseErrors = {};
  const name = String(draft.name ?? "").trim();
  const code = String(draft.code ?? "").trim();
  const sks = toInteger(draft.sks);

  if (!name) errors.name = msg("v.courseName");
  else if (name.length > LIMITS.courseName) errors.name = msg("v.maxChars", { max: LIMITS.courseName });

  if (!code) errors.code = msg("v.courseCode");
  else if (code.length > LIMITS.courseCode) errors.code = msg("v.maxChars", { max: LIMITS.courseCode });

  if (sks === null) errors.sks = msg("v.sksWhole");
  else if (sks < LIMITS.sks.min || sks > LIMITS.sks.max)
    errors.sks = msg("v.sksRange", { min: LIMITS.sks.min, max: LIMITS.sks.max });

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name, code, sks: sks! }, errors };
}

/** Finds codes used more than once (case-insensitive), returning their row indexes. */
export function duplicateCodeIndexes(courses: { code: string }[]): Set<number> {
  const seen = new Map<string, number>();
  const duplicates = new Set<number>();
  courses.forEach((course, index) => {
    const key = course.code.trim().toLowerCase();
    if (!key) return;
    if (seen.has(key)) {
      duplicates.add(index);
      duplicates.add(seen.get(key)!);
    } else {
      seen.set(key, index);
    }
  });
  return duplicates;
}
