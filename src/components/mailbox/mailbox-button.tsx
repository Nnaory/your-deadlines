import { listMessages } from "@/lib/data/mailbox";
import { requireUser } from "@/lib/auth";
import { MailboxPopup } from "./mailbox-popup";

/**
 * The mailbox icon in the header (desktop: next to the page clock; small screens: in the top bar).
 * The messages are read with the page, no polling. docs/V1_2_PLAN.md section 6.
 */
export async function MailboxButton() {
  await requireUser();
  return <MailboxPopup messages={await listMessages()} />;
}