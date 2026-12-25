"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";
import { addDays } from "@/lib/schedule/dates";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { occurrencesInRange, shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";

/** The next class of a course in the coming two weeks, read with the device clock (the server never reads the clock). */
export function useNextClass(courseId: string | null, events: ScheduleEvent[]): string | null {
  const { t, fmt } = useT();
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  if (!courseId || !nowText) return null;
  const today = nowText.slice(0, 10);
  const time = nowText.slice(11, 16);
  const next = occurrencesInRange(
    events.filter((event) => event.course_id === courseId),
    today,
    addDays(today, 14),
  ).find((o) => o.date > today || o.event.end_time.slice(0, 5) > time);
  return next
    ? `${fmt.relative(next.date, today)}, ${shortTime(next.event.start_time)}–${shortTime(next.event.end_time)}${
        next.event.location ? ` · ${next.event.location}` : ""
      }`
    : t("course.panelNoClass");
}

export function NextClass({ courseId, events }: { courseId: string; events: ScheduleEvent[] }) {
  return <>{useNextClass(courseId, events) ?? "…"}</>;
}