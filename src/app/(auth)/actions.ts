"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { startGoogleFlow } from "@/lib/auth/google";
import { msg, normalizeLanguage, type Msg } from "@/lib/i18n";
import { getLanguage, setLanguageCookie } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: Msg;
  message?: Msg;
  email?: string;
};

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

function validate(email: string, password: string): Msg | null {
  if (!EMAIL_PATTERN.test(email)) return msg("auth.errEmail");
  if (password.length < MIN_PASSWORD_LENGTH) return msg("auth.errPasswordShort", { min: MIN_PASSWORD_LENGTH });
  return null;
}

export async function signIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: msg("auth.errMissing"), email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: msg("auth.errUnconfirmed"), email };
    }
    return { error: msg("auth.errWrong"), email };
  }

  // Use the language saved for this user on this device from now on.
  const { data: settings } = await supabase.from("user_settings").select("language").maybeSingle();
  if (settings?.language) await setLanguageCookie(normalizeLanguage(settings.language));

  // Decide the landing page here rather than redirecting from a streamed page:
  // a redirect inside <Suspense> is replayed when Next.js re-shows a
  // preserved route, which sent users back to /semesters/new later.
  const { count } = await supabase
    .from("semesters")
    .select("id", { count: "exact", head: true });

  redirect(count ? "/" : "/semesters/new");
}

export async function signUp(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  const invalid = validate(email, password);
  if (invalid) return { error: invalid, email };

  const origin = (await headers()).get("origin");
  // The confirmation email is written in the language chosen on the sign-up page (supabase/templates).
  const language = await getLanguage();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { language },
      ...(origin ? { emailRedirectTo: `${origin}/auth/callback` } : {}),
    },
  });

  if (error) {
    if (error.code === "over_email_send_rate_limit") {
      return { error: msg("auth.errRate"), email };
    }
    if (error.code === "weak_password") {
      return { error: msg("auth.errWeak"), email };
    }
    return { error: msg("auth.errCreate"), email };
  }

  // Email confirmation is off (owner's decision for v1.1), so there is a session right away.
  // If it is turned on again later, there is no session yet and the user is asked to check their email.
  if (!data.session) {
    return {
      message: msg("auth.checkEmail"),
      email,
    };
  }

  // A new account has no semester yet: start by creating one (same rule as signing in).
  redirect("/semesters/new");
}

/**
 * "Continue with Google" on the log in and sign-up pages, and "Sign in again with Google" before a risky action.
 * A new user and an old user use the same button; /auth/callback decides where each one lands.
 */
export async function continueWithGoogle(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const reauth = formData.get("reauth") === "1";
  const error = await startGoogleFlow(reauth ? "reauth" : "signin", String(formData.get("next") ?? "/"));
  return { error };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
