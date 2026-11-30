import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getActiveSemester } from "@/lib/data/semesters";

/** Temporary page body for sections that are built in Phase 2. */
export async function PlaceholderPage({ title, description }: { title: string; description: string }) {
  const semester = await getActiveSemester();
  if (!semester) return null;

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title={title} />
      <EmptyState title="Coming soon" description={description} />
    </>
  );
}
