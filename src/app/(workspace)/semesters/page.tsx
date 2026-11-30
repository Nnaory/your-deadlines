import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getActiveSemester, listSemesterSummaries } from "@/lib/data/semesters";
import { SemesterList } from "./semester-list";

export const metadata: Metadata = { title: "Semesters · Your Deadlines" };

export default async function SemestersPage() {
  const [active, semesters] = await Promise.all([getActiveSemester(), listSemesterSummaries()]);
  // Rendered in parallel with the layout gate; nothing to show without a semester.
  if (!active) return null;

  return (
    <>
      <PageHeader
        title="Semesters"
        description="Each semester keeps its own courses, schedule, deadlines, files, and attendance."
        actions={
          <Link href="/semesters/new" className={buttonClasses("primary")}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            New semester
          </Link>
        }
      />
      <SemesterList semesters={semesters} activeId={active.id} />
    </>
  );
}
