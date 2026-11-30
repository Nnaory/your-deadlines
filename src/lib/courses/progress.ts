import type { FileCategory } from "@/lib/validation/file";

type MeetingLike = { id: string; attendance: "present" | "absent" | null };
type FileLike = { meeting_id: string | null; category: FileCategory };

export type CourseProgress = {
  meetings: number;
  present: number;
  absent: number;
  notRecorded: number;
  /** Share of recorded meetings that were attended, 0 to 100. null when nothing is recorded. */
  attendedPercent: number | null;
  /** Meetings that have at least one Material link. */
  withMaterial: number;
  /** Of those, how many also have a Summary link. */
  summarized: number;
};

/**
 * Attendance and summary progress for one course.
 * Summary progress counts only meetings that have material, so "Summary 4/5"
 * reads as "4 of the 5 meetings with material are summarized".
 */
export function courseProgress(meetings: MeetingLike[], files: FileLike[]): CourseProgress {
  const present = meetings.filter((m) => m.attendance === "present").length;
  const absent = meetings.filter((m) => m.attendance === "absent").length;
  const recorded = present + absent;

  const categoriesByMeeting = new Map<string, Set<FileCategory>>();
  for (const file of files) {
    if (!file.meeting_id) continue;
    const set = categoriesByMeeting.get(file.meeting_id) ?? new Set<FileCategory>();
    set.add(file.category);
    categoriesByMeeting.set(file.meeting_id, set);
  }

  let withMaterial = 0;
  let summarized = 0;
  for (const meeting of meetings) {
    const categories = categoriesByMeeting.get(meeting.id);
    if (!categories?.has("material")) continue;
    withMaterial += 1;
    if (categories.has("summary")) summarized += 1;
  }

  return {
    meetings: meetings.length,
    present,
    absent,
    notRecorded: meetings.length - recorded,
    attendedPercent: recorded > 0 ? Math.round((present / recorded) * 100) : null,
    withMaterial,
    summarized,
  };
}
