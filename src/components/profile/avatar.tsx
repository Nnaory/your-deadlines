import { UserRound } from "lucide-react";

type AvatarProps = {
  url: string | null;
  /** Name or email, used for the fallback letter. */
  label: string;
  size?: "sm" | "lg";
};

/** Round profile photo, or the first letter when there is none. The picture is decorative. */
export function Avatar({ url, label, size = "sm" }: AvatarProps) {
  const box = size === "lg" ? "size-24 text-3xl" : "size-9 text-sm";
  const initial = label.trim().charAt(0).toUpperCase();

  if (url) {
    return (
      // A signed Supabase address that changes every load: no optimizer, no remote pattern needed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className={`${box} shrink-0 rounded-full border border-line object-cover`} />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${box} flex shrink-0 items-center justify-center rounded-full border border-line bg-accent-soft font-display font-semibold text-accent`}
    >
      {initial || <UserRound className="size-1/2" />}
    </span>
  );
}
