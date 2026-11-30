import type { Metadata } from "next";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { ThemeSelector } from "@/components/theme/theme-selector";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings · Your Deadlines" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-xl flex-col gap-8">
        <section aria-labelledby="appearance-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="appearance-heading" className="mb-4 font-display text-xl font-semibold">
            Appearance
          </h2>
          <ThemeSelector />
        </section>

        <section aria-labelledby="account-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="account-heading" className="mb-1 font-display text-xl font-semibold">
            Account
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            Signed in as <span className="font-mono text-ink">{user.email}</span>
          </p>
          <div className="w-fit">
            <SignOutButton />
          </div>
        </section>
      </div>
    </>
  );
}
