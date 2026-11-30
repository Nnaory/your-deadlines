import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { getActiveSemester } from "@/lib/data/semesters";
import { listSchedules } from "@/lib/data/schedules";
import { ScheduleView } from "./schedule-view";

export const metadata: Metadata = { title: "Schedule · Your Deadlines" };

export default function SchedulePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ScheduleContent />
    </Suspense>
  );
}

async function ScheduleContent() {
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const events = await listSchedules(semester.id);

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Schedule" />
      <ScheduleView semesterId={semester.id} semesterNumber={semester.number} events={events} />
    </>
  );
}
