# Database Specification

## 1. Database Overview

The application uses Supabase PostgreSQL as its primary database.

The database stores application-owned academic information while external files remain stored outside the application, primarily in Google Drive.

The database is organized around the authenticated user and semester context.

Conceptually:

```text
User
└── Semester
    ├── Courses
    │   └── Meetings
    │       └── Attendance
    │
    ├── Schedule
    ├── Deadlines
    └── File Manager
```

The database should preserve clear ownership and relationships between these entities.

---

## 2. Data Ownership & Isolation

All academic data belongs to an authenticated user.

The ownership hierarchy is conceptually:

```text
Authenticated User
        ↓
     Semester
        ↓
   Academic Data
```

A user must only be able to access their own academic data.

Data belonging to another user must never be exposed through the application.

Database-level security should be used to enforce this isolation.

---

## 3. Core Entities

The initial database model contains the following conceptual entities:

### User

Represents the authenticated application user.

Authentication is handled by Supabase Auth.

The application should reference the authenticated user rather than creating a separate authentication system.

---

### Semester

Represents one academic semester.

A user can have multiple semesters.

A semester contains the academic context for:

- Courses
- Schedule
- Deadlines
- File Manager
- Attendance through course meetings

The current semester model only requires a semester number.

---

### Course

Represents a course belonging to a semester.

A course contains:

- Course name
- Course code
- SKS

The current product does not require:

- Lecturer
- Class section
- Course notes

---

### Meeting

Represents a numbered meeting/session of a course.

Meetings are used for:

- Attendance
- Course progress
- Meeting-level academic information

A course can contain multiple meetings.

Meetings must have an identifiable meeting number.

---

### Attendance

Represents whether the student attended a specific course meeting.

The current attendance model has two states:

- Present
- Absent

Illness, permission, and other reasons are represented as absent rather than separate attendance states.

---

### Schedule

Represents a time-based activity.

Schedule entries may represent:

- Classes
- Study sessions
- Other activities

Schedule supports recurring activities.

---

### Deadline

Represents an item that needs to be completed by a specific date and/or time.

A deadline contains conceptually:

- Name
- Date
- Time
- Priority
- Completion status
- Notes

---

### File

Represents an external academic resource link.

The application does not store the actual file.

The MVP stores the URL to an externally hosted resource, primarily Google Drive.

Files are organized by course and category.

Current categories:

- Material
- Task
- Summary

---

## 4. Entity Relationships

The conceptual relationships are:

```text
User
 │
 └──< Semester
       │
       ├──< Course
       │     │
       │     └──< Meeting
       │           │
       │           └── Attendance
       │
       ├──< Schedule
       │
       ├──< Deadline
       │
       └──< File
```

The exact physical database implementation may use foreign keys and other relational mechanisms, but the conceptual ownership structure must remain clear.

---

## 5. Semester & Course Structure

A semester belongs to one authenticated user.

A semester can contain multiple courses.

A course belongs to exactly one semester in the current product model.

Conceptually:

```text
User
 ├── Semester 1
 │    ├── Course A
 │    ├── Course B
 │    └── Course C
 │
 └── Semester 2
      ├── Course A
      └── Course D
```

Courses from different semesters must remain separate records even when they represent the same subject.

For example, taking the same course again in another semester must not cause the previous semester's course data to be mixed with the new semester.

---

## 6. Meeting & Attendance Structure

A course contains numbered meetings.

Example:

```text
Course
├── Meeting 1
├── Meeting 2
├── Meeting 3
├── Meeting 4
└── ...
```

Each meeting must have a meeting number within its course context.

Attendance belongs to a specific meeting.

Conceptually:

```text
Course
  ↓
Meeting
  ↓
Attendance
```

The current attendance state is binary:

```text
Present
Absent
```

The database should not require separate attendance records for illness, permission, or other absence reasons unless the product scope is explicitly expanded later.

---

## 7. Schedule Structure

Schedule entries belong to the appropriate semester context.

A schedule entry conceptually contains:

- Event name
- Date/day
- Start time
- End time
- Location
- Category
- Repeater
- Notes

Schedule entries may be recurring.

The database design must support the concept of recurring schedules without assuming that every event is recurring.

The exact recurrence representation is a technical implementation decision and is intentionally deferred.

---

## 8. Deadline Structure

Deadlines belong to the appropriate semester context.

A deadline conceptually contains:

- Name
- Date
- Time
- Priority
- Status
- Notes

Status currently represents whether the deadline has been completed.

