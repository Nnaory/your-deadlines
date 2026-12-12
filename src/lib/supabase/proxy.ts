import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LAST_SEEN_COOKIE, LAST_SEEN_COOKIE_MAX_AGE_S, checkSessionActivity } from "@/lib/auth/session-activity";

/** Routes reachable without a session. `/api` checks the session itself and answers 401 instead of a redirect. */
const PUBLIC_PATHS = ["/login", "/signup", "/auth", "/api"];
/** Routes that a signed-in user has no reason to see. */
const GUEST_ONLY_PATHS = ["/login", "/signup"];

function matches(pathname: string, paths: string[]) {
  return paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refreshes the Supabase auth session on every matched request, syncs the
 * refreshed cookies to the request and response, and applies coarse route
 * protection. Pages and server actions still verify the user themselves
 * (see src/lib/auth.ts); this is only the first gate.
 *
 * It also ends sessions of users who stayed away longer than the idle limit
 * (src/lib/auth/session-activity.ts). The proxy is the one place that reads the clock for this.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  const lastSeen = request.cookies.get(LAST_SEEN_COOKIE)?.value;

  if (!isSignedIn) {
    // No session: the time of an earlier session must not carry over to the next sign-in.
    const next = !matches(pathname, PUBLIC_PATHS)
      ? redirectKeepingCookies(request, response, "/login")
      : response;
    if (lastSeen !== undefined) next.cookies.delete(LAST_SEEN_COOKIE);
    return next;
  }

  const activity = checkSessionActivity(lastSeen, Date.now());

  if (activity === "expired") {
    // Away for too long. Only this browser's session ends (local scope), other devices keep theirs.
    await supabase.auth.signOut({ scope: "local" });
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?expired=1";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    redirect.cookies.delete(LAST_SEEN_COOKIE);
    return redirect;
  }

  if (matches(pathname, GUEST_ONLY_PATHS)) {
    return redirectKeepingCookies(request, response, "/");
  }

  if (activity === "touch") {
    response.cookies.set(LAST_SEEN_COOKIE, String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: LAST_SEEN_COOKIE_MAX_AGE_S,
    });
  }

  return response;
}

function redirectKeepingCookies(
  request: NextRequest,
  from: NextResponse,
  pathname: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
