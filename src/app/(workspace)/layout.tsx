import { Suspense } from "react";
import Link from "next/link";
import { BottomNav } from "@/components/shell/bottom-nav";
import { SidebarFrame, SkipLink } from "@/components/shell/frames";
import { MobileTitle } from "@/components/shell/mobile-title";
import { SemesterSwitcher } from "@/components/shell/semester-switcher";
import { ProfileChip } from "@/components/shell/profile-chip";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { Credit } from "@/components/brand/credit";
import { Logo } from "@/components/brand/logo";
import { RAIL_CENTER, RAIL_HIDE, RAIL_LABEL, RAIL_OVERFLOW, RAIL_PAD } from "@/components/shell/rail";
import { GreetingFooter } from "@/components/greeting/greeting-footer";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { MailboxButton } from "@/components/mailbox/mailbox-button";
import { HeaderClock } from "@/components/ui/header-clock";
import { getProfile } from "@/lib/data/profile";
import { getT } from "@/lib/i18n/server";
import { getActiveSemester } from "@/lib/data/semesters";

/**
 * Workspace shell. docs/DESIGN.md section 5.
 * 1200 px and wider: sidebar. 768 to 1199 px: 64 px rail (opens as an overlay). Below 768 px: top bar + bottom navigation.
 * Static chrome renders immediately; anything that reads the session sits
 * behind <Suspense>, as Cache Components requires.
 */
export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen md:flex">
      <SkipLink />

      {/* Sidebar (desktop) and rail (tablet) */}
      <SidebarFrame>
        <div className={`px-5 pt-5 pb-4 ${RAIL_PAD}`}>
          <Link href="/" className={`flex min-h-11 items-center gap-3 font-display text-h2 whitespace-nowrap ${RAIL_CENTER}`}>
            <Logo size={34} />
            <span className={RAIL_LABEL}>Your Deadlines</span>
          </Link>
        </div>
        <div className={`px-4 pb-4 ${RAIL_PAD}`}>
          <Suspense fallback={<Skeleton className="h-16" />}>
            <SemesterSwitcher />
          </Suspense>
        </div>
        <div className={`flex-1 overflow-y-auto px-3 ${RAIL_PAD} ${RAIL_OVERFLOW}`}>
          <Suspense fallback={<Skeleton className="h-64" />}>
            <SidebarNav group="main" />
          </Suspense>
        </div>
        <div className={`flex flex-col gap-1 border-t border-line px-3 py-3 ${RAIL_PAD}`}>
          <Suspense fallback={<Skeleton className="h-11" />}>
            <SidebarNav group="settings" />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-11" />}>
            <SidebarProfile />
          </Suspense>
          <Credit className={`px-3 pt-2 ${RAIL_HIDE}`} />
        </div>
      </SidebarFrame>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Page header bar (tablet and desktop): the real date and time, then the mailbox. docs/DESIGN.md section 5.5 */}
        <header className="sticky top-0 z-10 hidden h-(--size-header) items-center justify-end gap-2 border-b border-line bg-background px-4 sm:px-6 md:flex lg:px-8">
          <div className="min-w-60 text-right">
            <HeaderClock />
          </div>
          <Suspense fallback={<span className="size-11" />}>
            <MailboxButton />
          </Suspense>
        </header>

        {/* Mobile / tablet top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-background px-4 py-2 md:hidden">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <Suspense fallback={<Skeleton className="h-7 w-28" />}>
              <MobileTitle />
            </Suspense>
          </div>
          <div className="flex items-center gap-1">
            <Suspense fallback={<span className="size-11" />}>
              <MailboxButton />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-11 w-24" />}>
              <SemesterSwitcher compact />
            </Suspense>
          </div>
        </header>

        <main
          id="main"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-72 sm:px-6 md:pt-8 md:pb-44 lg:px-8"
        >
          <Suspense fallback={<PageSkeleton />}>
            <SemesterGate>{children}</SemesterGate>
          </Suspense>
        </main>
      </div>

      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>

      {/* Last in the page, so keyboard users reach it after the content. It is fixed at the bottom right. */}
      <Suspense fallback={null}>
        <GreetingFooter />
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
  const [semester, { t }] = await Promise.all([getActiveSemester(), getT()]);
  if (!semester) {
    return (
      <EmptyState
        as="h1"
        title={t("sem.firstTitle")}
        description={t("gate.body")}
        action={
          <Link href="/semesters/new" className={buttonClasses("primary")}>
            {t("sem.create")}
          </Link>
        }
      />
    );
  }
  return children;
}
