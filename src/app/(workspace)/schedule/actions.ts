"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg, type Msg } from "@/lib/i18n";
import { createSchedule, createSchedules, deleteSchedule, updateSchedule } from "@/lib/data/schedules";
import { recordClassAttendance, removeScheduleCheck } from "@/lib/data/schedule-checks";
import { isValidDate } from "@/lib/schedule/dates";
import { isUuid } from "@/lib/validation/academic";
import { validatePresence, type PresenceDraft } from "@/lib/validation/presence";
import { validateSchedule, type ScheduleDraft, type ScheduleInput } from "@/lib/validation/schedule";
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

/** One event of a calendar import, as the preview sends it. */
export type ImportRow = {
  title: string;
  category: string;
  course_id: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  notes: string | null;
  repeat: string;
  repeat_until: string | null;
};

const IMPORT_MAX = 500;

/**
 * Saves the events chosen in the import preview, all or nothing.
 * Every row goes through the same validation as the add form: the browser is not trusted.
 */
export async function importSchedulesAction(input: {
  semesterId: string;
  rows: ImportRow[];
}): Promise<{ ok: true; count: number } | { ok: false; error: Msg }> {
  await requireUser();
  if (!isUuid(input?.semesterId)) return { ok: false, error: msg("sem.errNotFound") };
  const rows = Array.isArray(input?.rows) ? input.rows : [];
  if (rows.length === 0) return { ok: false, error: msg("imp.errNothing") };
  if (rows.length > IMPORT_MAX) return { ok: false, error: msg("imp.errTooMany", { max: IMPORT_MAX }) };

  const values: ScheduleInput[] = [];
  for (const row of rows) {
    const { value } = validateSchedule({
      title: row?.title,
      category: row?.category,
      course_id: row?.course_id ?? "",
      date: row?.date,
      start_time: row?.start_time,
      end_time: row?.end_time,
      location: row?.location ?? "",
      notes: row?.notes ?? "",
      repeat: row?.repeat,
      repeat_until: row?.repeat_until ?? "",
    });
    if (!value) return { ok: false, error: msg("imp.errSave") };
    values.push(value);
  }

  // RLS rejects a semester that is not the user’s own; the database rejects a course of another semester.
  const result = await createSchedules(input.semesterId, values);
  if (!result.ok) return { ok: false, error: msg("imp.errSave") };

  revalidatePath("/", "layout");
  return { ok: true, count: values.length };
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

/**
 * Saves the presence box of one day of a class event (docs/V1_2_PLAN.md section 4).
 * Nothing happens until the user presses Save; the database function does it all or nothing.
 * "Not started yet" is decided on the client (the user's clock); the database refuses days far ahead.
 */
export async function recordClassAttendanceAction(input: { scheduleId: string; date: string; draft: PresenceDraft }): Promise<FormResult> {
  await requireUser();
  if (!isUuid(input?.scheduleId) || !isValidDate(input?.date)) return { ok: false, error: msg("sch.errNotFound") };
  const { value, errors } = validatePresence(input.draft ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await recordClassAttendance(input.scheduleId, input.date, value);
  if (!result.ok) {
    if (result.kind === "meeting_already_checked") return { ok: false, fieldErrors: { meeting_id: msg("pr.errMeetingTaken") } };
    return { ok: false, error: msg("pr.errInvalid") };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Removes the check of one day. The attendance and the file links stay. */
export async function removeClassCheckAction(input: { scheduleId: string; date: string }): Promise<FormResult> {
  await requireUser();
  if (!isUuid(input?.scheduleId) || !isValidDate(input?.date)) return { ok: false, error: msg("sch.errNotFound") };
  await removeScheduleCheck(input.scheduleId, input.date);
  revalidatePath("/", "layout");
  return { ok: true };
}