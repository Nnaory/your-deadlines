import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: readonly EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

/**
 * Landing point for the link in the app's own confirmation email (supabase/templates/confirmation.html).
 * The link carries a one-time token hash. Unlike the code flow in /auth/callback it also works when the
 * email is opened on another device or browser than the one used to sign up.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      // A brand-new account has no semester yet: start with creating one (same rule as signing in).
      const { count } = await supabase.from("semesters").select("id", { count: "exact", head: true });
      return NextResponse.redirect(`${origin}${count ? "/" : "/semesters/new"}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`);
}