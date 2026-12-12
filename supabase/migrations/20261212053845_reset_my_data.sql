-- =============================================================================
-- reset_my_data: lets a signed-in user delete all of their data but keep the
-- account (email and password). Decision: docs/V1_2_PLAN.md section 3.
--
-- Deleted:
--   * all semesters, and through the existing `on delete cascade` chain their
--     courses, meetings, attendance, schedules, deadlines, and file links,
--   * all time notes (including their places on the wall),
--   * the profile row (name, bio, photo path).
-- Kept:
--   * the account in auth.users,
--   * user_settings with the language (a preference of the person). The active
--     semester is cleared. Later v1.2 tasks extend this function: the AI opt-in
--     goes back to off, while the chat usage and the mailbox stay.
--
-- The profile photo is an object in Storage. The app removes the objects
-- through the Storage API BEFORE it calls this function.
--
-- SECURITY INVOKER: row-level security does the work, so it can only touch the
-- caller's own rows (every table it touches allows the owner to delete).
-- No arguments, search_path fixed to empty, execute for `authenticated` only.
-- One function call is one transaction: all of it happens or none of it.
-- =============================================================================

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

  update public.user_settings set active_semester_id = null where user_id = v_user;
  delete from public.semesters where user_id = v_user;
  delete from public.notes where user_id = v_user;
  delete from public.profiles where user_id = v_user;
end;
$$;

comment on function public.reset_my_data() is
  'Deletes all data of the calling user (semesters and everything under them, notes, profile) but keeps the account and the language. Remove the avatar objects from Storage first.';

revoke all on function public.reset_my_data() from public, anon;
grant execute on function public.reset_my_data() to authenticated;
