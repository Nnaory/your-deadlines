import { requireUser } from "@/lib/auth";
import { listDeadlines } from "@/lib/data/deadlines";
import { getProfile } from "@/lib/data/profile";
import { getActiveSemester } from "@/lib/data/semesters";
import { pickGreeting } from "@/lib/greeting";
import { GreetingCard } from "./greeting-card";

/**
 * The greeting card shown at the bottom of every workspace page.
 * Reads the profile name and the open deadlines of the active semester (for the panic state).
 * The layout is refreshed whenever a deadline changes, so the card follows the data.
 */
export async function GreetingFooter() {
  await requireUser();
  const [profile, semester] = await Promise.all([getProfile(), getActiveSemester()]);
  const deadlines = semester ? await listDeadlines(semester.id) : [];
  const open = deadlines
    .filter((d) => !d.is_done)
    .map(({ id, title, due_date, due_time, is_done }) => ({ id, title, due_date, due_time, is_done }));
  const { phraseIndex } = pickGreeting();

  const doneCount = deadlines.length - open.length;
  return <GreetingCard name={profile.display_name} phraseIndex={phraseIndex} deadlines={open} doneCount={doneCount} />;
}