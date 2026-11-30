"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { createSchedule, deleteSchedule, updateSchedule } from "@/lib/data/schedules";
import { isUuid } from "@/lib/validation/academic";
import { validateSchedule, type ScheduleDraft } from "@/lib/validation/schedule";
import type { FormResult } from "@/lib/validation/form-result";

type Fields = keyof ScheduleDraft;

export async function createScheduleAction(input: {
  semesterId: string;
  event: ScheduleDraft;
}): Promise<FormResult<Fields>> {
  await requireUser();
  if (!isUuid(input?.semesterId)) return { ok: false, error: msg("sem.errNotFound") };

  const { value, errors } = validateSchedule(input.event ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  // RLS rejects a semester that is not the user's own.
  const result = await createSchedule(input.semesterId, value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateScheduleAction(input: {
  id: string;
  event: ScheduleDraft;
}): Promise<FormResult<Fields>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("sch.errNotFound") };

  const { value, errors } = validateSchedule(input.event ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await updateSchedule(input.id, value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteScheduleAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("sch.errNotFound") };

  await deleteSchedule(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
