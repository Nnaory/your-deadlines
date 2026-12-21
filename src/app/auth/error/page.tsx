import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";
import { Suspense } from "react";

export default function AuthErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  return (
    <Suspense fallback={null}>
      <AuthErrorContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthErrorContent({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const [{ t }, { reason }] = await Promise.all([getT(), searchParams]);
  // `?reason=google` is added by /auth/callback when a Google sign-in did not finish (cancelled, refused, or already linked elsewhere).
  const google = reason === "google";
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8">
        <h1 className="mb-3 font-display text-3xl font-semibold tracking-tight">
          {t(google ? "auth.googleFailedTitle" : "auth.linkFailedTitle")}
        </h1>
        <p className="mb-6 text-sm text-ink-secondary">{t(google ? "auth.googleFailedBody" : "auth.linkFailedBody")}</p>
        <Link href="/login" className={buttonClasses("secondary")}>
          {t("auth.backToLogin")}
        </Link>
      </div>
    </main>
  );
}
