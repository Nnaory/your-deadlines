import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { listSemesters } from "@/lib/data/semesters";
import { getT } from "@/lib/i18n/server";
import { LIMITS } from "@/lib/validation/academic";
import { CreateSemesterForm } from "./create-semester-form";

export const metadata: Metadata = { title: "New semester · Your Deadlines" };

/**
 * Create a semester with its courses. Lives outside the workspace shell
 * because it is also the first screen for users with no semester.
 */
export default function NewSemesterPage() {
  return (
    <main className="mx-auto w-full max-w-narrow px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<PageSkeleton />}>
        <NewSemester />
      </Suspense>
    </main>
  );
}

async function NewSemester() {
  const [user, { t }] = await Promise.all([requireUser(), getT()]);
  const semesters = await listSemesters();
  const isFirst = semesters.length === 0;
  const highest = semesters.at(-1)?.number ?? 0;
  const suggestedNumber = Math.min(highest + 1, LIMITS.semesterNumber.max);

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Logo size={40} />
        <p className="font-display text-h3">{isFirst ? t("common.appName") : t("sem.new")}</p>
      </div>
      <h1 className="mb-1 font-display text-h1">
        {isFirst ? t("sem.firstTitle") : t("sem.setupTitle", { number: suggestedNumber })}
      </h1>
      <p className="mb-8 max-w-prose text-body text-ink-secondary">{t("sem.description")}</p>

      <CreateSemesterForm suggestedNumber={suggestedNumber} canCancel={!isFirst} />

      {isFirst && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-body text-ink-secondary">
          <p>
            {t("sem.signedInAs")} <span className="font-mono text-ink">{user.email}</span>
          </p>
          <div className="w-fit">
            <SignOutButton variant="ghost" />
          </div>
        </div>
      )}
    </>
  );
}
