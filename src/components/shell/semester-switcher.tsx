import { getActiveSemester, listSemesterSummaries } from "@/lib/data/semesters";
import { SemesterSelect } from "./semester-select";

/** Server part: loads semesters with their course count and SKS for the signed-in user (RLS-scoped). */
export async function SemesterSwitcher({ compact = false }: { compact?: boolean }) {
  const [active, semesters] = await Promise.all([getActiveSemester(), listSemesterSummaries()]);
  if (!active) return null;

  return <SemesterSelect semesters={semesters} activeId={active.id} compact={compact} />;
}