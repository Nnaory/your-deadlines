# Feature Specification

## 1. Feature Specification Overview

This document defines the expected behavior of the application's core features.

It describes:

- What each feature does
- What information it manages
- How users interact with it conceptually
- Important feature boundaries
- MVP limitations

This document focuses on feature behavior rather than visual design.

Detailed UI/UX decisions belong in `DESIGN.md`.

---

# 2. Authentication

## 2.1 Purpose

Authentication identifies the user and protects user-owned academic data.

## 2.2 Authentication Method

The MVP uses:

- Email
- Password

Authentication is handled by Supabase Auth.

## 2.3 Initial Flow

```text
Unauthenticated User
        ↓
     Login
        ↓
Authenticated User
        ↓
Active Semester
```

If the user has no semester:

```text
Authenticated User
        ↓
No Semester
        ↓
Create Semester
```

## 2.4 Requirements

- Users must authenticate before accessing their academic workspace.
- User data must remain isolated from other users.
- Authentication should use the existing Supabase Auth system.
- The application should not create a separate authentication mechanism.

---

# 3. Semester Management

## 3.1 Purpose

Semester is the primary academic workspace boundary.

A user can manage multiple semesters independently.

## 3.2 Creating a Semester

A new semester requires:

- Semester number
- Courses

The semester does not require a custom name.

## 3.3 Semester Context

Once a semester is active, all academic features operate within that semester.

```text
Active Semester
    ↓
Courses
Schedule
Deadlines
File Manager
Attendance
```

## 3.4 Empty State

If an authenticated user has no semester:

```text
Login
 ↓
Empty academic workspace
 ↓
Create New Semester
```

After creating the semester and configuring its courses, the user enters the semester workspace.

## 3.5 Active Semester Persistence

The application should remember the user's previously active semester when possible.

When the user returns, the application should restore that semester as the active academic context.

---

# 4. Course Management

## 4.1 Purpose

Courses organize academic information within a semester.

## 4.2 Course Fields

A course currently contains:

- Course name
- Course code
- SKS

## 4.3 Excluded Course Information

The following are intentionally excluded from the current product:

- Lecturer
- Class section
- Course notes

Do not add these fields unless explicitly requested later.

## 4.4 Course Ownership

Each course belongs to one semester.

Courses from different semesters must remain independent.

---

# 5. Dashboard

## 5.1 Purpose

The dashboard provides a quick overview of the user's current academic context.

## 5.2 Initial Content

The initial dashboard prioritizes:

1. Today's Schedule
2. Upcoming Deadlines

These are the most immediately actionable pieces of information.

## 5.3 Dashboard Scope

The initial dashboard should remain focused.

Do not turn the dashboard into a complex analytics page unless explicitly requested.

Additional information may be introduced later if it provides clear value.

The owner has since asked for a richer dashboard (course tiles, a random quote, recent files). See section 16.1. This is an explicit request, so it does not conflict with the rule above.

---

# 6. Schedule

## 6.1 Purpose

Schedule manages time-based activities.

Examples:

- College classes
- Study sessions
- Other activities

## 6.2 Schedule Information

A schedule event contains conceptually:

- Event name
- Date/day
- Start time
- End time
- Location
- Category
- Repeater
- Notes

## 6.3 Recurring Schedule

Schedule supports recurring events.

This is particularly important for weekly class schedules.

A recurring event should be represented as a recurring schedule rather than requiring the user to manually recreate the same event every week.

The exact recurrence implementation is defined during technical implementation.

## 6.4 Schedule Behavior

The Schedule feature should allow the user to:

- View scheduled activities
- Create activities
- Edit activities
- Remove activities
- Manage recurring activities

The exact interaction pattern is defined in `DESIGN.md`.

## 6.5 Feature Boundary

Schedule is a time-management system.

A Schedule event is not automatically a Deadline.

---

# 7. Deadlines

## 7.1 Purpose

Deadlines manage tasks or obligations that need to be completed by a specific date and/or time.

## 7.2 Deadline Information

A deadline contains conceptually:

- Name
- Date
- Time
- Priority
- Status
- Notes

## 7.3 Status

The initial status model is:

- Not done
- Done

No additional workflow states are required for the MVP.

## 7.4 Deadline Behavior

The user should be able to:

- Create a deadline
- View deadlines
- Edit deadlines
- Mark a deadline as done
- Mark a deadline as not done
- Remove a deadline

## 7.5 Priority

