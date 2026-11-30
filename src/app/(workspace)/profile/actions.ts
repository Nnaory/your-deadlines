"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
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
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo." };
  if (file.size === 0) return { ok: false, error: "Choose a photo." };
  if (file.size > AVATAR_LIMITS.maxBytes) {
    return { ok: false, error: `The photo is too large. Keep it under ${AVATAR_LIMITS.maxBytes / 1024} KB.` };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { ok: false, error: "Use a JPG, PNG, or WebP image." };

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
