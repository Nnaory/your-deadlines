import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { listDeadlines } from "@/lib/data/deadlines";
import { getActiveSemester } from "@/lib/data/semesters";
import { DeadlineList } from "./deadline-list";

export const metadata: Metadata = { title: "Deadlines · Your Deadlines" };

export default async function DeadlinesPage() {
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const deadlines = await listDeadlines(semester.id);

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Deadlines" />
      <DeadlineList semesterId={semester.id} semesterNumber={semester.number} deadlines={deadlines} />
    </>
  );
}