The database should not require a relationship between a Deadline and a File.

A deadline may exist without any associated file.

---

## 9. File Manager Structure

The File Manager stores references to externally hosted files.

The MVP does not store file contents in Supabase Storage or another application-owned storage system.

Conceptually:

```text
Course
  ↓
File
  ├── Material
  ├── Task
  └── Summary
       ↓
     URL
       ↓
 Google Drive
```

A File record should conceptually identify:

- The relevant academic context
- The category
- The external URL
- The information required to display or organize the resource

The exact metadata fields are deferred to the detailed feature and implementation design.

Files are optional.

Not every course activity requires a file.

---

## 10. Data Integrity Rules

The database must preserve the following rules.

### User Ownership

Every semester and academic record must ultimately belong to the correct authenticated user.

---

### Semester Ownership

Courses and semester-scoped academic records must belong to the correct semester.

---

### Course Ownership

Meetings and course-related records must belong to the correct course.

---

### Meeting Number

Meeting numbers should be meaningful within their course context.

The same meeting number may exist in different courses.

For example:

```text
Course A → Meeting 1
Course B → Meeting 1
```

This is valid because the meeting number is scoped to the course.

---

### Attendance

Attendance must refer to the appropriate course meeting.

---

### Semester Isolation

Data from one semester must not accidentally appear in another semester.

---

### External Files

The database stores references to external files rather than file contents.

---

## 11. Cross-Feature Relationships

The core features are intentionally separate.

### Schedule ↔ Deadline

No required relationship.

A scheduled event does not automatically become a deadline.

---

### Deadline ↔ File

No required relationship.

A deadline may have no file.

A file may exist without a deadline.

---

### Meeting ↔ Attendance

Direct conceptual relationship.

```text
Meeting
  ↓
Attendance
```

---

### Meeting ↔ File

A meeting may have associated academic material or other resources.

The exact relationship and metadata will be defined in the detailed feature design.

---

### Meeting ↔ Deadline

A task discovered during a meeting may result in the user creating a Deadline.

The task and deadline should not automatically become one generic entity.

The relationship, if needed, should be explicit and minimal.

---

### Schedule (class) and Attendance and File (exception, v1.2, built)

By the owner's decision, a Schedule event of category `class` with a course can be connected to the attendance and files of one of that course's meetings, through a small table `schedule_checks` (see "Data for v1.2" in section 19 and `V1_2_PLAN.md` section 4.2). The connection is written only by one function when the user saves the presence box. There is still **no column** between Schedule and Deadline, or between Deadline and File.

Built in migration `20261212055700_schedule_checks.sql`:

- `schedule_checks (schedule_id, occurrence_date, meeting_id, created_at)`: primary key `(schedule_id, occurrence_date)`, `on delete cascade` from the event, `meeting_id` `on delete set null`, unique `schedule_checks_meeting_key (meeting_id)` (one day per meeting). RLS through `private.owns_schedule(schedule_id)`.
- The rule "the meeting belongs to the event's course, the day is a real day of the event, the event is a class with a course" is a trigger (`private.check_schedule_check`) instead of a composite key, because `schedules.course_id` can change or be set to null when a course is deleted. A second trigger (`private.prune_schedule_checks`) removes checks that no longer fit after the event changes. `private.is_occurrence(date, event_date, repeat, repeat_until)` is the shared day rule (the same as `src/lib/schedule/presence.ts`).
- `record_class_attendance(p_schedule_id, p_occurrence_date, p_meeting_id, p_status, p_files jsonb)`: `security invoker`, one transaction: attendance (insert or change), the meeting date when empty, the check (insert or move to another meeting), and at most 5 file links. It refuses days more than one day after today (UTC) as a second guard; the app allows a day only from its start time on the user's clock.

---

## 12. Security / Row-Level Security

Supabase Row-Level Security (RLS) should be used to protect user-owned academic data.

The fundamental rule is:

> An authenticated user may only access academic data that belongs to that user.

Security policies should account for indirect ownership.

For example, if a Course belongs to a Semester and the Semester belongs to a User, access to the Course must still be restricted to that User.

The same principle applies to:

- Meetings
- Attendance
- Schedule
- Deadlines
- Files

The exact RLS policies will be defined during database implementation.

---

## 13. Database Design Principles

### Keep relationships explicit

Use clear foreign-key relationships where relationships are required.

### Avoid unnecessary duplication

Do not duplicate semester, course, or user information across unrelated records when a relational reference is sufficient.

