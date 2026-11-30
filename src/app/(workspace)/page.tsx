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
import { buildCourseCards } from "@/lib/courses/cards";
import { Dashboard } from "./dashboard";
import { QuoteCard, QuoteSkeleton } from "./quote-card";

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
  const [courses, meetings, files, events, deadlines] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
    listSchedules(semester.id),
    listDeadlines(semester.id),
  ]);

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Dashboard" />
      <Dashboard
        events={events}
        deadlines={deadlines}
        courses={buildCourseCards(courses, meetings, files)}
        files={files}
        quote={
          <Suspense fallback={<QuoteSkeleton />}>
            <QuoteCard />
          </Suspense>
        }
      />
    </>
  );
}
