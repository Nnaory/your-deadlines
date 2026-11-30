"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { buttonClasses } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

export function SignOutButton({ variant = "secondary" }: { variant?: "secondary" | "ghost" }) {
  const { t } = useT();
  return (
    <form action={signOut}>
      <button type="submit" className={buttonClasses(variant, "w-full justify-start")}>
        <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t("auth.logout")}
      </button>
    </form>
  );
}