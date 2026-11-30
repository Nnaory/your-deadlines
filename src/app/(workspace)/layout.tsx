import { Suspense } from "react";
import Link from "next/link";
import { BottomNav } from "@/components/shell/bottom-nav";
import { MobileTitle } from "@/components/shell/mobile-title";
import { SemesterSwitcher } from "@/components/shell/semester-switcher";
import { ProfileChip } from "@/components/shell/profile-chip";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/data/profile";
import { getActiveSemester } from "@/lib/data/semesters";

/**
 * Workspace shell. docs/DESIGN.md §5–6.
 * Desktop (lg+): fixed sidebar. Below lg: top bar + bottom navigation.
 * Static chrome renders immediately; anything that reads the session sits
 * behind <Suspense>, as Cache Components requires.
 */
export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-surface-raised px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-5 pt-6 pb-5">
          <Link href="/" className="font-display text-2xl font-semibold tracking-tight">
            Your Deadlines
          </Link>
        </div>
        <div className="px-4 pb-5">
          <Suspense fallback={<Skeleton className="h-16" />}>
            <SemesterSwitcher />
          </Suspense>
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <Suspense fallback={<Skeleton className="h-64" />}>
            <SidebarNav group="main" />
          </Suspense>
        </div>
        <div className="flex flex-col gap-1 border-t border-line px-3 py-4">
          <Suspense fallback={<Skeleton className="h-11" />}>
            <SidebarProfile />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-11" />}>
            <SidebarNav group="settings" />
          </Suspense>
          <SignOutButton variant="ghost" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile / tablet top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2 backdrop-blur-none lg:hidden">
          <Suspense fallback={<Skeleton className="h-7 w-28" />}>
            <MobileTitle />
          </Suspense>
          <div className="w-40">
            <Suspense fallback={<Skeleton className="h-11" />}>
              <SemesterSwitcher compact />
            </Suspense>
          </div>
        </header>

        <main
          id="main"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-10 lg:pb-12"
        >
          <Suspense fallback={<PageSkeleton />}>
            <SemesterGate>{children}</SemesterGate>
          </Suspense>
        </main>
      </div>

      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

async function SidebarProfile() {
  const [user, profile] = await Promise.all([requireUser(), getProfile()]);
  return <ProfileChip url={profile.avatar_url} name={profile.display_name} email={user.email} />;
}

/**
 * Every workspace page needs a signed-in user with at least one semester.
 * Without a semester it renders an empty state instead of calling redirect():
 * a redirect inside a streamed <Suspense> boundary is replayed whenever
 * Next.js re-shows the preserved route, causing surprise navigations later.
 */
async function SemesterGate({ children }: { children: React.ReactNode }) {
  await requireUser();
  const semester = await getActiveSemester();
  if (!semester) {
    return (
      <EmptyState
        as="h1"
        title="Your academic year starts here."
        description="Create a semester and add your courses to start using the workspace."
        action={
          <Link href="/semesters/new" className={buttonClasses("primary")}>
            Create semester
          </Link>
        }
      />
    );
  }
  return children;
}