### Preserve feature boundaries

Do not create artificial relationships between Schedule, Deadline, File Manager, and Attendance simply for convenience.

### Prefer simple schemas

The MVP should use the smallest schema that correctly represents the product requirements.

### Protect data at the database level

Application-level checks should not be the only protection for user-owned data.

### Design for the current product

Do not add tables or fields solely for hypothetical future features.

---

## 14. Deferred Database Decisions

The following details are intentionally not finalized in Phase 0:

- Exact table names
- Exact column names
- UUID strategy
- Primary key implementation details
- Exact foreign-key definitions
- Exact indexes
- Unique constraints
- Exact schedule recurrence representation
- Exact File Manager metadata
- Exact meeting-material relationship
- Exact deadline-meeting relationship
- Timestamp conventions
- Soft-delete strategy
- Audit/history tables
- Database triggers
- Database functions
- Exact RLS policy definitions
- Migration structure

These decisions should be made during the implementation phase after the detailed feature behavior has been finalized.

The AI agent must not invent these details when they materially affect the data model.

---

## 15. Database Decision Rule

When implementing database changes:

1. Check `PRODUCT.md`.
2. Check `ARCHITECTURE.md`.
3. Check `FEATURES.md` when available.
4. Preserve the ownership hierarchy.
5. Preserve semester isolation.
6. Preserve feature boundaries.
7. Prefer explicit relational structures.
8. Avoid speculative tables and fields.
9. Validate constraints and security requirements.
10. Report major schema assumptions before proceeding.

The database should remain understandable, secure, and proportional to the current product scope.

```

```

---

## 16. Implementation Decisions (v1)

Decided during Phase 1, Task 4. Implemented in `supabase/migrations/20261130073815_init_schema.sql`. The database was empty when these were applied, so any of them can still be revised with a new migration.

### Tables

| Table | Key columns | Notes |
|---|---|---|
| `semesters` | `user_id`, `number` (1–20) | Unique `(user_id, number)`. Root of ownership. |
| `user_settings` | `user_id` (PK), `active_semester_id` | Stores the active semester so it is restored on return, across devices. Composite FK guarantees the active semester belongs to the same user; deleting the semester clears it. |
| `courses` | `semester_id`, `name`, `code`, `sks` (0–24) | Unique `(semester_id, code)`. No lecturer, section, or notes. |
| `meetings` | `course_id`, `number` (1–100), `date` (optional) | Unique `(course_id, number)`. |
| `attendance` | `meeting_id` (PK), `status` | `present` or `absent`. No row means not recorded yet. |
| `schedules` | `semester_id`, `title`, `category`, `location`, `notes`, `date`, `start_time`, `end_time`, `repeat`, `repeat_until` | See recurrence below. |
| `deadlines` | `semester_id`, `title`, `due_date`, `due_time` (optional), `priority`, `is_done`, `notes` | No link to files or schedules. |
| `files` | `course_id`, `meeting_id` (optional), `category`, `title`, `url` | URL only, must start with `http://` or `https://`. An optional meeting must belong to the same course (composite FK); deleting the meeting keeps the file and clears the link. |

### Value sets

Stored as `text` with `CHECK` constraints instead of Postgres enums, so values can be changed later with one constraint change.

- Schedule category: `class`, `study`, `other`
- Schedule repeat: `none`, `weekly`
- Deadline priority: `low`, `medium`, `high` (default `medium`)
- File category: `material`, `task`, `summary`
- Attendance: `present`, `absent`

### Schedule recurrence

- `repeat = 'none'`: the event happens once on `date`.
- `repeat = 'weekly'`: the event happens every week on the weekday of `date`, starting at `date`, until `repeat_until` (inclusive) or indefinitely when it is null.
- Skipping a single occurrence is not supported in v1.

### Relationships kept out on purpose

- Meeting ↔ Deadline: no column. A task from a meeting is created as a normal deadline.
- Deadline ↔ File, Schedule ↔ Deadline: no columns.

### Conventions

- `uuid` primary keys via `gen_random_uuid()`.
- `created_at` and `updated_at` (`timestamptz`) on every table; `updated_at` is maintained by a trigger.
- Hard deletes with `ON DELETE CASCADE` down the ownership chain. No soft delete or audit tables.
- `user_id` is stored only on `semesters` and `user_settings`. Other tables reach the owner through their parent.

### Security

