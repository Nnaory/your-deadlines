"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { deleteOwnAccountRow, passwordIsCorrect, removeAllAvatarObjects, resetOwnData } from "@/lib/data/account";
import { LANGUAGE_COOKIE, msg } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/form-result";

export type DeleteAccountDraft = { email: string; password: string };

/**
 * Deletes the signed-in user's account and all of their data (docs/V1_1_PLAN.md section 3).
 * Order matters: confirm, remove the photo from Storage, delete the account last.
 * The worst partial state is "photo gone, account still there", which can simply be retried.
 */
export async function deleteAccountAction(draft: DeleteAccountDraft): Promise<FormResult<keyof DeleteAccountDraft>> {
  const user = await requireUser();
  const email = String(draft?.email ?? "").trim().toLowerCase();
  const password = String(draft?.password ?? "");

  if (!user.email || email !== user.email.toLowerCase()) return { ok: false, fieldErrors: { email: msg("del.errEmail") } };
  if (!password) return { ok: false, fieldErrors: { password: msg("del.errPasswordEmpty") } };
  if (!(await passwordIsCorrect(user.email, password))) return { ok: false, fieldErrors: { password: msg("del.errPassword") } };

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
  const email = String(draft?.email ?? "").trim().toLowerCase();
  const password = String(draft?.password ?? "");

  if (!user.email || email !== user.email.toLowerCase()) return { ok: false, fieldErrors: { email: msg("del.errEmail") } };
  if (!password) return { ok: false, fieldErrors: { password: msg("del.errPasswordEmpty") } };
  if (!(await passwordIsCorrect(user.email, password))) return { ok: false, fieldErrors: { password: msg("del.errPassword") } };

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