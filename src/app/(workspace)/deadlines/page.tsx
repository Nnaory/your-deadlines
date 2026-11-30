import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { listDeadlines } from "@/lib/data/deadlines";
import { getActiveSemester } from "@/lib/data/semesters";
import { DeadlineList } from "./deadline-list";

export const metadata: Metadata = { title: "Deadlines · Your Deadlines" };

export default function DeadlinesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DeadlinesContent />
    </Suspense>
  );
}

async function DeadlinesContent() {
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
