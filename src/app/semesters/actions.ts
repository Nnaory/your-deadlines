"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg, type Msg } from "@/lib/i18n";
import { createSemester, deleteSemester, updateSemesterNumber } from "@/lib/data/semesters";
import {
  LIMITS,
  duplicateCodeIndexes,
  isUuid,
  parseSemesterNumber,
  validateCourse,
  type CourseDraft,
  type CourseErrors,
  type CourseInput,
} from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";

export type CreateSemesterResult =
  | { ok: true }
  | { ok: false; error?: Msg; numberError?: Msg; courseErrors?: CourseErrors[] };

export async function createSemesterAction(input: {
  number: string;
  courses: CourseDraft[];
}): Promise<CreateSemesterResult> {
  await requireUser();

  const number = parseSemesterNumber(input?.number);
  const drafts = Array.isArray(input?.courses) ? input.courses : [];

  if (drafts.length === 0) {
    return { ok: false, numberError: number.error, error: msg("sem.errAddCourse") };
  }
  if (drafts.length > LIMITS.coursesPerSemester) {
    return { ok: false, error: msg("sem.errTooMany", { max: LIMITS.coursesPerSemester }) };
  }

  const courseErrors: CourseErrors[] = [];
  const courses: CourseInput[] = [];
  drafts.forEach((draft, index) => {
    const result = validateCourse(draft);
    courseErrors[index] = result.errors;
    if (result.value) courses.push(result.value);
  });
  duplicateCodeIndexes(drafts.map((d) => ({ code: String(d?.code ?? "") }))).forEach((index) => {
    courseErrors[index] = { ...courseErrors[index], code: msg("sem.errCodeTwice") };
  });

  const hasCourseErrors = courseErrors.some((errors) => Object.keys(errors).length > 0);
  if (number.error || hasCourseErrors) {
    return { ok: false, numberError: number.error, courseErrors };
  }

  const result = await createSemester(number.value!, courses);
  if (!result.ok) {
    if (result.kind === "semester_number_taken") {
      return { ok: false, numberError: msg("sem.errNumberTaken", { number: number.value! }) };
    }
    return { ok: false, error: msg("sem.errInvalidValues") };
  }

  // The client navigates on success. redirect() here would throw inside the
  // client's try/catch and be reported as a failure.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateSemesterAction(input: {
  id: string;
  number: string;
}): Promise<FormResult<"number">> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("sem.errNotFound") };

  const number = parseSemesterNumber(input.number);
  if (number.error) return { ok: false, fieldErrors: { number: number.error } };

  const result = await updateSemesterNumber(input.id, number.value!);
  if (!result.ok) {
    return {
      ok: false,
      fieldErrors: {
        number:
          result.kind === "semester_number_taken"
            ? msg("sem.errNumberTaken", { number: number.value! })
            : msg("sem.errNumberInvalid"),
      },
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteSemesterAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("sem.errNotFound") };

  await deleteSemester(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
