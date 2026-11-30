import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ScheduleEvent } from "@/lib/schedule/occurrences";
import type { ScheduleInput } from "@/lib/validation/schedule";
import { toMutationResult, type MutationResult } from "./errors";

const COLUMNS = "id, course_id, title, category, location, notes, date, start_time, end_time, repeat, repeat_until";

/** All events of one semester. RLS scopes to the signed-in user. */
export async function listSchedules(semesterId: string): Promise<ScheduleEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schedules")
    .select(COLUMNS)
    .eq("semester_id", semesterId)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });
  if (error) throw error;
  return data as ScheduleEvent[];
}

export async function createSchedule(semesterId: string, input: ScheduleInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("schedules").insert({ semester_id: semesterId, ...input });
  return toMutationResult(error);
}

/** Saves many events at once. All or nothing. */
export async function createSchedules(semesterId: string, inputs: ScheduleInput[]): Promise<MutationResult> {
  if (inputs.length === 0) return { ok: true };
  const supabase = await createClient();
  const { error } = await supabase.from("schedules").insert(inputs.map((input) => ({ semester_id: semesterId, ...input })));
  return toMutationResult(error);
}

/** Changes the whole series; there are no per-day exceptions in v1. */
export async function updateSchedule(id: string, input: ScheduleInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("schedules").update(input).eq("id", id);
  return toMutationResult(error);
}

export async function deleteSchedule(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) throw error;
}
