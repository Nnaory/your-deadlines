import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { AttendanceStatus, MeetingInput } from "@/lib/validation/meeting";
import { toMutationResult, type MutationResult } from "./errors";

export type Meeting = {
  id: string;
  course_id: string;
  number: number;
  date: string | null;
  /** null = not recorded yet */
  attendance: AttendanceStatus | null;
};

/** Meetings of every course in one semester, by course then number. RLS scopes to the signed-in user. */
export async function listMeetings(semesterId: string): Promise<Meeting[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select("id, course_id, number, date, attendance(status), courses!inner(semester_id)")
    .eq("courses.semester_id", semesterId)
    .order("number", { ascending: true });
  if (error) throw error;

  return data.map((row) => {
    // attendance has one row per meeting; PostgREST may return an object or a one-item list.
    const record = Array.isArray(row.attendance) ? row.attendance[0] : row.attendance;
    return {
      id: row.id,
      course_id: row.course_id,
      number: row.number,
      date: row.date,
      attendance: (record?.status as AttendanceStatus | undefined) ?? null,
    };
  });
}

/** Adds `count` meetings numbered after the course's highest number. All or nothing. */
export async function addMeetings(courseId: string, count: number): Promise<MutationResult> {
  const supabase = await createClient();
  const { data: last, error: lastError } = await supabase
    .from("meetings")
    .select("number")
    .eq("course_id", courseId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw lastError;

  const start = (last?.number ?? 0) + 1;
  const rows = Array.from({ length: count }, (_, i) => ({ course_id: courseId, number: start + i }));
  const { error } = await supabase.from("meetings").insert(rows);
  return toMutationResult(error);
}

export async function updateMeeting(id: string, input: MeetingInput): Promise<MutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("meetings").update(input).eq("id", id);
  return toMutationResult(error);
}

/** Deletes the meeting and, by cascade, its attendance. Linked files stay, without the meeting link. */
export async function deleteMeeting(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("meetings").delete().eq("id", id);
  if (error) throw error;
}

/** `null` clears the record, back to "not recorded". */
export async function setAttendance(meetingId: string, status: AttendanceStatus | null): Promise<void> {
  const supabase = await createClient();
  const { error } =
    status === null
      ? await supabase.from("attendance").delete().eq("meeting_id", meetingId)
      : await supabase.from("attendance").upsert({ meeting_id: meetingId, status }, { onConflict: "meeting_id" });
  if (error) throw error;
}
