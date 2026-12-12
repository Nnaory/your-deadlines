import "server-only";
import type { SnapshotInput } from "@/lib/ai/snapshot";
import type { ChatNow } from "@/lib/ai/request";
import { createClient } from "@/lib/supabase/server";
import { listCourses } from "./courses";
import { listDeadlines } from "./deadlines";
import { listFiles } from "./files";
import { listMeetings } from "./meetings";
import { getProfile } from "./profile";
import { listSchedules } from "./schedules";
import { getActiveSemester } from "./semesters";

export type ChatStatus = { enabled: boolean; left: number };

/** Whether the user turned the chat on, and how many questions are left today. */
export async function getChatStatus(): Promise<ChatStatus> {
  const supabase = await createClient();
  const [{ data: settings, error: e1 }, { data: left, error: e2 }] = await Promise.all([
    supabase.from("user_settings").select("ai_enabled").maybeSingle(),
    supabase.rpc("chat_questions_left"),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  return { enabled: settings?.ai_enabled ?? false, left: left ?? 0 };
}

export async function setAiEnabled(userId: string, enabled: boolean): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("user_settings").upsert({ user_id: userId, ai_enabled: enabled }, { onConflict: "user_id" });
  if (error) throw error;
}

/** 'ok', 'limit', or 'busy'. See the migration ai_chat. */
export async function beginChatQuestion(): Promise<"ok" | "limit" | "busy"> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("begin_chat_question");
  if (error) throw error;
  return data === "limit" || data === "busy" ? data : "ok";
}

/** Ends the question; `ok` counts it. Returns the questions left today. */
export async function finishChatQuestion(ok: boolean): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finish_chat_question", { p_ok: ok });
  if (error) throw error;
  return data ?? 0;
}

/** The local day ("YYYY-MM-DD") of a timestamp in the user's time zone. */
function dayIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

/** Everything the snapshot needs, read with the user's own session (row-level security applies). */
export async function loadSnapshotInput(user: { email: string | null }, now: ChatNow): Promise<SnapshotInput> {
  const supabase = await createClient();
  const [semester, profile, { data: semesters, error }] = await Promise.all([
    getActiveSemester(),
    getProfile(),
    supabase.from("semesters").select("number").order("number"),
  ]);
  if (error) throw error;
  const base = { now, name: profile.display_name, email: user.email, semesters: semesters ?? [], activeSemester: semester?.number ?? null };
  if (!semester) return { ...base, courses: [], meetings: [], events: [], deadlines: [], files: [] };

  const [courses, meetings, events, deadlines, files] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listSchedules(semester.id),
    listDeadlines(semester.id),
    listFiles(semester.id),
  ]);
  return {
    ...base,
    courses,
    meetings,
    events,
    deadlines: deadlines.map((d) => ({
      title: d.title,
      due_date: d.due_date,
      due_time: d.due_time,
      priority: d.priority,
      is_done: d.is_done,
      notes: d.notes,
      completed_day: d.completed_at ? dayIn(d.completed_at, now.timeZone) : null,
    })),
    // Titles and categories only. The addresses are never sent.
    files: files.map((f) => ({ course_id: f.course_id, meeting_id: f.meeting_id, category: f.category, title: f.title })),
  };
}
