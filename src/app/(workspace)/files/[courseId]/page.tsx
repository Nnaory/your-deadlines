import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { getActiveSemester } from "@/lib/data/semesters";
import { isUuid } from "@/lib/validation/academic";
import { FileList } from "../file-list";

export const metadata: Metadata = { title: "Files · Your Deadlines" };

export default function CourseFolderPage({ params }: PageProps<"/files/[courseId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CourseFolderContent params={params} />
    </Suspense>
  );
}

async function CourseFolderContent({ params }: Pick<PageProps<"/files/[courseId]">, "params">) {
  const { courseId } = await params;
  const { t, tp } = await getT();
  if (!isUuid(courseId)) notFound();

  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;

  const [courses, meetings, files] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
  ]);
  // A course of another semester is not listed, so it reads as not found.
  const course = courses.find((c) => c.id === courseId);
  if (!course) notFound();

  return (
    <>
      <PageHeader
        eyebrow={`${t("semester.name", { number: semester.number })} · ${course.code}`}
        title={course.name}
        actions={
          <Link href="/files" className={buttonClasses("secondary")}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t("fl.allFolders")}
          </Link>
        }
      />
      <FileList
        semesterNumber={semester.number}
        course={course}
        courses={courses}
        meetings={meetings}
        files={files.filter((file) => file.course_id === course.id)}
      />
    </>
  );
}
