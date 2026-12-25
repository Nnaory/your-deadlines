import type { Metadata } from "next";
import Link from "next/link";
import { FolderClosed } from "lucide-react";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { getActiveSemester } from "@/lib/data/semesters";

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
          icon={FolderClosed}
          title={t("fl.addCourseFirst")}
          description={t("fl.addCourseBody", { number: semester.number })}
          action={
            <Link href="/courses" className={buttonClasses("primary")}>
              {t("fl.goCourses")}
            </Link>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 max-[359px]:grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]">
          {courses.map((course) => {
            const own = files.filter((file) => file.course_id === course.id);
            return (
              <li key={course.id}>
                <Link
                  href={`/files/${course.id}`}
                  className="flex min-h-32 flex-col justify-between gap-3 rounded-md border border-line bg-surface p-4 transition-colors hover:border-accent"
                >
                  <FolderClosed aria-hidden="true" className="size-8 text-link" strokeWidth={1.5} />
                  <span className="flex flex-col gap-0.5">
                    <span className="line-clamp-2 font-display text-h3">{course.name}</span>
                    <span className="font-mono text-caption text-ink-secondary">{course.code}</span>
                    <span className="text-caption text-ink-secondary">{own.length === 0 ? t("fl.folderEmpty") : tp("fl.linkCount", own.length)}</span>
                  </span>
                  <span className="sr-only">{t("fl.openFolder")}</span>
                </Link>
              </li>
            );
          })}
        </ul>      )}
    </>
  );
}
