"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Clock, MapPin, Repeat } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Deadline } from "@/lib/data/deadlines";
import { groupDeadlines } from "@/lib/deadlines/groups";
import { formatLongDate, relativeDayLabel } from "@/lib/schedule/dates";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { PRIORITY_LABELS } from "@/lib/validation/deadline";
import { CATEGORY_LABELS } from "@/lib/validation/schedule";

const MAX_DEADLINES = 6;



const sectionTitle = "mb-3 text-xs font-semibold tracking-wider text-ink-muted uppercase";

export function Dashboard({ events, deadlines }: { events: ScheduleEvent[]; deadlines: Deadline[] }) {
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);

  if (!nowText) {
    return (
      <div aria-hidden="true" className="grid gap-6 lg:grid-cols-2">
        <div className="h-48 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="h-48 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    );
  }

  const [today, time] = nowText.split(" ");
  const todayEvents = occurrencesInRange(events, today, today);
  const groups = groupDeadlines(deadlines, { date: today, time });
  const open = [...groups.overdue, ...groups.today, ...groups.upcoming];
  const shown = open.slice(0, MAX_DEADLINES);
  const overdueIds = new Set(groups.overdue.map((d) => d.id));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="today-heading">
        <h2 id="today-heading" className={sectionTitle}>
          Today’s Schedule
        </h2>
        <p className="mb-3 -mt-2 text-sm text-ink-secondary">{formatLongDate(today)}</p>
        {todayEvents.length === 0 ? (
          <EmptyState
            as="h3"
            title="No schedule for today."
            description="Classes and study sessions for today will show up here."
            action={
              <Link href="/schedule" className={buttonClasses("secondary")}>
                Go to Schedule
              </Link>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {todayEvents.map(({ event }) => {
                const ended = event.end_time.slice(0, 5) <= time;
                return (
                  <li key={event.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="shrink-0 font-mono text-sm text-ink-secondary sm:w-24">
                      {shortTime(event.start_time)}
                      <span aria-hidden="true">–</span>
                      <span className="sr-only"> to </span>
                      {shortTime(event.end_time)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium sm:truncate ${ended ? "text-ink-secondary line-through decoration-1" : ""}`}>{event.title}</p>
                      <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                        <span>{CATEGORY_LABELS[event.category]}</span>
                        {event.location && (
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                            <span className="truncate">{event.location}</span>
                          </span>
                        )}
                        {event.repeat === "weekly" && (
                          <span className="inline-flex items-center gap-1">
                            <Repeat aria-hidden="true" className="size-3.5" />
                            Weekly
                          </span>
                        )}
                        {ended && <span>Finished</span>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-sm">
              <Link href="/schedule" className="font-medium text-accent underline">
                Open Schedule
              </Link>
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="deadlines-heading">
        <h2 id="deadlines-heading" className={sectionTitle}>
          Upcoming Deadlines
        </h2>
        {shown.length === 0 ? (
          <EmptyState
            as="h3"
            title={deadlines.length === 0 ? "Nothing due yet." : "Everything is done."}
            description={
              deadlines.length === 0
                ? "Deadlines that are coming up soon will show up here."
                : "No open deadlines. New ones will show up here."
            }
            action={
              <Link href="/deadlines" className={buttonClasses("secondary")}>
                Go to Deadlines
              </Link>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {shown.map((deadline) => {
                const overdue = overdueIds.has(deadline.id);
                return (
                  <li key={deadline.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{deadline.title}</p>
                      <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Clock aria-hidden="true" className="size-3.5" />
                          <span className={overdue ? "font-medium text-danger" : ""}>
                            {overdue && "Overdue · "}
                            {relativeDayLabel(deadline.due_date, today)}
                          </span>
                          {deadline.due_time && <span className="font-mono">{deadline.due_time.slice(0, 5)}</span>}
                        </span>
                        <span className={deadline.priority === "high" ? "font-medium text-danger" : ""}>
                          {PRIORITY_LABELS[deadline.priority]} priority
                        </span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-sm">
              <Link href="/deadlines" className="font-medium text-accent underline">
                {open.length > shown.length ? `View all ${open.length} open deadlines` : "Open Deadlines"}
              </Link>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
