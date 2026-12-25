import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, CalendarDays, Check, ClipboardCheck, ExternalLink, FolderOpen, Link2, Minus, NotebookText, X } from "lucide-react";
import { NextClass } from "@/components/course/next-class";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getT } from "@/lib/i18n/server";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { getActiveSemester } from "@/lib/data/semesters";
import { courseProgress } from "@/lib/courses/progress";
import { courseLinks } from "@/lib/courses/cards";
import { listSchedules } from "@/lib/data/schedules";
import type { Translator } from "@/lib/i18n";
import { isUuid } from "@/lib/validation/academic";
import { FILE_CATEGORIES, FILE_CATEGORY_LABELS, urlDomain } from "@/lib/validation/file";

export const metadata: Metadata = { title: "Course · Your Deadlines" };

export default function CourseDetailPage({ params }: PageProps<"/courses/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

async function CourseDetailContent({ params }: Pick<PageProps<"/courses/[id]">, "params">) {
  const { id } = await params;
  const { t, fmt } = await getT();
  if (!isUuid(id)) notFound();

  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;

  const [courses, allMeetings, allFiles, events] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
    listSchedules(semester.id),
  ]);
  // A course of another semester is not listed, so it reads as not found.
  const course = courses.find((c) => c.id === id);
  if (!course) notFound();

  const meetings = allMeetings.filter((m) => m.course_id === course.id);
  const files = allFiles.filter((f) => f.course_id === course.id);
  const progress = courseProgress(meetings, files);
  const filesOf = (meetingId: string) => files.filter((f) => f.meeting_id === meetingId);
  const looseFiles = files.filter((f) => !f.meeting_id);
  const remaining = progress.withMaterial - progress.summarized;
  const links = courseLinks(course.id);

  const recorded = progress.present + progress.absent;
  const tile = "flex items-start gap-3 rounded-md border border-line bg-surface p-3 sm:p-4";
  const tileIcon = "hidden size-12 shrink-0 place-items-center rounded-sm bg-surface-muted text-ink-secondary sm:grid";

  return (
    <>
      <PageHeader
        back={{ href: "/courses", label: t("nav.courses"), navLabel: t("nav.breadcrumb") }}
        title={course.name}
        description={`${course.code} · ${course.sks} SKS`}
      />

      {/* Summary tiles (pattern R3): icon box, label, value. */}
      <section aria-label={t("cd.progress")} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={tile}>
          <span className={tileIcon}>
            <ClipboardCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-label text-ink-secondary">{t("course.panelAttendance")}</p>
            <p className="font-mono text-stat">{progress.attendedPercent !== null ? `${progress.attendedPercent}%` : "—"}</p>
            <p className="text-caption text-ink-secondary">
              {recorded === 0 ? t("db.noAttendance") : `${progress.present} ${t("course.present")} · ${progress.absent} ${t("course.absent")}`}
            </p>
          </div>
        </div>
        <div className={tile}>
          <span className={tileIcon}>
            <NotebookText aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-label text-ink-secondary">{t("course.panelSummaries")}</p>
            <p className="font-mono text-stat">{progress.withMaterial === 0 ? "—" : `${progress.summarized}/${progress.withMaterial}`}</p>
            <p className="text-caption text-ink-secondary">
              {progress.withMaterial === 0 ? t("course.panelNoMaterial") : remaining === 0 ? t("cd.allSummarized") : t("course.panelRemaining", { count: remaining })}
            </p>
          </div>
        </div>
        <div className={tile}>
          <span className={tileIcon}>
            <CalendarClock aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-label text-ink-secondary">{t("course.panelNextClass")}</p>
            <p className="text-body font-medium">
              <NextClass courseId={course.id} events={events} />
            </p>
          </div>
        </div>
        <div className={tile}>
          <span className={tileIcon}>
            <Link2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-label text-ink-secondary">{t("course.panelLinks")}</p>
            <p className="font-mono text-stat">{files.length}</p>
            <p className="text-caption text-ink-secondary">{t("course.panelInFiles", { count: files.length })}</p>
          </div>
        </div>
      </section>

      <nav aria-label={t("course.shortcutsAria", { name: course.name })} className="mb-8 flex flex-wrap gap-2">
        <Link href={links.attendance} className={buttonClasses("secondary")}>
          <ClipboardCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {t("course.shortcutAttendance")}
        </Link>
        <Link href={links.files} className={buttonClasses("secondary")}>
          <FolderOpen aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {t("course.shortcutFiles")}
        </Link>
        <Link href={links.schedule} className={buttonClasses("secondary")}>
          <CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {t("course.shortcutSchedule")}
        </Link>
      </nav>

      <section aria-labelledby="meetings-heading" className="mb-8">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="meetings-heading" className="font-display text-h2">
            {t("cd.meetings")}
          </h2>
          <Link href={links.attendance} className="inline-flex min-h-11 items-center text-label text-link hover:underline">
            {t("cd.recordAttendance")}
          </Link>
        </div>
        {meetings.length === 0 ? (
          <p className="rounded-md border border-dashed border-line-strong bg-surface px-4 py-6 text-body text-ink-secondary">
            {t("cd.noMeetings")}{" "}
            <Link href="/attendance" className="font-medium text-link underline">
              {t("nav.attendance")}
            </Link>
            .
          </p>
        ) : (
          <div className="rounded-md border border-line bg-surface">
            <table className="hidden w-full text-left md:table">
              <thead className="bg-surface-muted text-label text-ink-secondary">
                <tr className="border-b border-line">
                  <th scope="col" className="w-16 rounded-tl-md px-4 py-2.5 font-medium">{t("cd.colNumber")}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{t("cd.colDate")}</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">{t("course.panelAttendance")}</th>
                  {FILE_CATEGORIES.map((category, i) => (
                    <th key={category} scope="col" className={`px-3 py-2.5 font-medium ${i === FILE_CATEGORIES.length - 1 ? "rounded-tr-md" : ""}`}>
                      {t(FILE_CATEGORY_LABELS[category])}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {meetings.map((meeting) => (
                  <tr key={meeting.id}>
                    <td className="px-4 py-1.5 font-mono text-data">{String(meeting.number).padStart(2, "0")}</td>
                    <td className="px-3 py-1.5 font-mono text-data text-ink-secondary">{meeting.date ? fmt.short(meeting.date) : t("cd.noDate")}</td>
                    <td className="px-3 py-1.5">
                      <AttendanceBadge status={meeting.attendance} t={t} />
                    </td>
                    {FILE_CATEGORIES.map((category) => (
                      <td key={category} className="px-1 py-0.5">
                        <IconLinks files={filesOf(meeting.id).filter((f) => f.category === category)} t={t} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {meetings.map((meeting) => {
                const linked = filesOf(meeting.id);
                return (
                  <li key={meeting.id} className="px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <p className="font-medium">{t("cd.meetingN", { number: meeting.number })}</p>
                      <p className="min-w-0 flex-1 font-mono text-data text-ink-secondary">{meeting.date ? fmt.short(meeting.date) : t("cd.noDate")}</p>
                      <AttendanceBadge status={meeting.attendance} t={t} />
                    </div>
                    {linked.length > 0 && <LinkList files={linked} t={t} />}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="links-heading">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="links-heading" className="font-display text-h2">
            {t("cd.otherLinks")}
          </h2>
          <Link href={links.files} className="inline-flex min-h-11 items-center text-label text-link hover:underline">
            {t("cd.manageFiles")}
          </Link>
        </div>
        {looseFiles.length === 0 ? (
          <p className="rounded-md border border-dashed border-line-strong bg-surface px-4 py-6 text-body text-ink-secondary">{t("cd.noOtherLinks")}</p>
        ) : (
          <div className="rounded-md border border-line bg-surface px-3 py-2">
            <LinkList files={looseFiles} t={t} />
          </div>
        )}
      </section>
    </>
  );
}

type LinkFile = { id: string; title: string; url: string; category: (typeof FILE_CATEGORIES)[number] };

function AttendanceBadge({ status, t }: { status: "present" | "absent" | null; t: Translator["t"] }) {
  if (status === "present") return <Badge tone="success" icon={Check}>{t("cd.present")}</Badge>;
  if (status === "absent") return <Badge tone="danger" icon={X}>{t("cd.absent")}</Badge>;
  return <Badge tone="neutral" icon={Minus}>{t("cd.notRecorded")}</Badge>;
}

/** One icon link per file in a table cell, or a dash. The title is the accessible name. */
function IconLinks({ files, t }: { files: LinkFile[]; t: Translator["t"] }) {
  if (files.length === 0) return <span className="px-2 text-ink-muted" aria-label={t("cd.noLink")}>—</span>;
  return (
    <span className="flex flex-wrap">
      {files.map((file) => (
        <a
          key={file.id}
          href={file.url}
          target="_blank"
          rel="noopener noreferrer"
          title={file.title}
          aria-label={`${t("cd.openLink", { title: file.title })} ${t("cd.opensNewTab")}`}
          className="grid size-11 place-items-center rounded-sm text-link hover:bg-hover"
        >
          <ExternalLink aria-hidden="true" className="size-4" />
        </a>
      ))}
    </span>
  );
}

function LinkList({ files, t }: { files: LinkFile[]; t: Translator["t"] }) {
  const sorted = FILE_CATEGORIES.flatMap((category) => files.filter((file) => file.category === category));
  return (
    <ul className="mt-1 flex flex-col">
      {sorted.map((file) => (
        <li key={file.id}>
          <a href={file.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 rounded-sm px-1 text-body hover:text-link">
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-ink-secondary" />
            <span className="truncate font-medium">{file.title}</span>
            <span className="shrink-0 text-small text-ink-secondary">
              {t(FILE_CATEGORY_LABELS[file.category])} · <span className="font-mono">{urlDomain(file.url)}</span>
            </span>
            <span className="sr-only">{t("cd.opensNewTab")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}