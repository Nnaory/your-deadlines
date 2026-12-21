// Checks for the Google sign-in rules. Run: npx tsx scripts/tests/sign-in-methods.test.mts
import { safeNextPath } from "../../src/lib/auth/redirect";
import {
  RECENT_SIGN_IN_LIMIT_MS, FRESH_LINK_WINDOW_MS, hasGoogleIdentity, hasPasswordIdentity, isRecentSignIn, isRiskyAutoLink, nameFromGoogleMetadata,
} from "../../src/lib/auth/sign-in-methods";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

const NOW = Date.parse("2026-12-21T10:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();

// --- identities
check("email identity means a password", hasPasswordIdentity([{ provider: "email" }]));
check("google only: no password", !hasPasswordIdentity([{ provider: "google" }]));
check("google and email: password", hasPasswordIdentity([{ provider: "google" }, { provider: "email" }]));
check("missing identities: no password, no google", !hasPasswordIdentity(null) && !hasPasswordIdentity(undefined) && !hasGoogleIdentity(undefined));
check("google identity found", hasGoogleIdentity([{ provider: "email" }, { provider: "google" }]));
check("email only: no google", !hasGoogleIdentity([{ provider: "email" }]));

// --- recent sign-in
check("the limit is 10 minutes", RECENT_SIGN_IN_LIMIT_MS === 10 * 60 * 1000);
check("just now is recent", isRecentSignIn(ago(0), NOW));
check("5 minutes ago is recent", isRecentSignIn(ago(5 * 60_000), NOW));
check("exactly 10 minutes is recent", isRecentSignIn(ago(RECENT_SIGN_IN_LIMIT_MS), NOW));
check("10 minutes and 1 ms is not recent", !isRecentSignIn(ago(RECENT_SIGN_IN_LIMIT_MS + 1), NOW));
check("an hour ago is not recent", !isRecentSignIn(ago(60 * 60_000), NOW));
check("30 seconds in the future (clock skew) is recent", isRecentSignIn(ago(-30_000), NOW));
check("an hour in the future is not recent", !isRecentSignIn(ago(-60 * 60_000), NOW));
check("missing time is not recent", !isRecentSignIn(null, NOW) && !isRecentSignIn(undefined, NOW) && !isRecentSignIn("", NOW));
check("unreadable time is not recent", !isRecentSignIn("yesterday-ish", NOW));

// --- name from Google
check("full_name is used", nameFromGoogleMetadata({ full_name: "Rina Putri", name: "Other" }) === "Rina Putri");
check("name is the fallback", nameFromGoogleMetadata({ name: "Rina" }) === "Rina");
check("spaces are tidied", nameFromGoogleMetadata({ full_name: "  Rina   Putri \n" }) === "Rina Putri");
check("long names are cut to 60 characters", nameFromGoogleMetadata({ full_name: "a".repeat(100) })?.length === 60);
check("a blank name falls through to the next key", nameFromGoogleMetadata({ full_name: "   ", name: "Rina" }) === "Rina");
check("no name is null", nameFromGoogleMetadata({}) === null && nameFromGoogleMetadata(null) === null && nameFromGoogleMetadata("x") === null);
check("a non-text name is ignored", nameFromGoogleMetadata({ full_name: 42 }) === null);

// --- the unsafe automatic link (plan 2.3, option b)
{
  const NOW2 = Date.parse("2026-12-21T10:00:00Z");
  const at = (ms: number) => new Date(NOW2 - ms).toISOString();
  const unverifiedEmail = { provider: "email", created_at: at(30 * 86_400_000), identity_data: { email_verified: false } };
  const verifiedEmail = { provider: "email", created_at: at(30 * 86_400_000), identity_data: { email_verified: true } };
  const freshGoogle = { provider: "google", created_at: at(5_000), identity_data: {} };
  const oldGoogle = { provider: "google", created_at: at(3 * 86_400_000), identity_data: {} };
  check("risky: google just linked to an unverified password account", isRiskyAutoLink([unverifiedEmail, freshGoogle], NOW2));
  check("risky: the order of the list does not matter", isRiskyAutoLink([freshGoogle, unverifiedEmail], NOW2));
  check("risky: email_verified missing counts as unverified", isRiskyAutoLink([{ provider: "email", created_at: at(86_400_000) }, freshGoogle], NOW2));
  check("safe: a returning Google user (old link)", !isRiskyAutoLink([unverifiedEmail, oldGoogle], NOW2));
  check("safe: a new Google user (no email identity)", !isRiskyAutoLink([freshGoogle], NOW2));
  check("safe: a password account without Google", !isRiskyAutoLink([unverifiedEmail], NOW2));
  check("safe: the email was verified", !isRiskyAutoLink([verifiedEmail, freshGoogle], NOW2));
  check("safe: link just under the window edge is still fresh (risky)", isRiskyAutoLink([unverifiedEmail, { provider: "google", created_at: at(FRESH_LINK_WINDOW_MS) }], NOW2));
  check("safe: link just past the window is old", !isRiskyAutoLink([unverifiedEmail, { provider: "google", created_at: at(FRESH_LINK_WINDOW_MS + 1) }], NOW2));
  check("safe: no identities, null, or an unreadable time", !isRiskyAutoLink([], NOW2) && !isRiskyAutoLink(null, NOW2) && !isRiskyAutoLink([unverifiedEmail, { provider: "google", created_at: "x" }], NOW2));
}

// --- the open-redirect guard
check("a normal path is kept", safeNextPath("/settings") === "/settings");
check("a path with a query is kept", safeNextPath("/files?course=1") === "/files?course=1");
check("missing is the root", safeNextPath(null) === "/" && safeNextPath(undefined) === "/" && safeNextPath("") === "/");
check("another site is refused", safeNextPath("https://evil.example") === "/");
check("//host is refused", safeNextPath("//evil.example") === "/");
check("/\\host is refused", safeNextPath("/\\evil.example") === "/");
check("a control character is refused", safeNextPath("/a\nb") === "/");
check("a relative path without a slash is refused", safeNextPath("settings") === "/");

const failed = results.filter((ok) => !ok).length;
console.log(failed === 0 ? `\nALL ${results.length} CHECKS PASSED` : `\n${failed} OF ${results.length} CHECKS FAILED`);
process.exit(failed === 0 ? 0 : 1);
