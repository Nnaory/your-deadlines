import type { Metadata } from "next";
import { Suspense } from "react";
import { PomodoroTimer } from "@/components/pomodoro/pomodoro-timer";
import { WallCard } from "@/components/wall/wall-card";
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
      {/* One column; from xl the time-notes wall sits in the empty space on the right. */}
      <div className="grid gap-8 xl:grid-cols-[minmax(0,42rem)_minmax(0,24rem)]">
        <section aria-labelledby="photo-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6 xl:col-start-1">
          <h2 id="photo-heading" className="mb-4 font-display text-xl font-semibold">
            {t("pf.photo")}
          </h2>
          <AvatarEditor url={profile.avatar_url} label={label} />
        </section>

        <section aria-labelledby="about-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6 xl:col-start-1">
          <h2 id="about-heading" className="mb-1 font-display text-xl font-semibold">
            {t("pf.about")}
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            {t("pf.email")} <span className="font-mono text-ink">{user.email}</span>
          </p>
          <ProfileForm initial={{ display_name: profile.display_name ?? "", bio: profile.bio ?? "" }} />
        </section>

        <section aria-labelledby="other-heading" className="flex flex-col gap-3 xl:col-start-1">
          <div>
            <h2 id="other-heading" className="font-display text-xl font-semibold">
              {t("pom.otherFeatures")}
            </h2>
            <p className="text-sm text-ink-secondary">{t("pom.otherFeaturesBody")}</p>
          </div>
          <PomodoroTimer headingLevel="h3" />
        </section>
        <div className="xl:sticky xl:top-6 xl:col-start-2 xl:row-span-4 xl:row-start-1 xl:self-start">
          <WallCard notes={notes} />
        </div>

        <section id="notes" aria-labelledby="notes-heading" className="scroll-mt-6 rounded-xl border border-line bg-surface p-5 sm:p-6 xl:col-start-1">
          <h2 id="notes-heading" className="mb-1 font-display text-xl font-semibold">
            {t("pf.timeNotes")}
          </h2>
          <NotesList notes={notes} />
        </section>
      </div>
    </>
  );
}
