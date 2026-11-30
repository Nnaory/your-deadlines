import { msg, type Msg } from "@/lib/i18n";
/** Limits mirror the CHECK constraints on public.profiles and the avatars bucket. */
export const PROFILE_LIMITS = { displayName: 60, bio: 500 } as const;

export const AVATAR_LIMITS = {
  /** Largest file the server accepts. The bucket enforces the same limit. */
  maxBytes: 300 * 1024,
  /** The browser scales the picture down to this square before uploading. */
  size: 384,
  /** Largest picture the user may pick. It is scaled down in the browser anyway. */
  maxPickBytes: 10 * 1024 * 1024,
} as const;

export type ProfileDraft = { display_name: string; bio: string };
export type ProfileInput = { display_name: string | null; bio: string | null };
export type ProfileErrors = Partial<Record<keyof ProfileDraft, Msg>>;

export function validateProfile(draft: Partial<ProfileDraft>): { value?: ProfileInput; errors: ProfileErrors } {
  const errors: ProfileErrors = {};
  const name = String(draft.display_name ?? "").trim();
  const bio = String(draft.bio ?? "").trim();

  if (name.length > PROFILE_LIMITS.displayName) errors.display_name = msg("v.maxChars", { max: PROFILE_LIMITS.displayName });
  if (bio.length > PROFILE_LIMITS.bio) errors.bio = msg("v.maxChars", { max: PROFILE_LIMITS.bio });

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { display_name: name || null, bio: bio || null } };
}

export type ImageType = "jpeg" | "png" | "webp";

/** Reads the first bytes of a file. The browser-reported type is not trusted. */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
    return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "webp";
  return null;
}

export const IMAGE_MIME: Record<ImageType, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const IMAGE_EXTENSION: Record<ImageType, string> = { jpeg: "jpg", png: "png", webp: "webp" };
