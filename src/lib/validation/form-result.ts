import type { Msg } from "@/lib/i18n";

/**
 * Result returned by form server actions to client forms.
 * Messages are keys, not sentences, so the screen shows them in the user's language.
 */
export type FormResult<Fields extends string = string> =
  | { ok: true }
  | { ok: false; error?: Msg; fieldErrors?: Partial<Record<Fields, Msg>> };

export const UNEXPECTED_ERROR: Msg = { key: "error.unexpected" };