Deadlines have a priority value.

The exact priority options are a product/UI decision that can be finalized during implementation.

## 7.6 Feature Boundary

Deadlines are intentionally independent from the File Manager.

A deadline:

- Does not require a file.
- Does not require a Google Drive URL.
- Does not automatically create a File Manager entry.

---

# 8. File Manager

## 8.1 Purpose

File Manager organizes academic resources stored externally.

The application acts as an organizer and index rather than the actual file storage system.

## 8.2 External Storage

The MVP uses Google Drive as the primary external file storage location.

The application stores URLs.

The application does not upload or store the actual file contents.

## 8.3 Organization

Files are organized by course.

Current categories:

- Material
- Task
- Summary

Conceptually:

```text
Course
├── Material
├── Task
└── Summary
```

## 8.4 File Behavior

The user should be able to:

- Add an external file URL
- Organize it under the appropriate course/category
- Open the external resource
- Edit its information
- Remove the entry

## 8.5 Optional Nature

File Manager entries are optional.

Not every academic activity requires a file.

For example:

- A physical assignment may have no file.
- A class may have no uploaded material.
- A task may exist without a Google Drive document.

## 8.6 Summary Progress

The product concept expects summaries to be useful when course materials exist.

The application may later use material/summary information to visualize course progress.

For example:

```text
5 meetings
5 materials
4 summaries
```

could indicate that one meeting does not yet have a summary.

The exact progress calculation and UI behavior are defined separately.

## 8.7 Feature Boundary

File Manager does not automatically create or manage Deadlines.

A task file may exist without a Deadline.

A Deadline may exist without a task file.

---

# 9. Course Meetings

## 9.1 Purpose

Meetings represent individual course sessions.

Each course consists of numbered meetings.

Example:

```text
Course
├── Meeting 01
├── Meeting 02
├── Meeting 03
├── Meeting 04
└── ...
```

## 9.2 Meeting Number

Each meeting must have a meaningful meeting number within its course.

The meeting number is important for:

- Attendance
- Course progress
- Academic organization

## 9.3 Meeting Context

A meeting may contain or reference:

- Attendance information
- Material information
- Task information

The exact fields are defined by the database and detailed implementation.

## 9.4 Meeting Workflow

A typical workflow may be:

```text
Course Meeting
    ↓
Record Attendance
    ↓
Add Material if available
    ↓
Add Summary if applicable
    ↓
If there is a task
    ↓
Create Deadline
```

The Deadline remains in the Deadline system.

---

# 10. Attendance

## 10.1 Purpose

Attendance records whether the student attended a course meeting.

## 10.2 Attendance States

Only two states are required:

- Present
- Absent

Illness, permission, or other reasons are still represented as absent.

No additional attendance categories are required in the MVP.

## 10.3 Attendance Context

Attendance is associated with:

```text
Course
 ↓
Meeting
 ↓
Attendance
```

The user should be able to understand which meeting number each attendance record belongs to.

## 10.4 Attendance Behavior

The user should be able to:

- View course meetings
- Record attendance
- Change attendance when necessary
- Review attendance history

## 10.5 Attendance Overview

The application should eventually provide a clear overview of attendance by course.

The exact visualization is defined in `DESIGN.md`.

---

# 11. Semester Switching

## 11.1 Purpose

Users may have multiple semesters and need to switch between them.

## 11.2 Behavior

When the active semester changes:

- Courses change
- Schedule context changes
- Deadline context changes
- File Manager context changes
- Attendance context changes

The application must not mix information from different semesters.

## 11.3 Conceptual Flow

```text
Semester 1
    ↓
Switch Semester
    ↓
Semester 2
    ↓
All academic context updates
```

## 11.4 Active Semester

The application should maintain one active semester at a time for the current user session/context.

---

# 12. Feature Interaction Rules

The core features are separate systems.

