import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { FileCategory, FileInput } from "@/lib/validation/file";
import { toMutationResult, type MutationResult } from "./errors";

export type FileLink = {
  id: string;
  course_id: string;
  meeting_id: string | null;
  category: FileCategory;
  title: string;
  url: string;
  created_at: string;
  last_opened_at: string | null;
};

/** Links of every course in one semester, newest first. RLS scopes to the signed-in user. */
export async function listFiles(semesterId: string): Promise<FileLink[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("files")
    .select("id, course_id, meeting_id, category, title, url, created_at, last_opened_at, courses!inner(semester_id)")
    .eq("courses.semester_id", semesterId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(({ id, course_id, meeting_id, category, title, url, created_at, last_opened_at }) => ({
    id,
    course_id,
    meeting_id,
    category: category as FileCategory,
    title,
    url,
    created_at,
    last_opened_at,
  }));
}

/** RLS rejects a course that is not the user's own; the database rejects a meeting of another course. */
export async function createFile(input: FileInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("files").insert(input);
  return toMutationResult(error);
}

export async function updateFile(id: string, input: FileInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("files").update(input).eq("id", id);
  return toMutationResult(error);
}

/** Remembers that the user opened this link, for "recently opened". */
export async function markFileOpened(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("files").update({ last_opened_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function deleteFile(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("files").delete().eq("id", id);
  if (error) throw error;
}
