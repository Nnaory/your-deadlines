-- =============================================================================
-- create_semester: create a semester with its courses in one transaction and
-- make it the active semester.
--
-- SECURITY INVOKER: runs as the calling user, so the RLS policies on
-- semesters, courses and user_settings still apply. The function only exists
-- to make the three inserts atomic (no semester without courses on failure).
--
-- p_courses: JSON array of {"name": text, "code": text, "sks": int}.
-- Column CHECK / UNIQUE constraints do the value validation.
-- =============================================================================

create or replace function public.create_semester(p_number smallint, p_courses jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_semester_id uuid;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  if p_courses is null
     or jsonb_typeof(p_courses) <> 'array'
     or jsonb_array_length(p_courses) = 0 then
    raise exception 'A semester needs at least one course' using errcode = '22023';
  end if;

  if jsonb_array_length(p_courses) > 30 then
    raise exception 'A semester can have at most 30 courses' using errcode = '22023';
  end if;

  insert into public.semesters (user_id, number)
  values (v_user, p_number)
  returning id into v_semester_id;

  insert into public.courses (semester_id, name, code, sks)
  select
    v_semester_id,
    btrim(c ->> 'name'),
    btrim(c ->> 'code'),
    (c ->> 'sks')::smallint
  from jsonb_array_elements(p_courses) as c;

  insert into public.user_settings (user_id, active_semester_id)
  values (v_user, v_semester_id)
  on conflict (user_id) do update
    set active_semester_id = excluded.active_semester_id;

  return v_semester_id;
end;
$$;

comment on function public.create_semester(smallint, jsonb) is
  'Creates a semester with its courses atomically and sets it active. Runs with the caller''s RLS.';

revoke all on function public.create_semester(smallint, jsonb) from public, anon;
grant execute on function public.create_semester(smallint, jsonb) to authenticated;
