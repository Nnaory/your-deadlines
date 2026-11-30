import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { listDeadlines } from "@/lib/data/deadlines";
import { listSchedules } from "@/lib/data/schedules";
import { getActiveSemester } from "@/lib/data/semesters";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Dashboard · Your Deadlines" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [events, deadlines] = await Promise.all([listSchedules(semester.id), listDeadlines(semester.id)]);

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Dashboard" />
      <Dashboard events={events} deadlines={deadlines} />
    </>
  );
}
