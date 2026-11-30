import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, ExternalLink, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getT } from "@/lib/i18n/server";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { getActiveSemester } from "@/lib/data/semesters";
import { courseProgress } from "@/lib/courses/progress";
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
  const { t, tp, fmt } = await getT();
  if (!isUuid(id)) notFound();

  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;

  const [courses, allMeetings, allFiles] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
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

  return (
    <>
      <PageHeader
        eyebrow={`${t("semester.name", { number: semester.number })} · ${course.code}`}
        title={course.name}
        description={`${course.sks} SKS`}
        actions={
          <Link href="/courses" className={buttonClasses("secondary")}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t("cd.backToCourses")}
          </Link>
        }
      />

      <section aria-labelledby="progress-heading" className="mb-8">
        <h2 id="progress-heading" className="mb-3 font-display text-xl font-semibold">
          {t("cd.progress")}
        </h2>
        <dl className="grid gap-x-8 gap-y-3 rounded-xl border border-line bg-surface p-4 text-sm sm:grid-cols-2 sm:p-5">
          <div>
            <dt className="text-ink-secondary">{t("course.panelAttendance")}</dt>
            <dd>
              <span className="font-mono">{progress.present}</span> {t("course.present")} ·{" "}
              <span className="font-mono">{progress.absent}</span> {t("course.absent")} ·{" "}
              <span className="font-mono">{progress.notRecorded}</span> {t("course.notRecorded")}
              {progress.attendedPercent !== null && (
                <>
                  {" · "}
                  {t("course.attendedPct", { percent: progress.attendedPercent })}
                </>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-ink-secondary">{t("course.panelSummaries")}</dt>
            <dd>
              {progress.withMaterial === 0 ? (
                t("course.panelNoMaterial")
              ) : (
                <>
                  <span className="font-mono">
                    {t("course.summaryProgress", { done: progress.summarized, total: progress.withMaterial })}
                  </span>{" "}
                  ·{" "}
                  {remaining === 0 ? t("cd.allSummarized") : t("course.panelRemaining", { count: remaining })}
                </>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="meetings-heading" className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="meetings-heading" className="font-display text-xl font-semibold">
            {t("cd.meetings")}
          </h2>
          <Link href="/attendance" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
            {t("cd.recordAttendance")}
          </Link>
        </div>
        {meetings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-sm text-ink-secondary">
            {t("cd.noMeetings")}{" "}
            <Link href="/attendance" className="font-medium text-accent underline">
              {t("nav.attendance")}
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {meetings.map((meeting) => {
              const linked = filesOf(meeting.id);
              return (
                <li key={meeting.id} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="w-24 font-medium">{t("cd.meetingN", { number: meeting.number })}</p>
                    <p className="min-w-0 flex-1 text-sm text-ink-secondary">
                      {meeting.date ? fmt.long(meeting.date) : t("cd.noDate")}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-sm">
                      {meeting.attendance === "present" && (
                        <>
                          <Check aria-hidden="true" className="size-4 text-success" strokeWidth={3} />
                          {t("cd.present")}
                        </>
                      )}
                      {meeting.attendance === "absent" && (
                        <>
                          <X aria-hidden="true" className="size-4 text-danger" strokeWidth={3} />
                          {t("cd.absent")}
                        </>
                      )}
                      {meeting.attendance === null && <span className="text-ink-secondary">{t("cd.notRecorded")}</span>}
                    </p>
                  </div>
                  {linked.length > 0 && <LinkList files={linked} t={t} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="links-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="links-heading" className="font-display text-xl font-semibold">
            {t("cd.otherLinks")}
          </h2>
          <Link href="/files" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
            {t("cd.manageFiles")}
          </Link>
        </div>
        {looseFiles.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-sm text-ink-secondary">
            {t("cd.noOtherLinks")}
          </p>
        ) : (
          <div className="rounded-xl border border-line bg-surface px-4 py-3 sm:px-5">
            <LinkList files={looseFiles} t={t} />
          </div>
        )}
      </section>
    </>
  );
}

function LinkList({
  files,
  t,
}: {
  files: { id: string; title: string; url: string; category: (typeof FILE_CATEGORIES)[number] }[];
  t: Translator["t"];
}) {
  const sorted = FILE_CATEGORIES.flatMap((category) => files.filter((file) => file.category === category));
  return (
    <ul className="mt-2 flex flex-col gap-1">
      {sorted.map((file) => (
        <li key={file.id}>
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-sm hover:text-accent"
          >
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-ink-secondary" />
            <span className="font-medium">{file.title}</span>
            <span className="text-ink-secondary">
              {t(FILE_CATEGORY_LABELS[file.category])} · <span className="font-mono">{urlDomain(file.url)}</span>
            </span>
            <span className="sr-only">{t("cd.opensNewTab")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
