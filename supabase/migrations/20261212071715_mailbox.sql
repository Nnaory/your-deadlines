-- =============================================================================
-- Mailbox: messages from the developer to the users (docs/V1_2_PLAN.md section 6).
--
-- Text only, no replies. Each user gets their own copy of a message, so a
-- message the user deletes is really removed from the database (it cannot
-- come back). New accounts get no old messages.
--
-- Users can read and delete their own messages and mark them read (through
-- mark_mailbox_read only). They cannot write or change a message. Sending is
-- done by the developer with `npm run mail:send` over the database
-- connection, never from the app and with no service key.
--
-- Reset account keeps the mailbox; delete account removes it (cascade).
-- =============================================================================

create table public.mailbox_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null default 'info' check (kind in ('update', 'maintenance', 'info')),
  title_en    text not null check (char_length(btrim(title_en)) between 1 and 120),
  title_id    text check (title_id is null or char_length(btrim(title_id)) between 1 and 120),
  body_en     text not null check (char_length(btrim(body_en)) between 1 and 2000),
  body_id     text check (body_id is null or char_length(btrim(body_id)) between 1 and 2000),
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);

create index mailbox_messages_user_created_idx on public.mailbox_messages (user_id, created_at desc);

comment on table public.mailbox_messages is
  'Messages from the developer, one copy per user. Missing Indonesian text falls back to English.';

revoke all on public.mailbox_messages from anon, authenticated;
grant select, delete on public.mailbox_messages to authenticated;
alter table public.mailbox_messages enable row level security;

create policy "Users read their own messages" on public.mailbox_messages
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users delete their own messages" on public.mailbox_messages
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Marking read is the only change a user can make. SECURITY DEFINER because the
-- table has no update grant; it only ever touches read_at of the caller's own row.
create or replace function public.mark_mailbox_read(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  update public.mailbox_messages
  set read_at = coalesce(read_at, now())
  where id = p_id and user_id = v_user;
end;
$$;

comment on function public.mark_mailbox_read(uuid) is 'Marks one of the caller''s own messages as read. Nothing else can be changed.';

revoke all on function public.mark_mailbox_read(uuid) from public, anon;
grant execute on function public.mark_mailbox_read(uuid) to authenticated;
