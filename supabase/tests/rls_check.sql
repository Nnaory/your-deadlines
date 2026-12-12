-- RLS and integrity check for the v1 schema.
-- Run: npx supabase db query --remote --yes -f supabase/tests/rls_check.sql
--
-- Everything runs inside one DO block that always ends with RAISE EXCEPTION,
-- so all test data (including the fake auth users) is rolled back.
--   success -> error message "RLS_CHECK_PASSED (<n> checks)"
--   failure -> error message "RLS_CHECK_FAILED: <reason>"

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  sem_a uuid;
  course_a uuid;
  course_a2 uuid;
  meeting_a uuid;
  meeting_a2 uuid;
  n int;
  checks int := 0;
  failed boolean;
begin
  -- fake users (as postgres)
  insert into auth.users (id, email) values
    (user_a, 'rls-a@example.test'),
    (user_b, 'rls-b@example.test');

  ---------------------------------------------------------------- user A
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.semesters (number) values (1) returning id into sem_a;
  insert into public.courses (semester_id, name, code, sks) values (sem_a, 'Algorithms', 'IF101', 3) returning id into course_a;
  insert into public.courses (semester_id, name, code, sks) values (sem_a, 'Databases', 'IF102', 3) returning id into course_a2;
  insert into public.meetings (course_id, number) values (course_a, 1) returning id into meeting_a;
  insert into public.meetings (course_id, number) values (course_a2, 1) returning id into meeting_a2;
  insert into public.attendance (meeting_id, status) values (meeting_a, 'present');
  insert into public.schedules (semester_id, title, category, date, start_time, end_time, repeat)
    values (sem_a, 'Algorithms class', 'class', '2026-12-01', '08:00', '09:40', 'weekly');
  insert into public.deadlines (semester_id, title, due_date, priority) values (sem_a, 'Essay', '2026-12-10', 'high');
  insert into public.files (course_id, meeting_id, category, title, url)
    values (course_a, meeting_a, 'material', 'Slides 1', 'https://drive.google.com/x');
  insert into public.user_settings (active_semester_id) values (sem_a);

  -- A sees own data
  select count(*) into n from public.semesters; if n <> 1 then raise exception 'RLS_CHECK_FAILED: A semesters=%', n; end if; checks := checks + 1;
  select count(*) into n from public.courses;   if n <> 2 then raise exception 'RLS_CHECK_FAILED: A courses=%', n; end if; checks := checks + 1;
  select count(*) into n from public.files;     if n <> 1 then raise exception 'RLS_CHECK_FAILED: A files=%', n; end if; checks := checks + 1;

  -- semester number unique per user
  failed := false;
  begin insert into public.semesters (number) values (1); exception when unique_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: duplicate semester number accepted'; end if; checks := checks + 1;

  -- meeting number unique per course, same number in another course is fine (already inserted above)
  failed := false;
  begin insert into public.meetings (course_id, number) values (course_a, 1); exception when unique_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: duplicate meeting number accepted'; end if; checks := checks + 1;

  -- file meeting must belong to the same course
  failed := false;
  begin
    insert into public.files (course_id, meeting_id, category, title, url)
      values (course_a, meeting_a2, 'summary', 'Wrong link', 'https://drive.google.com/y');
  exception when foreign_key_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: file linked to meeting of another course'; end if; checks := checks + 1;

  -- invalid values rejected
  failed := false;
  begin insert into public.attendance (meeting_id, status) values (meeting_a2, 'sick'); exception when check_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: attendance status "sick" accepted'; end if; checks := checks + 1;

  -- schedule may point to a course of the same semester
  insert into public.schedules (semester_id, course_id, title, category, date, start_time, end_time)
    values (sem_a, course_a, 'Algorithms lab', 'class', '2026-12-02', '10:00', '11:40');
  checks := checks + 1;

  -- ...but not to a course of another semester
  declare sem_a2 uuid; course_other uuid;
  begin
    insert into public.semesters (number) values (2) returning id into sem_a2;
    insert into public.courses (semester_id, name, code, sks) values (sem_a2, 'Other', 'IF201', 2) returning id into course_other;
    failed := false;
    begin
      insert into public.schedules (semester_id, course_id, title, category, date, start_time, end_time)
        values (sem_a, course_other, 'Wrong course', 'class', '2026-12-03', '10:00', '11:40');
    exception when foreign_key_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: schedule linked to a course of another semester'; end if; checks := checks + 1;
    delete from public.semesters where id = sem_a2;
  end;

  -- deleting the course keeps the event and clears the link
  delete from public.courses where id = course_a2;
  insert into public.courses (semester_id, name, code, sks) values (sem_a, 'Temp', 'IF199', 1) returning id into course_a2;
  insert into public.schedules (semester_id, course_id, title, category, date, start_time, end_time)
    values (sem_a, course_a2, 'Temp class', 'class', '2026-12-04', '10:00', '11:40');
  delete from public.courses where id = course_a2;
  select count(*) into n from public.schedules where title = 'Temp class' and course_id is null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: deleting a course should clear schedules.course_id, kept=%', n; end if; checks := checks + 1;

  -- files.last_opened_at can be set by the owner
  update public.files set last_opened_at = now() where title = 'Slides 1';
  select count(*) into n from public.files where last_opened_at is not null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: last_opened_at not saved'; end if; checks := checks + 1;

  failed := false;
  begin
    insert into public.files (course_id, category, title, url) values (course_a, 'material', 'Bad', 'javascript:alert(1)');
  exception when check_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: non-http url accepted'; end if; checks := checks + 1;

  failed := false;
  begin
    insert into public.schedules (semester_id, title, date, start_time, end_time) values (sem_a, 'Bad', '2026-12-01', '10:00', '09:00');
  exception when check_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: end_time before start_time accepted'; end if; checks := checks + 1;

  -- create_semester: atomic create + sets active
  declare
    new_sem uuid;
  begin
    new_sem := public.create_semester(3::smallint, '[{"name":"Networks","code":"IF201","sks":3},{"name":"Statistics","code":"MA201","sks":2}]'::jsonb);
    select count(*) into n from public.courses where semester_id = new_sem;
    if n <> 2 then raise exception 'RLS_CHECK_FAILED: create_semester courses=%', n; end if; checks := checks + 1;
    select count(*) into n from public.user_settings where active_semester_id = new_sem;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: create_semester did not set active semester'; end if; checks := checks + 1;
  end;

  failed := false;
  begin perform public.create_semester(4::smallint, '[]'::jsonb); exception when invalid_parameter_value then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: create_semester accepted no courses'; end if; checks := checks + 1;

  -- a bad course rolls back the whole semester
  failed := false;
  begin
    perform public.create_semester(5::smallint, '[{"name":"Ok","code":"A1","sks":3},{"name":"Bad","code":"A2","sks":99}]'::jsonb);
  exception when check_violation then failed := true; end;
  select count(*) into n from public.semesters where number = 5;
  if not failed or n <> 0 then raise exception 'RLS_CHECK_FAILED: create_semester not atomic (failed=%, rows=%)', failed, n; end if; checks := checks + 1;

  failed := false;
  begin perform public.create_semester(1::smallint, '[{"name":"Dup","code":"D1","sks":1}]'::jsonb); exception when unique_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: create_semester accepted duplicate number'; end if; checks := checks + 1;

  -- restore A's active semester for the cascade checks below
  update public.user_settings set active_semester_id = sem_a;

  -- profile, notes, and avatar objects of user A
  insert into public.profiles (display_name, bio, avatar_path) values ('Ann', 'hello', user_a::text || '/p.webp');
  insert into public.notes (note_date, body) values ('2026-12-01', 'My note');
  insert into storage.objects (bucket_id, name) values ('avatars', user_a::text || '/p.webp');
  checks := checks + 3;

  failed := false;
  begin update public.profiles set avatar_path = user_b::text || '/p.webp' where user_id = user_a; exception when check_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: avatar path in another folder accepted'; end if; checks := checks + 1;

  failed := false;
  begin insert into storage.objects (bucket_id, name) values ('avatars', user_b::text || '/x.webp'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: A wrote into B avatar folder'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.notes (note_date, body) values ('2026-12-02', '   '); exception when check_violation then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: empty note accepted'; end if; checks := checks + 1;
  ---------------------------------------------------------------- user B
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.semesters;     if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees semesters'; end if; checks := checks + 1;
  select count(*) into n from public.user_settings; if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees settings'; end if; checks := checks + 1;
  select count(*) into n from public.courses;       if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees courses'; end if; checks := checks + 1;
  select count(*) into n from public.meetings;      if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees meetings'; end if; checks := checks + 1;
  select count(*) into n from public.attendance;    if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees attendance'; end if; checks := checks + 1;
  select count(*) into n from public.schedules;     if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees schedules'; end if; checks := checks + 1;
  select count(*) into n from public.deadlines;     if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees deadlines'; end if; checks := checks + 1;
  select count(*) into n from public.files;         if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees files'; end if; checks := checks + 1;

  update public.semesters set number = 9 where id = sem_a;
  get diagnostics n = row_count; if n <> 0 then raise exception 'RLS_CHECK_FAILED: B updated A semester'; end if; checks := checks + 1;

  delete from public.courses where id = course_a;
  get diagnostics n = row_count; if n <> 0 then raise exception 'RLS_CHECK_FAILED: B deleted A course'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.courses (semester_id, name, code, sks) values (sem_a, 'Intruder', 'X1', 1); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B inserted course into A semester'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.semesters (user_id, number) values (user_a, 5); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B created semester for A'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.attendance (meeting_id, status) values (meeting_a2, 'absent'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B wrote attendance on A meeting'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.user_settings (active_semester_id) values (sem_a); exception when foreign_key_violation or insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B set A semester as active'; end if; checks := checks + 1;

  select count(*) into n from public.profiles; if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees profiles'; end if; checks := checks + 1;
  select count(*) into n from public.notes;    if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees notes'; end if; checks := checks + 1;
  select count(*) into n from storage.objects where bucket_id = 'avatars'; if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees A avatar'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.profiles (user_id, display_name) values (user_a, 'Intruder'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B wrote A profile'; end if; checks := checks + 1;

  failed := false;
  begin insert into public.notes (user_id, note_date, body) values (user_a, '2026-12-03', 'Intruder'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B wrote A note'; end if; checks := checks + 1;

  failed := false;
  begin insert into storage.objects (bucket_id, name) values ('avatars', user_a::text || '/evil.webp'); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B wrote into A avatar folder'; end if; checks := checks + 1;
  ---------------------------------------------------------------- anon
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';

  failed := false;
  begin perform 1 from public.semesters; exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can read semesters'; end if; checks := checks + 1;

  failed := false;
  begin perform private.owns_semester(sem_a); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can call private helpers'; end if; checks := checks + 1;

  failed := false;
  begin perform public.create_semester(9::smallint, '[{"name":"X","code":"X","sks":1}]'::jsonb); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can call create_semester'; end if; checks := checks + 1;

  execute 'reset role';

  ---------------------------------------------------------------- cascade + set null
  delete from public.meetings where id = meeting_a;
  select count(*) into n from public.files where course_id = course_a and meeting_id is null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: file not kept with meeting_id null after meeting delete'; end if; checks := checks + 1;

  delete from public.semesters where id = sem_a;
  select count(*) into n from public.user_settings where user_id = user_a and active_semester_id is null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: active semester not cleared after semester delete'; end if; checks := checks + 1;
  select count(*) into n from public.courses where semester_id = sem_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: courses not cascaded'; end if; checks := checks + 1;

  ---------------------------------------------------------------- notes wall
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  declare
    note_1 uuid; note_2 uuid; z1 int; z2 int;
  begin
    insert into public.notes (note_date, body) values ('2026-12-02', 'wall one') returning id into note_1;
    insert into public.notes (note_date, body) values ('2026-12-02', 'wall two') returning id into note_2;

    select count(*) into n from public.notes where id = note_1 and not on_board and board_x is null and board_z = 0;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: new notes do not start in storage'; end if; checks := checks + 1;

    failed := false;
    begin update public.notes set on_board = true where id = note_1; exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: on_board without a position accepted'; end if; checks := checks + 1;

    failed := false;
    begin update public.notes set board_x = 5, board_y = 5 where id = note_1; exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a position without on_board accepted'; end if; checks := checks + 1;

    failed := false;
    begin perform public.place_note(note_1, -1, 10); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: negative position accepted'; end if; checks := checks + 1;

    perform public.place_note(note_1, 100, 120);
    perform public.place_note(note_2, 300, 40);
    select board_z into z1 from public.notes where id = note_1;
    select board_z into z2 from public.notes where id = note_2;
    if z1 <> 1 or z2 <> 2 then raise exception 'RLS_CHECK_FAILED: z order after placing is % and %', z1, z2; end if; checks := checks + 1;

    perform public.place_note(note_1, 100, 120);  -- bring to front
    select board_z into z1 from public.notes where id = note_1;
    if z1 <> 3 then raise exception 'RLS_CHECK_FAILED: bring to front gave z %', z1; end if; checks := checks + 1;

    update public.notes set on_board = false, board_x = null, board_y = null where id = note_2;
    select count(*) into n from public.notes where id = note_2 and not on_board;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: note was not stored'; end if; checks := checks + 1;

    failed := false;
    begin perform public.place_note(gen_random_uuid(), 1, 1); exception when no_data_found then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: placing a missing note did not fail'; end if; checks := checks + 1;

    -- limit of 60 on the board
    insert into public.notes (note_date, body, on_board, board_x, board_y, board_z)
      select '2026-12-03', 'bulk ' || g, true, g, g, g from generate_series(1, 59) g;   -- 59 + note_1 = 60
    select count(*) into n from public.notes where on_board;
    if n <> 60 then raise exception 'RLS_CHECK_FAILED: expected 60 on the board, got %', n; end if; checks := checks + 1;

    failed := false;
    begin perform public.place_note(note_2, 10, 10); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a 61st note on the board was accepted'; end if; checks := checks + 1;

    failed := false;
    begin insert into public.notes (note_date, body, on_board, board_x, board_y) values ('2026-12-03', 'one too many', true, 1, 1); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a 61st note was inserted on the board'; end if; checks := checks + 1;

    -- storing one frees a place
    update public.notes set on_board = false, board_x = null, board_y = null where body = 'bulk 1';
    perform public.place_note(note_2, 10, 10);
    select count(*) into n from public.notes where on_board;
    if n <> 60 then raise exception 'RLS_CHECK_FAILED: still not 60 after swapping, got %', n; end if; checks := checks + 1;

    -- renumbering keeps the order and brings z back down
    update public.notes set board_z = 1000 where body = 'bulk 2';
    perform public.place_note(note_1, 100, 120);
    select max(board_z) into z1 from public.notes where on_board;
    if z1 > 60 then raise exception 'RLS_CHECK_FAILED: pile not renumbered, max z %', z1; end if; checks := checks + 1;
    select board_z into z1 from public.notes where id = note_1;
    select max(board_z) into z2 from public.notes where on_board and id <> note_1;
    if z1 <= z2 then raise exception 'RLS_CHECK_FAILED: raised note is not on top after renumbering (% vs %)', z1, z2; end if; checks := checks + 1;
  end;

  -- B cannot place or see A's notes
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  failed := false;
  begin perform public.place_note((select id from public.notes limit 1), 1, 1); exception when no_data_found then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B placed an A note (or saw one)'; end if; checks := checks + 1;
  failed := false;
  begin perform public.place_note(gen_random_uuid(), 1, 1); exception when no_data_found then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: B placed a missing note'; end if; checks := checks + 1;
  execute 'reset role';
  execute 'set local role anon';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  failed := false;
  begin perform public.place_note(gen_random_uuid(), 1, 1); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can call place_note'; end if; checks := checks + 1;
  execute 'reset role';
  delete from public.notes where user_id = user_a;  -- clean up before the delete_my_account block

  ---------------------------------------------------------------- reset_my_data
  -- data for both users (as postgres): semesters with a course, a deadline, a note, a profile, settings
  insert into public.semesters (user_id, number) values (user_a, 9), (user_b, 9);
  insert into public.courses (semester_id, name, code, sks)
    select id, 'Reset', 'RST1', 2 from public.semesters where number = 9 and user_id in (user_a, user_b);
  insert into public.deadlines (semester_id, title, due_date, priority)
    select id, 'Reset deadline', '2026-12-20', 'low' from public.semesters where number = 9 and user_id in (user_a, user_b);
  insert into public.profiles (user_id, display_name, bio) values (user_a, 'A', 'bio a'), (user_b, 'B', 'bio b')
    on conflict (user_id) do update set display_name = excluded.display_name, bio = excluded.bio;
  insert into public.notes (user_id, note_date, body) values (user_a, '2026-12-02', 'ra'), (user_b, '2026-12-02', 'rb');
  insert into public.user_settings (user_id, language) values (user_a, 'id'), (user_b, 'en')
    on conflict (user_id) do update set language = excluded.language;
  update public.user_settings s set active_semester_id = (select id from public.semesters where user_id = s.user_id and number = 9)
    where s.user_id in (user_a, user_b);

  -- anon cannot call it
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  failed := false;
  begin perform public.reset_my_data(); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can call reset_my_data'; end if; checks := checks + 1;
  execute 'reset role';

  -- A resets A
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.reset_my_data();
  execute 'reset role';

  select count(*) into n from public.semesters where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A semesters remain after reset (%)', n; end if; checks := checks + 1;
  select count(*) into n from public.courses c where not exists (select 1 from public.semesters s where s.id = c.semester_id);
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: orphan courses after reset'; end if; checks := checks + 1;
  select count(*) into n from public.deadlines d where not exists (select 1 from public.semesters s where s.id = d.semester_id);
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: orphan deadlines after reset'; end if; checks := checks + 1;
  select count(*) into n from public.notes where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A notes remain after reset'; end if; checks := checks + 1;
  select count(*) into n from public.profiles where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A profile remains after reset'; end if; checks := checks + 1;
  select count(*) into n from auth.users where id = user_a;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset deleted the account'; end if; checks := checks + 1;
  select count(*) into n from public.user_settings where user_id = user_a and language = 'id' and active_semester_id is null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset did not keep the language or did not clear the active semester'; end if; checks := checks + 1;

  -- B is untouched
  select count(*) into n from public.semesters where user_id = user_b and number = 9;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset touched B semesters'; end if; checks := checks + 1;
  select count(*) into n from public.deadlines d join public.semesters s on s.id = d.semester_id where s.user_id = user_b and d.title = 'Reset deadline';
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset touched B deadlines'; end if; checks := checks + 1;
  select count(*) into n from public.notes where user_id = user_b and body = 'rb';
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset touched B notes'; end if; checks := checks + 1;
  select count(*) into n from public.profiles where user_id = user_b and display_name = 'B';
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset touched B profile'; end if; checks := checks + 1;
  select count(*) into n from public.user_settings where user_id = user_b and active_semester_id is not null;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset cleared B active semester'; end if; checks := checks + 1;

  -- A can start again: a new semester with the same number
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.semesters (number) values (9);
  execute 'reset role';
  checks := checks + 1;
  delete from public.semesters where user_id in (user_a, user_b) and number = 9;
  delete from public.notes where user_id = user_b and body = 'rb';

  ---------------------------------------------------------------- mailbox
  declare
    msg_a uuid; msg_b uuid;
  begin
    -- as postgres (like mail:send): one copy each
    insert into public.mailbox_messages (user_id, kind, title_en, body_en) values (user_a, 'update', 'Hello A', 'Body A') returning id into msg_a;
    insert into public.mailbox_messages (user_id, kind, title_en, title_id, body_en, body_id) values (user_b, 'info', 'Hello B', 'Halo B', 'Body B', 'Isi B') returning id into msg_b;

    failed := false;
    begin insert into public.mailbox_messages (user_id, title_en, body_en) values (user_a, repeat('x', 121), 'b'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a 121 character title accepted'; end if; checks := checks + 1;
    failed := false;
    begin insert into public.mailbox_messages (user_id, title_en, body_en) values (user_a, 't', repeat('x', 2001)); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a 2001 character body accepted'; end if; checks := checks + 1;
    failed := false;
    begin insert into public.mailbox_messages (user_id, title_en, body_en) values (user_a, '  ', 'b'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: an empty title accepted'; end if; checks := checks + 1;
    failed := false;
    begin insert into public.mailbox_messages (user_id, kind, title_en, body_en) values (user_a, 'banner', 't', 'b'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: an unknown kind accepted'; end if; checks := checks + 1;

    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select count(*) into n from public.mailbox_messages;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: A sees % messages', n; end if; checks := checks + 1;

    failed := false;
    begin insert into public.mailbox_messages (user_id, title_en, body_en) values (user_a, 'self', 'made'); exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: A can write a message'; end if; checks := checks + 1;
    failed := false;
    begin update public.mailbox_messages set title_en = 'changed' where id = msg_a; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: A can change a message'; end if; checks := checks + 1;

    perform public.mark_mailbox_read(msg_a);
    perform public.mark_mailbox_read(msg_b);   -- B's message: no effect
    execute 'reset role';
    select count(*) into n from public.mailbox_messages where id = msg_a and read_at is not null;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: mark_mailbox_read did not mark A message'; end if; checks := checks + 1;
    select count(*) into n from public.mailbox_messages where id = msg_b and read_at is null;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: A marked B message as read'; end if; checks := checks + 1;

    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    delete from public.mailbox_messages where id = msg_b;   -- not visible: removes nothing
    delete from public.mailbox_messages where id = msg_a;
    execute 'reset role';
    select count(*) into n from public.mailbox_messages where id = msg_b;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: A deleted B message'; end if; checks := checks + 1;
    select count(*) into n from public.mailbox_messages where id = msg_a;
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: A message not removed for good'; end if; checks := checks + 1;

    -- reset keeps the mailbox
    insert into public.mailbox_messages (user_id, title_en, body_en) values (user_a, 'Kept', 'after reset');
    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    perform public.reset_my_data();
    execute 'reset role';
    select count(*) into n from public.mailbox_messages where user_id = user_a;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: reset removed the mailbox'; end if; checks := checks + 1;

    -- anon
    perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    execute 'set local role anon';
    failed := false;
    begin select count(*) into n from public.mailbox_messages; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can read the mailbox'; end if; checks := checks + 1;
    failed := false;
    begin perform public.mark_mailbox_read(msg_b); exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can call mark_mailbox_read'; end if; checks := checks + 1;
    execute 'reset role';
  end;

  ---------------------------------------------------------------- AI chat: ai_enabled and chat_usage
  declare
    r text; left_n int;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    insert into public.user_settings (user_id) values (user_a) on conflict (user_id) do nothing;
    if (select ai_enabled from public.user_settings where user_id = user_a) then
      raise exception 'RLS_CHECK_FAILED: ai_enabled is on by default'; end if; checks := checks + 1;

    select public.chat_questions_left() into left_n;
    if left_n <> 10 then raise exception 'RLS_CHECK_FAILED: a new user has % questions', left_n; end if; checks := checks + 1;

    select public.begin_chat_question() into r;
    if r <> 'ok' then raise exception 'RLS_CHECK_FAILED: begin gave %', r; end if; checks := checks + 1;
    select public.begin_chat_question() into r;
    if r <> 'busy' then raise exception 'RLS_CHECK_FAILED: a second question at the same time gave %', r; end if; checks := checks + 1;

    select public.finish_chat_question(false) into left_n;
    if left_n <> 10 then raise exception 'RLS_CHECK_FAILED: a failed question cost one (% left)', left_n; end if; checks := checks + 1;

    for i in 1..10 loop
      select public.begin_chat_question() into r;
      if r <> 'ok' then raise exception 'RLS_CHECK_FAILED: question % refused (%)', i, r; end if;
      perform public.finish_chat_question(true);
    end loop;
    select public.chat_questions_left() into left_n;
    if left_n <> 0 then raise exception 'RLS_CHECK_FAILED: % left after 10', left_n; end if; checks := checks + 1;
    select public.begin_chat_question() into r;
    if r <> 'limit' then raise exception 'RLS_CHECK_FAILED: the 11th question gave %', r; end if; checks := checks + 1;
    perform public.finish_chat_question(true);   -- a direct call cannot go past the limit
    if (select count from public.chat_usage where user_id = user_a) <> 10 then
      raise exception 'RLS_CHECK_FAILED: the count went past the limit'; end if; checks := checks + 1;

    if (select day from public.chat_usage where user_id = user_a) <> (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'RLS_CHECK_FAILED: the day is not the Asia/Jakarta day'; end if; checks := checks + 1;

    failed := false;
    begin update public.chat_usage set count = 0 where user_id = user_a; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: A can change the chat usage'; end if; checks := checks + 1;
    failed := false;
    begin delete from public.chat_usage where user_id = user_a; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: A can delete the chat usage'; end if; checks := checks + 1;

    -- reset keeps the usage and turns the chat off
    update public.user_settings set ai_enabled = true where user_id = user_a;
    perform public.reset_my_data();
    if (select ai_enabled from public.user_settings where user_id = user_a) then
      raise exception 'RLS_CHECK_FAILED: reset kept the AI chat on'; end if; checks := checks + 1;
    select public.chat_questions_left() into left_n;
    if left_n <> 0 then raise exception 'RLS_CHECK_FAILED: reset gave questions back (% left)', left_n; end if; checks := checks + 1;

    -- B does not see A and has its own count
    perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
    select count(*) into n from public.chat_usage;
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees A chat usage'; end if; checks := checks + 1;
    select public.chat_questions_left() into left_n;
    if left_n <> 10 then raise exception 'RLS_CHECK_FAILED: B lost questions (% left)', left_n; end if; checks := checks + 1;
    execute 'reset role';

    -- anon
    perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    execute 'set local role anon';
    failed := false;
    begin perform public.begin_chat_question(); exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can call begin_chat_question'; end if; checks := checks + 1;
    failed := false;
    begin select count(*) into n from public.chat_usage; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can read chat usage'; end if; checks := checks + 1;
    execute 'reset role';
  end;

  ---------------------------------------------------------------- deadlines.completed_at
  declare
    sem_d uuid; dl uuid; t1 timestamptz;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    insert into public.semesters (number) values (12) returning id into sem_d;
    insert into public.deadlines (semester_id, title, due_date) values (sem_d, 'Open one', '2026-12-20') returning id into dl;
    select completed_at into t1 from public.deadlines where id = dl;
    if t1 is not null then raise exception 'RLS_CHECK_FAILED: an open deadline has completed_at'; end if; checks := checks + 1;

    update public.deadlines set is_done = true where id = dl;
    select completed_at into t1 from public.deadlines where id = dl;
    if t1 is null then raise exception 'RLS_CHECK_FAILED: marking done did not set completed_at'; end if; checks := checks + 1;

    update public.deadlines set title = 'Renamed', completed_at = '2000-01-01' where id = dl;
    if (select completed_at from public.deadlines where id = dl) is distinct from t1 then
      raise exception 'RLS_CHECK_FAILED: completed_at changed by a client update'; end if; checks := checks + 1;

    update public.deadlines set is_done = false where id = dl;
    if (select completed_at from public.deadlines where id = dl) is not null then
      raise exception 'RLS_CHECK_FAILED: reopening kept completed_at'; end if; checks := checks + 1;

    insert into public.deadlines (semester_id, title, due_date, is_done, completed_at) values (sem_d, 'Done at once', '2026-12-20', true, '2000-01-01') returning id into dl;
    select completed_at into t1 from public.deadlines where id = dl;
    if t1 is null or t1 < now() - interval '1 minute' then raise exception 'RLS_CHECK_FAILED: insert done did not use now() (%)', t1; end if; checks := checks + 1;
    execute 'reset role';
    delete from public.semesters where id = sem_d;
  end;

  ---------------------------------------------------------------- schedule_checks and record_class_attendance
  declare
    sem_c uuid; crs_c uuid; crs_o uuid; ev uuid; ev_study uuid; m1 uuid; m2 uuid; m3 uuid; m4 uuid; m_other uuid; st text; d date; z int;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    insert into public.semesters (number) values (11) returning id into sem_c;
    insert into public.courses (semester_id, name, code, sks) values (sem_c, 'Check', 'CHK1', 2) returning id into crs_c;
    insert into public.courses (semester_id, name, code, sks) values (sem_c, 'Other', 'CHK2', 2) returning id into crs_o;
    insert into public.meetings (course_id, number) values (crs_c, 1) returning id into m1;
    insert into public.meetings (course_id, number, date) values (crs_c, 2, '2026-10-01') returning id into m2;
    insert into public.meetings (course_id, number) values (crs_c, 3) returning id into m3;
    insert into public.meetings (course_id, number) values (crs_c, 4) returning id into m4;
    insert into public.meetings (course_id, number) values (crs_o, 1) returning id into m_other;
    -- weekly on Mondays from 2026-11-02 to 2026-11-30
    insert into public.schedules (semester_id, course_id, title, category, date, start_time, end_time, repeat, repeat_until)
      values (sem_c, crs_c, 'Check class', 'class', '2026-11-02', '08:00', '09:40', 'weekly', '2026-11-30') returning id into ev;
    insert into public.schedules (semester_id, course_id, title, category, date, start_time, end_time)
      values (sem_c, crs_c, 'Study', 'study', '2026-11-03', '10:00', '11:00') returning id into ev_study;

    -- a valid save: attendance, meeting date, check, two file links
    perform public.record_class_attendance(ev, '2026-11-09', m1, 'absent',
      '[{"category":"material","title":"Slides","url":"https://drive.google.com/a"},{"category":"summary","title":" Notes ","url":"https://drive.google.com/b"}]');
    select status into st from public.attendance where meeting_id = m1;
    if st is distinct from 'absent' then raise exception 'RLS_CHECK_FAILED: attendance not recorded (%)', st; end if; checks := checks + 1;
    select date into d from public.meetings where id = m1;
    if d is distinct from '2026-11-09'::date then raise exception 'RLS_CHECK_FAILED: meeting date not set (%)', d; end if; checks := checks + 1;
    select count(*) into n from public.schedule_checks where schedule_id = ev and occurrence_date = '2026-11-09' and meeting_id = m1;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: check row missing'; end if; checks := checks + 1;
    select count(*) into n from public.files where meeting_id = m1 and course_id = crs_c and (title = 'Slides' or title = 'Notes');
    if n <> 2 then raise exception 'RLS_CHECK_FAILED: file links not saved (%)', n; end if; checks := checks + 1;

    -- saving again changes the status and keeps one check
    perform public.record_class_attendance(ev, '2026-11-09', m1, 'present', '[]');
    select status into st from public.attendance where meeting_id = m1;
    select count(*) into n from public.schedule_checks where schedule_id = ev;
    if st <> 'present' or n <> 1 then raise exception 'RLS_CHECK_FAILED: second save gave % and % checks', st, n; end if; checks := checks + 1;

    -- a meeting date that exists is not overwritten
    perform public.record_class_attendance(ev, '2026-11-16', m2, 'present', null);
    select date into d from public.meetings where id = m2;
    if d <> '2026-10-01'::date then raise exception 'RLS_CHECK_FAILED: existing meeting date overwritten (%)', d; end if; checks := checks + 1;

    -- not a day of the event: wrong weekday, after repeat_until, before the first day
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-11-10', m3, 'present', '[]'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a wrong weekday was accepted'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-12-07', m3, 'present', '[]'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a day after repeat_until was accepted'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-10-26', m3, 'present', '[]'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a day before the event was accepted'; end if; checks := checks + 1;
    -- the failed calls left nothing behind
    select count(*) into n from public.attendance where meeting_id = m3;
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: a failed save left an attendance row'; end if; checks := checks + 1;

    -- a meeting of another course, the same meeting twice, too many files, a bad link, a study event, a future day
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-11-23', m_other, 'present', '[]'); exception when invalid_parameter_value then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a meeting of another course was accepted'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-11-23', m1, 'present', '[]'); exception when unique_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: one meeting checked by two days'; end if; checks := checks + 1;
    failed := false;
    begin
      perform public.record_class_attendance(ev, '2026-11-23', m3, 'present',
        (select jsonb_agg(jsonb_build_object('category', 'task', 'title', 'T' || g, 'url', 'https://x.example/' || g)) from generate_series(1, 6) g));
    exception when invalid_parameter_value then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: six file links accepted'; end if; checks := checks + 1;
    failed := false;
    begin
      perform public.record_class_attendance(ev, '2026-11-23', m3, 'present', '[{"category":"task","title":"Bad","url":"javascript:alert(1)"}]');
    exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a javascript link accepted'; end if; checks := checks + 1;
    select count(*) into n from public.attendance where meeting_id = m3;
    select count(*) + n into n from public.schedule_checks where occurrence_date = '2026-11-23';
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: a save with a bad link was not undone'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev_study, '2026-11-03', m3, 'present', '[]'); exception when invalid_parameter_value then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a study event was checked'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev, '2030-01-07', m3, 'present', '[]'); exception when invalid_parameter_value then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: a day years ahead was accepted'; end if; checks := checks + 1;
    failed := false;
    begin insert into public.schedule_checks (schedule_id, occurrence_date) values (ev, '2026-11-11'); exception when check_violation then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: direct insert of a wrong day accepted'; end if; checks := checks + 1;

    -- user B sees nothing and cannot record on A''s event
    perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);
    select count(*) into n from public.schedule_checks;
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: B sees A checks'; end if; checks := checks + 1;
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-11-23', m3, 'present', '[]'); exception when invalid_parameter_value then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: B recorded on A event'; end if; checks := checks + 1;
    delete from public.schedule_checks where schedule_id = ev;
    perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
    select count(*) into n from public.schedule_checks where schedule_id = ev;
    if n <> 2 then raise exception 'RLS_CHECK_FAILED: B deleted A checks'; end if; checks := checks + 1;

    -- remove a check: attendance and files stay
    delete from public.schedule_checks where schedule_id = ev and occurrence_date = '2026-11-16';
    select count(*) into n from public.attendance where meeting_id = m2;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: removing a check removed the attendance'; end if; checks := checks + 1;

    -- event changes: an earlier repeat_until prunes later days; a new course removes all checks
    perform public.record_class_attendance(ev, '2026-11-30', m4, 'present', '[]');
    update public.schedules set repeat_until = '2026-11-23' where id = ev;
    select count(*) into n from public.schedule_checks where schedule_id = ev;
    if n <> 1 then raise exception 'RLS_CHECK_FAILED: shortened series kept % checks', n; end if; checks := checks + 1;
    update public.schedules set course_id = crs_o where id = ev;
    select count(*) into n from public.schedule_checks where schedule_id = ev;
    if n <> 0 then raise exception 'RLS_CHECK_FAILED: a new course kept the checks'; end if; checks := checks + 1;

    -- deleting the event deletes its checks, the attendance stays
    update public.schedules set course_id = crs_c where id = ev;
    perform public.record_class_attendance(ev, '2026-11-02', m3, 'present', '[]');
    delete from public.schedules where id = ev;
    select count(*) into n from public.schedule_checks where schedule_id = ev;
    select count(*) into z from public.attendance where meeting_id = m3;
    if n <> 0 or z <> 1 then raise exception 'RLS_CHECK_FAILED: event delete gave % checks and % attendance', n, z; end if; checks := checks + 1;
    execute 'reset role';

    -- anon
    perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    execute 'set local role anon';
    failed := false;
    begin perform public.record_class_attendance(ev, '2026-11-02', m3, 'present', '[]'); exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can call record_class_attendance'; end if; checks := checks + 1;
    failed := false;
    begin select count(*) into n from public.schedule_checks; exception when insufficient_privilege then failed := true; end;
    if not failed then raise exception 'RLS_CHECK_FAILED: anon can read schedule_checks'; end if; checks := checks + 1;
    execute 'reset role';
    delete from public.semesters where id = sem_c;
  end;

  ---------------------------------------------------------------- delete_my_account
  -- fresh data for both users (as postgres)
  insert into public.semesters (user_id, number) values (user_a, 7), (user_b, 7);
  insert into public.courses (semester_id, name, code, sks)
    select id, 'Del', 'DEL1', 2 from public.semesters where number = 7 and user_id in (user_a, user_b);
  insert into public.profiles (user_id, display_name) values (user_a, 'A'), (user_b, 'B')
    on conflict (user_id) do nothing;
  insert into public.notes (user_id, note_date, body) values (user_a, '2026-12-01', 'a'), (user_b, '2026-12-01', 'b');
  insert into public.user_settings (user_id, language) values (user_a, 'en'), (user_b, 'en')
    on conflict (user_id) do nothing;

  -- anon cannot call it
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  failed := false;
  begin perform public.delete_my_account(); exception when insufficient_privilege then failed := true; end;
  if not failed then raise exception 'RLS_CHECK_FAILED: anon can call delete_my_account'; end if; checks := checks + 1;
  execute 'reset role';

  -- A deletes A
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.delete_my_account();
  execute 'reset role';

  select count(*) into n from auth.users where id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A still in auth.users after delete_my_account'; end if; checks := checks + 1;
  select count(*) into n from public.semesters where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A semesters remain'; end if; checks := checks + 1;
  select count(*) into n from public.courses c where not exists (select 1 from public.semesters s where s.id = c.semester_id);
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: orphan courses remain'; end if; checks := checks + 1;
  select count(*) into n from public.profiles where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A profile remains'; end if; checks := checks + 1;
  select count(*) into n from public.notes where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A notes remain'; end if; checks := checks + 1;
  select count(*) into n from public.user_settings where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A settings remain'; end if; checks := checks + 1;
  select count(*) into n from public.mailbox_messages where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A mailbox remains after delete_my_account'; end if; checks := checks + 1;
  select count(*) into n from public.chat_usage where user_id = user_a;
  if n <> 0 then raise exception 'RLS_CHECK_FAILED: A chat usage remains after delete_my_account'; end if; checks := checks + 1;
  select count(*) into n from public.mailbox_messages where user_id = user_b;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: B mailbox touched by delete_my_account'; end if; checks := checks + 1;

  -- B is untouched
  select count(*) into n from auth.users where id = user_b;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: B was deleted too'; end if; checks := checks + 1;
  select count(*) into n from public.semesters where user_id = user_b;
  if n < 1 then raise exception 'RLS_CHECK_FAILED: B semesters were deleted'; end if; checks := checks + 1;
  select count(*) into n from public.profiles where user_id = user_b;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: B profile was deleted'; end if; checks := checks + 1;
  select count(*) into n from public.notes where user_id = user_b;
  if n <> 1 then raise exception 'RLS_CHECK_FAILED: B notes were deleted'; end if; checks := checks + 1;

  raise exception 'RLS_CHECK_PASSED (% checks)', checks;
end;
$$;
