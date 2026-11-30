"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { createNote, deleteNote, updateNote } from "@/lib/data/notes";
import { isUuid } from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";
import { validateNote, type NoteDraft } from "@/lib/validation/notes";

export async function createNoteAction(note: NoteDraft): Promise<FormResult<keyof NoteDraft>> {
  await requireUser();
  const { value, errors } = validateNote(note ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  await createNote(value);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateNoteAction(input: { id: string; note: NoteDraft }): Promise<FormResult<keyof NoteDraft>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("pf.errNoteNotFound") };
  const { value, errors } = validateNote(input.note ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  await updateNote(input.id, value);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteNoteAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("pf.errNoteNotFound") };

  await deleteNote(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
