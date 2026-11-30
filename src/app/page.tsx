import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getActiveSemester } from "@/lib/data/semesters";
import { SignOutButton } from "./sign-out-button";

// Temporary authenticated landing page. The real dashboard comes in Phase 2.
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <Workspace />
      </Suspense>
    </main>
  );
}

async function Workspace() {
  const user = await requireUser();
  const semester = await getActiveSemester();

  if (!semester) {
    redirect("/semesters/new");
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">Semester {semester.number}</h1>
      <p className="text-sm">Signed in as {user.email}</p>
      <SignOutButton />
    </div>
  );
}
