import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { isRiskyAutoLink, nameFromGoogleMetadata } from "@/lib/auth/sign-in-methods";
import { normalizeLanguage } from "@/lib/i18n";
import { setLanguageCookie } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Landing point after an email confirmation link or a Google flow (PKCE).
 * Exchanges the one-time code for a session, then redirects into the app.
 * `flow=google` is a Google sign-in: it first undoes an unsafe automatic link, then decides the first page and fills an empty profile name.
 * `flow=link` is "Connect Google" from Settings (the user is already signed in with a password).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const flow = searchParams.get("flow");
  const google = flow === "google" || flow === "link";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (flow === "google" && (await undoRiskyAutoLink(supabase))) {
        return NextResponse.redirect(`${origin}/login?linkblocked=1`);
      }
      const target = google ? await afterGoogleSignIn(supabase, next) : next;
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  // Also reached when the user pressed "Cancel" on the Google screen (there is no code then).
  return NextResponse.redirect(`${origin}/auth/error${google ? "?reason=google" : ""}`);
}

/**
 * Email confirmation is off, so anyone can register an email address that is not theirs. If the real owner of that
 * address signs in with Google, Supabase links Google to the stranger's account by itself, and the stranger's password
 * still works (docs/V1_3_PLAN.md section 2.3, option b). Here the link is removed again and the session ends:
 * the owner must log in with the password of that account and press "Connect Google" in Settings (plan decision A1).
 * Returns true when the sign-in was refused.
 */
async function undoRiskyAutoLink(supabase: Supabase): Promise<boolean> {
  const { data } = await supabase.auth.getUserIdentities();
  const identities = data?.identities ?? [];
  if (!isRiskyAutoLink(identities, Date.now())) return false;

  const googleIdentity = identities.find((identity) => identity.provider === "google");
  if (googleIdentity) await supabase.auth.unlinkIdentity(googleIdentity);
  await supabase.auth.signOut({ scope: "local" });
  return true;
}

/**
 * What happens once after a Google sign-in. Returns the page to open.
 * Nothing here may stop the sign-in: a failed extra step is skipped, the user is still signed in.
 */
async function afterGoogleSignIn(supabase: Supabase, next: string): Promise<string> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return next;

    // Plan A4: the name from Google fills the profile once, only when the user has no profile yet. The photo is not imported.
    const { data: profile } = await supabase.from("profiles").select("user_id").maybeSingle();
    if (!profile) {
      const name = nameFromGoogleMetadata(user.user_metadata);
      if (name) await supabase.from("profiles").upsert({ user_id: user.id, display_name: name }, { onConflict: "user_id" });
    }

    // Same rules as signing in with a password: use the language saved for this user, then choose the first page.
    const { data: settings } = await supabase.from("user_settings").select("language").maybeSingle();
    if (settings?.language) await setLanguageCookie(normalizeLanguage(settings.language));

    if (next === "/") {
      const { count } = await supabase.from("semesters").select("id", { count: "exact", head: true });
      if (!count) return "/semesters/new";
    }
  } catch {
    // Keep the default page.
  }
  return next;
}
