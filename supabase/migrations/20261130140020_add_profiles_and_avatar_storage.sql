-- Profile (name, bio, photo) and the private storage bucket for profile photos.
-- Decisions: docs/DATABASE.md section 17, docs/FEATURES.md 16.7.
--   * The email stays in Supabase Auth. There is no username.
--   * The photo is an uploaded image kept in a private bucket, one folder per user
--     (`<user id>/<random name>`). The app deletes the old object when the photo
--     is replaced or removed, so storage does not fill up.

-- -----------------------------------------------------------------------------
-- profiles: one row per user, created the first time the profile is saved
-- -----------------------------------------------------------------------------
create table public.profiles (
  user_id      uuid primary key default auth.uid()
               references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(btrim(display_name)) between 1 and 60),
  bio          text check (bio is null or char_length(bio) <= 500),
  avatar_path  text check (
                 avatar_path is null
                 or (char_length(avatar_path) <= 200 and avatar_path like user_id::text || '/%')
               ),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Display name, bio, and photo path of a user. The photo is an object in the private avatars bucket.';

create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users manage their own profile" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- avatars bucket: private, 300 KB per file, images only
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 307200, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A user may only touch objects in their own folder.
create policy "Users read their own avatar" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users upload their own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users replace their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete their own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
