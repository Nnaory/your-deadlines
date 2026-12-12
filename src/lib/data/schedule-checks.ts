import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ScheduleCheck } from "@/lib/schedule/presence";
import type { PresenceInput } from "@/lib/validation/presence";
import { toMutationResult, type MutationResult } from "./errors";

/** Checked days of the class events of a semester. */
export async function listScheduleChecks(semesterId: string): Promise<ScheduleCheck[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schedule_checks")
    .select("schedule_id, occurrence_date, meeting_id, schedules!inner(semester_id)")
    .eq("schedules.semester_id", semesterId);
  if (error) throw error;
  return (data ?? []).map(({ schedule_id, occurrence_date, meeting_id }) => ({ schedule_id, occurrence_date, meeting_id }));
}

/** The presence box: attendance, meeting date, check, and file links in one transaction (database function). */
export async function recordClassAttendance(scheduleId: string, date: string, input: PresenceInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_class_attendance", {
    p_schedule_id: scheduleId,
    p_occurrence_date: date,
    p_meeting_id: input.meeting_id,
    p_status: input.status,
    p_files: input.files,
  });
  return toMutationResult(error);
}

/** Removes only the check of a day. Attendance and file links stay. */
export async function removeScheduleCheck(scheduleId: string, date: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("schedule_checks").delete().eq("schedule_id", scheduleId).eq("occurrence_date", date);
  if (error) throw error;
}