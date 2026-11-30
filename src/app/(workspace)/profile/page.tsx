import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { listNotes } from "@/lib/data/notes";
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
  const [user, profile, notes] = await Promise.all([requireUser(), getProfile(), listNotes()]);
  const label = profile.display_name ?? user.email ?? "You";

  return (
    <>
      <PageHeader title="Profile" description="How you appear in the app. There is no username: your email identifies you." />
      <div className="flex max-w-2xl flex-col gap-8">
        <section aria-labelledby="photo-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="photo-heading" className="mb-4 font-display text-xl font-semibold">
            Photo
          </h2>
          <AvatarEditor url={profile.avatar_url} label={label} />
        </section>

        <section aria-labelledby="about-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="about-heading" className="mb-1 font-display text-xl font-semibold">
            About you
          </h2>
          <p className="mb-4 text-sm text-ink-secondary">
            Email: <span className="font-mono text-ink">{user.email}</span>
          </p>
          <ProfileForm initial={{ display_name: profile.display_name ?? "", bio: profile.bio ?? "" }} />
        </section>

        <section id="notes" aria-labelledby="notes-heading" className="scroll-mt-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
          <h2 id="notes-heading" className="mb-1 font-display text-xl font-semibold">
            Time notes
          </h2>
          <NotesList notes={notes} />
        </section>
      </div>
    </>
  );
}
