import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getActiveSemester } from "@/lib/data/semesters";
import { listSchedules } from "@/lib/data/schedules";
import { ScheduleView } from "./schedule-view";

export const metadata: Metadata = { title: "Schedule · Your Deadlines" };

export default async function SchedulePage() {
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
