import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { CourseInput } from "@/lib/validation/academic";
import { toMutationResult, type MutationResult } from "./errors";

export type Semester = Pick<Tables<"semesters">, "id" | "number">;
export type SemesterSummary = Semester & { courseCount: number; totalSks: number };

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

/** Semesters with course count and total SKS, for the management page and the semester switcher. */
export const listSemesterSummaries = cache(async (): Promise<SemesterSummary[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("semesters")
    .select("id, number, courses(sks)")
    .order("number", { ascending: true });
  if (error) throw error;

  return data.map(({ courses, ...semester }) => ({
    ...semester,
    courseCount: courses.length,
    totalSks: courses.reduce((sum, course) => sum + course.sks, 0),
  }));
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

/** Creates the semester and its courses atomically and makes it active. */
export async function createSemester(
  number: number,
  courses: CourseInput[],
): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_semester", {
    p_number: number,
    p_courses: courses,
  });
  return toMutationResult(error);
}

export async function updateSemesterNumber(semesterId: string, number: number): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("semesters").update({ number }).eq("id", semesterId);
  return toMutationResult(error);
}

/** Deletes the semester and, by cascade, everything inside it. */
export async function deleteSemester(semesterId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("semesters").delete().eq("id", semesterId);
  if (error) throw error;
}
