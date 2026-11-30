import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { getActiveSemester } from "@/lib/data/semesters";
import { AttendanceView } from "./attendance-view";

export const metadata: Metadata = { title: "Attendance · Your Deadlines" };

export default function AttendancePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AttendanceContent />
    </Suspense>
  );
}

async function AttendanceContent() {
  const { t } = await getT();
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, meetings, files] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
  ]);

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.attendance")} />
      <AttendanceView semesterNumber={semester.number} courses={courses} meetings={meetings} files={files} />
    </>
  );
}
