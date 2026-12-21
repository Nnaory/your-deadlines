import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { nameFromGoogleMetadata } from "@/lib/auth/sign-in-methods";
import { normalizeLanguage } from "@/lib/i18n";
import { setLanguageCookie } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Landing point after an email confirmation link or a Google sign-in (PKCE flow).
 * Exchanges the one-time code for a session, then redirects into the app.
 * `flow=google` marks the Google flow: it also decides the first page and fills an empty profile name.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const google = searchParams.get("flow") === "google";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const target = google ? await afterGoogleSignIn(supabase, next) : next;
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  // Also reached when the user pressed "Cancel" on the Google screen (there is no code then).
  return NextResponse.redirect(`${origin}/auth/error${google ? "?reason=google" : ""}`);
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
