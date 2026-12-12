-- =============================================================================
-- Schedule, attendance, and file links connected (docs/V1_2_PLAN.md section 4).
--
-- A class event (category `class` with a course) can be checked off per day.
-- A check remembers "this occurrence of this event happened, and it was
-- meeting number N of the course". The attendance and the optional file links
-- are saved on the meeting itself, so they show up everywhere as before.
--
-- Owner-approved exception to FEATURES.md section 12: the link is made only
-- when the user saves the presence box. Deadlines stay separate.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Is `p_date` a real day of the event? One-off: its date. Weekly: its date or
-- every 7 days after, up to repeat_until (inclusive).
-- -----------------------------------------------------------------------------
create or replace function private.is_occurrence(p_date date, p_event_date date, p_repeat text, p_repeat_until date)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_date is not null and p_date >= p_event_date and case
    when p_repeat = 'weekly' then (p_date - p_event_date) % 7 = 0 and (p_repeat_until is null or p_date <= p_repeat_until)
    else p_date = p_event_date
  end;
$$;

create or replace function private.owns_schedule(p_schedule_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.schedules e
    join public.semesters s on s.id = e.semester_id
    where e.id = p_schedule_id
      and s.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_occurrence(date, date, text, date) from public, anon;
revoke all on function private.owns_schedule(uuid) from public, anon;
grant execute on function private.is_occurrence(date, date, text, date) to authenticated;
grant execute on function private.owns_schedule(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- schedule_checks: one row per checked occurrence
-- -----------------------------------------------------------------------------
create table public.schedule_checks (
  schedule_id      uuid not null references public.schedules (id) on delete cascade,
  occurrence_date  date not null,
  meeting_id       uuid references public.meetings (id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint schedule_checks_pkey primary key (schedule_id, occurrence_date),
  -- a meeting is checked by at most one occurrence
  constraint schedule_checks_meeting_key unique (meeting_id)
);

comment on table public.schedule_checks is
  'A checked occurrence of a class event and the meeting it was. Attendance and files live on the meeting.';

-- The rules a check must follow, also for direct writes (not only through the function):
-- the event is a class with a course, the day is a real occurrence, and the meeting
-- belongs to the event''s course. Security definer: it reads rows by id only.
create or replace function private.check_schedule_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  e record;
begin
  select category, course_id, date, repeat, repeat_until into e from public.schedules where id = new.schedule_id;
  if not found then
    raise exception 'Event not found' using errcode = '23503';
  end if;
  if e.category <> 'class' or e.course_id is null then
    raise exception 'Only a class with a course can be checked' using errcode = '23514';
  end if;
  if not private.is_occurrence(new.occurrence_date, e.date, e.repeat, e.repeat_until) then
    raise exception 'Not a day of this event' using errcode = '23514';
  end if;
  if new.meeting_id is not null and not exists (
    select 1 from public.meetings m where m.id = new.meeting_id and m.course_id = e.course_id
  ) then
    raise exception 'The meeting belongs to another course' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger check_schedule_check
  before insert or update on public.schedule_checks
  for each row execute function private.check_schedule_check();

-- When an event changes, checks that no longer fit go away (attendance and files stay):
-- a new course or a category other than class removes all of them; a new date or
-- repeat removes the days that are no longer days of the event.
create or replace function private.prune_schedule_checks()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category <> 'class' or new.course_id is distinct from old.course_id then
    delete from public.schedule_checks where schedule_id = new.id;
  elsif new.date <> old.date or new.repeat <> old.repeat or new.repeat_until is distinct from old.repeat_until then
    delete from public.schedule_checks c
    where c.schedule_id = new.id
      and not private.is_occurrence(c.occurrence_date, new.date, new.repeat, new.repeat_until);
  end if;
  return null;
end;
$$;

create trigger prune_schedule_checks
  after update of category, course_id, date, repeat, repeat_until on public.schedules
  for each row execute function private.prune_schedule_checks();

revoke all on function private.check_schedule_check() from public, anon, authenticated;
revoke all on function private.prune_schedule_checks() from public, anon, authenticated;

revoke all on public.schedule_checks from anon, authenticated;
grant select, insert, update, delete on public.schedule_checks to authenticated;
alter table public.schedule_checks enable row level security;

create policy "Users manage checks of their events" on public.schedule_checks
  for all to authenticated
  using (private.owns_schedule(schedule_id))
  with check (private.owns_schedule(schedule_id));

-- -----------------------------------------------------------------------------
-- record_class_attendance: the presence box, all or nothing.
--   * sets (or changes) the attendance of the meeting,
--   * gives the meeting the occurrence date when it has none,
--   * checks the occurrence (or moves the check to another meeting),
--   * adds up to 5 file links of the meeting (category, title, url).
-- SECURITY INVOKER: row-level security applies to every statement.
-- The app allows it only once the class has started (the clock is the user''s).
-- The database refuses days clearly in the future as a second guard.
-- -----------------------------------------------------------------------------
create or replace function public.record_class_attendance(
  p_schedule_id uuid,
  p_occurrence_date date,
  p_meeting_id uuid,
  p_status text,
  p_files jsonb default '[]'::jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_course uuid;
  v_files jsonb := coalesce(p_files, '[]'::jsonb);
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('present', 'absent') then
    raise exception 'Status must be present or absent' using errcode = '22023';
  end if;
  if jsonb_typeof(v_files) <> 'array' then
    raise exception 'Files must be a list' using errcode = '22023';
  end if;
  if jsonb_array_length(v_files) > 5 then
    raise exception 'At most 5 file links at once' using errcode = '22023';
  end if;
  -- one day of slack for time zones ahead of UTC
  if p_occurrence_date > (now() at time zone 'utc')::date + 1 then
    raise exception 'This class has not happened yet' using errcode = '22023';
  end if;

  select course_id into v_course from public.schedules
  where id = p_schedule_id and category = 'class' and course_id is not null;
  if v_course is null then
    raise exception 'Not a class with a course' using errcode = '22023';
  end if;
  if not exists (select 1 from public.meetings where id = p_meeting_id and course_id = v_course) then
    raise exception 'The meeting is not a meeting of this course' using errcode = '22023';
  end if;

  insert into public.attendance (meeting_id, status) values (p_meeting_id, p_status)
  on conflict (meeting_id) do update set status = excluded.status;

  update public.meetings set date = p_occurrence_date where id = p_meeting_id and date is null;

  insert into public.schedule_checks (schedule_id, occurrence_date, meeting_id)
  values (p_schedule_id, p_occurrence_date, p_meeting_id)
  on conflict (schedule_id, occurrence_date) do update set meeting_id = excluded.meeting_id;

  insert into public.files (course_id, meeting_id, category, title, url)
  select v_course, p_meeting_id, f ->> 'category', btrim(f ->> 'title'), btrim(f ->> 'url')
  from jsonb_array_elements(v_files) as f;
end;
$$;

comment on function public.record_class_attendance(uuid, date, uuid, text, jsonb) is
  'Presence box of a class event: attendance, meeting date, check, and up to 5 file links, in one transaction.';

revoke all on function public.record_class_attendance(uuid, date, uuid, text, jsonb) from public, anon;
grant execute on function public.record_class_attendance(uuid, date, uuid, text, jsonb) to authenticated;
