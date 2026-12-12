-- =============================================================================
-- deadlines.completed_at: when a deadline was marked done (docs/V1_2_PLAN.md
-- section 5.3, decision 5). Used by the semester statistics for "finished on
-- time" and "finished late".
--
-- Forward only: deadlines that were done before this migration keep null and
-- are shown as "finished (time unknown)", never as late or on time.
--
-- The database sets it, so every way of marking a deadline done is covered and
-- the value cannot be chosen by the client:
--   * marked done (insert done, or open -> done): now()
--   * marked open again: null
--   * any other change keeps the stored value
-- =============================================================================

alter table public.deadlines add column completed_at timestamptz;

comment on column public.deadlines.completed_at is
  'When the deadline was marked done. Null when open, or when it was done before v1.2 (time unknown).';

create or replace function private.set_deadline_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.completed_at := case when new.is_done then now() else null end;
  elsif new.is_done and not old.is_done then
    new.completed_at := now();
  elsif not new.is_done then
    new.completed_at := null;
  else
    new.completed_at := old.completed_at;
  end if;
  return new;
end;
$$;

revoke all on function private.set_deadline_completed_at() from public, anon, authenticated;

create trigger set_deadline_completed_at
  before insert or update on public.deadlines
  for each row execute function private.set_deadline_completed_at();
