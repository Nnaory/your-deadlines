import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";
import { Suspense } from "react";

export default function AuthErrorPage() {
  return (
    <Suspense fallback={null}>
      <AuthErrorContent />
    </Suspense>
  );
}

async function AuthErrorContent() {
  const { t } = await getT();
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8">
        <h1 className="mb-3 font-display text-3xl font-semibold tracking-tight">{t("auth.linkFailedTitle")}</h1>
        <p className="mb-6 text-sm text-ink-secondary">{t("auth.linkFailedBody")}</p>
        <Link href="/login" className={buttonClasses("secondary")}>
          {t("auth.backToLogin")}
        </Link>
      </div>
    </main>
  );
}