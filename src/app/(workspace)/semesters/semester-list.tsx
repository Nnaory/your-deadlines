"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Pencil, Trash2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import { useT } from "@/lib/i18n/client";
import type { SemesterSummary } from "@/lib/data/semesters";
import { LIMITS } from "@/lib/validation/academic";
import { UNEXPECTED_ERROR } from "@/lib/validation/form-result";
import { deleteSemesterAction, updateSemesterAction } from "@/app/semesters/actions";
import { switchSemester } from "../actions";

type SemesterListProps = {
  semesters: SemesterSummary[];
  activeId: string;
};

export function SemesterList({ semesters, activeId }: SemesterListProps) {
  const { t, tp, tm } = useT();
  const [renaming, setRenaming] = useState<SemesterSummary | null>(null);
  const [deleting, setDeleting] = useState<SemesterSummary | null>(null);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const status = useStatusMessage();
  // Renaming, switching, and deleting all change this fingerprint.
  const serverUpdate = useServerUpdate(
    `${activeId}|${semesters.map((s) => `${s.id}:${s.number}`).join(",")}`,
  );

  return (
    <>
      <StatusMessage message={status.message} />

      <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
        {semesters.map((semester) => {
          const active = semester.id === activeId;
          return (
            <li key={semester.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-mono text-h3">
                  {t("semester.name", { number: semester.number })}
                  {active && (
                    <span className="inline-flex h-5 items-center rounded-xs bg-accent-soft px-1.5 font-sans text-caption font-medium text-accent-soft-text">
                      {t("sem.active")}
                    </span>
                  )}
                </p>
                <p className="text-body text-ink-secondary">
                  {tp("sem.courseCount", semester.courseCount)} ·{" "}
                  <span className="font-mono">{semester.totalSks}</span> SKS
                </p>
              </div>

              <div className="flex items-center gap-1">
                {!active && (
                  <button
                    type="button"
                    disabled={switchingId !== null}
                    onClick={() => {
                      setSwitchingId(semester.id);
                      startTransition(async () => {
                        try {
                          const wait = serverUpdate.begin();
                          await switchSemester(semester.id);
                          await wait();
                          status.show(t("sem.switched", { number: semester.number }));
                        } finally {
                          setSwitchingId(null);
                        }
                      });
                    }}
                    className={buttonClasses("secondary")}
                  >
                    {switchingId === semester.id ? t("sem.opening") : t("sem.open")}
                    <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRenaming(semester)}
                  aria-label={t("sem.changeAria", { number: semester.number })}
                  className={buttonClasses("ghost", "px-3")}
                >
                  <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(semester)}
                  aria-label={t("sem.deleteAria", { number: semester.number })}
                  className={buttonClasses("ghost", "px-3 hover:text-danger")}
                >
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={t("sem.renameTitle")}
      >
        {renaming && (
          <RenameForm
            semester={renaming}
            beginUpdate={serverUpdate.begin}
            onCancel={() => setRenaming(null)}
            onDone={(number) => {
              setRenaming(null);
              status.show(t("sem.savedAs", { number }));
            }}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("sem.deleteTitle", { number: deleting?.number ?? "" })}
        description={t("sem.deleteBody", { count: deleting?.courseCount ?? 0 })}
        confirmLabel={t("sem.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const wait = serverUpdate.begin();
          const result = await deleteSemesterAction(deleting.id);
          if (!result.ok) return result.error ? tm(result.error) : t("sem.deleteFailed");
          await wait();
          status.show(t("sem.deleted", { number: deleting.number }));
        }}
      />
    </>
  );
}

function RenameForm({
  semester,
  beginUpdate,
  onCancel,
  onDone,
}: {
  semester: SemesterSummary;
  beginUpdate: () => () => Promise<void>;
  onCancel: () => void;
  onDone: (number: string) => void;
}) {
  const { t, tm } = useT();
  const [number, setNumber] = useState(String(semester.number));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          try {
            const wait = beginUpdate();
            const result = await updateSemesterAction({ id: semester.id, number });
            if (result.ok) {
              await wait();
              onDone(number);
            } else {
              setError(tm(result.fieldErrors?.number ?? result.error));
            }
          } catch {
            setError(tm(UNEXPECTED_ERROR));
          }
        });
      }}
    >
      <Field
        label={t("sem.numberLabel")}
        type="number"
        inputMode="numeric"
        min={LIMITS.semesterNumber.min}
        max={LIMITS.semesterNumber.max}
        value={number}
        onChange={(event) => setNumber(event.target.value)}
        error={error}
        className="max-w-40"
      />
      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={pending} className={buttonClasses("secondary")}>
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={pending} className={buttonClasses("primary")}>
          {pending ? t("common.saving") : t("common.saveChanges")}
        </button>
      </div>
    </form>
  );
}
