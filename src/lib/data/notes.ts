import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { NoteInput } from "@/lib/validation/notes";

export type Note = { id: string; note_date: string; body: string; created_at: string };

const COLUMNS = "id, note_date, body, created_at";

/** All notes of the signed-in user, newest date first (then newest written first). */
export async function listNotes(): Promise<Note[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select(COLUMNS)
    .order("note_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** The note that shows on the dashboard. */
export async function getLatestNote(): Promise<Note | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select(COLUMNS)
    .order("note_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createNote(input: NoteInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").insert(input);
  if (error) throw error;
}

export async function updateNote(id: string, input: NoteInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteNote(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw error;
}
