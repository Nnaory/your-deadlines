/** Limits mirror the CHECK constraints on public.files. */
export const FILE_LIMITS = { title: 200, url: 2048 } as const;

export const FILE_CATEGORIES = ["material", "task", "summary"] as const;
export type FileCategory = (typeof FILE_CATEGORIES)[number];

export const FILE_CATEGORY_LABELS: Record<FileCategory, string> = {
  material: "Material",
  task: "Task",
  summary: "Summary",
};

export type FileInput = {
  course_id: string;
  meeting_id: string | null;
  category: FileCategory;
  title: string;
  url: string;
};
/** `meeting_id` is "" when the link is not tied to a meeting. */
export type FileDraft = { course_id: string; meeting_id: string; category: string; title: string; url: string };
export type FileErrors = Partial<Record<keyof FileDraft, string>>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Parses a link the user pasted. Only http(s) links are accepted, so values
 * like javascript: or data: can never reach an href.
 * Returns the cleaned URL, or null when it is not a usable web link.
 */
export function parseWebUrl(value: string): string | null {
  const text = value.trim();
  if (!/^https?:\/\//i.test(text)) return null;
  try {
    const url = new URL(text);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname.includes(".")) return null;
    return text;
  } catch {
    return null;
  }
}

/** "drive.google.com" from a stored URL, for display. Falls back to the raw value. */
export function urlDomain(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export function validateFile(draft: Partial<FileDraft>): { value?: FileInput; errors: FileErrors } {
  const errors: FileErrors = {};
  const text = (value: unknown) => String(value ?? "").trim();

  const courseId = text(draft.course_id);
  const meetingId = text(draft.meeting_id);
  const category = text(draft.category);
  const title = text(draft.title);
  const rawUrl = text(draft.url);

  if (!UUID_PATTERN.test(courseId)) errors.course_id = "Choose a course.";
  if (meetingId && !UUID_PATTERN.test(meetingId)) errors.meeting_id = "Choose a meeting from the list.";
  if (!(FILE_CATEGORIES as readonly string[]).includes(category)) errors.category = "Choose a category.";

  if (!title) errors.title = "Enter a title.";
  else if (title.length > FILE_LIMITS.title) errors.title = `Keep it under ${FILE_LIMITS.title} characters.`;

  if (!rawUrl) errors.url = "Paste the link.";
  else if (rawUrl.length > FILE_LIMITS.url) errors.url = `Keep it under ${FILE_LIMITS.url} characters.`;
  else if (!parseWebUrl(rawUrl)) errors.url = "Enter a web link that starts with http:// or https://.";

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { course_id: courseId, meeting_id: meetingId || null, category: category as FileCategory, title, url: rawUrl } };
}
