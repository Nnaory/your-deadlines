import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { listCourses } from "@/lib/data/courses";
import { listDeadlines } from "@/lib/data/deadlines";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { listSchedules } from "@/lib/data/schedules";
import { getActiveSemester } from "@/lib/data/semesters";
import { getT } from "@/lib/i18n/server";
import { StatisticsView } from "./statistics-view";

export const metadata: Metadata = { title: "Statistics · Your Deadlines" };

/** Semester statistics: read only, follows the active semester. docs/V1_2_PLAN.md section 5. */
export default function StatisticsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StatisticsContent />
    </Suspense>
  );
}

async function StatisticsContent() {
  const { t } = await getT();
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, meetings, files, deadlines, events] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
    listDeadlines(semester.id),
    listSchedules(semester.id),
  ]);

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.statistics")} description={t("st.intro")} />
      <StatisticsView
        courses={courses}
        meetings={meetings}
        files={files.map(({ course_id, meeting_id, category }) => ({ course_id, meeting_id, category }))}
        deadlines={deadlines.map(({ id, due_date, due_time, priority, is_done, completed_at }) => ({ id, due_date, due_time, priority, is_done, completed_at }))}
        events={events}
      />
    </>
  );
}
