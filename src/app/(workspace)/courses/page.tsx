import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { listSchedules } from "@/lib/data/schedules";
import { buildCourseCards } from "@/lib/courses/cards";
import { getActiveSemester } from "@/lib/data/semesters";
import { CourseList } from "./course-list";

export const metadata: Metadata = { title: "Courses · Your Deadlines" };

export default function CoursesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CoursesContent />
    </Suspense>
  );
}

async function CoursesContent() {
  const { t } = await getT();
  // Pages render in parallel with the layout, so the layout's semester gate
  // does not stop this from running. Without a semester the gate shows the
  // empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, meetings, files, events] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
    listSchedules(semester.id),
  ]);

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.courses")} />
      <CourseList semesterId={semester.id} semesterNumber={semester.number} courses={buildCourseCards(courses, meetings, files)} events={events} />
    </>
  );
}
