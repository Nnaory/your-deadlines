import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { getActiveSemester } from "@/lib/data/semesters";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS } from "@/lib/validation/file";

export const metadata: Metadata = { title: "Files · Your Deadlines" };

export default function FilesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FilesContent />
    </Suspense>
  );
}

/** One folder per course. Links of different courses are never shown mixed. */
async function FilesContent() {
  // Without a semester the layout gate shows the empty state; render nothing here.
  const { t, tp } = await getT();
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, files] = await Promise.all([listCourses(semester.id), listFiles(semester.id)]);

  return (
    <>
      <PageHeader
        eyebrow={t("semester.name", { number: semester.number })}
        title={t("nav.files")}
        description={t("fl.pageDesc")}
      />
      {courses.length === 0 ? (
        <EmptyState
          title={t("fl.addCourseFirst")}
          description={t("fl.addCourseBody", { number: semester.number })}
          action={
            <Link href="/courses" className={buttonClasses("primary")}>
              {t("fl.goCourses")}
            </Link>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-x-4 gap-y-6 pt-3 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const own = files.filter((file) => file.course_id === course.id);
            return (
              <li key={course.id} className="relative">
                {/* folder tab */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 left-5 h-4 w-20 rounded-t-lg border border-b-0 border-line bg-surface-muted"
                />
                <Link
                  href={`/files/${course.id}`}
                  className="relative flex min-h-36 flex-col justify-between rounded-xl rounded-tl-none border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-surface-muted"
                >
                  <span>
                    <span className="block font-mono text-sm text-accent">{course.code}</span>
                    <span className="block font-display text-xl leading-snug font-semibold">{course.name}</span>
                  </span>
                  <span className="mt-4 block text-sm text-ink-secondary">
                    {tp("fl.linkCount", own.length)}
                    {own.length > 0 && (
                      <span className="block">
                        {FILE_CATEGORIES.map((category) => {
                          const n = own.filter((file) => file.category === category).length;
                          return n > 0 ? `${n} ${t(FILE_CATEGORY_LABELS[category]).toLowerCase()}` : null;
                        })
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="sr-only">{t("fl.openFolder")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
