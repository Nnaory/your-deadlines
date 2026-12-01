import type { Metadata } from "next";
import { Suspense } from "react";
import { PomodoroTimer } from "@/components/pomodoro/pomodoro-timer";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { listNotes } from "@/lib/data/notes";
import { getT } from "@/lib/i18n/server";
import { getProfile } from "@/lib/data/profile";
import { AvatarEditor } from "./avatar-editor";
import { NotesList } from "./notes-list";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile · Your Deadlines" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const [user, profile, notes, { t }] = await Promise.all([requireUser(), getProfile(), listNotes(), getT()]);
  const label = profile.display_name ?? user.email ?? "You";

  return (
    <>
      <PageHeader title={t("nav.profile")} description={t("pf.description")} />
      <div className="flex max-w-2xl flex-col gap-8">
        <section aria-labelledby="photo-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="photo-heading" className="mb-4 font-display text-xl font-semibold">
            {t("pf.photo")}
          </h2>
          <AvatarEditor url={profile.avatar_url} label={label} />
        </section>

        <section aria-labelledby="about-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="about-heading" className="mb-1 font-display text-xl font-semibold">
            {t("pf.about")}
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            {t("pf.email")} <span className="font-mono text-ink">{user.email}</span>
          </p>
          <ProfileForm initial={{ display_name: profile.display_name ?? "", bio: profile.bio ?? "" }} />
        </section>

        <section aria-labelledby="other-heading" className="flex flex-col gap-3">
          <div>
            <h2 id="other-heading" className="font-display text-xl font-semibold">
              {t("pom.otherFeatures")}
            </h2>
            <p className="text-sm text-ink-secondary">{t("pom.otherFeaturesBody")}</p>
          </div>
          <PomodoroTimer headingLevel="h3" />
        </section>
        <section id="notes" aria-labelledby="notes-heading" className="scroll-mt-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="notes-heading" className="mb-1 font-display text-xl font-semibold">
            {t("pf.timeNotes")}
          </h2>
          <NotesList notes={notes} />
        </section>
      </div>
    </>
  );
}
