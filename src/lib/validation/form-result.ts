/** Result returned by form server actions to client forms. */
export type FormResult<Fields extends string = string> =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: Partial<Record<Fields, string>> };

export const UNEXPECTED_ERROR = "Something went wrong. Your input is kept, try again.";
