"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { createFile, deleteFile, markFileOpened, updateFile } from "@/lib/data/files";
import { isUuid } from "@/lib/validation/academic";
import { validateFile, type FileDraft } from "@/lib/validation/file";
import type { FormResult } from "@/lib/validation/form-result";

type Fields = keyof FileDraft;

export async function createFileAction(input: { file: FileDraft }): Promise<FormResult<Fields>> {
  await requireUser();
  const { value, errors } = validateFile(input?.file ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await createFile(value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateFileAction(input: { id: string; file: FileDraft }): Promise<FormResult<Fields>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("fl.errNotFound") };

  const { value, errors } = validateFile(input.file ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await updateFile(input.id, value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Called when a link is opened. No revalidation: the list does not show this value. */
export async function markFileOpenedAction(id: string): Promise<void> {
  await requireUser();
  if (!isUuid(id)) return;
  await markFileOpened(id);
}

export async function deleteFileAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("fl.errNotFound") };

  await deleteFile(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
