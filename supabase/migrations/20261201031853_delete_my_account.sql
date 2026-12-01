-- =============================================================================
-- delete_my_account: lets a signed-in user delete their own account.
-- Decision: docs/V1_1_PLAN.md section 3 (option B, no service-role key needed).
--
-- Deleting the row in auth.users removes everything of the user through the
-- existing `on delete cascade` chain (semesters, courses, meetings, attendance,
-- schedules, deadlines, files, user_settings, profiles, notes) and Auth's own
-- sessions and identities. Nothing is archived.
--
-- The profile photo is an object in Storage. SQL must not delete Storage objects
-- directly, so the app removes the objects through the Storage API BEFORE it
-- calls this function.
--
-- SECURITY DEFINER because a normal user may not touch auth.users. Safety:
--   * no arguments: it can only ever delete the caller's own row (auth.uid()),
--   * search_path is fixed to empty and every name is schema-qualified,
--   * execute is granted to `authenticated` only (revoked from public and anon).
-- =============================================================================

create or replace function public.delete_my_account()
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

  delete from auth.users where id = v_user;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the calling user (auth.users) and, by cascade, all of their data. Remove the avatar objects from Storage first.';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
