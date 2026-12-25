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
      {/* Rows of label, explanation, and control (pattern R2). docs/DESIGN_NEW.md section 6.15 */}
      <div className="flex max-w-narrow flex-col gap-8">
        <section aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className="mb-2 font-display text-h3">
            {t("settings.appearance")}
          </h2>
          <div className="divide-y divide-line rounded-md border border-line bg-surface">
            <SettingRow label={t("theme.legend")}>
              <ThemeSelector compact />
            </SettingRow>
            <SettingRow label={t("settings.language")} help={t("settings.languageHelp")}>
              <LanguageSwitch compact />
            </SettingRow>
          </div>
        </section>

        <section aria-labelledby="ai-heading">
          <h2 id="ai-heading" className="mb-2 font-display text-h3">
            {t("ai.title")}
          </h2>
          <div className="rounded-md border border-line bg-surface px-4 py-4 sm:px-5">
            <p className="mb-3 text-body text-ink-secondary">{t("ai.body")}</p>
            <AiSwitch enabled={chat.enabled} />
          </div>
        </section>

        <section aria-labelledby="account-heading">
          <h2 id="account-heading" className="mb-2 font-display text-h3">
            {t("settings.account")}
          </h2>
          <div className="divide-y divide-line rounded-md border border-line bg-surface">
            <SettingRow label={t("settings.signedInAs")} help={<span className="font-mono text-ink">{user.email}</span>}>
              <SignOutButton />
            </SettingRow>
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

/**
 * One settings row: the label (medium) and an explanation on the left, the control on the right.
 * On phones the control moves under the text. The control carries its own accessible name (a legend or a label),
 * so the visible label here is hidden from screen readers to avoid reading it twice.
 */
function SettingRow({ label, help, children }: { label: string; help?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
      <div className="min-w-0">
        <p aria-hidden="true" className="text-body font-medium">
          {label}
        </p>
        {help && <p className="text-small break-all text-ink-secondary">{help}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}