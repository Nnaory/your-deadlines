import type { Metadata } from "next";
import { Suspense } from "react";
import { getT } from "@/lib/i18n/server";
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
  const { t } = await getT();
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const deadlines = await listDeadlines(semester.id);

  return (
    <>
      <PageHeader eyebrow={t("semester.name", { number: semester.number })} title={t("nav.deadlines")} />
      <DeadlineList semesterId={semester.id} semesterNumber={semester.number} deadlines={deadlines} />
    </>
  );
}
