import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DeadlineInput, Priority } from "@/lib/validation/deadline";
import { toMutationResult, type MutationResult } from "./errors";

export type Deadline = {
  id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  priority: Priority;
  is_done: boolean;
  notes: string | null;
  /** When it was marked done (set by the database). Null when open, or done before v1.2. */
  completed_at: string | null;
};

const COLUMNS = "id, title, due_date, due_time, priority, is_done, notes, completed_at";

/** All deadlines of one semester. RLS scopes to the signed-in user. Grouping happens in the UI. */
export async function listDeadlines(semesterId: string): Promise<Deadline[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deadlines")
    .select(COLUMNS)
    .eq("semester_id", semesterId)
    .order("due_date", { ascending: true })
    .order("due_time", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data as Deadline[];
}

export async function createDeadline(semesterId: string, input: DeadlineInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("deadlines").insert({ semester_id: semesterId, ...input });
  return toMutationResult(error);
}

export async function updateDeadline(id: string, input: DeadlineInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("deadlines").update(input).eq("id", id);
  return toMutationResult(error);
}

export async function setDeadlineDone(id: string, isDone: boolean): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("deadlines").update({ is_done: isDone }).eq("id", id);
  if (error) throw error;
}

export async function deleteDeadline(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("deadlines").delete().eq("id", id);
  if (error) throw error;
}
