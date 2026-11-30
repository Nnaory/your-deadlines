import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Semester = Pick<Tables<"semesters">, "id" | "number">;

/**
 * The semester the user is working in.
 * Uses the saved active semester (user_settings) when it still exists,
 * otherwise falls back to the user's highest-numbered semester.
 * Returns null when the user has no semester yet.
 * RLS limits every query to the signed-in user's rows.
 * Wrapped in cache() so the shell and the page share one lookup per request.
 */
export const getActiveSemester = cache(async (): Promise<Semester | null> => {
  const supabase = await createClient();

  const { data: settings, error: settingsError } = await supabase
    .from("user_settings")
    .select("active_semester:semesters(id, number)")
    .maybeSingle();
  if (settingsError) throw settingsError;

  if (settings?.active_semester) return settings.active_semester;

  const { data: latest, error } = await supabase
    .from("semesters")
    .select("id, number")
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  return latest;
});

export const listSemesters = cache(async (): Promise<Semester[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("semesters")
    .select("id, number")
    .order("number", { ascending: true });
  if (error) throw error;
  return data;
});

/**
 * Saves the active semester for the signed-in user.
 * The composite FK on user_settings rejects a semester owned by someone else.
 */
export async function saveActiveSemester(userId: string, semesterId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("user_settings")
    .upsert({ user_id: userId, active_semester_id: semesterId });
  if (error) throw error;
}
