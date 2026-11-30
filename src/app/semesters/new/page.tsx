import { Suspense } from "react";
import type { Metadata } from "next";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New semester · Your Deadlines" };

// Placeholder target for users without a semester.
// The create-semester flow is built in Phase 2.
export default function NewSemesterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8">
        <p className="mb-2 text-xs font-semibold tracking-wider text-accent uppercase">
          Your Deadlines
        </p>
        <h1 className="mb-3 font-display text-3xl font-semibold tracking-tight">
          Your academic year starts here.
        </h1>
        <p className="mb-6 text-sm text-ink-secondary">
          Creating a semester is coming soon.
        </p>
        <Suspense fallback={<Skeleton className="h-11" />}>
          <Account />
        </Suspense>
      </div>
    </main>
  );
}

async function Account() {
  const user = await requireUser();
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-5">
      <p className="text-sm text-ink-secondary">
        Signed in as <span className="font-mono text-ink">{user.email}</span>
      </p>
      <div className="w-fit">
        <SignOutButton />
      </div>
    </div>
  );
}
