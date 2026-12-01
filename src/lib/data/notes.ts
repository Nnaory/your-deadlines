import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { NoteInput } from "@/lib/validation/notes";

export type Note = {
  id: string;
  note_date: string;
  body: string;
  created_at: string;
  /** true = drawn on the wall, false = kept in storage. */
  on_board: boolean;
  board_x: number | null;
  board_y: number | null;
  /** Stacking order on the wall. A higher number lies on top. */
  board_z: number;
};

const COLUMNS = "id, note_date, body, created_at, on_board, board_x, board_y, board_z";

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

/** Adds a note (in storage) and returns its id. */
export async function createNote(input: NoteInput): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("notes").insert(input).select("id").single();
  if (error) throw error;
  return data.id;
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

export type PlaceResult = "ok" | "full" | "missing";

/** Puts a note on the wall at (x, y), on top of the pile. Also used to move it and to bring it to the front. */
export async function placeNote(id: string, x: number, y: number): Promise<PlaceResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("place_note", { p_id: id, p_x: x, p_y: y });
  if (!error) return "ok";
  if (error.code === "23514") return "full";
  if (error.code === "P0002") return "missing";
  throw error;
}

/** Takes a note off the wall. It is kept in storage. */
export async function storeNote(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").update({ on_board: false, board_x: null, board_y: null }).eq("id", id);
  if (error) throw error;
}