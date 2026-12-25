"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { RAIL_CENTER, RAIL_LABEL, RAIL_TOOLTIP } from "./rail";

export function SignOutButton({ variant = "secondary" }: { variant?: "secondary" | "ghost" }) {
  const { t } = useT();
  return (
    <form action={signOut}>
      <button type="submit" className={buttonClasses(variant, `group/item relative w-full justify-start ${RAIL_CENTER}`)}>
        <LogOut aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        <span className={RAIL_LABEL}>{t("auth.logout")}</span>
        <span aria-hidden="true" className={RAIL_TOOLTIP}>
          {t("auth.logout")}
        </span>
      </button>
    </form>
  );
}