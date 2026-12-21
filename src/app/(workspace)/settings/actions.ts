"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { startGoogleFlow } from "@/lib/auth/google";
import { isRecentSignIn } from "@/lib/auth/sign-in-methods";
import {
  deleteOwnAccountRow,
  getSignInInfo,
  passwordIsCorrect,
  removeAllAvatarObjects,
  resetOwnData,
} from "@/lib/data/account";
import { LANGUAGE_COOKIE, msg, type Msg } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { UNEXPECTED_ERROR, type FormResult } from "@/lib/validation/form-result";

/** `password` stays empty for an account that signs in with Google only (it has no password). */
export type DeleteAccountDraft = { email: string; password: string };

type Failure = Extract<FormResult<keyof DeleteAccountDraft>, { ok: false }>;

/**
 * Confirms that the person at the keyboard owns the account before something is deleted.
 * - An account with a password: the email and the password (as before).
 * - A Google-only account: the email, and a sign-in that is recent (docs/V1_3_PLAN.md A2 and 2.5).
 *   The time comes from Auth on the server, never from the browser.
 * Returns null when everything is fine, otherwise the failure to show.
 */
async function confirmOwner(user: CurrentUser, draft: DeleteAccountDraft): Promise<Failure | null> {
  const email = String(draft?.email ?? "").trim().toLowerCase();
  const password = String(draft?.password ?? "");
  if (!user.email || email !== user.email.toLowerCase()) return { ok: false, fieldErrors: { email: msg("del.errEmail") } };

  const info = await getSignInInfo();
  if (!info) return { ok: false, error: UNEXPECTED_ERROR };

  if (info.hasPassword) {
    if (!password) return { ok: false, fieldErrors: { password: msg("del.errPasswordEmpty") } };
    if (!(await passwordIsCorrect(user.email, password))) return { ok: false, fieldErrors: { password: msg("del.errPassword") } };
    return null;
  }

  if (!isRecentSignIn(info.lastSignInAt, Date.now())) return { ok: false, error: msg("del.errRecent") };
  return null;
}

/**
 * Deletes the signed-in user's account and all of their data (docs/V1_1_PLAN.md section 3).
 * Order matters: confirm, remove the photo from Storage, delete the account last.
 * The worst partial state is "photo gone, account still there", which can simply be retried.
 */
export async function deleteAccountAction(draft: DeleteAccountDraft): Promise<FormResult<keyof DeleteAccountDraft>> {
  const user = await requireUser();
  const failure = await confirmOwner(user, draft);
  if (failure) return failure;

  if (!(await removeAllAvatarObjects(user.id))) return { ok: false, error: msg("del.errPhoto") };
  if (!(await deleteOwnAccountRow())) return { ok: false, error: msg("del.errFailed") };

  // The account is gone. End the session on this device and forget the language choice.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  const jar = await cookies();
  for (const cookie of jar.getAll()) {
    if (cookie.name.startsWith("sb-") || cookie.name === LANGUAGE_COOKIE) jar.delete(cookie.name);
  }
  // Redirect from the server: no page of the deleted account is rendered again.
  redirect("/login?deleted=1");
}

/**
 * Deletes all data of the signed-in user but keeps the account (docs/V1_2_PLAN.md section 3).
 * Same order as delete account: confirm, remove the photo from Storage, then the data in one transaction.
 * Afterwards the user signs in again and starts with a new semester. The language choice stays.
 */
export async function resetAccountAction(draft: DeleteAccountDraft): Promise<FormResult<keyof DeleteAccountDraft>> {
  const user = await requireUser();
  const failure = await confirmOwner(user, draft);
  if (failure) return failure;

  if (!(await removeAllAvatarObjects(user.id))) return { ok: false, error: msg("rst.errPhoto") };
  if (!(await resetOwnData())) return { ok: false, error: msg("rst.errFailed") };

  // End the session on this device. The language cookie stays, as the language is kept.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  const jar = await cookies();
  for (const cookie of jar.getAll()) {
    if (cookie.name.startsWith("sb-")) jar.delete(cookie.name);
  }
  redirect("/login?reset=1");
}

export type ConnectGoogleState = { error?: Msg };

/** "Connect Google" in Settings: adds a Google sign-in to the account that is signed in now (plan task 1.5). */
export async function connectGoogleAction(): Promise<ConnectGoogleState> {
  await requireUser();
  return { error: await startGoogleFlow("link", "/settings") };
}
