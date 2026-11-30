import { LanguageProvider } from "@/lib/i18n/client";
import { getLanguage } from "@/lib/i18n/server";

/**
 * Finds the language of this request and gives it to the whole app.
 * Reading it needs the request (cookies, session), so it sits inside a <Suspense>.
 */
export async function LanguageRoot({ children }: { children: React.ReactNode }) {
  const language = await getLanguage();
  return <LanguageProvider language={language}>{children}</LanguageProvider>;
}