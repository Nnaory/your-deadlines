"use client";

import { usePathname } from "next/navigation";
import { titleFor } from "./nav";

export function MobileTitle() {
  const pathname = usePathname();
  return <p className="font-display text-lg font-semibold">{titleFor(pathname)}</p>;
}
