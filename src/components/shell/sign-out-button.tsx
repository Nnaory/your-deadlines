import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { buttonClasses } from "@/components/ui/button";

export function SignOutButton({ variant = "secondary" }: { variant?: "secondary" | "ghost" }) {
  return (
    <form action={signOut}>
      <button type="submit" className={buttonClasses(variant, "w-full justify-start")}>
        <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
        Log out
      </button>
    </form>
  );
}