- RLS is enabled on every table, with one policy per table for the `authenticated` role.
- `anon` has no privileges on any table.
- Indirect ownership is checked by `private.owns_semester`, `private.owns_course`, and `private.owns_meeting`. They are `SECURITY DEFINER` functions in the non-exposed `private` schema, so they cannot be called through the Data API.
- `supabase/tests/rls_check.sql` (`npm run db:check`) verifies isolation between two users, anon denial, constraints, and cascades. It rolls back all test data.

### Functions

- `public.create_semester(p_number smallint, p_courses jsonb) returns uuid`: creates a semester with its courses and makes it active, in one transaction. `SECURITY INVOKER`, so RLS applies; executable by `authenticated` only. Requires 1 to 30 courses. Migration `20261130090450_create_semester_function.sql`.

### Workflow

- Never edit an applied migration. Add a new one with `npm run db:migration <name>`, apply with `npm run db:push`, then run `npm run db:types` and `npm run db:check`.

## 17. Data for Phase 2.5 and Later

Each item needs a migration and owner approval first (section 15). Every new table keeps a user-ownership path so RLS holds (section 12).

### Built (migration `20261130121625_add_schedule_course_and_file_last_opened.sql`)

- `files.last_opened_at` (nullable `timestamptz`): set when the user opens a link from the app. "Recently added" uses `files.created_at`.
- `schedules.course_id` (nullable): optional course of an event. Composite foreign key `(course_id, semester_id)` to `courses (id, semester_id)` (new unique constraint `courses_id_semester_key`), so the course must be in the same semester. `on delete set null (course_id)`: deleting a course keeps its events. `db:check` covers these rules (38 checks).

- `profiles` (migration `20261130140020_add_profiles_and_avatar_storage.sql`): `user_id` (primary key), `display_name` (1 to 60 characters), `bio` (up to 500), `avatar_path`. One row per user, created when the profile is first saved. `avatar_path` must start with the user's own id. RLS: a user manages only their own row.
- Storage bucket `avatars` (same migration): private, 300 KB per file, `image/jpeg`, `image/png`, `image/webp`. Objects are named `<user id>/<random name>`. Storage policies let a user read, upload, replace, and delete only inside their own folder.
- `notes` (migration `20261130140357_add_notes.sql`): `id`, `user_id`, `note_date`, `body` (1 to 5000 characters), timestamps. Several notes per date, no semester link. RLS: own rows only.
- `db:check` now has 50 checks, including the isolation of profiles, notes, and avatar folders between two users.

### Not built yet

| Feature | Data needed | Note |
|---|---|---|

## 18. Demo Data

`supabase/demo/demo_data.sql` (run with `npm run db:demo`) creates a first-semester student in week 5. For the target user's Semester 1 it keeps existing courses and meetings, dates the 16 meetings of each course, and replaces attendance, schedule, deadlines, and file links. Dates are relative to the current date. File URLs are placeholders. It is for manual testing only and is not a migration.

## 19. Data for v1.0 Final (built) and Later (not created)

Each item needs a migration and the owner's approval first (section 15).

