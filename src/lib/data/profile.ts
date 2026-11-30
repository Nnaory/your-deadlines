import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ImageType, ProfileInput } from "@/lib/validation/profile";
import { IMAGE_EXTENSION, IMAGE_MIME } from "@/lib/validation/profile";

const BUCKET = "avatars";
/** How long a signed photo address works. The page asks for a new one on every load. */
const SIGNED_URL_SECONDS = 60 * 60;

export type Profile = {
  display_name: string | null;
  bio: string | null;
  /** Short-lived address of the photo, or null when there is none. */
  avatar_url: string | null;
};

/** The signed-in user's profile. Missing row = empty profile. Cached per request. */
export const getProfile = cache(async (): Promise<Profile> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("display_name, bio, avatar_path").maybeSingle();
  if (error) throw error;
  if (!data) return { display_name: null, bio: null, avatar_url: null };

  let avatarUrl: string | null = null;
  if (data.avatar_path) {
    const signed = await supabase.storage.from(BUCKET).createSignedUrl(data.avatar_path, SIGNED_URL_SECONDS);
    // A missing object just means no photo is shown.
    avatarUrl = signed.data?.signedUrl ?? null;
  }
  return { display_name: data.display_name, bio: data.bio, avatar_url: avatarUrl };
});

export async function saveProfile(userId: string, input: ProfileInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert({ user_id: userId, ...input }, { onConflict: "user_id" });
  if (error) throw error;
}

async function currentAvatarPath(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("avatar_path").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data?.avatar_path ?? null;
}

async function removeObject(path: string): Promise<void> {
  const supabase = await createClient();
  // One retry: a leftover object would keep using storage for nothing.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (!error) return;
  }
  console.error(`Could not delete the old profile photo object: ${path}`);
}

/**
 * Stores a new photo and deletes the previous one.
 * Order: upload, save the new path, then delete the old object. A failure
 * before the path is saved removes the new object again, so nothing is orphaned.
 */
export async function replaceAvatar(userId: string, bytes: Uint8Array, type: ImageType): Promise<void> {
  const supabase = await createClient();
  const previous = await currentAvatarPath(userId);
  const path = `${userId}/${crypto.randomUUID()}.${IMAGE_EXTENSION[type]}`;

  const upload = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: IMAGE_MIME[type], upsert: false });
  if (upload.error) throw upload.error;

  const { error } = await supabase.from("profiles").upsert({ user_id: userId, avatar_path: path }, { onConflict: "user_id" });
  if (error) {
    await removeObject(path);
    throw error;
  }
  if (previous && previous !== path) await removeObject(previous);
}

/** Clears the photo and deletes its object. */
export async function removeAvatar(userId: string): Promise<void> {
  const supabase = await createClient();
  const previous = await currentAvatarPath(userId);
  if (!previous) return;

  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("user_id", userId);
  if (error) throw error;
  await removeObject(previous);
}
