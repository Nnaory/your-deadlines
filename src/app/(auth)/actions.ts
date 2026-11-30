"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  message?: string;
  email?: string;
};

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

function validate(email: string, password: string): string | null {
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address.";
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  return null;
}

export async function signIn(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter your email and password.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Confirm your email first. Check your inbox.", email };
    }
    return { error: "Incorrect email or password.", email };
  }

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
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: origin
      ? { emailRedirectTo: `${origin}/auth/callback` }
      : undefined,
  });

  if (error) {
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Too many emails sent. Try again later.", email };
    }
    if (error.code === "weak_password") {
      return { error: "Choose a stronger password.", email };
    }
    return { error: "Could not create the account. Try again.", email };
  }

  // With email confirmation enabled there is no session yet.
  if (!data.session) {
    return {
      message: "Check your email to confirm your account, then log in.",
      email,
    };
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
