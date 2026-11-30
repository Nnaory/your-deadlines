"use client";

import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { titleKeyFor } from "./nav";

export function MobileTitle() {
  const { t } = useT();
  const key = titleKeyFor(usePathname());
  return <p className="font-display text-lg font-semibold">{key ? t(key) : ""}</p>;
}
