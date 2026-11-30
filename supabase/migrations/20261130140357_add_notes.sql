-- Time notes: a personal note on a chosen date (docs/FEATURES.md 16.7).
-- Owned directly by the user (not by a semester), so notes survive semester changes.
-- Several notes per date are allowed. The newest one shows on the dashboard.

create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  note_date   date not null,
  body        text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index notes_user_date_idx on public.notes (user_id, note_date desc, created_at desc);

comment on table public.notes is 'Personal time notes of a user, written for a chosen date.';

create trigger set_updated_at before update on public.notes
  for each row execute function private.set_updated_at();

alter table public.notes enable row level security;

create policy "Users manage their own notes" on public.notes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;
