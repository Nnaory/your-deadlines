-- =============================================================================
-- Initial schema (v1 / MVP)
-- See docs/DATABASE.md §16 "Implementation decisions (v1)" for the rationale.
--
-- Ownership chain:  auth.users -> semesters -> courses -> meetings -> attendance
--                                         \-> schedules
--                                         \-> deadlines
--                               courses   -> files (optionally linked to a meeting)
--
-- Conventions
--   * uuid primary keys (gen_random_uuid), created_at / updated_at timestamptz
--   * small fixed value sets use text + CHECK instead of enums, so values can be
--     added or removed later with a plain constraint change
--   * user_id is stored only on semesters / user_settings; deeper tables reach
--     the owner through their parent (no duplicated ownership columns)
--   * every table has RLS; anon has no access at all
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Shared: updated_at trigger
-- -----------------------------------------------------------------------------
create schema if not exists private;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- semesters
-- -----------------------------------------------------------------------------
create table public.semesters (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  number      smallint not null check (number between 1 and 20),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint semesters_user_number_key unique (user_id, number),
  -- target for composite FKs that must stay within one user
  constraint semesters_id_user_key unique (id, user_id)
);

comment on table public.semesters is 'One academic semester of a user. Root of all academic data.';

-- -----------------------------------------------------------------------------
-- user_settings: per-user preferences, currently only the active semester
-- -----------------------------------------------------------------------------
create table public.user_settings (
  user_id             uuid primary key default auth.uid()
                      references auth.users (id) on delete cascade,
  active_semester_id  uuid,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- the active semester must belong to the same user
  constraint user_settings_active_semester_fkey
    foreign key (active_semester_id, user_id)
    references public.semesters (id, user_id)
    on delete set null (active_semester_id)
);

create index user_settings_active_semester_idx
  on public.user_settings (active_semester_id);

comment on table public.user_settings is 'Per-user preferences. active_semester_id restores the last used semester.';

-- -----------------------------------------------------------------------------
-- courses
-- -----------------------------------------------------------------------------
create table public.courses (
  id           uuid primary key default gen_random_uuid(),
  semester_id  uuid not null references public.semesters (id) on delete cascade,
  name         text not null check (char_length(btrim(name)) between 1 and 200),
  code         text not null check (char_length(btrim(code)) between 1 and 50),
  sks          smallint not null check (sks between 0 and 24),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint courses_semester_code_key unique (semester_id, code)
);

comment on table public.courses is 'A course within one semester. Same subject in another semester is a separate row.';

-- -----------------------------------------------------------------------------
-- meetings: numbered sessions of a course
-- -----------------------------------------------------------------------------
create table public.meetings (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  number      smallint not null check (number between 1 and 100),
  date        date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint meetings_course_number_key unique (course_id, number),
  -- target for files.(meeting_id, course_id)
  constraint meetings_id_course_key unique (id, course_id)
);

comment on table public.meetings is 'Numbered meeting of a course. Number is unique per course.';

