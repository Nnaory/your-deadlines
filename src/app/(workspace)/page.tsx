import type { Metadata } from "next";
import { Suspense } from "react";
import { getT } from "@/lib/i18n/server";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getLatestNote } from "@/lib/data/notes";
import { listCourses } from "@/lib/data/courses";
import { listDeadlines } from "@/lib/data/deadlines";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { listScheduleChecks } from "@/lib/data/schedule-checks";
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
  const { t } = await getT();
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, meetings, files, events, deadlines, note] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
    listSchedules(semester.id),
    listDeadlines(semester.id),
    getLatestNote(),
  ]);
  const checks = await listScheduleChecks(semester.id);

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.dashboard")} />
      <Dashboard
        note={note}
        events={events}
        deadlines={deadlines}
        courses={buildCourseCards(courses, meetings, files)}
        files={files}
        meetings={meetings}
        checks={checks}
        quote={
          <Suspense fallback={<QuoteSkeleton />}>
            <QuoteCard />
          </Suspense>
        }
      />
    </>
  );
}
