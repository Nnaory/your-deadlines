import "server-only";

/** The subset of a PostgREST / Postgres error that we inspect. */
type DbError = { code?: string; message?: string; details?: string | null };

export type ConstraintKind =
  | "semester_number_taken"
  | "course_code_taken"
  | "meeting_number_taken"
  | "meeting_already_checked"
  | "invalid_value";

/** Known constraint violations the UI can explain. Anything else is unexpected. */
export function constraintKind(error: DbError): ConstraintKind | null {
  const text = `${error.message ?? ""} ${error.details ?? ""}`;

  if (error.code === "23505") {
    if (text.includes("semesters_user_number_key")) return "semester_number_taken";
    if (text.includes("courses_semester_code_key")) return "course_code_taken";
    if (text.includes("meetings_course_number_key")) return "meeting_number_taken";
    if (text.includes("schedule_checks_meeting_key")) return "meeting_already_checked";
  }
  if (error.code === "23514" || error.code === "22023" || error.code === "23503") return "invalid_value";
  return null;
}

export type MutationResult = { ok: true } | { ok: false; kind: ConstraintKind };

/** Returns a typed failure for known violations, throws for everything else. */
export function toMutationResult(error: DbError | null): MutationResult {
  if (!error) return { ok: true };
  const kind = constraintKind(error);
  if (kind) return { ok: false, kind };
  throw new Error(error.message ?? "Database error");
}