| Feature | Data needed | Note |
|---|---|---|
| Two languages (v1.0) | **Built:** `user_settings.language` (`en` or `id`, default `en`, CHECK on the two values), migration `20261130152223_add_language_setting.sql` | Also kept in a cookie so pages before sign-in use it. |
| Schedule import (v1.0) | none | Events are saved in the existing `schedules` table. No file is stored. |
| Expression card (v1.0) | none | Reads `deadlines`. |
| Interactive notes wall (v1.1) | **Built** (migration `20261201041502_add_notes_board.sql`): function `place_note(id, x, y)` (security invoker, own notes only) puts a note on top; trigger `private.notes_board_limit` keeps at most 60 on the board; CHECKs keep positions only while on the board. Columns on `notes`: `on_board` (boolean, default false), `board_x`, `board_y` (integers, set when on the board), `board_z` (stacking order). At most 60 notes on the board per user. No color or rotation column (derived from the note id). No wall width setting (fixed board). | See `V1_1_PLAN.md` section 5.3. Migration needs approval. |
| Pomodoro timer (v1.1) | none (browser only, `localStorage`) | Counts per day stay in the browser. |
| Delete account (v1.1) | **Built** (migration `20261201031853_delete_my_account.sql`): function `delete_my_account()` (`security definer`, no arguments, `authenticated` only) that deletes the caller's `auth.users` row; existing cascades remove all data | See `V1_1_PLAN.md` section 3. The photo is removed from Storage first, by the app. |
| AI chat (v1.2) | **Built** (migration `20261212094456_ai_chat.sql`): `user_settings.ai_enabled` (default off), `chat_usage` (per user and day in `Asia/Jakarta`), `chat_questions_left()`, `begin_chat_question()`, `finish_chat_question(ok)`; `reset_my_data()` turns the chat off and keeps the usage | Only finished answers count; one question at a time per user. See `V1_2_PLAN.md` section 7. Delete account removes the usage. |
| Mailbox (v1.2) | **Built** (migration `20261212071715_mailbox.sql`): `mailbox_messages` (one copy per user, English required, Indonesian optional, `read_at`), RLS select and delete own, `mark_mailbox_read(id)` | Sent with `npm run mail:send` over the database connection. See `V1_2_PLAN.md` section 6. Reset account keeps it; delete account removes it. |
| Reset account (v1.2) | **Built** (migration `20261212053845_reset_my_data.sql`): function `reset_my_data()` (`security invoker`, no arguments, `authenticated` only) that clears the active semester and deletes the caller's semesters (cascade), notes, and profile row; the account and `user_settings.language` stay | See `V1_2_PLAN.md` section 3. The photo is removed from Storage first, by the app. Tasks 5 and 6 extend it in new migrations (AI opt-in back to off; chat usage and mailbox kept). |
| Greeting card and character (v1.1) | none (images in `public/characters/`, card state in `localStorage`) | Reads `deadlines` for the panic state. |
| Semester statistics (v1.2) | none for most numbers (computed from existing tables). Optional: `deadlines.completed_at` (nullable, forward only) for "finished on time" (open decision) | See `V1_2_PLAN.md` section 5. Course status for "SKS cleared" is not planned. |
| Google Drive API (future v1.x, not v1.2) | encrypted storage of OAuth tokens per user | See `FUTURE.md` section 5. Must be removed by delete account. |
| AI chat (v1.2) | Planned: table `chat_usage` (`user_id`, `day`, `count`, primary key `(user_id, day)`), function `consume_chat_question()` (atomic, refuses at 10 a day), column `user_settings.ai_enabled` (default `false`) | See `V1_2_PLAN.md` section 7. The chat history is not stored. The API key is a server environment variable, not data. |
| AI chat (v1.2) | **Built** (migration `20261212094456_ai_chat.sql`): `user_settings.ai_enabled` (default off), `chat_usage` (per user and day in `Asia/Jakarta`), `chat_questions_left()`, `begin_chat_question()`, `finish_chat_question(ok)`; `reset_my_data()` turns the chat off and keeps the usage | Only finished answers count; one question at a time per user. See `V1_2_PLAN.md` section 7. Delete account removes the usage. |
| Mailbox (v1.2) | **Built** (migration `20261212071715_mailbox.sql`): `mailbox_messages` (one copy per user, English required, Indonesian optional, `read_at`), RLS select and delete own, `mark_mailbox_read(id)` | Sent with `npm run mail:send` over the database connection. See `V1_2_PLAN.md` section 6. Reset account keeps it; delete account removes it. |
| Reset account (v1.2) | Planned: function `reset_my_data()` (`security invoker`, no arguments, `authenticated` only). No new table | See `V1_2_PLAN.md` section 3. Keeps the account, the chat usage, and the mailbox. |
| Schedule, attendance, and files (v1.2) | Planned: table `schedule_checks` (`schedule_id`, `occurrence_date`, `meeting_id`; primary key `(schedule_id, occurrence_date)`; one check per meeting; meeting of the event's course) and function `record_class_attendance(...)` (`security invoker`, all or nothing) | See `V1_2_PLAN.md` section 4. No new column on `files` or `attendance`. |
| AI chat (v1.2) | **Built** (migration `20261212094456_ai_chat.sql`): `user_settings.ai_enabled` (default off), `chat_usage` (per user and day in `Asia/Jakarta`), `chat_questions_left()`, `begin_chat_question()`, `finish_chat_question(ok)`; `reset_my_data()` turns the chat off and keeps the usage | Only finished answers count; one question at a time per user. See `V1_2_PLAN.md` section 7. Delete account removes the usage. |
| Mailbox (v1.2) | Planned: table `mailbox_messages` (`user_id`, `kind`, `title_en`, `title_id`, `body_en`, `body_id`, `created_at`, `read_at`; one copy per user; users can select, delete, and mark read only; sending is by a developer script, not from the app) | See `V1_2_PLAN.md` section 6. Deleted means the row is removed. Cascade on delete account. |