import type { Metadata } from "next";
import { Suspense } from "react";
import { Credit } from "@/components/brand/credit";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { ThemeSelector } from "@/components/theme/theme-selector";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { AiSwitch } from "@/components/chat/ai-switch";
import { getChatStatus } from "@/lib/data/chat";
import { getSignInInfo } from "@/lib/data/account";
import { DangerZone } from "./delete-account";
import { SignInMethods } from "./sign-in-methods";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Settings · Your Deadlines" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const [user, { t }, chat, signIn] = await Promise.all([requireUser(), getT(), getChatStatus(), getSignInInfo()]);

  return (
    <>
      <PageHeader title={t("nav.settings")} />
      <div className="flex max-w-xl flex-col gap-8">
        <section aria-labelledby="appearance-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="appearance-heading" className="mb-4 font-display text-xl font-semibold">
            {t("settings.appearance")}
          </h2>
          <ThemeSelector />
        </section>

        <section aria-labelledby="language-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="language-heading" className="mb-1 font-display text-xl font-semibold">
            {t("settings.language")}
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">{t("settings.languageHelp")}</p>
          <LanguageSwitch compact />
        </section>

        <section aria-labelledby="ai-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="ai-heading" className="mb-1 font-display text-xl font-semibold">
            {t("ai.title")}
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">{t("ai.body")}</p>
          <AiSwitch enabled={chat.enabled} />
        </section>

        <section aria-labelledby="account-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="account-heading" className="mb-1 font-display text-xl font-semibold">
            {t("settings.account")}
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            {t("settings.signedInAs")} <span className="font-mono text-ink">{user.email}</span>
          </p>
          <div className="w-fit">
            <SignOutButton />
          </div>
        </section>
        <SignInMethods hasPassword={signIn?.hasPassword ?? true} hasGoogle={signIn?.hasGoogle ?? false} />
        {user.email && <DangerZone email={user.email} hasPassword={signIn?.hasPassword ?? true} />}
        <section aria-labelledby="about-heading">
          <h2 id="about-heading" className="sr-only">
            {t("about.title")}
          </h2>
          <Credit />
        </section>
      </div>
    </>
  );
}