-- =============================================================================
-- Demo data: a first-semester student in week 5 (week of "today").
--
-- For manual testing only. NOT a migration: it is never applied by db push.
-- Run with:  npm run db:demo
--
-- Target user: the user named in the setting `demo.email`, or else the oldest
-- user. Re-running is safe. For the target's semester 1 it
--   * creates the semester, the 8 courses, and 16 meetings per course when missing
--     (existing courses and meetings are kept, their ids stay the same),
--   * REPLACES attendance, schedule, deadlines, and file links with demo rows,
--   * makes semester 1 the active semester.
-- Dates are relative to the current date, so week 5 is always "this week".
-- File links are placeholders and do not open real documents.
-- =============================================================================
do $demo$
declare
  v_email    text := nullif(current_setting('demo.email', true), '');
  v_user     uuid;
  v_sem      uuid;
  v_week5    date := date_trunc('week', current_date)::date;   -- Monday of this week
  v_start    date := date_trunc('week', current_date)::date - 28; -- Monday of week 1
  v_course   record;
  r          record;
begin
  select id into v_user from auth.users
   where v_email is null or email = v_email
   order by created_at limit 1;
  if v_user is null then raise exception 'No target user found'; end if;

  -- Semester 1 ---------------------------------------------------------------
  select id into v_sem from public.semesters where user_id = v_user and number = 1;
  if v_sem is null then
    insert into public.semesters (user_id, number) values (v_user, 1) returning id into v_sem;
  end if;

  insert into public.courses (semester_id, name, code, sks)
  select v_sem, c.name, c.code, c.sks
    from (values
      ('Pancasila', 'PAN', 2), ('Struktur Diskrit', 'DISKRIT', 4), ('Dasar Sistem', 'DASIS', 3),
      ('Aljabar Linear', 'ALIN', 3), ('Dasar Pemrograman', 'DASPRO', 3), ('Matematika', 'MTK', 2),
      ('Bahasa Inggris', 'BING', 1), ('Bahasa Indonesia', 'BIN', 2)
    ) as c(name, code, sks)
  on conflict (semester_id, code) do nothing;

  -- Class weekday per course (0 = Monday) and meetings 1..16 with dates --------
  create temp table _day (code text primary key, wd int) on commit drop;
  insert into _day values ('PAN',0), ('MTK',0), ('DISKRIT',1), ('BING',1), ('DASPRO',2),
                          ('ALIN',2), ('DASIS',3), ('BIN',3);

  insert into public.meetings (course_id, number)
  select c.id, n
    from public.courses c cross join generate_series(1, 16) as n
   where c.semester_id = v_sem
  on conflict (course_id, number) do nothing;

  update public.meetings m
     set date = v_start + 7 * (m.number - 1) + d.wd
    from public.courses c
    join _day d on d.code = c.code
   where m.course_id = c.id and c.semester_id = v_sem;

  -- Attendance: meetings before today are recorded -----------------------------
  delete from public.attendance
   where meeting_id in (select m.id from public.meetings m
                          join public.courses c on c.id = m.course_id
                         where c.semester_id = v_sem);

  insert into public.attendance (meeting_id, status)
  select m.id,
         case when (c.code, m.number) in (('ALIN',2), ('BING',3), ('DASIS',4), ('MTK',4)) then 'absent' else 'present' end
    from public.meetings m
    join public.courses c on c.id = m.course_id
   where c.semester_id = v_sem and m.date < current_date and m.number <= 5;

  -- Schedule -------------------------------------------------------------------
  delete from public.schedules where semester_id = v_sem;

  insert into public.schedules (semester_id, course_id, title, category, location, notes, date, start_time, end_time, repeat, repeat_until)
  select v_sem, (select c.id from public.courses c where c.semester_id = v_sem and c.code = s.code), s.title, s.category, s.location, s.notes,
         v_start + s.wd, s.st::time, s.en::time, 'weekly', v_start + s.wd + 7 * 15
    from (values
      ('Pancasila',                    'class', 'Gedung A, A101',   null,                             0, '07:30', '09:10', 'PAN'),
      ('Matematika',                   'class', 'Gedung B, B203',   null,                             0, '10:00', '11:40', 'MTK'),
      ('Struktur Diskrit',             'class', 'Gedung B, B101',   'Bawa kalkulator dan catatan.',   1, '08:00', '10:30', 'DISKRIT'),
      ('Bahasa Inggris',               'class', 'Language Lab',      null,                             1, '13:00', '14:40', 'BING'),
      ('Dasar Pemrograman',            'class', 'Lab Komputer 3',    null,                             2, '08:00', '10:30', 'DASPRO'),
      ('Aljabar Linear',               'class', 'Gedung A, A205',   null,                             2, '13:00', '15:30', 'ALIN'),
      ('Dasar Sistem',                 'class', 'Gedung B, B104',   null,                             3, '09:00', '11:30', 'DASIS'),
      ('Bahasa Indonesia',             'class', 'Gedung A, A102',   null,                             3, '13:00', '14:40', 'BIN'),
      ('Praktikum Dasar Pemrograman',  'class', 'Lab Komputer 1',    'Laporan dikumpulkan sebelum praktikum berikutnya.', 4, '08:00', '10:00', 'DASPRO'),
      ('Kelompok Belajar Aljabar',     'study', 'Perpustakaan lantai 2', 'Latihan soal matriks bersama.', 4, '13:00', '14:30', 'ALIN')
    ) as s(title, category, location, notes, wd, st, en, code);

  insert into public.schedules (semester_id, course_id, title, category, location, notes, date, start_time, end_time)
  select v_sem, (select c.id from public.courses c where c.semester_id = v_sem and c.code = e.code),
         e.title, e.category, e.location, e.notes, e.day, e.st::time, e.en::time
    from (values
      ('DISKRIT', 'Belajar Diskrit',          'study', 'Perpustakaan',         'Ulang materi logika dan himpunan.',  v_week5,     '15:30', '17:00'),
      (null,      'Rapat Himpunan',           'other', 'Sekretariat Himpunan', null,                                v_week5 + 3, '16:00', '17:30'),
      ('DASPRO',  'Kerja Tubes Daspro',       'study', 'Coworking Kampus',     'Gabung kelompok, bagi tugas modul.', v_week5 + 5, '10:00', '13:00'),
      (null,      'Seminar Karier IT',        'other', 'Aula Utama',           null,                                v_week5 + 9, '13:00', '15:00'),
      ('PAN',     'Kerja Kelompok Pancasila', 'study', 'Kantin Teknik',        null,                                v_week5 - 9, '14:00', '16:00')
    ) as e(code, title, category, location, notes, day, st, en);

  -- Deadlines ------------------------------------------------------------------
  delete from public.deadlines where semester_id = v_sem;

  insert into public.deadlines (semester_id, title, due_date, due_time, priority, is_done, notes)
  values
    (v_sem, 'Laporan Praktikum Daspro 2',        current_date - 3, '23:59', 'high',   false, 'Belum dikirim. Tanyakan asisten soal keterlambatan.'),
    (v_sem, 'Kuis Online Pancasila',             current_date,     '21:00', 'medium', false, 'Bab 2 dan 3, 20 soal.'),
    (v_sem, 'Quiz Aljabar Linear: Matriks',      current_date + 2, '18:00', 'high',   false, 'Operasi matriks dan determinan.'),
    (v_sem, 'Tugas Dasar Sistem: Konversi Bilangan', current_date + 4, '23:59', 'medium', false, null),
    (v_sem, 'Tugas Struktur Diskrit: Logika',    current_date + 3, '23:59', 'medium', false, 'Soal 1 sampai 10.'),
    (v_sem, 'TUBES DASPRO',                      current_date + 6, null,    'high',   false, 'Kelompok 4 orang. Kumpulkan repo dan laporan.'),
    (v_sem, 'Essay Bahasa Indonesia',            current_date + 8, '23:59', 'low',    false, 'Minimal 800 kata.'),
    (v_sem, 'Presentasi Bahasa Inggris',         current_date + 10,'10:00', 'medium', false, 'Topik bebas, 5 menit.'),
    (v_sem, 'Latihan Matematika Bab 3',          current_date + 12, null,   'low',    false, null),
    (v_sem, 'Tugas Pancasila 1',                 current_date - 14, '23:59', 'low',   true,  null),
    (v_sem, 'Quiz Diskrit 1',                    current_date - 10, '10:00', 'medium', true, null),
    (v_sem, 'Laporan Praktikum Daspro 1',        current_date - 10, '23:59', 'high',  true,  null),
    (v_sem, 'Resume Bahasa Inggris Unit 1',      current_date - 7,  null,   'low',    true,  null);

  -- File links (placeholders) --------------------------------------------------
  delete from public.files
   where course_id in (select id from public.courses where semester_id = v_sem);

  -- Course syllabus, no meeting
  insert into public.files (course_id, category, title, url, created_at)
  select c.id, 'material', 'Silabus dan RPS ' || c.name,
         'https://drive.google.com/file/d/demo-' || lower(c.code) || '-rps/view',
         v_start::timestamptz + interval '8 hours'
    from public.courses c where c.semester_id = v_sem;

  -- Slides: meetings 1..4 (and 5 for classes that already met this week)
  insert into public.files (course_id, meeting_id, category, title, url, created_at)
  select c.id, m.id, 'material', 'Slide Pertemuan ' || m.number,
         'https://drive.google.com/file/d/demo-' || lower(c.code) || '-m' || m.number || '/view',
         least(m.date::timestamptz + interval '2 hours', now() - interval '1 hour')
    from public.meetings m join public.courses c on c.id = m.course_id
   where c.semester_id = v_sem and m.number <= 4;

  -- Summaries: most courses are up to date to meeting 3, a few lag behind
  insert into public.files (course_id, meeting_id, category, title, url, created_at)
  select c.id, m.id, 'summary', 'Ringkasan Pertemuan ' || m.number,
         'https://docs.google.com/document/d/demo-' || lower(c.code) || '-s' || m.number || '/edit',
         least(m.date::timestamptz + interval '1 day 20 hours', now() - interval '30 minutes')
    from public.meetings m join public.courses c on c.id = m.course_id
   where c.semester_id = v_sem
     and m.number <= case c.code when 'DASIS' then 4 when 'BIN' then 1 when 'MTK' then 2 else 3 end;

  -- Tasks tied to a meeting
  insert into public.files (course_id, meeting_id, category, title, url, created_at)
  select c.id, m.id, 'task', t.title, t.url, least(m.date::timestamptz + interval '3 hours', now())
    from (values
      ('PAN',     1, 'Panduan Esai Pancasila',        'https://drive.google.com/file/d/demo-pan-esai/view'),
      ('DISKRIT', 2, 'Soal Latihan Logika',           'https://drive.google.com/file/d/demo-diskrit-logika/view'),
      ('ALIN',    3, 'Soal Quiz Matriks',             'https://drive.google.com/file/d/demo-alin-quiz/view'),
      ('DASPRO',  3, 'Spesifikasi TUBES Daspro',      'https://docs.google.com/document/d/demo-daspro-tubes/edit'),
      ('DASPRO',  4, 'Template Laporan Praktikum',    'https://docs.google.com/document/d/demo-daspro-laporan/edit')
    ) as t(code, num, title, url)
    join public.courses c on c.code = t.code and c.semester_id = v_sem
    join public.meetings m on m.course_id = c.id and m.number = t.num;

  -- A reference link without a meeting
  insert into public.files (course_id, category, title, url, created_at)
  select c.id, 'material', 'Buku Referensi Matematika (PDF)',
         'https://drive.google.com/file/d/demo-mtk-buku/view', now() - interval '2 days'
    from public.courses c where c.semester_id = v_sem and c.code = 'MTK';

  -- Active semester -----------------------------------------------------------
  insert into public.user_settings (user_id, active_semester_id) values (v_user, v_sem)
  on conflict (user_id) do update set active_semester_id = excluded.active_semester_id;

  raise notice 'Demo data ready for user % (semester %)', v_user, v_sem;
end
$demo$;
