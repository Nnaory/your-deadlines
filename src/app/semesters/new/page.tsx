import { Suspense } from "react";
import type { Metadata } from "next";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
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
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <Suspense fallback={<FormSkeleton />}>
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
      <p className="mb-2 text-xs font-semibold tracking-wider text-accent uppercase">
        {isFirst ? t("common.appName") : t("sem.new")}
      </p>
      <h1 className="mb-3 font-display text-4xl font-semibold tracking-tight">
        {isFirst ? t("sem.firstTitle") : t("sem.setupTitle", { number: suggestedNumber })}
      </h1>
      <p className="mb-10 max-w-prose text-ink-secondary">{t("sem.description")}</p>

      <CreateSemesterForm suggestedNumber={suggestedNumber} canCancel={!isFirst} />

      {isFirst && (
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm text-ink-secondary">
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

function FormSkeleton() {
  return (
    <div role="status">
      <Skeleton className="mb-3 h-3 w-28" />
      <Skeleton className="mb-10 h-10 w-80" />
      <Skeleton className="mb-8 h-11 w-40" />
      <Skeleton className="h-28" />
    </div>
  );
}