-- -----------------------------------------------------------------------------
-- attendance: one row per meeting once recorded (no row = not recorded yet)
-- -----------------------------------------------------------------------------
create table public.attendance (
  meeting_id  uuid primary key references public.meetings (id) on delete cascade,
  status      text not null check (status in ('present', 'absent')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.attendance is 'Attendance for a meeting. Illness/permission count as absent.';

-- -----------------------------------------------------------------------------
-- schedules: time-based activities, optionally repeating weekly
--   one-off : happens on `date`
--   weekly  : happens every week on the weekday of `date`, starting at `date`,
--             until `repeat_until` (inclusive) or indefinitely when null
-- -----------------------------------------------------------------------------
create table public.schedules (
  id            uuid primary key default gen_random_uuid(),
  semester_id   uuid not null references public.semesters (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  category      text not null default 'other'
                check (category in ('class', 'study', 'other')),
  location      text check (char_length(location) <= 200),
  notes         text check (char_length(notes) <= 5000),
  date          date not null,
  start_time    time not null,
  end_time      time not null,
  repeat        text not null default 'none'
                check (repeat in ('none', 'weekly')),
  repeat_until  date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint schedules_time_order_chk check (end_time > start_time),
  constraint schedules_repeat_until_chk check (
    repeat_until is null or (repeat = 'weekly' and repeat_until >= date)
  )
);

create index schedules_semester_date_idx on public.schedules (semester_id, date);

comment on table public.schedules is 'Schedule events. Weekly events repeat on the weekday of date.';

-- -----------------------------------------------------------------------------
-- deadlines
-- -----------------------------------------------------------------------------
create table public.deadlines (
  id           uuid primary key default gen_random_uuid(),
  semester_id  uuid not null references public.semesters (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  due_date     date not null,
  due_time     time,
  priority     text not null default 'medium'
               check (priority in ('low', 'medium', 'high')),
  is_done      boolean not null default false,
  notes        text check (char_length(notes) <= 5000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index deadlines_semester_due_idx on public.deadlines (semester_id, due_date);

comment on table public.deadlines is 'Things to finish by a date (time optional). Independent from files.';

-- -----------------------------------------------------------------------------
-- files: external links (Google Drive), organized by course + category
-- -----------------------------------------------------------------------------
create table public.files (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  meeting_id  uuid,
  category    text not null check (category in ('material', 'task', 'summary')),
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  url         text not null check (url ~* '^https?://' and char_length(url) <= 2048),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- an optional meeting link must point to a meeting of the same course
  constraint files_meeting_fkey
    foreign key (meeting_id, course_id)
    references public.meetings (id, course_id)
    on delete set null (meeting_id)
);

create index files_course_category_idx on public.files (course_id, category);
create index files_meeting_idx on public.files (meeting_id) where meeting_id is not null;

comment on table public.files is 'External file links. The app stores URLs only, never file contents.';

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
create trigger set_updated_at before update on public.semesters
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.user_settings
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.courses
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.meetings
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.attendance
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.schedules
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.deadlines
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.files
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Ownership helpers for RLS
-- Live in the non-exposed `private` schema, so they cannot be called through
-- the Data API. SECURITY DEFINER avoids evaluating nested RLS on every join.
-- -----------------------------------------------------------------------------
create or replace function private.owns_semester(p_semester_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.semesters s
    where s.id = p_semester_id
      and s.user_id = (select auth.uid())
  );
$$;

create or replace function private.owns_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.courses c
    join public.semesters s on s.id = c.semester_id
    where c.id = p_course_id
      and s.user_id = (select auth.uid())
  );
$$;

create or replace function private.owns_meeting(p_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.meetings m
    join public.courses c on c.id = m.course_id
    join public.semesters s on s.id = c.semester_id
    where m.id = p_meeting_id
      and s.user_id = (select auth.uid())
  );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon;
grant execute on function private.owns_semester(uuid) to authenticated;
grant execute on function private.owns_course(uuid) to authenticated;
grant execute on function private.owns_meeting(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Privileges: authenticated only, never anon
-- -----------------------------------------------------------------------------
revoke all on
  public.semesters, public.user_settings, public.courses, public.meetings,
  public.attendance, public.schedules, public.deadlines, public.files
from anon, authenticated;

grant select, insert, update, delete on
  public.semesters, public.user_settings, public.courses, public.meetings,
  public.attendance, public.schedules, public.deadlines, public.files
to authenticated;

-- -----------------------------------------------------------------------------
-- Row-Level Security
-- -----------------------------------------------------------------------------
alter table public.semesters     enable row level security;
alter table public.user_settings enable row level security;
alter table public.courses       enable row level security;
alter table public.meetings      enable row level security;
alter table public.attendance    enable row level security;
alter table public.schedules     enable row level security;
alter table public.deadlines     enable row level security;
alter table public.files         enable row level security;

create policy "Users manage their own semesters" on public.semesters
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their own settings" on public.user_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage courses in their semesters" on public.courses
  for all to authenticated
  using (private.owns_semester(semester_id))
  with check (private.owns_semester(semester_id));

create policy "Users manage meetings of their courses" on public.meetings
  for all to authenticated
  using (private.owns_course(course_id))
  with check (private.owns_course(course_id));

create policy "Users manage attendance of their meetings" on public.attendance
  for all to authenticated
  using (private.owns_meeting(meeting_id))
  with check (private.owns_meeting(meeting_id));

create policy "Users manage schedules in their semesters" on public.schedules
  for all to authenticated
  using (private.owns_semester(semester_id))
  with check (private.owns_semester(semester_id));

create policy "Users manage deadlines in their semesters" on public.deadlines
  for all to authenticated
  using (private.owns_semester(semester_id))
  with check (private.owns_semester(semester_id));

create policy "Users manage files of their courses" on public.files
  for all to authenticated
  using (private.owns_course(course_id))
  with check (private.owns_course(course_id));
