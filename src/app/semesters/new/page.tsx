import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { SignOutButton } from "../../sign-out-button";

// Placeholder target for users without a semester.
// The create-semester flow is built in Phase 2.
export default function NewSemesterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <EmptyWorkspace />
      </Suspense>
    </main>
  );
}

async function EmptyWorkspace() {
  const user = await requireUser();

  return (
    <div className="flex max-w-sm flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">Your academic year starts here.</h1>
      <p className="text-sm">
        Creating a semester is coming soon. Signed in as {user.email}.
      </p>
      <SignOutButton />
    </div>
  );
}
