import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { getActiveSemester } from "@/lib/data/semesters";

export const metadata: Metadata = { title: "Dashboard · Your Deadlines" };

// Shell placeholder. The real dashboard content is built in Phase 2.
export default async function DashboardPage() {
  const semester = await getActiveSemester();
  if (!semester) return null;

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Dashboard" />
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="today-heading">
          <h2 id="today-heading" className="mb-3 text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Today’s Schedule
          </h2>
          <EmptyState
            as="h3"
            title="No schedule for today."
            description="Classes and study sessions for today will show up here."
            action={<Link href="/schedule" className={buttonClasses("secondary")}>Go to Schedule</Link>}
          />
        </section>
        <section aria-labelledby="deadlines-heading">
          <h2 id="deadlines-heading" className="mb-3 text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Upcoming Deadlines
          </h2>
          <EmptyState
            as="h3"
            title="Nothing due yet."
            description="Deadlines that are coming up soon will show up here."
            action={<Link href="/deadlines" className={buttonClasses("secondary")}>Go to Deadlines</Link>}
          />
        </section>
      </div>
    </>
  );
}
