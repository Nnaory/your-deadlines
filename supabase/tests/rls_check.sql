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
