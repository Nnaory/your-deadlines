"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import {
  createDeadline,
  deleteDeadline,
  setDeadlineDone,
  updateDeadline,
} from "@/lib/data/deadlines";
import { isUuid } from "@/lib/validation/academic";
import { validateDeadline, type DeadlineDraft } from "@/lib/validation/deadline";
import type { FormResult } from "@/lib/validation/form-result";

type Fields = keyof DeadlineDraft;

export async function createDeadlineAction(input: {
  semesterId: string;
  deadline: DeadlineDraft;
}): Promise<FormResult<Fields>> {
  await requireUser();
  if (!isUuid(input?.semesterId)) return { ok: false, error: msg("sem.errNotFound") };

  const { value, errors } = validateDeadline(input.deadline ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  // RLS rejects a semester that is not the user's own.
  const result = await createDeadline(input.semesterId, value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateDeadlineAction(input: {
  id: string;
  deadline: DeadlineDraft;
}): Promise<FormResult<Fields>> {
  await requireUser();
  if (!isUuid(input?.id)) return { ok: false, error: msg("dl.errNotFound") };

  const { value, errors } = validateDeadline(input.deadline ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  const result = await updateDeadline(input.id, value);
  if (!result.ok) return { ok: false, error: msg("sch.errInvalid") };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setDeadlineDoneAction(input: { id: string; isDone: boolean }): Promise<FormResult> {
  await requireUser();
  if (!isUuid(input?.id) || typeof input.isDone !== "boolean") return { ok: false, error: msg("dl.errNotFound") };

  await setDeadlineDone(input.id, input.isDone);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteDeadlineAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("dl.errNotFound") };

  await deleteDeadline(id);
  revalidatePath("/", "layout");
  return { ok: true };
}