**Exception for v1.2 (owner's decision, built only in task 3 of `V1_2_PLAN.md`).** A Schedule event of category `class` that has a course can be connected to Attendance and to Files of that course's meeting, **only through the presence box, when the user presses Save**. The save records the attendance, can add file links to the meeting, and checks the occurrence off in the calendar. Nothing is created automatically, adding or editing an event never creates attendance or files, and **Deadlines stay separate** from Schedule, Attendance, and Files. All other rules in this section stay as they are.

Built (v1.2 task 3): a check is removed by "Remove check" (attendance and links stay), deleted with its event, and removed by the database when the event no longer fits it (another course or category removes all checks of the event; a new date or repeat removes the days that are no longer days of the event). Attendance and file links are never removed by these rules.

## Schedule → Deadlines

No automatic relationship is required.

A scheduled activity does not automatically become a deadline.

---

## Deadlines → File Manager

No automatic relationship is required.

A deadline may exist without a file.

---

## File Manager → Deadlines

Adding a file does not automatically create a deadline.

---

## Meeting → Deadline

A task discovered during a meeting may lead the user to create a Deadline.

The Deadline remains managed by the Deadline system.

---

## Meeting → File Manager

Meeting materials, tasks, or summaries may be represented in the File Manager.

The exact relationship between a meeting and file entries may be refined during implementation.

---

## Meeting → Attendance

Attendance belongs directly to the course meeting context.

---

# 13. MVP Feature Boundaries

The MVP should provide a complete basic workflow for:

```text
Login
 ↓
Create Semester
 ↓
Add Courses
 ↓
Enter Semester
 ↓
Manage Schedule
 ↓
Manage Deadlines
 ↓
Organize Academic Links
 ↓
Record Attendance
```

The MVP does not require:

- Google Drive API
- Google Calendar synchronization
- Automatic external data import
- AI assistant
- Complex notifications
- Advanced analytics
- Collaboration
- Social features
- Native mobile application
- Application-owned file storage

---

# 14. Deferred Feature Decisions

The following details are intentionally left open for later decisions:

- Exact schedule recurrence rules
- Exact schedule categories
- Exact deadline priority levels
- Exact file metadata
- Exact material/summary progress calculation
- Exact meeting metadata
- Exact meeting-to-file relationship
- Exact meeting-to-deadline relationship
- Detailed attendance statistics
- Notification behavior
- Reminder implementation
- Advanced search/filtering
- Bulk operations
- Import/export functionality

These decisions should be made when the relevant feature is implemented rather than being invented prematurely.

---

# 15. Feature Implementation Rule

When implementing a feature:

1. Read this document.
2. Check `PRODUCT.md`.
3. Check `ARCHITECTURE.md`.
4. Check `DATABASE.md`.
5. Check `DESIGN.md` when UI behavior is involved.
6. Implement only the required behavior.
7. Preserve feature boundaries.
8. Do not introduce automatic relationships that are not specified.
9. Avoid adding features because they appear convenient.
10. Validate the behavior after implementation.

If a requirement is unclear or conflicts with another document, do not silently choose an interpretation when the decision affects product behavior.

Report the conflict and request clarification.

```

```

---

# 16. Planned Refinements & Future Features

Requested by the owner after trying the Phase 2 build with demo data. They refine the MVP screens and add new ones. Status is tracked in `TASK.md` (Phase 2.5). Layout details were in the old design rules, section 19 (now `docs/archive/DESIGN_v1.md`); since v1.4 they are in `DESIGN.md` sections 6.5 to 6.14. Feature boundaries from section 12 still apply: nothing here creates an automatic link between Schedule, Deadlines, and Files.

## 16.1 Dashboard

The dashboard should not look empty. It keeps Today's Schedule and Upcoming Deadlines and adds:

- **Course tiles.** Every course of the active semester as a card. Selecting a card shows a short summary of that course (attendance, summary progress, next class, number of links) and shortcuts to:
  - Attendance
  - File Manager, already filtered to that course
  - Schedule, filtered to that course
  - Course detail
- **Random quote.** An English quote from an international quotes API (DummyJSON, free, no key). A new quote appears on every refresh or page open and is shown with the name of its author when there is one. Placement is chosen for good composition. A built-in fallback list is used when the API cannot be reached.
- **Recently uploaded files.** The latest links added to the File Manager.
- **Recently opened files.** The links the user opened last. This needs the app to remember when a link is opened (see `DATABASE.md` section 17).
- **Other useful items** that suit the layout, for example "this week at a glance" or an attendance streak. The dashboard must stay unique and attractive, not a generic grid of statistic cards.
- **Latest time note** from the future time-notes feature (16.7).

## 16.2 Schedule

- An event can optionally belong to a course. This allows filtering the schedule by course (used by the course shortcuts). A deadline or a file still has no automatic link to a schedule event (section 12 holds). The course must be in the same semester as the event.

- Two columns: the calendar on the left (about two thirds) and the event list on the right (about one third).
- Only the event list scrolls. The calendar stays in place.
- A small switch on the list chooses **past events** (move left) or **upcoming events** (move right). This replaces the single list of the whole month, where finished and unfinished events were mixed.
- The calendar keeps its month/week choice.

## 16.3 Deadlines and work suggestion

- The grouped list (Overdue, Today, Upcoming, Completed) takes about two thirds of the screen. A **work suggestion** panel takes the remaining third (see `DESIGN.md` section 6.7 for its position; before v1.4: `docs/archive/DESIGN_v1.md` section 19.3).
- The suggestion takes **priority** and **time left** into account.
- Proposed scoring (to be tuned when implemented): `score = priority weight x urgency weight`.
  - Priority weight: high 3, medium 2, low 1.
  - Urgency weight by time left: overdue 5, within 24 hours 4, within 3 days 3, within 7 days 2, later 1.
  - Open deadlines are ranked by score. Ties go to the earlier due date.
  - The panel shows the top few items with a plain reason ("Overdue by 3 days", "High priority, due in 2 days") and a suggested order for today.
- The suggestion only reads Deadlines. It does not create deadlines, schedule items, or files (section 12 still holds).

## 16.4 Courses

- Two views the user can switch between, similar to Google Drive: the existing **list**, and **square cards**.
- Selecting a card opens the same short course summary and shortcuts as the dashboard tiles (16.1).
- The chosen view is remembered.

## 16.5 File Manager

- The File Manager looks like folders. Each course is a folder tile. Opening a folder shows only the links of that course. The app never shows the links of all courses mixed together.
- Inside a folder the user filters by type: Material, Summary, or Task.
- A folder has its own address (for example `/files/[courseId]`), so the dashboard and course cards can open it directly.

## 16.6 Attendance

- Course cards are shorter and sit two per row. The meeting grid grows downward to fit.

## 16.7 Profile and time notes (built)

Requested by the owner and built after the Phase 2.5 screens.

- **Edit profile.**
  - Profile photo is an uploaded image. The size is limited (small file, a few users) and the file is stored in Supabase Storage, treated as the app's own server. When the user replaces or removes the photo, the old file is deleted from Storage so it does not fill up. (Changed from "link only" by the owner.)
  - Editable fields: name, bio, and similar. There is no username. The email identifies the user.
- **Time notes.** The user can write a note or story on a chosen date (for example today). The newest note appears on the dashboard. All notes are listed in the profile.

Details as built: the browser scales the picture to a 384 px square, at most 300 KB, JPG, PNG, or WebP (checked on the server by file content). The photo is private and shown through a short-lived signed address. Notes belong to the user, not to a semester, so they stay when the active semester changes. The profile is at `/profile`; the notes are in its "Time notes" section.

---

# 17. Final Features for v1.0 (built)

Requested by the owner and built. Full plan, flows, limits, and checks are in `V1_PLAN.md`. Summary:

- **17.1 Schedule import.** The user uploads a calendar file (`.ics`, the standard export of Google Calendar, Apple Calendar, Outlook, and many university timetables), checks a preview, and saves all chosen events in one step. Supported: title, date, start and end, location, notes, weekly repeat (until a date or a count), time zones. Not supported (shown as skipped): all-day events, events that cross midnight, other repeat rules, and single-day exceptions. Events can be matched to a course and categorized in the preview. Limits: 1 MB, 500 events, file content is only read, never fetched.
- **17.2 Two languages.** English (default) and Indonesian, chosen in Settings and remembered per user. All interface text, messages, and date and time formats follow it. User-written data, quotes, and docs are not translated.
- **17.3 Expression card.** On the dashboard, a card with a face that changes expression at random and a greeting next to it (a new random greeting on every open). When a deadline that is not done is less than 3 hours away, the face panics, the card turns a striking color, and a note asks the user to finish the task as soon as possible. Otherwise it is only a friendly card.
- **17.4 Interface polish.** Real date and time on the right of every page header, a small credit line (made by Nnaory, 2026), the logo, a background with fine lines, and an own loading animation (a planet with a dashed ring, speeding up and slowing down).

Feature boundaries (section 12) still apply. The expression card only reads deadlines. The calendar import only writes schedule events.

# 18. Features for v1.1 (built)

Full plan in `V1_1_PLAN.md`. Summary:

- **18.1 Pomodoro timer.** A helper, not a main feature: no sidebar entry. A card at the bottom of the dashboard and an "Other features" section below the bio in the profile, both showing the same timer (state in the browser). Focus, short break, long break; lengths set on the card; no link to courses or deadlines.
- **18.2 Time-notes wall.** A small card in the profile expands into a board with a grid motif. The user creates notes and drags them around. All notes have the same size and can be stacked. A folder at the bottom right is the storage and manager: a note dropped there is kept but not drawn; the manager can add it back to the board, edit, or delete it. Keyboard alternatives to dragging are required.
- **18.3 Greeting footer card with an anime character.** Replaces the expression card. A small card fixed at the bottom right of every workspace page, above the content, that can be minimized. A half-body anime character stands on the card's bottom line, larger than the card. Nine emotions (idle, happy, blink, talking, thinking, worried, sleepy, waving, blushing), still images moved with CSS and small effects. Click changes the emotion and the line. The deadline panic state stays: the card turns striking and the character looks worried. A chat field is shown as a disabled "coming soon" placeholder for the later AI.
- **18.4 Delete account.** In Settings. Deletes the whole account and all data, including the profile photo, and keeps no copy. Needs email and password to confirm.
- **18.5 Confirmation email (cancelled for v1.1).** Email verification is turned off: a new account is signed in right away. The own confirmation email (app look, English or Indonesian) is prepared and planned for a later version (`FUTURE.md` section 7).

Feature boundaries (section 12) still apply: none of these may create links between Schedule, Deadlines, and Files. The footer card only reads deadlines.

# 19. Features for v1.2 (built; the state as built is in `TASK.md`)

Full plan, flows, limits, and checks are in `V1_2_PLAN.md`. Summary:

- **19.1 Character update.** The ten pictures are 1:1 (1000 x 1000 px). A new emotion, `angry`, joins the nine. The deadline rule has two levels: less than 3 hours away, the character is worried; less than 1 hour away, or passed up to 3 hours ago, the character is angry. The card text follows the level, and a label (Due soon, Urgent, Overdue) with an icon names the state on the card and on the minimized tab.
- **19.2 Reset account.** In Settings. Deletes all data (semesters and everything under them, notes, profile and photo) but keeps the account (email and password). The user signs in again and creates a new semester.
- **19.3 Schedule, attendance, and file links connected.** Only for events of category `class` that have a course. Clicking an event opens a small detail popup (Edit, Attendance, Close). Choosing Edit or Attendance slides the detail to the left and shows the edit box or the presence box beside it. The presence box records present or absent for a meeting number, can optionally add file links (material, task, summary) for that meeting, and checks the event off in the calendar. The same shortcut is in the list beside the calendar and in the dashboard's schedule. This is an owner-approved exception to section 12 (see there).
- **19.4 Semester statistics.** A new page with its own sidebar entry, following the active semester: academic overview, course documentation (material, summary, and task coverage), attendance, deadlines, academic activity, and highlights. Real data only, "no data yet" instead of zero, meetings not held are never absences.
- **19.5 Mailbox.** A page with its own sidebar entry and an unread count. Text messages from the developer (what's new, maintenance, other news). Users cannot reply. No banner, no images. A deleted message is gone for good.
- **19.6 AI chat with Gemini.** A chat popup opened from the greeting card, like the notes wall. The character answers questions about the user's own data in the app and refuses other topics. 10 questions a day. Off until the user turns it on in Settings. Read only.
- **19.7 README.** The repository's README is rewritten.
- **19.8 Fonts and dates (added by the owner).** Ubuntu for headings, menus, task names, and text; JetBrains Mono (tabular digits) for numbers, dates, times, semester labels, and priority; the quote keeps Newsreader. English dates read weekday, month, day, year; the schedule list shows one date per group.
- **19.9 Sign-out of old sessions (added by the owner).** A browser that has not been used for more than 7 days is signed out on its next visit, with a short notice on the login page. Closing the browser does not sign out.

Changes made during the build (owner's review): the **mailbox** is an envelope icon in the header that opens a popup with the messages, not a page or a menu entry; the **AI chat** character is called **Nao** and introduces herself; attendance can be recorded for a class that already passed, never for one that has not started, and a recorded class can be changed.

Feature boundaries (section 12) still apply, with the one exception in 19.3.

# 20. Future Features (v1.3 and later, not scheduled)

Recorded in `FUTURE.md`: a landing page, an Android app (APK), and sign-up with Google (v1.3); the Google Drive API for the file manager (changes the "links only" rule, needs approval), email verification with an own confirmation email, and an admin dashboard (future v1.x). Each needs a discussion first.