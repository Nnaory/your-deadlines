"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { addMeetings, deleteMeeting, setAttendance, updateMeeting } from "@/lib/data/meetings";
import { isUuid } from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";
import {
  isAttendanceStatus,
  parseMeetingCount,
  validateMeeting,
  type MeetingDraft,
} from "@/lib/validation/meeting";

export async function addMeetingsAction(input: { courseId: string; count: string }): Promise<FormResult<"count">> {
  await requireUser();
  if (!isUuid(input?.courseId)) return { ok: false, error: msg("course.errNotFound") };

  const { value, error } = parseMeetingCount(input.count);
  if (!value) return { ok: false, fieldErrors: { count: error } };

  // RLS rejects a course that is not the user's own.
  const result = await addMeetings(input.courseId, value);
  if (!result.ok) return { ok: false, fieldErrors: { count: msg("at.errMax") } };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateMeetingAction(input: {
  id: string;
  meeting: MeetingDraft;
}): Promise<FormResult<keyof MeetingDraft>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("at.errNotFound") };

  const { value, errors } = validateMeeting(input.meeting ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await updateMeeting(input.id, value);
  if (!result.ok) {
    return result.kind === "meeting_number_taken"
      ? { ok: false, fieldErrors: { number: msg("at.errNumberTaken") } }
      : { ok: false, error: msg("sch.errInvalid") };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAttendanceAction(input: { meetingId: string; status: string | null }): Promise<FormResult> {
  await requireUser();
  if (!isUuid(input?.meetingId)) return { ok: false, error: msg("at.errNotFound") };
  if (input.status !== null && !isAttendanceStatus(input.status)) return { ok: false, error: msg("at.errStatus") };

  await setAttendance(input.meetingId, input.status);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMeetingAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("at.errNotFound") };

  await deleteMeeting(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
