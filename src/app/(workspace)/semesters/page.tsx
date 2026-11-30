import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { getActiveSemester, listSemesterSummaries } from "@/lib/data/semesters";
import { getT } from "@/lib/i18n/server";
import { SemesterList } from "./semester-list";

export const metadata: Metadata = { title: "Semesters · Your Deadlines" };

export default function SemestersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SemestersContent />
    </Suspense>
  );
}

async function SemestersContent() {
  const [active, semesters, { t }] = await Promise.all([getActiveSemester(), listSemesterSummaries(), getT()]);
  // Rendered in parallel with the layout gate; nothing to show without a semester.
  if (!active) return null;

  return (
    <>
      <PageHeader
        title={t("nav.semesters")}
        description={t("sem.description")}
        actions={
          <Link href="/semesters/new" className={buttonClasses("primary")}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t("sem.new")}
          </Link>
        }
      />
      <SemesterList semesters={semesters} activeId={active.id} />
    </>
  );
}