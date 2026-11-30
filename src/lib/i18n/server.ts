import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { LANGUAGE_COOKIE, createTranslator, normalizeLanguage, type Language, type Translator } from "./index";

/**
 * The language of the current request.
 * Signed in: the language saved in the user's settings (follows the user across
 * devices). Otherwise (login pages): the cookie, then English.
 * Cached per request.
 */
export const getLanguage = cache(async (): Promise<Language> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (auth?.claims?.sub) {
    const { data } = await supabase.from("user_settings").select("language").maybeSingle();
    if (data?.language) return normalizeLanguage(data.language);
  }
  const jar = await cookies();
  return normalizeLanguage(jar.get(LANGUAGE_COOKIE)?.value);
});

/** Translator for server components and server actions. */
export async function getT(): Promise<Translator> {
  return createTranslator(await getLanguage());
}

/** Remembers the language for pages before sign-in. */
export async function setLanguageCookie(language: Language): Promise<void> {
  const jar = await cookies();
  jar.set(LANGUAGE_COOKIE, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
