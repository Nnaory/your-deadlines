import Image from "next/image";
import mark from "./logo-mark.webp";

/**
 * The app logo: a blue "D" splash with a diamond. One image for both themes (it reads on white and on near-black).
 * Master: src/icons/logo-icon.svg. This file is a 128 px WebP of it (about 5 KB), served as it is (`unoptimized`),
 * so it also works offline from the service worker cache.
 * Decorative next to the app name; pass `title` when it stands alone.
 */
export function Logo({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <Image
      src={mark}
      width={size}
      height={size}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      unoptimized
      priority
      className="shrink-0"
    />
  );
}