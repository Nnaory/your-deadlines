"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n";
import { removeAvatar, replaceAvatar, saveProfile } from "@/lib/data/profile";
import type { FormResult } from "@/lib/validation/form-result";
import { AVATAR_LIMITS, detectImageType, validateProfile, type ProfileDraft } from "@/lib/validation/profile";

export async function saveProfileAction(draft: ProfileDraft): Promise<FormResult<keyof ProfileDraft>> {
  const user = await requireUser();
  const { value, errors } = validateProfile(draft ?? {});
  if (!value) return { ok: false, fieldErrors: errors };

  await saveProfile(user.id, value);
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Receives the photo already scaled down by the browser. The server still checks
 * size and the real file type (first bytes), because the browser cannot be trusted.
 */
export async function uploadAvatarAction(formData: FormData): Promise<FormResult> {
  const user = await requireUser();
  const file = formData.get("avatar");
  if (!(file instanceof File)) return { ok: false, error: msg("pf.errChoose") };
  if (file.size === 0) return { ok: false, error: msg("pf.errChoose") };
  if (file.size > AVATAR_LIMITS.maxBytes) {
    return { ok: false, error: msg("pf.errTooLarge", { kb: AVATAR_LIMITS.maxBytes / 1024 }) };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { ok: false, error: msg("pf.errType") };

  await replaceAvatar(user.id, bytes, type);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeAvatarAction(): Promise<FormResult> {
  const user = await requireUser();
  await removeAvatar(user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
