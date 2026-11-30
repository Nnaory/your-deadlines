"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { createCourse, deleteCourse, updateCourse } from "@/lib/data/courses";
import { isUuid, validateCourse, type CourseDraft } from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";

type CourseFields = keyof CourseDraft;

const CODE_TAKEN = msg("course.errCodeTaken");

export async function createCourseAction(input: {
  semesterId: string;
  course: CourseDraft;
}): Promise<FormResult<CourseFields>> {
  await requireUser();
  if (!isUuid(input?.semesterId)) return { ok: false, error: msg("sem.errNotFound") };

  const { value, errors } = validateCourse(input.course ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  // RLS rejects a semester that is not the user's own.
  const result = await createCourse(input.semesterId, value);
  if (!result.ok) {
    return result.kind === "course_code_taken"
      ? { ok: false, fieldErrors: { code: CODE_TAKEN } }
      : { ok: false, error: msg("course.errInvalid") };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateCourseAction(input: {
  id: string;
  course: CourseDraft;
}): Promise<FormResult<CourseFields>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("course.errNotFound") };

  const { value, errors } = validateCourse(input.course ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await updateCourse(input.id, value);
  if (!result.ok) {
    return result.kind === "course_code_taken"
      ? { ok: false, fieldErrors: { code: CODE_TAKEN } }
      : { ok: false, error: msg("course.errInvalid") };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCourseAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("course.errNotFound") };

  await deleteCourse(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
