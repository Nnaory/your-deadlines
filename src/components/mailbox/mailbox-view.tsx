"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, Info, Mail, MailOpen, Sparkles, Trash2, Wrench } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoaderBlock } from "@/components/ui/loader";
import { StatusMessage, useStatusMessage } from "@/components/ui/status-message";
import { useServerUpdate } from "@/components/ui/use-server-update";
import type { MailKind, MailMessage } from "@/lib/data/mailbox";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { localNow, subscribeMinute } from "@/lib/schedule/local";
import { deleteMessageAction, markMessageReadAction } from "./actions";

const KIND: Record<MailKind, { key: MessageKey; icon: typeof Info }> = {
  update: { key: "mb.kindUpdate", icon: Sparkles },
  maintenance: { key: "mb.kindMaintenance", icon: Wrench },
  info: { key: "mb.kindInfo", icon: Info },
};

/** The local calendar day of a timestamp ("YYYY-MM-DD"). */
function localDay(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Inside the mailbox popup: the list (newest first) and the open message. Wider screens: side by side.
 * Small screens: the message replaces the list, with a Back button. Opening a message marks it read. The body is plain text:
 * line breaks are kept and nothing becomes a link or markup.
 */
export function MailboxView({ messages }: { messages: MailMessage[] }) {
  const { t, fmt, language } = useT();
  // Dates are shown in the user's own time zone, so they are drawn only in the browser.
  const nowText = useSyncExternalStore(subscribeMinute, localNow, () => null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [readNow, setReadNow] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<MailMessage | null>(null);
  const [, startTransition] = useTransition();
  const status = useStatusMessage();
  const serverUpdate = useServerUpdate(messages);

  if (!nowText) return <LoaderBlock className="h-40" />;

  const text = (m: MailMessage) => ({
    title: language === "id" && m.title_id ? m.title_id : m.title_en,
    body: language === "id" && m.body_id ? m.body_id : m.body_en,
  });
  const isUnread = (m: MailMessage) => m.read_at === null && !readNow.has(m.id);
  const open = messages.find((m) => m.id === openId) ?? null;

  function choose(m: MailMessage) {
    setOpenId(m.id);
    if (isUnread(m)) {
      setReadNow((s) => new Set(s).add(m.id));
      startTransition(async () => {
        await markMessageReadAction(m.id).catch(() => undefined);
      });
    }
    // Move to the message (on small screens it replaces the list).
    requestAnimationFrame(() => document.getElementById("mail-open-title")?.focus({ preventScroll: true }));
  }

  if (messages.length === 0) {
    return (
      <>
        <EmptyState as="h3" title={t("mb.empty")} description={t("mb.emptyBody")} />
        <StatusMessage message={status.message} />
      </>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[17rem_minmax(0,1fr)] md:items-start">
      <section aria-labelledby="mail-list-title" className={open ? "max-md:hidden" : ""}>
        <h3 id="mail-list-title" className="sr-only">
          {t("mb.list")}
        </h3>
        <ul className="max-h-[55dvh] divide-y divide-line overflow-y-auto rounded-md border border-line bg-surface">
          {messages.map((m) => {
            const unread = isUnread(m);
            const kind = KIND[m.kind];
            const KindIcon = kind.icon;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => choose(m)}
                  aria-current={m.id === openId ? "true" : undefined}
                  className={`flex w-full min-h-16 items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-hover ${m.id === openId ? "bg-selected" : ""}`}
                >
                  {unread ? (
                    <Mail aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-accent" strokeWidth={2} />
                  ) : (
                    <MailOpen aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-ink-secondary" strokeWidth={1.75} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 text-caption text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <KindIcon aria-hidden="true" className="size-3.5" />
                        {t(kind.key)}
                      </span>
                      <span className="font-mono">{fmt.short(localDay(m.created_at))}</span>
                      {unread && <span className="inline-flex h-5 items-center gap-1 rounded-xs bg-accent-soft px-1.5 font-medium text-accent-soft-text"><span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />{t("mb.unreadMark")}</span>}
                    </span>
                    <span className={`mt-0.5 block truncate ${unread ? "font-semibold" : ""}`}>{text(m).title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <StatusMessage message={status.message} />
      </section>

      <section aria-labelledby={open ? "mail-open-title" : undefined} className={open ? "" : "max-md:hidden"}>
        {open ? (
          <article className="max-h-[55dvh] overflow-y-auto rounded-md border border-line bg-surface p-5">
            <button type="button" onClick={() => setOpenId(null)} className={buttonClasses("ghost", "-ml-3 mb-2 flex w-fit md:hidden")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t("mb.back")}
            </button>
            <p className="mb-1 inline-flex items-center gap-1.5 text-label text-link">
              {(() => {
                const KindIcon = KIND[open.kind].icon;
                return <KindIcon aria-hidden="true" className="size-3.5" />;
              })()}
              {t(KIND[open.kind].key)}
            </p>
            <h3 id="mail-open-title" tabIndex={-1} className="font-display text-h2 outline-none">
              {text(open).title}
            </h3>
            <p className="mt-1 text-body text-ink-secondary">
              {t("mb.fromDev")} · <span className="font-mono">{fmt.long(localDay(open.created_at))}</span>
            </p>
            <div className="mt-5 text-base leading-relaxed break-words whitespace-pre-wrap">{text(open).body}</div>
            <div className="mt-6 border-t border-line pt-4">
              <button type="button" onClick={() => setDeleting(open)} className={buttonClasses("danger-outline")}>
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t("mb.delete")}
              </button>
            </div>
          </article>
        ) : (
          <p className="rounded-md border border-dashed border-line-strong bg-surface p-5 text-body text-ink-secondary">{t("mb.chooseHint")}</p>
        )}
      </section>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("mb.deleteTitle")}
        description={t("mb.deleteBody")}
        confirmLabel={t("mb.deleteConfirm")}
        onConfirm={async () => {
          if (!deleting) return;
          const target = deleting;
          const wait = serverUpdate.begin();
          const result = await deleteMessageAction(target.id).catch(() => ({ ok: false as const }));
          if (!result.ok) return t("mb.deleteFailed");
          await wait();
          if (openId === target.id) setOpenId(null);
          status.show(t("mb.deleted"));
        }}
      />
    </div>
  );
}
