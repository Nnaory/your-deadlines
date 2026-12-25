"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Check, Minus, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { LoaderBlock } from "@/components/ui/loader";
import { useT } from "@/lib/i18n/client";
import { addDays } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import type { ScheduleEvent } from "@/lib/schedule/occurrences";
import {
  activityStats,
  attendanceStats,
  courseDocumentation,
  deadlineStats,
  academicOverview,
  semesterHighlights,
  type Rate,
  type StatCourse,
  type StatDeadline,
  type StatFile,
  type StatMeeting,
} from "@/lib/statistics";
import { PRIORITY_LABELS } from "@/lib/validation/deadline";

type ViewProps = {
  courses: StatCourse[];
  meetings: StatMeeting[];
  files: StatFile[];
  deadlines: (Omit<StatDeadline, "completed_local"> & { completed_at: string | null })[];
  events: ScheduleEvent[];
};

const card = "rounded-md border border-line bg-surface p-4 sm:p-5";
const sectionTitle = "mb-1 font-display text-h2";

/** "2026-12-12T06:30:00+00:00" -> "2026-12-12 13:30" in the user's own time zone. */
function toLocal(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * The statistics page. Everything is computed here, on the client, because "today", overdue, and the
 * local finish times need the user's clock (the server never reads it). The rules are in src/lib/statistics.
 * Every chart has its numbers as text next to it; color is never the only signal.
 */
export function StatisticsView({ courses, meetings, files, deadlines, events }: ViewProps) {
  const { t, tp, fmt, locale } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  if (!nowText) return <LoaderBlock className="h-96" />;
  const now = { date: nowText.slice(0, 10), time: nowText.slice(11, 16) };

  const overview = academicOverview(courses, meetings);
  const documentation = courseDocumentation(courses, meetings, files);
  const attendance = attendanceStats(courses, meetings);
  const deadline = deadlineStats(
    deadlines.map((d) => ({ ...d, completed_local: toLocal(d.completed_at) })),
    now,
  );
  const activity = activityStats(events, now.date);
  const highlights = semesterHighlights(documentation, attendance);

  const empty = courses.length === 0 || (meetings.every((m) => m.attendance === null) && files.length === 0 && deadlines.length === 0 && events.length === 0);
  const names = (list: StatCourse[]) => (list.length ? list.map((c) => c.name).join(", ") : null);
  const pct = (r: Rate | null) => (r ? `${r.value}%` : t("st.noData"));
  const weekdayNames = fmt.weekdays();

  return (
    <div className="flex flex-col gap-8">
      {empty && (
        <div className={`${card} border-dashed`}>
          <h2 className="font-display text-h3">{t("st.emptyTitle")}</h2>
          <p className="mt-1 text-body text-ink-secondary">{t("st.emptyBody")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/courses" className={buttonClasses("secondary")}>
              {t("st.goCourses")}
            </Link>
            <Link href="/attendance" className={buttonClasses("secondary")}>
              {t("st.goAttendance")}
            </Link>
            <Link href="/schedule" className={buttonClasses("secondary")}>
              {t("st.goSchedule")}
            </Link>
          </div>
        </div>
      )}

      {/* 1. Academic overview */}
      <section aria-labelledby="st-overview">
        <h2 id="st-overview" className={sectionTitle}>
          {t("st.overview")}
        </h2>
        <p className="mb-3 text-body text-ink-secondary">{t("st.sksNote")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Tile label={t("st.courses")} value={String(overview.courses)} />
          <Tile label={t("st.sks")} value={String(overview.sks)} />
          <Tile label={t("st.attendanceOverall")} value={pct(overview.attendance)} hint={overview.attendance ? t("st.ofTotal", { part: overview.attendance.part, whole: overview.attendance.whole }) : t("st.attendanceHint")}>
            <Bar rate={overview.attendance} />
          </Tile>
        </div>
      </section>

      {/* 2. Course documentation */}
      <section aria-labelledby="st-doc">
        <h2 id="st-doc" className={sectionTitle}>
          {t("st.documentation")}
        </h2>
        <p className="mb-3 text-body text-ink-secondary">{t("st.docNote")}</p>
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label={t("st.bestDocumented")} value={names(highlights.bestDocumented) ?? t("st.noData")} small />
          <Tile label={t("st.materialFiles")} value={String(documentation.totals.material)} />
          <Tile label={t("st.summaryFiles")} value={String(documentation.totals.summary)} />
          <Tile label={t("st.taskFiles")} value={String(documentation.totals.task)} />
        </div>
        <TableCard label={t("st.documentation")}>
          <table className="w-full min-w-[40rem] text-left text-body">
            <thead className="border-b border-line bg-surface-muted text-label text-ink-secondary">
              <tr>
                <th scope="col" className="p-3 font-medium">{t("st.course")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.held")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.materialCoverage")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.summaryCoverage")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.taskDocs")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {documentation.rows.map((r) => (
                <tr key={r.course.id}>
                  <th scope="row" className="p-3 font-medium">
                    <span className="block">{r.course.name}</span>
                    <span className="font-mono text-caption text-ink-secondary">{r.course.code}</span>
                    {r.score === null && <span className="block text-caption font-normal text-ink-secondary">{t("st.notRanked")}</span>}
                  </th>
                  <td className="p-3 font-mono">{r.held}</td>
                  <td className="p-3">
                    <RateCell rate={r.material} />
                  </td>
                  <td className="p-3">
                    <RateCell rate={r.summary} />
                  </td>
                  <td className="p-3">
                    <span className="font-mono">{r.taskFiles}</span>
                    <Bar rate={documentation.maxTaskFiles > 0 ? { value: Math.round((r.taskFiles / documentation.maxTaskFiles) * 100), part: r.taskFiles, whole: documentation.maxTaskFiles } : null} tone="secondary" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      </section>

      {/* 3. Attendance */}
      <section aria-labelledby="st-att">
        <h2 id="st-att" className={sectionTitle}>
          {t("st.attendance")}
        </h2>
        <p className="mb-3 text-body text-ink-secondary">{t("st.attendanceHint")}</p>
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label={t("st.attendanceOverall")} value={pct(attendance.overall)}>
            <Bar rate={attendance.overall} />
          </Tile>
          <Tile label={t("st.bestAttendance")} value={names(attendance.best.map((r) => r.course)) ?? t("st.noData")} small />
          <Tile label={t("st.lowestAttendance")} value={names(attendance.lowest.map((r) => r.course)) ?? t("st.noData")} small />
          <Tile
            label={t("st.mostAbsences")}
            value={names(attendance.mostAbsences.map((r) => r.course)) ?? t("st.noData")}
            hint={attendance.mostAbsences[0] ? t("st.absencesN", { count: attendance.mostAbsences[0].absent }) : undefined}
            small
          />
        </div>
        <TableCard label={t("st.attendance")}>
          <table className="w-full min-w-[34rem] text-left text-body">
            <thead className="border-b border-line bg-surface-muted text-label text-ink-secondary">
              <tr>
                <th scope="col" className="p-3 font-medium">{t("st.course")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.present")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.absent")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.notRecorded")}</th>
                <th scope="col" className="p-3 font-medium">{t("st.rate")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {attendance.rows.map((r) => (
                <tr key={r.course.id}>
                  <th scope="row" className="p-3 font-medium">
                    {r.course.name} <span className="font-mono text-caption text-ink-secondary">{r.course.code}</span>
                  </th>
                  <td className="p-3 font-mono">{r.present}</td>
                  <td className="p-3 font-mono">{r.absent}</td>
                  <td className="p-3 font-mono">{r.notRecorded}</td>
                  <td className="p-3">
                    <RateCell rate={r.rate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>

        <div className={`${card} mt-3`}>
          <h3 className="font-display text-h3">{t("st.history")}</h3>
          <p className="mb-3 text-caption text-ink-secondary">{t("st.historyNote")}</p>
          <div className="flex flex-col gap-3">
            {attendance.rows.map((r) => (
              <div key={r.course.id}>
                <p className="mb-1 text-body font-medium">
                  {r.course.name} <span className="font-mono text-caption text-ink-secondary">{r.course.code}</span>
                </p>
                {r.meetings.length === 0 ? (
                  <p className="text-caption text-ink-secondary">{t("st.noMeetings")}</p>
                ) : (
                  <ol className="flex flex-wrap gap-1" aria-label={`${t("st.history")}: ${r.course.name}`}>
                    {r.meetings.map((m) => {
                      const state = m.attendance === "present" ? t("st.present") : m.attendance === "absent" ? t("st.absent") : t("st.notRecorded");
                      const Icon = m.attendance === "present" ? Check : m.attendance === "absent" ? X : Minus;
                      return (
                        <li
                          key={m.id}
                          title={t("st.meetingCell", { number: m.number, state })}
                          className={`grid size-6 place-items-center rounded-xs border ${
                            m.attendance === "present"
                              ? "border-success bg-success-soft text-success"
                              : m.attendance === "absent"
                                ? "border-danger bg-danger-soft text-danger"
                                : "border-dashed border-line-input text-ink-secondary"
                          }`}
                        >
                          <Icon aria-hidden="true" className="size-3.5" strokeWidth={3} />
                          <span className="sr-only">{t("st.meetingCell", { number: m.number, state })}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Deadlines */}
      <section aria-labelledby="st-dl">
        <h2 id="st-dl" className={sectionTitle}>
          {t("st.deadlines")}
        </h2>
        <p className="mb-3 text-body text-ink-secondary">{t("st.deadlineNote")}</p>
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label={t("st.completion")} value={pct(deadline.completion)} hint={deadline.completion ? t("st.ofTotal", { part: deadline.done, whole: deadline.total }) : undefined}>
            <Bar rate={deadline.completion} />
          </Tile>
          <Tile label={t("st.done")} value={String(deadline.done)} />
          <Tile label={t("st.open")} value={String(deadline.open)} />
          <Tile label={t("st.overdue")} value={String(deadline.overdue)} />
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={card}>
            <h3 className="mb-2 font-display text-h3">{t("st.done")}</h3>
            {deadline.done === 0 ? (
              <p className="text-body text-ink-secondary">{t("st.noData")}</p>
            ) : (
              <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-body">
                <dt>{t("st.onTime")}</dt>
                <dd className="font-mono">{deadline.onTime}</dd>
                <dt>{t("st.late")}</dt>
                <dd className="font-mono">{deadline.late}</dd>
                <dt>{t("st.timeUnknown")}</dt>
                <dd className="font-mono">{deadline.timeUnknown}</dd>
              </dl>
            )}
            {deadline.timeUnknown > 0 && <p className="mt-2 text-caption text-ink-secondary">{t("st.timeUnknownNote")}</p>}
          </div>
          <div className={card}>
            <h3 className="mb-2 font-display text-h3">{t("st.byPriority")}</h3>
            {deadline.total === 0 ? (
              <p className="text-body text-ink-secondary">{t("st.noData")}</p>
            ) : (
              <ul className="flex flex-col gap-2 text-body">
                {deadline.byPriority.map((p) => (
                  <li key={p.priority}>
                    <span className="flex justify-between gap-3">
                      <span>{t(PRIORITY_LABELS[p.priority])}</span>
                      <span className="font-mono">{t("st.priorityRow", { done: p.done, total: p.total })}</span>
                    </span>
                    <Bar rate={p.total > 0 ? { value: Math.round((p.done / p.total) * 100), part: p.done, whole: p.total } : null} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 5. Academic activity */}
      <section aria-labelledby="st-act">
        <h2 id="st-act" className={sectionTitle}>
          {t("st.activity")}
        </h2>
        <p className="mb-3 text-body text-ink-secondary">{t("st.activityNote")}</p>
        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label={t("st.events")} value={String(activity.events)} hint={activity.range ? `${t("st.occurrences")}: ${activity.range.occurrences}` : undefined} />
          <Tile
            label={`${t("st.classes")} · ${t("st.study")} · ${t("st.other")}`}
            value={activity.range ? `${activity.range.byCategory.class} · ${activity.range.byCategory.study} · ${activity.range.byCategory.other}` : t("st.noData")}
            small
          />
          <Tile
            label={t("st.busiest")}
            value={
              activity.range && activity.range.busiestWeekdays.length
                ? t("st.busiestValue", { days: activity.range.busiestWeekdays.map((i) => weekdayNames[i]).join(", "), count: activity.range.busiestCount })
                : t("st.noData")
            }
            small
          />
          <Tile
            label={t("st.avgWeek")}
            value={activity.range ? (activity.range.occurrences / activity.range.perWeek.length).toLocaleString(locale, { maximumFractionDigits: 1 }) : t("st.noData")} hint={activity.range ? t("st.gridRange", { from: fmt.dayMonthYear(activity.range.from), to: fmt.dayMonthYear(activity.range.to) }) : undefined} small />
        </div>

        {activity.range && (
          <div className={card}>
            <h3 className="font-display text-h3">{t("st.activityGrid")}</h3>
            <p className="mb-3 text-caption text-ink-secondary">{t("st.gridRange", { from: fmt.dayMonthYear(activity.range.from), to: fmt.dayMonthYear(activity.range.to) })}</p>
            <div role="region" aria-label={t("st.activityGrid")} tabIndex={0} className="overflow-x-auto pb-1">
              <table className="border-separate border-spacing-1 text-[10px]">
                <caption className="sr-only">{t("st.activityGrid")}</caption>
                <tbody>
                  {weekdayNames.map((name, day) => (
                    <tr key={name}>
                      <th scope="row" className="pr-1 text-left font-medium text-ink-secondary">
                        {name}
                      </th>
                      {activity.range!.perWeek.map((w) => {
                        const date = addDays(w.start, day);
                        const count = activity.range!.perDay.get(date) ?? 0;
                        const level = count === 0 ? 0 : Math.min(3, Math.ceil((count / Math.max(1, activity.range!.maxPerDay)) * 3));
                        const future = date > now.date;
                        return (
                          <td
                            key={date}
                            title={t("st.dayCell", { date: fmt.long(date), count })}
                            className={`size-5 rounded-xs text-center font-mono leading-5 ${
                              level === 0 ? "border border-line" : level === 1 ? "bg-accent-soft text-ink" : level === 2 ? "bg-primary/50 text-ink" : "bg-primary text-on-primary"
                            } ${future ? "border-dashed" : ""}`}
                          >
                            <span aria-hidden="true">{count > 0 ? count : ""}</span>
                            <span className="sr-only">{t("st.dayCell", { date: fmt.long(date), count })}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3 className="mt-4 mb-2 font-display text-h3">{t("st.weekly")}</h3>
            <ul className="flex flex-col gap-1 text-body">
              {activity.range.perWeek.map((w) => {
                const max = Math.max(1, ...activity.range!.perWeek.map((x) => x.count));
                return (
                  <li key={w.start} className="grid grid-cols-[1fr_2rem] items-center gap-x-2 sm:grid-cols-[15rem_1fr_2rem]">
                    <span className="col-span-2 font-mono text-caption text-ink-secondary sm:col-span-1">{t("st.weekOf", { date: fmt.dayMonthYear(w.start) })}</span>
                    <Bar rate={{ value: Math.round((w.count / max) * 100), part: w.count, whole: max }} />
                    <span className="text-right font-mono text-caption">{w.count}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* 6. Highlights */}
      <section aria-labelledby="st-hl">
        <h2 id="st-hl" className={`${sectionTitle} mb-3`}>
          {t("st.highlights")}
        </h2>
        <div className="grid gap-3 lg:grid-cols-3">
          <Tile label={t("st.bestDocumented")} value={names(highlights.bestDocumented) ?? t("st.noData")} small />
          <Tile label={t("st.bestAttendance")} value={names(highlights.bestAttendance) ?? t("st.noData")} small />
          <div className={card}>
            <p className="text-body text-ink-secondary">{t("st.needsAttention")}</p>
            {highlights.needsAttention.length === 0 && deadline.overdue === 0 ? (
              <p className="mt-1 font-medium">{t("st.nothingAttention")}</p>
            ) : (
              <ul className="mt-1 flex flex-col gap-1 text-body">
                {highlights.needsAttention.map((a) => (
                  <li key={a.course.id}>
                    <span className="font-medium">{a.course.name}</span>
                    {": "}
                    {a.reasons.map((r) => (r === "attendance" ? t("st.reasonAttendance") : t("st.reasonDocumentation"))).join(", ")}
                  </li>
                ))}
                {deadline.overdue > 0 && (
                  <li>
                    <Link href="/deadlines" className="inline-flex min-h-11 items-center font-medium text-link underline">
                      {tp("st.overdueAttention", deadline.overdue)}
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Tile({ label, value, hint, small = false, children }: { label: string; value: string; hint?: string; small?: boolean; children?: ReactNode }) {
  return (
    <div className={card}>
      <p className="text-label text-ink-secondary">{label}</p>
      <p className={`mt-1 ${small ? "text-body-lg font-medium" : "font-mono text-stat"}`}>{value}</p>
      {hint && <p className="mt-0.5 font-mono text-caption text-ink-secondary">{hint}</p>}
      {children}
    </div>
  );
}

/** A table that can scroll sideways on small screens. Focusable, so the keyboard can scroll it too. */
function TableCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-md border border-line bg-surface">
      {children}
    </div>
  );
}

/** A bar that shows a share. Decorative: the number is always written next to it. */
function Bar({ rate, tone = "accent" }: { rate: Rate | null; tone?: "accent" | "secondary" }) {
  if (!rate) return null;
  return (
    <div aria-hidden="true" className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
      <div className={`h-full rounded-full ${tone === "accent" ? "bg-primary" : "bg-violet"}`} style={{ width: `${rate.value}%` }} />
    </div>
  );
}

function RateCell({ rate }: { rate: Rate | null }) {
  const { t } = useT();
  if (!rate) return <span className="text-ink-secondary">{t("st.noData")}</span>;
  return (
    <span className="block min-w-28">
      <span className="font-mono">
        {rate.value}% <span className="text-caption text-ink-secondary">({t("st.ofTotal", { part: rate.part, whole: rate.whole })})</span>
      </span>
      <Bar rate={rate} />
    </span>
  );
}
