import { msg, type Msg } from "@/lib/i18n";
import { isUuid } from "./academic";
import { FILE_CATEGORIES, FILE_LIMITS, parseWebUrl, type FileCategory } from "./file";
import { isAttendanceStatus, type AttendanceStatus } from "./meeting";

/** At most this many file links in one save of the presence box (same limit as the database function). */
export const PRESENCE_MAX_FILES = 5;

export type PresenceFileDraft = { category: string; title: string; url: string };
export type PresenceDraft = { meeting_id: string; status: string; files: PresenceFileDraft[] };
export type PresenceInput = {
  meeting_id: string;
  status: AttendanceStatus;
  files: { category: FileCategory; title: string; url: string }[];
};

/** Field names: `meeting_id`, `status`, and `file<i>.title` / `file<i>.url` / `file<i>.category` per link row. */
export type PresenceErrors = Record<string, Msg>;

/** A link row with no title and no address is ignored. */
export const isEmptyFileRow = (row: PresenceFileDraft) => !row.title.trim() && !row.url.trim();

export function validatePresence(draft: Partial<PresenceDraft>): { value?: PresenceInput; errors: PresenceErrors } {
  const errors: PresenceErrors = {};
  const meetingId = String(draft.meeting_id ?? "");
  const status = String(draft.status ?? "");
  if (!isUuid(meetingId)) errors.meeting_id = msg("v.presenceMeeting");
  if (!isAttendanceStatus(status)) errors.status = msg("v.presenceStatus");

  const rows = Array.isArray(draft.files) ? draft.files : [];
  const files: PresenceInput["files"] = [];
  rows.forEach((raw, i) => {
    const row = { category: String(raw?.category ?? ""), title: String(raw?.title ?? ""), url: String(raw?.url ?? "") };
    if (isEmptyFileRow(row)) return;
    const title = row.title.trim();
    if (!(FILE_CATEGORIES as readonly string[]).includes(row.category)) errors[`file${i}.category`] = msg("v.category");
    if (!title) errors[`file${i}.title`] = msg("v.fileTitle");
    else if (title.length > FILE_LIMITS.title) errors[`file${i}.title`] = msg("v.maxChars", { max: FILE_LIMITS.title });
    const url = row.url.trim();
    const parsed = url ? parseWebUrl(url) : null;
    if (!url) errors[`file${i}.url`] = msg("v.urlEmpty");
    else if (!parsed || parsed.length > FILE_LIMITS.url) errors[`file${i}.url`] = msg("v.urlInvalid");
    if (parsed && title) files.push({ category: row.category as FileCategory, title, url: parsed });
  });
  if (rows.filter((r) => !isEmptyFileRow({ category: "", title: String(r?.title ?? ""), url: String(r?.url ?? "") })).length > PRESENCE_MAX_FILES) {
    errors.files = msg("v.presenceTooMany", { max: PRESENCE_MAX_FILES });
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { meeting_id: meetingId, status: status as AttendanceStatus, files }, errors };
}
