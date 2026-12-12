-- =============================================================================
-- AI chat (docs/V1_2_PLAN.md section 7).
--
-- * user_settings.ai_enabled: off by default. The user turns it on in Settings
--   after reading what is sent to the AI provider.
-- * chat_usage: questions per user per day, the day in Asia/Jakarta
--   (decision 6). 10 questions a day.
-- * begin_chat_question() / finish_chat_question(ok): the server route calls
--   begin before it asks the AI and finish afterwards. Only a finished answer
--   counts, so a failure on our side never costs a question, and there is no
--   function that can give questions back. begin also allows one question at a
--   time per user (a lock that expires after 2 minutes), so parallel requests
--   cannot get past the limit.
-- * reset_my_data() now also turns the AI chat off. Chat usage and the mailbox
--   are kept by a reset, so a reset cannot be used to get more questions.
-- =============================================================================

alter table public.user_settings add column ai_enabled boolean not null default false;
comment on column public.user_settings.ai_enabled is 'The user turned the AI chat on (opt-in). Off by default and after a reset.';

create table public.chat_usage (
  user_id      uuid not null references auth.users (id) on delete cascade,
  day          date not null,
  count        integer not null default 0 check (count between 0 and 1000),
  busy_until   timestamptz,
  constraint chat_usage_pkey primary key (user_id, day)
);

comment on table public.chat_usage is 'AI chat questions answered per user per day (Asia/Jakarta). Written only by the chat functions.';

revoke all on public.chat_usage from anon, authenticated;
grant select on public.chat_usage to authenticated;
alter table public.chat_usage enable row level security;

create policy "Users read their own chat usage" on public.chat_usage
  for select to authenticated
  using (user_id = (select auth.uid()));

-- The daily limit. The app has the same number in src/lib/ai/limits.ts.
create or replace function private.chat_daily_limit()
returns integer
language sql
immutable
set search_path = ''
as $$ select 10 $$;

create or replace function private.chat_today()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

revoke all on function private.chat_daily_limit() from public, anon;
revoke all on function private.chat_today() from public, anon;
grant execute on function private.chat_daily_limit() to authenticated;
grant execute on function private.chat_today() to authenticated;

-- Questions left today for the caller (0 to 10).
create or replace function public.chat_questions_left()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select greatest(0, private.chat_daily_limit() - coalesce((
    select count from public.chat_usage where user_id = (select auth.uid()) and day = private.chat_today()
  ), 0));
$$;

-- Starts a question. Returns 'ok', 'limit' (no questions left today), or 'busy' (another question is running).
create or replace function public.begin_chat_question()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.chat_usage;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  insert into public.chat_usage (user_id, day) values (v_user, private.chat_today())
  on conflict (user_id, day) do nothing;
  select * into v_row from public.chat_usage where user_id = v_user and day = private.chat_today() for update;
  if v_row.count >= private.chat_daily_limit() then
    return 'limit';
  end if;
  if v_row.busy_until is not null and v_row.busy_until > now() then
    return 'busy';
  end if;
  update public.chat_usage set busy_until = now() + interval '2 minutes' where user_id = v_user and day = v_row.day;
  return 'ok';
end;
$$;

-- Ends a question. p_ok = true counts it (an answer was given, also a polite refusal).
-- Returns the questions left today.
create or replace function public.finish_chat_question(p_ok boolean)
returns integer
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
  update public.chat_usage
  set busy_until = null,
      count = case when p_ok then least(count + 1, private.chat_daily_limit()) else count end
  where user_id = v_user and day = private.chat_today();
  return public.chat_questions_left();
end;
$$;

revoke all on function public.chat_questions_left() from public, anon;
revoke all on function public.begin_chat_question() from public, anon;
revoke all on function public.finish_chat_question(boolean) from public, anon;
grant execute on function public.chat_questions_left() to authenticated;
grant execute on function public.begin_chat_question() to authenticated;
grant execute on function public.finish_chat_question(boolean) to authenticated;

-- Reset account: as before, and the AI chat goes back to off (decision 2).
create or replace function public.reset_my_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  update public.user_settings set active_semester_id = null, ai_enabled = false where user_id = v_user;
  delete from public.semesters where user_id = v_user;
  delete from public.notes where user_id = v_user;
  delete from public.profiles where user_id = v_user;
end;
$$;
