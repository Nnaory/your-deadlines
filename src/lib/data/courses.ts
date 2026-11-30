import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { CourseInput } from "@/lib/validation/academic";
import { toMutationResult, type MutationResult } from "./errors";

export type Course = Pick<Tables<"courses">, "id" | "name" | "code" | "sks">;

/** Courses of one semester, sorted by name. RLS scopes to the signed-in user. */
export async function listCourses(semesterId: string): Promise<Course[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, name, code, sks")
    .eq("semester_id", semesterId)
    .order("name", { ascending: true });
  if (error) throw error;
  return data;
}

export async function createCourse(semesterId: string, input: CourseInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("courses").insert({ semester_id: semesterId, ...input });
  return toMutationResult(error);
}

/** Only name, code, and SKS can change; a course never moves to another semester. */
export async function updateCourse(courseId: string, input: CourseInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update(input).eq("id", courseId);
  return toMutationResult(error);
}

/** Deletes the course and, by cascade, its meetings, attendance, and files. */
export async function deleteCourse(courseId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) throw error;
}
