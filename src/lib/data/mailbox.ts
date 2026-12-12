import "server-only";
import { createClient } from "@/lib/supabase/server";

export type MailKind = "update" | "maintenance" | "info";
export type MailMessage = {
  id: string;
  kind: MailKind;
  title_en: string;
  title_id: string | null;
  body_en: string;
  body_id: string | null;
  created_at: string;
  read_at: string | null;
};

/** The signed-in user's own messages, newest first. RLS returns only their copies. */
export async function listMessages(): Promise<MailMessage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mailbox_messages")
    .select("id, kind, title_en, title_id, body_en, body_id, created_at, read_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as MailMessage[];
}

/** Marks one message as read. The database function changes nothing else. */
export async function markMessageRead(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_mailbox_read", { p_id: id });
  if (error) throw error;
}

/** Deletes one message for good (the user's own copy). */
export async function deleteMessage(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("mailbox_messages").delete().eq("id", id);
  if (error) throw error;
}