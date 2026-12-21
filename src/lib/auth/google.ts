import "server-only";
import { redirect } from "next/navigation";
import { msg, type Msg } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { getRequestOrigin } from "./origin";
import { safeNextPath } from "./redirect";

export type GoogleFlow = "signin" | "reauth" | "link";

/**
 * Starts the Google flow and redirects the browser to Google. Returns an error message only when it could not start.
 * The scopes stay at `openid email profile` (plan A4): no extra permissions are asked.
 * `link` adds Google to the account that is signed in now (needs `enable_manual_linking`).
 * `reauth` asks Google to show the account chooser, for "sign in again" before a risky action.
 */
export async function startGoogleFlow(flow: GoogleFlow, nextPath: string | null | undefined): Promise<Msg> {
  const origin = await getRequestOrigin();
  if (!origin) return msg("auth.errGoogle");

  const next = safeNextPath(nextPath);
  // `flow=link` is "Connect Google" from Settings (the user is already signed in); `flow=google` is a sign-in.
  const redirectTo = `${origin}/auth/callback?flow=${flow === "link" ? "link" : "google"}&next=${encodeURIComponent(next)}`;
  const options = { redirectTo, ...(flow === "reauth" ? { queryParams: { prompt: "select_account" } } : {}) };

  const supabase = await createClient();
  const { data, error } =
    flow === "link"
      ? await supabase.auth.linkIdentity({ provider: "google", options })
      : await supabase.auth.signInWithOAuth({ provider: "google", options });

  if (error || !data?.url) return msg(flow === "link" ? "settings.errConnectGoogle" : "auth.errGoogle");
  // redirect() throws on purpose, so it must stay outside any try/catch.
  redirect(data.url);
}
