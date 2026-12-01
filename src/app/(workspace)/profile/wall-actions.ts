"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createNote, placeNote, storeNote, type PlaceResult } from "@/lib/data/notes";
import { msg } from "@/lib/i18n";
import { clampPosition } from "@/lib/notes/board";
import { isUuid } from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";
import { validateNote, type NoteDraft } from "@/lib/validation/notes";

function placeError(result: PlaceResult): FormResult | null {
  if (result === "full") return { ok: false, error: msg("wall.errFull") };
  if (result === "missing") return { ok: false, error: msg("pf.errNoteNotFound") };
  return null;
}

/** Moves a note on the board, brings it to the front, or adds it back from storage. One call does all three. */
export async function placeNoteAction(input: { id: string; x: number; y: number }): Promise<FormResult> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("pf.errNoteNotFound") };
  const { x, y } = clampPosition(Number(input.x), Number(input.y));

  const failed = placeError(await placeNote(input.id, x, y));
  if (failed) return failed;
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Takes a note off the board. It stays in storage. */
export async function storeNoteAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("pf.errNoteNotFound") };
  await storeNote(id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Writes a new note straight onto the board. If the board is full, the note is kept in storage and the user is told. */
export async function createBoardNoteAction(input: { note: NoteDraft; x: number; y: number }): Promise<FormResult<keyof NoteDraft>> {
  await requireUser();
  const { value, errors } = validateNote(input?.note ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const id = await createNote(value);
  const { x, y } = clampPosition(Number(input.x), Number(input.y));
  const failed = placeError(await placeNote(id, x, y));
  revalidatePath("/", "layout");
  if (failed) return failed;
  return { ok: true };
}