"use client";

import { useRef, useState, useTransition } from "react";
import { FileUp, Repeat } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import type { Course } from "@/lib/data/courses";
import type { Msg } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { ICS_LIMITS, eventKey, matchCourse, parseIcs, type ImportEvent, type SkippedEvent } from "@/lib/schedule/ics";
import { shortTime, type ScheduleEvent } from "@/lib/schedule/occurrences";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/validation/schedule";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { importSchedulesAction } from "./actions";

type Row = {
  id: number;
  event: ImportEvent;
  selected: boolean;
  duplicate: boolean;
  category: string;
  course_id: string;
};

type Parsed = { fileName: string; rows: Row[]; skipped: SkippedEvent[] };

type ScheduleImportProps = {
  open: boolean;
  onClose: () => void;
  semesterId: string;
  courses: Course[];
  existing: ScheduleEvent[];
  onImported: (count: number) => void;
};

/** Import events from a calendar file: choose the file, check the preview, confirm. */
export function ScheduleImport({ open, onClose, semesterId, courses, existing, onImported }: ScheduleImportProps) {
  const { t, tp, tm, fmt } = useT();
  const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [error, setError] = useState<Msg | null>(null);
  const [zone, setZone] = useState("");
  const [pending, startTransition] = useTransition();

  function close() {
    if (pending) return;
    setParsed(null);
    setError(null);
    onClose();
  }

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);

    if (file.size > ICS_LIMITS.maxBytes) {
      setParsed(null);
      setError({ key: "imp.errTooLarge" });
      return;
    }
    const text = await file.text();
    const userZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setZone(userZone);
    const result = parseIcs(text, userZone);
    if (result.error) {
      setParsed(null);
      setError(result.error);
      return;
    }

    const known = new Set(existing.map(eventKey));
    const rows: Row[] = result.events.map((ev, id) => {
      const duplicate = known.has(eventKey({ title: ev.title, date: ev.date, start_time: ev.start_time, end_time: ev.end_time }));
      return { id, event: ev, duplicate, selected: !duplicate, category: "class", course_id: matchCourse(ev.title, courses) };
    });
    setParsed({ fileName: file.name, rows, skipped: result.skipped });
  }

  function update(id: number, patch: Partial<Row>) {
    setParsed((current) => (current ? { ...current, rows: current.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) } : current));
  }

  function setAll(selected: boolean) {
    setParsed((current) => (current ? { ...current, rows: current.rows.map((r) => ({ ...r, selected })) } : current));
  }

  const chosen = parsed?.rows.filter((r) => r.selected) ?? [];

  function confirm() {
    if (!parsed || chosen.length === 0) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await importSchedulesAction({
          semesterId,
          rows: chosen.map((r) => ({
            title: r.event.title,
            category: r.category,
            course_id: r.course_id,
            date: r.event.date,
            start_time: r.event.start_time,
            end_time: r.event.end_time,
            location: r.event.location,
            notes: r.event.notes,
            repeat: r.event.repeat,
            repeat_until: r.event.repeat_until,
          })),
        });
        if (result.ok) {
          setParsed(null);
          onImported(result.count);
        } else {
          setError(result.error);
        }
      } catch {
        setError(UNEXPECTED_ERROR);
      }
    });
  }

  return (
    <Dialog open={open} onClose={close} title={t("imp.title")} description={t("imp.intro")} wide>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            accept=".ics,text/calendar"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={onPick}
          />
          <button type="button" disabled={pending} onClick={() => input.current?.click()} className={buttonClasses(parsed ? "secondary" : "primary")}>
            <FileUp aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {parsed ? t("imp.chooseAnother") : t("imp.choose")}
          </button>
          {parsed && (
            <p className="text-sm text-ink-secondary">
              {t("imp.fileInfo", { name: parsed.fileName, found: parsed.rows.length, skipped: parsed.skipped.length })}
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {tm(error)}
          </p>
        )}

        {parsed && parsed.rows.length === 0 && !error && <p className="text-sm text-ink-secondary">{t("imp.empty")}</p>}

        {parsed && parsed.rows.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink-secondary">{t("imp.timeZoneNote", { zone })}</p>
              <div className="flex gap-1">
                <button type="button" onClick={() => setAll(true)} className={buttonClasses("ghost")}>
                  {t("imp.selectAll")}
                </button>
                <button type="button" onClick={() => setAll(false)} className={buttonClasses("ghost")}>
                  {t("imp.selectNone")}
                </button>
              </div>
            </div>

            <ul className="max-h-[48vh] divide-y divide-line overflow-y-auto rounded-lg border border-line">
              {parsed.rows.map((row) => {
                const { event } = row;
                return (
                  <li key={row.id} className="flex gap-3 p-3">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) => update(row.id, { selected: e.target.checked })}
                      aria-label={t("imp.rowSelect", { title: event.title })}
                      className="mt-1 size-5 shrink-0 accent-(--accent)"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{event.title}</p>
                      <p className="text-sm text-ink-secondary">
                        <span className="font-mono">
                          {shortTime(event.start_time)}–{shortTime(event.end_time)}
                        </span>{" "}
                        ·{" "}
                        {event.repeat === "weekly" ? (
                          <span className="inline-flex flex-wrap items-center gap-x-1">
                            <Repeat aria-hidden="true" className="size-3.5" />
                            {t("imp.everyDay", { day: fmt.weekday(event.date) })}
                            {event.repeat_until ? ` ${t("imp.until", { date: fmt.dayMonthYear(event.repeat_until) })}` : ""}
                            {` · ${fmt.dayMonthYear(event.date)}`}
                          </span>
                        ) : (
                          fmt.long(event.date)
                        )}
                        {event.location ? ` · ${event.location}` : ""}
                      </p>
                      {row.duplicate && <p className="text-xs font-medium text-warning">{t("imp.duplicate")}</p>}
                      {event.warnings.map((w, i) => (
                        <p key={i} className="text-xs text-ink-secondary">
                          {t("imp.note")} {tm(w)}
                        </p>
                      ))}
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <Select
                          label={t("sch.course")}
                          value={row.course_id}
                          onChange={(e) => update(row.id, { course_id: e.target.value })}
                        >
                          <option value="">{t("sch.noCourse")}</option>
                          {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                              {course.code} · {course.name}
                            </option>
                          ))}
                        </Select>
                        <Select label={t("sch.fCategory")} value={row.category} onChange={(e) => update(row.id, { category: e.target.value })}>
                          {CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {t(CATEGORY_LABELS[category])}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {parsed && parsed.skipped.length > 0 && (
          <details className="rounded-lg border border-line px-3 py-2 text-sm">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">{t("imp.skippedTitle", { count: parsed.skipped.length })}</summary>
            <ul className="mb-2 flex flex-col gap-1 text-ink-secondary">
              {parsed.skipped.map((s, i) => (
                <li key={i}>
                  <span className="font-medium text-ink">{s.title}</span> · {tm(s.reason)}
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} disabled={pending} className={buttonClasses("secondary")}>
            {t("common.cancel")}
          </button>
          {parsed && parsed.rows.length > 0 && (
            <button type="button" onClick={confirm} disabled={pending || chosen.length === 0} className={buttonClasses("primary")}>
              {pending ? t("imp.importing") : tp("imp.confirm", chosen.length)}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
