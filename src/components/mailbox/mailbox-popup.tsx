"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { MailMessage } from "@/lib/data/mailbox";
import { useT } from "@/lib/i18n/client";
import { MailboxView } from "./mailbox-view";
import { UnreadBadge } from "./unread-badge";

/** An envelope button with the unread count. It opens the mailbox as a popup over the page. */
export function MailboxPopup({ messages }: { messages: MailMessage[] }) {
  const { t, tp } = useT();
  const [open, setOpen] = useState(false);
  const unread = messages.filter((m) => m.read_at === null).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={unread > 0 ? `${t("nav.mailbox")}, ${tp("mb.unread", unread)}` : t("nav.mailbox")}
        className="relative grid size-11 place-items-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <Mail aria-hidden="true" className="size-5" strokeWidth={1.75} />
        <UnreadBadge count={unread} label={false} className="absolute top-0.5 right-0.5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t("nav.mailbox")} description={t("mb.description")} wide>
        <MailboxView messages={messages} />
      </Dialog>
    </>
  );
}