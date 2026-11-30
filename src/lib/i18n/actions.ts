"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLanguage } from "./index";
import { setLanguageCookie } from "./server";

/**
 * Saves the interface language.
 * Signed in: in the user's settings (follows the user across devices) and in the cookie.
 * Signed out (login pages): in the cookie only.
 */
export async function setLanguageAction(language: string): Promise<{ ok: boolean }> {
  if (!isLanguage(language)) return { ok: false };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (userId) {
    const { error } = await supabase.from("user_settings").upsert({ user_id: userId, language }, { onConflict: "user_id" });
    if (error) throw error;
  }
  await setLanguageCookie(language);
  revalidatePath("/", "layout");
  return { ok: true };
}