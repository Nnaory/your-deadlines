import "server-only";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { hasGoogleIdentity, hasPasswordIdentity } from "@/lib/auth/sign-in-methods";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "avatars";
const PAGE = 100;
const MAX_ROUNDS = 20;

export type SignInInfo = {
  /** The account has an email identity, so it has a password. */
  hasPassword: boolean;
  hasGoogle: boolean;
  /** ISO time of the last sign-in (not of a token refresh), as Auth reports it. */
  lastSignInAt: string | null;
};

/**
 * How the signed-in user can sign in, read from Auth (the identities live there, not in our tables).
 * Asks the Auth server instead of trusting the token, so a stale token cannot answer for the user.
 */
export async function getSignInInfo(): Promise<SignInInfo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const identities = data.user.identities ?? [];
  return {
    hasPassword: hasPasswordIdentity(identities),
    hasGoogle: hasGoogleIdentity(identities),
    lastSignInAt: data.user.last_sign_in_at ?? null,
  };
}

/**
 * Checks a password without touching the current session (a separate client that keeps nothing).
 * Used to confirm that the person at the keyboard knows the password before an account is deleted.
 */
export async function passwordIsCorrect(email: string, password: string): Promise<boolean> {
  const checker = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await checker.auth.signInWithPassword({ email, password });
  if (error || !data.session) return false;
  // The check created a session of its own. End it right away.
  await checker.auth.signOut({ scope: "local" }).catch(() => {});
  return true;
}

/**
 * Deletes every object in the user's own folder of the `avatars` bucket (with the user's own session).
 * Returns false if anything is left, so the caller can stop before the account is deleted.
 */
export async function removeAllAvatarObjects(userId: string): Promise<boolean> {
  const supabase = await createClient();
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { data, error } = await supabase.storage.from(BUCKET).list(userId, { limit: PAGE });
    if (error) return false;
    const paths = (data ?? []).filter((item) => item.id !== null).map((item) => `${userId}/${item.name}`);
    if (paths.length === 0) return true;
    const removed = await supabase.storage.from(BUCKET).remove(paths);
    if (removed.error) return false;
  }
  return false;
}

/** Calls the database function that deletes the signed-in user and, by cascade, all their data. */
export async function deleteOwnAccountRow(): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  return !error;
}

/**
 * Calls the database function that deletes all data of the signed-in user (semesters and everything
 * under them, notes, profile) but keeps the account and the language. Remove the photo first.
 */
export async function resetOwnData(): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reset_my_data");
  return !error;
}