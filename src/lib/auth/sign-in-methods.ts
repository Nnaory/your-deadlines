/**
 * Pure rules about how an account signs in (docs/V1_3_PLAN.md section 2).
 * No clock and no server access in here: the caller passes the time in.
 */

/** An identity as Supabase Auth lists it for a user (only the part used here). */
export type IdentityLike = { provider: string };

/** A fuller view of an identity, for the check of a fresh link. */
export type IdentityDetail = IdentityLike & {
  created_at?: string | null;
  identity_data?: Record<string, unknown> | null;
};

/** A Google identity younger than this was made by the sign-in that is finishing now. */
export const FRESH_LINK_WINDOW_MS = 2 * 60 * 1000;

/**
 * True when Supabase has just tied a Google sign-in, by itself, to an account that has a password
 * and whose email nobody verified (docs/V1_3_PLAN.md section 2.3). Email confirmation is off, so anyone can
 * register an address that is not theirs; if the real owner then signs in with Google, Auth links Google
 * to the stranger's account and the stranger's password keeps working. The caller must undo the link.
 * Not risky: a new Google user (no email identity), an old link (the Google identity is not fresh),
 * and an email that was verified (the future, when confirmation is on).
 */
export function isRiskyAutoLink(identities: readonly IdentityDetail[] | null | undefined, now: number): boolean {
  const list = identities ?? [];
  const email = list.find((identity) => identity.provider === "email");
  const google = list.find((identity) => identity.provider === "google");
  if (!email || !google) return false;
  if (email.identity_data?.email_verified === true) return false;
  const created = Date.parse(google.created_at ?? "");
  if (!Number.isFinite(created)) return false;
  const age = now - created;
  return age >= -FUTURE_SKEW_MS && age <= FRESH_LINK_WINDOW_MS;
}

/** How recent the last sign-in must be before delete or reset account works for a Google-only account (plan A2, 10 minutes). */
export const RECENT_SIGN_IN_LIMIT_MS = 10 * 60 * 1000;
/** A last sign-in a little in the future (clock difference between servers) still counts as just now. */
const FUTURE_SKEW_MS = 60 * 1000;

/** The account can sign in with an email and a password. */
export function hasPasswordIdentity(identities: readonly IdentityLike[] | null | undefined): boolean {
  return (identities ?? []).some((identity) => identity.provider === "email");
}

export function hasGoogleIdentity(identities: readonly IdentityLike[] | null | undefined): boolean {
  return (identities ?? []).some((identity) => identity.provider === "google");
}

/** True when `lastSignInAt` (an ISO time from Auth) is at most `limitMs` before `now`. Missing or unreadable times are not recent. */
export function isRecentSignIn(lastSignInAt: string | null | undefined, now: number, limitMs: number = RECENT_SIGN_IN_LIMIT_MS): boolean {
  if (!lastSignInAt) return false;
  const time = Date.parse(lastSignInAt);
  if (!Number.isFinite(time)) return false;
  const age = now - time;
  return age >= -FUTURE_SKEW_MS && age <= limitMs;
}

/** Longest profile name the database accepts (see `PROFILE_LIMITS`). Kept here so this file stays free of imports. */
const NAME_MAX = 60;

/**
 * The name Google sends in the user metadata, cut to the profile limit.
 * Returns null when there is no usable name. Never reads the photo (plan A4).
 */
export function nameFromGoogleMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const record = metadata as Record<string, unknown>;
  for (const key of ["full_name", "name"]) {
    const value = record[key];
    if (typeof value !== "string") continue;
    const name = Array.from(value.replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("").trim();
    if (name) return name;
  }
  return null;
}
