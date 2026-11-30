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
  const { t } = await getT();
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, files] = await Promise.all([listCourses(semester.id), listFiles(semester.id)]);

  return (
    <>
      <PageHeader
        eyebrow={t("semester.name", { number: semester.number })}
        title="Files"
        description="One folder per course. Open a folder to see and add its links."
      />
      {courses.length === 0 ? (
        <EmptyState
          title="Add a course first."
          description={`Links are organized in one folder per course. Semester ${semester.number} has none yet.`}
          action={
            <Link href="/courses" className={buttonClasses("primary")}>
              Go to Courses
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
                    <span className="font-mono text-ink">{own.length}</span> {own.length === 1 ? "link" : "links"}
                    {own.length > 0 && (
                      <span className="block">
                        {FILE_CATEGORIES.map((category) => {
                          const n = own.filter((file) => file.category === category).length;
                          return n > 0 ? `${n} ${FILE_CATEGORY_LABELS[category].toLowerCase()}` : null;
                        })
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="sr-only">Open folder</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
