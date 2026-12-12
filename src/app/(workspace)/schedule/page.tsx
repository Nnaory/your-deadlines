import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { getActiveSemester } from "@/lib/data/semesters";
import { listCourses } from "@/lib/data/courses";
import { listMeetings } from "@/lib/data/meetings";
import { listScheduleChecks } from "@/lib/data/schedule-checks";
import { listSchedules } from "@/lib/data/schedules";
import { ScheduleView } from "./schedule-view";

export const metadata: Metadata = { title: "Schedule · Your Deadlines" };

export default function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ScheduleContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ScheduleContent({ searchParams }: Pick<PageProps<"/schedule">, "searchParams">) {
  const { t } = await getT();
  const { course } = await searchParams;
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [events, courses, meetings, checks] = await Promise.all([
    listSchedules(semester.id),
    listCourses(semester.id),
    listMeetings(semester.id),
    listScheduleChecks(semester.id),
  ]);
  // A course id in the address filters the calendar. Unknown ids are ignored.
  const initialCourse = typeof course === "string" && courses.some((c) => c.id === course) ? course : "";

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.schedule")} />
      <ScheduleView
        semesterId={semester.id}
        semesterNumber={semester.number}
        events={events}
        courses={courses}
        meetings={meetings}
        checks={checks}
        initialCourse={initialCourse}
      />
    </>
  );
}
