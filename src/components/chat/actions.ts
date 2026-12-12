"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { setAiEnabled } from "@/lib/data/chat";
import type { FormResult } from "@/lib/validation/form-result";

/** Turns the AI chat on or off for the signed-in user (opt-in, docs/V1_2_PLAN.md section 7.5). */
export async function setAiEnabledAction(enabled: boolean): Promise<FormResult> {
  const user = await requireUser();
  await setAiEnabled(user.id, enabled === true);
  revalidatePath("/", "layout");
  return { ok: true };
}
