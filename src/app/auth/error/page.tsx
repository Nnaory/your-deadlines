import Link from "next/link";
import { Suspense } from "react";
import { TriangleAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default function AuthErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  return (
    <Suspense fallback={null}>
      <AuthErrorContent searchParams={searchParams} />
    </Suspense>
  );
}

/** docs/DESIGN_NEW.md section 6.3: icon, title, explanation, one way back. */
async function AuthErrorContent({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const [{ t }, { reason }] = await Promise.all([getT(), searchParams]);
  // `?reason=google` is added by /auth/callback when a Google sign-in did not finish (cancelled, refused, or already linked elsewhere).
  const google = reason === "google";
  return (
    <main className="flex min-h-screen justify-center px-4 pt-8 pb-12 sm:items-center sm:py-16">
      <div className="w-full max-w-auth">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={40} />
          <p className="font-display text-h3">{t("common.appName")}</p>
        </div>
        <div className="sm:rounded-lg sm:border sm:border-line sm:bg-surface sm:p-6">
          <TriangleAlert aria-hidden="true" className="mb-3 size-10 text-warning" strokeWidth={1.5} />
          <h1 className="mb-2 font-display text-h1">{t(google ? "auth.googleFailedTitle" : "auth.linkFailedTitle")}</h1>
          <p className="mb-6 text-body text-ink-secondary">{t(google ? "auth.googleFailedBody" : "auth.linkFailedBody")}</p>
          <Link href="/login" className={buttonClasses("primary", "w-full")}>
            {t("auth.backToLogin")}
          </Link>
        </div>
      </div>
    </main>
  );
}