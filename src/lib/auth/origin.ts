import "server-only";
import { headers } from "next/headers";

/**
 * The address the browser used (for example http://localhost:3000), for the OAuth return address.
 * Supabase only accepts return addresses listed in `additional_redirect_urls` (supabase/config.jsonc).
 */
export async function getRequestOrigin(): Promise<string | null> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}
