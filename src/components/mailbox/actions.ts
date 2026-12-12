"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteMessage, markMessageRead } from "@/lib/data/mailbox";
import { msg } from "@/lib/i18n";
import { isUuid } from "@/lib/validation/academic";
import type { FormResult } from "@/lib/validation/form-result";

export async function markMessageReadAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("mb.errNotFound") };
  await markMessageRead(id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMessageAction(id: string): Promise<FormResult> {
  await requireUser();
  if (!isUuid(id)) return { ok: false, error: msg("mb.errNotFound") };
  await deleteMessage(id);
  revalidatePath("/", "layout");
  return { ok: true };
}