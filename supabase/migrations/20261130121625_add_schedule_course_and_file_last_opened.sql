-- Phase 2.5 (owner approved)
--   * schedules.course_id: an event may belong to a course, so the schedule can be
--     filtered per course. Optional: study sessions and other events have none.
--     The course must be in the same semester as the event.
--   * files.last_opened_at: when the user last opened the link, for "recently opened".

-- target for the composite foreign key below
alter table public.courses
  add constraint courses_id_semester_key unique (id, semester_id);

alter table public.schedules
  add column course_id uuid;

alter table public.schedules
  add constraint schedules_course_fkey
    foreign key (course_id, semester_id)
    references public.courses (id, semester_id)
    on delete set null (course_id);

create index schedules_course_idx on public.schedules (course_id) where course_id is not null;

comment on column public.schedules.course_id is 'Optional course of the event. Must be in the same semester. Cleared when the course is deleted.';

alter table public.files
  add column last_opened_at timestamptz;

create index files_last_opened_idx on public.files (last_opened_at desc) where last_opened_at is not null;

comment on column public.files.last_opened_at is 'Set when the user opens the link from the app. Null = never opened.';
