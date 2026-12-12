# V1.2 Plan

The plan for everything between the v1.1.0 release and v1.2. Written from the owner's requests. Status marks follow `TASK.md`. Ideas for v1.3 and later are in `FUTURE.md`. Image rules for the character are in `CHARACTER_ASSETS.md`.

Decisions marked **(agent)** were left to the agent by the owner ("follow your best advice"). The owner can change them at any time. Items marked **[decided]** were open questions (written **[?]** while open). The owner answered all eight on the day the plan was reviewed: every proposal was accepted (section 10). The marks stay in the text so the reason for each decision can be found.

## 1. Order of work

Small and self-contained first, then the data feature that others read, then the biggest and riskiest one. One task at a time, then owner review (`ROADMAP.md` section 13).

1. **Character update** (1:1 images, new `angry` emotion, new 3-hour and 1-hour rule). Small, visible, and the chat in task 6 builds on it.
2. **Reset account** (one database function and a Settings screen). Done early because it also gives a clean account for testing task 3.
3. **Schedule, attendance, and file links connected** (class events get a presence box, a check mark, and optional file links; new detail popup).
4. **Semester statistics** (new sidebar entry). It reads the data that task 3 makes richer.
5. **Mailbox** (new tables, sidebar entry, unread count).
6. **AI chat with Gemini** (chat popup, server route, daily limit). Last, because it needs the owner's API key, it reads everything the earlier tasks built (and may reuse the statistics functions), and it is the one with the most risk.
7. **README and release** (new README, docs, final checks, tag `v1.2.0`).

**Additions (section 11, added later by the owner):** the Ubuntu font (task A) and automatic sign-out of old sessions (task B). Both are small and independent of tasks 1 to 6. Proposed place: task A first of all (it changes the look of every screen, so the later browser checks and screenshots are done once, with the final font), task B after task 2 (it touches the same sign-out code as reset account and delete account). The owner can reorder them.

Each task ends with `typecheck`, `lint`, `i18n:check`, and where the database changes, `db:push`, `db:types`, and `db:check`. Every new text exists in English and Indonesian. Every migration needs the owner's approval before it is applied. Back up first (`.backup/`) before any change to existing data.

**Dropped from v1.2:** the Google Drive API (owner's decision, moved to `FUTURE.md`).
**Ignored on purpose:** the small logo change. The file names and sizes are the same, so no work.

---

## 2. Character update (task 1)

The owner redrew the images. They are now **1:1, 1000 x 1000 px**, and there is a tenth image, `angry.webp` (already in `public/characters/default/`).

### 2.1 Images

- All ten files are square, 1000 x 1000. The card, the placement rule ("starts at the bottom line of the card, larger than the card, head above the top edge"), and the next/image sizes were built for the old 1024 x 1536 pictures. Update them for 1:1 and check in the browser: the cut line, the head above the card, the placeholder silhouette, the minimized tab, and the mobile version.
- Preload and stacking stay as they are (all pictures in the page at once). `angry` becomes the tenth stacked picture. File sizes are about 45 to 70 KB each, so about 0.5 MB in total before resizing by Next.js.
- `CHARACTER_ASSETS.md` is updated: 1:1, 1000 x 1000, ten files.

### 2.2 The new deadline rule

Today (v1.1) the card is calm, or in panic when an open deadline is less than 3 hours away or passed less than 3 hours ago. The panic has one look (`worried`). New rule:

| Time to the nearest open deadline | State | Character |
|---|---|---|
| More than 3 hours | Calm | Normal emotions |
| 1 to 3 hours | Panic, level 1 | `worried` (sweat drop, trembling) |
| Less than 1 hour | Panic, level 2 | `angry` |
| Passed, up to 3 hours ago | **[decided]** see below | |

**[decided] Overdue deadlines.** The owner said "-3 hours worried, -1 hour angry". A deadline that is already past is the worst case. **Proposal (accepted):** passed (up to 3 hours ago) is also `angry`, because it is more urgent than "less than 1 hour". The alternative is `worried` for the passed range. The answer changes one line of the rule and its script checks.

- Priority stays: panic (angry or worried) is above a click reaction, sleepy, first greeting, and random moments. In both panic levels clicks do not make the character cheerful.
- `angry` effects (CSS only, within the limit of about 6 effects): an anger mark that pops beside the head, a stronger and faster shake than `worried`, and a red-tinted pulse on the card ring. Under reduced motion the effects and the shake stop and the face still changes.
- Texts: the panic text of level 2 is firmer than level 1 (for example "Less than an hour left. Do it now."), with its own line bank for `angry` clicks, in English and Indonesian. The card still names the task, the time left, and links to Deadlines. Not color alone: icon and text. The one-time screen reader announcement happens when panic starts and again when it rises to level 2.
- The urgent rule `findUrgent` gets a `level` (1 or 2). The script checks (22 in `character.test.mts`, 15 for the urgent rule) grow with the boundaries: exactly 3 hours, 3 hours minus a minute, exactly 1 hour, 1 hour minus a minute, passed.
- The minimized tab keeps the danger badge, and the badge shows the level by an icon and a text, not by color alone.

### 2.3 Checks

Script checks for the rule and the line banks. Browser run with a temporary account: all ten emotions appear, 1:1 layout on desktop and mobile in light and dark, level 1 and level 2 panic, reduced motion, axe 0 violations, no console problems. Remove the account afterwards.

---

## 3. Reset account (task 2)

Deletes **all data** but keeps the **account** (email and password). The account is fresh, as if just created.

### 3.1 What is deleted and what is kept

| Deleted | Kept |
|---|---|
| All semesters (and through cascade courses, meetings, attendance, schedule, deadlines, file links, class checks) | The account in Auth (email and password) |
| All time notes (including the wall positions) | The chat usage count of today (so reset cannot be used to get more questions, see task 6) |
| The profile (name, bio) and the profile photo in `avatars` | The mailbox (it is not academic data; messages the user deleted must not come back) |
| `user_settings` choices that point at data (the active semester) | **[decided]** Language, see below |

**[decided] Settings after a reset.** **Proposal (accepted):** keep the language (it is a preference of the person, not data), and set the AI opt-in back to off (task 6) so the person decides again. The alternative is to reset everything to defaults including the language.

The browser keeps nothing that belongs to the data: Pomodoro, the character's state, and card choices in `localStorage` are cleared like in delete account.

### 3.2 Flow

1. Settings, "Danger zone", a second card above "Delete account": **"Reset account"**. Plain words: everything you made is deleted, your email and password stay, you will sign in again and create a new semester. Not undoable.
2. The dialog asks for the **email and password** (same re-authentication as delete account).
3. The server action, in this order: verify the password with the user's own session; remove every object in the user's own `avatars` folder (stop if this fails); call the database function `reset_my_data()`; sign out; clear the browser data; go to the login page with the notice "Account reset. Sign in again to create a new semester."
4. After the next sign-in the account has no semester, so the app shows the existing empty state and `/semesters/new`.

### 3.3 Database **(agent)**

`reset_my_data()`: no arguments, **`security invoker`**, so row-level security does the work and it can only touch the caller's rows. It runs in one transaction: delete from `semesters` (cascade), `notes`, `profiles`, and clear the active semester in `user_settings`. `execute` for `authenticated` only. Compared with `security definer` (as in `delete_my_account()`), invoker needs no special trust because every table it touches already allows the owner to delete.

### 3.4 Checks

- `db:check`: after the function as user A, A has no rows in those tables and still has the account, the chat usage, and the mailbox; user B is untouched; anon cannot call it.
- Browser run with a temporary account that has a photo, a note, and demo data: wrong email keeps the button disabled, wrong password changes nothing, the right data resets, the redirect shows the notice, sign-in with the same password works, the semester list is empty, the photo object is gone. axe on the dialog in both languages. Remove the account afterwards.

### 3.5 Test data for the owner's account

The owner allowed this for task 3: if the data of the **current account** is hard to arrange, the agent may reset it and fill it with new demo data (`npm run db:demo`), **keeping the email and password**. Before doing that, back up (`.backup/`) and say so in the report. This permission covers only that account and only the data, never the credentials.

---

## 4. Schedule, attendance, and file links connected (task 3)

The owner's request: a schedule event of category **class** is a class meeting. From the event, the user can record attendance, optionally add file links for that meeting, and check the event off in the calendar, all in one box.

### 4.1 Boundary note

`FEATURES.md` section 12 says Schedule, Deadlines, and Files have no automatic links. This task is an **explicit owner exception**, limited to:

- Schedule (category `class` only) with Attendance, and with Files of the meeting.
- It happens **only when the user presses Save in the presence box**. Nothing is created in the background, and adding or editing an event never creates attendance or files by itself.
- **Deadlines stay separate.** No link to or from deadlines is added.

`FEATURES.md` section 12 and `DATABASE.md` section 11 are updated with this exception.

### 4.2 What the data looks like **(agent)**

Facts today: a schedule event can repeat weekly, and an occurrence is not a row (it is computed from the date and the weekday). Attendance belongs to a meeting (`attendance.meeting_id`). Meetings are numbered per course (16 by default) and have an optional date. `schedules.course_id` is optional. `files.meeting_id` is optional and already exists.

So an occurrence needs a small place to remember "this day of this event is done, and it was meeting number N". New table:

| Table | Columns | Rules |
|---|---|---|
| `schedule_checks` | `schedule_id`, `occurrence_date`, `meeting_id` (nullable), `created_at` | Primary key `(schedule_id, occurrence_date)`. A row means "checked". `on delete cascade` from the event; `meeting_id` is `on delete set null`. At most one check per meeting (unique `meeting_id`). The meeting must belong to the event's course (composite key). RLS through the event's semester, like the other tables. |

- **No new column on `files` or `attendance`.** Files are saved with the meeting they belong to, so they already show up in the file manager, the meeting grid, and the statistics.
- `occurrence_date` must be a real occurrence of the event (the date or a later weekly date, the same weekday, not after `repeat_until`). A database function checks this.
- One function does the save in one transaction, `record_class_attendance(schedule_id, occurrence_date, meeting_id, status, files jsonb)`, `security invoker` (RLS applies): it checks the rules, sets or updates the attendance, sets the meeting's date to the occurrence date when it has none, writes the check, and inserts the optional file links (at most 5 per save). If anything fails, nothing is saved.
- **Unchecking:** the presence box has "Remove check", which deletes only the check row. Attendance and files stay. Attendance itself is changed in the box (it shows the saved state when reopened) or in Attendance as before.
- Deleting an event deletes its checks. Attendance and files stay.

### 4.3 Rules **(agent)**

- The presence shortcut is shown for events with category `class` **and** a course. For a class without a course, the box shows "Choose a course for this class first" with a button to edit. Nothing is guessed.
- **[decided] Future occurrences.** **Proposal (accepted):** attendance can be recorded from the start time of the occurrence onward. Before that the button is disabled with a short reason ("This class has not started yet"), so a future meeting can never be marked absent by mistake (a meeting not yet held is never an absence, see section 5.2). The clock is read on the client (`src/lib/schedule/local.ts`), never on the server.
- The meeting number is chosen in the box. **Default:** the meeting that already has this date, else the first meeting without attendance. If the chosen meeting already has another occurrence's check, the box says so and asks for another number.
- File links in the box: optional. "Add a link" adds a row: category (Material, Task, Summary), title, URL (http or https, same validation as the file manager). Empty rows are ignored. Never required, never created automatically.

### 4.4 Screens

**The event detail popup (new).** Clicking an event (in the calendar, in the list on the left of the calendar, and in "Today's schedule" on the dashboard) opens a **small detail popup** that shows the title, date and time, location, course, category, notes, and the check mark state. It has buttons: **Edit**, **Attendance** (class events only), and **Close** (an X and Escape). It replaces the current "click opens the edit dialog".

**Two panels, one motion.** When the user presses **Edit** or **Attendance**, the detail popup **slides a little to the left** and the chosen panel (the edit form or the presence box) appears **on its right**. Pressing the other button swaps the panel. Each panel has its own close button; closing the panel moves the detail back to the center; closing the detail closes everything. On small screens there is no room for two boxes, so the panel replaces the detail in the same popup with a "Back" button. Under reduced motion the slide is replaced by an instant change.

**Shortcut.** In the list on the left of the calendar, and in the dashboard's "Today's schedule", each class event with a course gets a small **Attendance** icon button (44 px target, a text label for screen readers). It opens the popup with the presence box already open (the detail is already shifted left). A checked event shows a check mark and the word "Attended" or "Absent", not by color alone. Pressing the shortcut for a day that cannot be recorded yet shows the disabled reason.

**The presence box.** Title (event, date, course). Present or Absent (two big options). Meeting number. "Files from this class" with "Add a link" rows (optional). Save, Remove check (when checked), Close. Field errors from the server, in both languages.

### 4.5 Accessibility

Both boxes are one dialog with a focus trap, a visible close button, Escape closes the panel first and the detail second, and focus returns to the event that opened it. The two boxes have labelled headings. The slide never moves focus by itself except to the new panel's heading.

### 4.6 Checks

- `db:check`: the check table's rules (valid occurrence, meeting of the same course, one check per meeting, isolation between users, anon), the function (all or nothing, at most 5 files, the meeting date is set only when empty).
- Script checks for the occurrence rule (weekly, `repeat_until`, weekday) and for "can record now".
- Browser run: detail popup from calendar, left list, and dashboard; Edit and Attendance panels and the swap; save with and without files; remove check; reopen shows the saved state; future occurrence disabled; class without a course; keyboard only; mobile layout; axe; light and dark; both languages. Use the owner's account only with the permission in section 3.5 or a temporary account.

---

## 5. Semester statistics (task 4)

A new page **Statistics** with its own entry in the sidebar (and in the mobile "More" menu). It follows the **active semester** and changes when the semester is switched. The owner's full specification is kept below in its own words as a summary; this section decides how to build it.

### 5.1 What it shows

Sections in this order (the owner's suggested layout):

1. **Academic overview:** total courses, total SKS, overall attendance, and the SKS cleared and remaining **if available** (see below).
2. **Course documentation:** Best Documented Course, Material Coverage, Summary Coverage, Task Documentation, material, summary, and task file statistics, and a comparison bar per course.
3. **Attendance:** overall rate, per course, highlights (best, lowest, most absences), and a contribution grid of the attendance history by meeting order.
4. **Deadlines:** completion rate, completed, open, overdue, distribution by priority and status, per course if a course relation exists.
5. **Academic activity:** schedule overview (events, classes, study sessions, categories, busiest day), weekly activity, and an activity contribution grid.
6. **Semester highlights:** best documented course, best attendance, courses that need attention.

### 5.2 Calculation rules (from the owner's section 9, plus decisions)

- Everything is limited to the active semester and computed from real data. **No dummy numbers.** Missing data is shown as "no data yet", **never as 0**. A percentage with a zero denominator shows "no data yet".
- Attendance rate = present / meetings with a record x 100%. Illness and permission are absent (as recorded in the app). **A meeting without an attendance record is "not held or not recorded" and is never counted as absent.**
- **A meeting "has been held" when it has an attendance record (present or absent) (agent).** This keeps the rules free of the clock (the server never reads the clock), and it matches "meetings not held yet are not absences".
- Material Coverage = held meetings that have at least one `material` file / held meetings. Summary Coverage = held meetings with a `summary` file / held meetings with a `material` file (a summary is only needed where material exists). Task Documentation = the count of `task` files per course, shown as a count and a bar relative to the course with the most; it is **not** a completion indicator and the page says so in a short note.
- "Best Documented Course" = the highest average of Material Coverage and Summary Coverage (agent); Task Documentation is shown beside it but is not in the average, because not every task has a file. Ties are shown together. A course with no held meeting is not ranked.
- "Needs attention" = the lowest attendance, the lowest documentation, or the most overdue deadlines (agent). It is shown with the reason, never as a grade. A short line on the page says the statistics are for the student's own reflection, not a score.
- Task Documentation is not shown as proof that a deadline was done. Attendance and documentation are separate indicators, so they never get merged into one number.
- The schedule counts show registered activities, not proof that they were attended. The page says so.
- Statistics change as soon as the user adds, edits, or deletes the related data (the same revalidation as the other pages).

### 5.3 Data that does not exist yet **[decided]**

1. **SKS Cleared and Remaining.** The app has no grade or pass status. The owner's text allows this: show **Total SKS** and "registered SKS" first, and do not assume a course is finished. **Proposal (accepted):** build no new data now; show Total SKS only and leave out Cleared and Remaining. A "course status" field (for example in progress, passed) could come later if the owner wants it.
2. **Deadlines finished on time.** This needs the time when a deadline was marked done. The table has only `is_done`. **Proposal (accepted):** add a nullable `completed_at` to `deadlines` (migration; set when marked done, cleared when marked open again). It is **forward only**: deadlines finished before the migration have no time and are shown as "finished (time unknown)", not as late or on time. Without the column the page shows only done, open, and overdue.

### 5.4 Build notes **(agent)**

- Data layer in `src/lib/data/` reads the rows of the active semester (courses, meetings with attendance, files, deadlines, schedule). The numbers come from **pure functions** in `src/lib/statistics/` with script checks, so the AI chat (task 6) can reuse them.
- Because the server does not read the clock, any value that needs "today" (overdue count, "now" in the grids) is finished **on the client** with `src/lib/schedule/local.ts`. The page wraps its data reading in its own `<Suspense>`.
- Charts are **own components**: progress bars, bar rows, and contribution grids made of plain elements and Tailwind tokens. No chart library. Every chart has the numbers as text beside it or in a table that screen readers can read; a grid cell has a text label (date and value) and never uses color alone (a number or pattern).
- Weekly activity needs the occurrences of weekly events in a range. Use the existing schedule expansion code and a range from the first to the last date in the semester's data (capped, **(agent)** at 26 weeks), so the grid never grows without limit.
- Empty state: a new semester shows the page with "no data yet" notes and links to add courses, schedule, or attendance, not a blank page.

### 5.5 Checks

Script checks for every rule above, including zero denominators, no records, ties, unrecorded meetings, `completed_at` null, and a semester with one course. Browser run with demo data and with an empty semester, switching semesters, light and dark, both languages, 390 px and 1280 px, axe, keyboard use. The numbers on the page are compared with direct database queries.

---

## 6. Mailbox (task 5)

Messages **from the developer to the users**: what's new after an update, maintenance notes, and other news. **Text only**: no images, no banner, no end time, no replies. Each user can **delete** messages, and a deleted message is **gone for good**.

### 6.1 Owner's answers

- Users **cannot reply**.
- **No banner** (no maintenance banner on other pages), no pictures. Only text.
- Every message is clearly marked **"Message from the developer"**.
- A deleted message **cannot be restored**. It is removed from the user's own table in the database.

### 6.2 Data **(agent)**

Because a deleted message must really be removed from the account, each user gets **their own copy** of a message (instead of one shared message plus a "deleted" mark that would stay in the database).

| Table | Columns | Rules |
|---|---|---|
| `mailbox_messages` | `id`, `user_id`, `kind` (`update`, `maintenance`, `info`), `title_en`, `title_id`, `body_en`, `body_id`, `created_at`, `read_at` | `user_id` references `auth.users` (`on delete cascade`, so delete account removes the mailbox). CHECK on lengths: title 1 to 120, body 1 to 2000 characters (plain text). At least the English text must exist; a missing Indonesian text falls back to English. |

- **RLS:** a user can **select** and **delete** their own rows. A user can set `read_at` only (a small function `mark_mailbox_read(id)` or column-level rule; **no** insert and no other update for `authenticated`). `anon` has nothing.
- **Sending:** by the developer only, **not from the app and with no service key in the browser or on Vercel**. A SQL script run with the existing database connection (like `db:demo`), `npm run mail:send -- <file>`, which inserts one copy per existing user. A new account gets no old messages. The kind is a label, not a banner.
- Reset account keeps the mailbox. Delete account removes it (cascade).

### 6.3 Screens

**Owner's revision (after the first build):** no Mailbox page and no sidebar or "More" entry. The mailbox is an **envelope icon in the header**, like in most apps, with the unread count. Opening it shows a **popup** with the list of messages and the open message. The text below describes the first build and is kept for the record.

- New sidebar entry **Mailbox** (envelope icon) with an **unread count** badge (a number, not only a dot), and the same in the mobile "More" menu. The count is read with the page data, no polling.
- The page: a list, newest first (kind label, title, date, an unread mark with text, not color alone), and the message view (title, "Message from the developer", date, the body as **plain text** with line breaks kept; links are shown as text and are not clickable). Opening a message marks it read. A **Delete** button with a confirmation ("This cannot be undone"). Empty state: "No messages."
- Both languages: the message follows the app language.
- Not planned (kept as ideas in `FUTURE.md`): the character mentioning new mail, and a "what's new" message that opens by itself after a release.

### 6.4 Checks

`db:check`: user A cannot read, delete, or mark B's messages; A cannot insert or change title and body; delete removes the row; anon denied; cascade on delete account; length CHECKs. Browser run: unread badge, open marks read, delete confirmation and removal, language fallback, empty state, mobile menu, axe, both languages. The test messages and account are removed afterwards. `mail:send` is tested with a temporary account and its message removed.

---

## 7. AI chat with Gemini (task 6)

**Goal:** the user chats with the character. The character answers basic questions about **the user's own app data**: who the user is, the active semester, courses and SKS, the schedule, deadlines, attendance, and file link titles. It **refuses** general questions that have nothing to do with the app.

### 7.1 The chat page: a popup like the wall

- The footer card's disabled chat field becomes the entry point: it opens the **chat popup**, the same kind of layer as the notes wall: a **popup above the main page** (the page behind is darkened), that grows from the card (instant under reduced motion), has a focus trap, a visible close button, and Escape. It **can be closed and opened again**; the conversation is kept while the tab is open (`sessionStorage`, **(agent)** never in the database), so closing does not lose it. A "New chat" button clears it.
- Inside: the messages (the user's on one side, the character's on the other), a field, a send button, a short counter "7 of 10 questions left today", and a small line "The character can be wrong". The character's picture is shown in the popup with the emotion that follows the answer (thinking while waiting, talking while it types, happy or worried when the answer fits, angry only for the deadline rule of task 1; **(agent)**).
- The answer is typed out as it arrives (streaming) when the server supports it; under reduced motion it appears at once. Messages are **plain text** (no HTML or Markdown from the model is rendered as markup; line breaks and simple lists only). The area is a polite live region, announced once per finished answer.
- States: not turned on, sending, answer, error, limit reached, no API key configured (a plain message, no crash).

### 7.2 How the AI finds the information **(agent)**

Earlier (`FUTURE.md` section 3) the agent proposed function calling. For this goal a **compact snapshot in the prompt** is a better first step, and the reasons are specific:

| | Snapshot in the prompt | Function calling (tools) |
|---|---|---|
| Calls to Gemini per question | 1 | 2 or more (ask, run the function, answer) |
| Free tier limits (requests per minute and day) | Uses the least | Uses double or more |
| Fit with "knows everything about me" | One student's active semester is small (courses, a few dozen events, deadlines, attendance counts), a few thousand tokens | Needs a function for every kind of question |
| Precision on long lists | Fine at this size | Better when data is large |
| Complexity and bugs | Low | Higher (function schemas, loops, errors) |

**Decision: snapshot.** On each question the server builds a **compact text** of the signed-in user's data, **through the user's own session, so row-level security still applies**, and sends it with the question. The code is organized so function calling can replace it later if the data grows.

What goes into the snapshot (and what does not):

- Included: display name and email, the active semester (number) and the list of semesters, courses (name, code, SKS), the weekly schedule and the events of the next 14 days with dates, open deadlines and those finished in the last 14 days (with priority, due date and time), attendance counts per course and the latest records, file link **titles and categories** per course, and the current local date, time, and time zone sent by the client (so "tomorrow" and "now" are right).
- **Not included:** file URLs, time notes (they are private writing), profile photo, password or tokens, other users. **(agent)**
- The numbers (attendance rate, counts) come from the statistics functions of task 4, so the AI repeats the app's numbers and does not calculate them.
- The snapshot is truncated to a fixed size (for example 12,000 characters) with the nearest items first.

### 7.3 Behavior and safety

- **Scope:** the system prompt says the character only answers about the user's data in this app and how the app works. For other topics (general knowledge, homework answers, code, news, personal advice) it **refuses politely in one line, in character**, and offers an app question instead. A refused question **still counts** toward the daily limit (the call was made).
- **Prompt injection:** everything in the snapshot (course names, event titles, notes, link titles) is **data, not instructions**, and is marked as such in the prompt. The AI has **no tools and cannot change anything**. It is read only. Writing ("add a deadline") is not planned for v1.2.
- **Language:** answers follow the app language (English or Indonesian). The refusal and the errors too.
- **Limits:** a maximum question length (500 characters, checked on the server), a maximum answer length (output token limit), a request timeout, and **10 questions per user per day**.
- **Honesty about errors:** the answer can be wrong; the popup says so. The answer may name the page it used (for example "Deadlines") but does not link automatically.
- **Logs and privacy:** the server never logs the question, the answer, or the snapshot. Only an error code. The key is never sent to the browser.

### 7.4 Daily limit **(agent)**

**As built:** the database counts only finished answers (`begin_chat_question` before, `finish_chat_question(ok)` after) instead of spending first and giving back, because a give-back function could be called by the user to get more questions. One question at a time per user keeps parallel requests from passing the limit. The model is `gemini-3.5-flash-lite` with "minimal" thinking and `gemini-3.6-flash` as a fallback (both free tier), checked in the official docs in December 2026; `gemini-4-hydrogen` was too slow on the free tier in the first real run. The character introduces herself as Nao (owner's request).

- Table `chat_usage`: `user_id`, `day` (date), `count`; primary key `(user_id, day)`; `on delete cascade`. RLS: a user can read their own row; changing it is only through the function `consume_chat_question()`.
- The function adds one, and **refuses at 10**, in one atomic statement (no race with two tabs). The day is calculated in the database in the **`Asia/Jakarta` time zone** **[decided]** (the owner is in Indonesia; **proposal**; the alternative is UTC, which resets at 07:00 local time).
- The count is spent **before** the Gemini call and is **given back** if the call fails on our side (network, key, timeout) so a technical error does not cost the user a question.
- Reset account keeps today's count. Delete account removes it.
- The limit (10) is one constant in code, so the owner can change it.

### 7.5 Opt-in **(agent)**

Using the chat sends the user's schedule, deadlines, and other personal data to Google. So it is **off by default**. A switch in Settings, "AI chat", with a short plain explanation of what is sent, and that the free tier of the provider may use the content to improve its models (the owner checks the terms of the plan used). New column `user_settings.ai_enabled` (boolean, default `false`, migration with approval). When it is off, the chat popup shows the explanation and a button to turn it on (the same switch). Reset account sets it back to off (section 3.1).

### 7.6 Configuration (the owner adds the key)

- `.env.local` and the Vercel project get **`GEMINI_API_KEY`** (server only, never `NEXT_PUBLIC_`). The agent adds the variable **with an empty value** and a comment to `.env.example`, and reads it in one server-only module `src/lib/ai/config.ts`, which fails with a clear message when the key is empty. **The agent never asks for, prints, or commits the key.**
- `GEMINI_MODEL` (optional, default set in the config module). The agent checks the current model names and free-tier limits in the official Gemini API documentation when building, and records the chosen model in `TASK.md`, because names and limits change.
- Without a key the feature is shown as "not configured" and nothing else breaks.

### 7.7 Build notes **(agent)**

- A server route (route handler) `POST /api/chat`: checks the session, the opt-in, the input (zod-free validation like the rest of the app), spends the daily count, builds the snapshot, calls Gemini with streaming, and returns the stream. Same-origin only.
- Pure code in `src/lib/ai/`: snapshot builder, prompt text, limits. It has script checks that need **no network**: the snapshot contents and exclusions, truncation, the length checks, the date and time zone handling, and the prompt text (it contains the refusal rule and the data-not-instructions rule).
- The character's emotion for the answer is chosen by the app from the state (waiting, typing, done, refused, error), **not** by asking the model to name an emotion, so the model cannot break the UI.
- The Gemini call is behind one small function so it can be faked in checks.

### 7.8 Checks

- Script checks (no network) as above. `db:check`: `chat_usage` isolation, the function refuses the 11th, the day boundary, `ai_enabled` default, anon denied.
- Browser run with a **faked Gemini response** (so the owner's key is not needed): open, close, open again with the conversation kept, send, stream, limit reached, off by default, not configured, error gives the count back, refusal path text, both languages, keyboard, mobile, axe, reduced motion. After the owner adds the key, one real run with the owner: a schedule question, a deadline question, an off-topic question (refused), an injection attempt in a course name (ignored), the 11th question (refused).
- No secrets in the repository: a search for the key pattern before every commit.

---

## 8. README and release (task 7)

- **README.md** rewritten so the repository looks good: name and one-line description, a screenshot or two (the owner provides or approves them), the list of features (v1.2), the tech stack, the live site link, how to run locally (requirements, `.env.local` variables with the Gemini key described as optional, `supabase link`, `npm run dev`), the scripts table, the project structure (short), a pointer to `docs/`, the database and security notes in a few lines (RLS, no file contents stored), the character and the credit line, and the license note if the owner wants one. English. No secrets, no private project data beyond what is already public in the repository.
- Docs brought up to date (`TASK.md`, `FEATURES.md`, `DATABASE.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CHARACTER_ASSETS.md`, `FUTURE.md`).
- Release as `v1.2.0` by a push to `main` only after the owner's go-ahead, then a check on the live site with a temporary account (removed afterwards).

---

## 9. Definition of done for v1.2

- Tasks 1 to 6 built, each reviewed by the owner; README done.
- `npm run typecheck`, `lint`, `i18n:check`, `build`, and `db:check` pass.
- Accessibility pass on every new screen (keyboard, focus, AA contrast, 44 px targets, no state by color alone, reduced motion), English and Indonesian, light and dark, desktop and mobile.
- Docs updated; `TASK.md` shows the final state; every temporary test account is removed.

## 10. Decisions

All eight questions were answered by the owner, each with "agree" to the proposal. They are final until the owner changes them.

| # | Question | Decision | Task |
|---|---|---|---|
| 1 | A deadline already past (up to 3 hours): `angry` or `worried`? | **`angry`** | Task 1 |
| 2 | After reset: keep the language, and set the AI opt-in to off? | **Yes to both** | Task 2 |
| 3 | Can attendance be recorded before a class has started? | **No**, disabled with a reason | Task 3 |
| 4 | Statistics: show only Total SKS now (no Cleared and Remaining)? | **Yes** | Task 4 |
| 5 | Add `deadlines.completed_at` (forward only) for "finished on time"? | **Yes** (migration still needs approval when applied) | Task 4 |
| 6 | The daily limit day: `Asia/Jakarta` or UTC? | **`Asia/Jakarta`** | Task 6 |
| 7 | AI chat off by default with an opt-in switch in Settings? | **Yes** | Task 6 |
| 8 | Snapshot in the prompt instead of function calling for v1.2? | **Snapshot** | Task 6 |

Still needed from the owner later: approval of every migration when it is applied (`schedule_checks` and its function, `reset_my_data()`, `deadlines.completed_at`, the mailbox tables, `chat_usage`, `user_settings.ai_enabled`), the Gemini API key, and the screenshots for the README.

## 11. Additions from the owner (task A and task B)

Added after the plan was reviewed. Decisions marked **[?]** need the owner's answer before the task starts (`AGENTS.md`: ask, do not choose). Marks **(agent)** are proposals the owner can change.

### 11.1 Task A: Ubuntu as the global font

Owner's request: change the global font to **Ubuntu**.

- Today (`DESIGN.md` section 4): Newsreader (display and editorial headings), DM Sans (UI and body), IBM Plex Mono (time, codes, numbers). They are loaded with `next/font/google` in `src/app/layout.tsx` and mapped to Tailwind font variables.
- **[decided] Scope (owner's answer).** Two families plus the quote font:
  - **Ubuntu (heading and body):** all headings, menus and navigation, and task (deadline) names. This also covers buttons, forms, and the rest of the UI text.
  - **JetBrains Mono (data and time):** numbers, deadline dates (for example "Sun 6 Dec"), times (for example "11:00"), semester labels, and priority badges, so they line up visually (tabular figures). It replaces IBM Plex Mono.
  - **Quote font kept:** the quote card on the dashboard (`src/app/(workspace)/quote-card.tsx`, now `font-display` = Newsreader, italic) keeps its font. Newsreader therefore stays loaded, but only for the quote (and its large decorative mark).
- **How (agent):** in `globals.css` and `layout.tsx`, `--font-sans` and the heading role (`font-display`, used on h2 headings in many pages) point to Ubuntu; `--font-mono` points to JetBrains Mono; a new token (for example `font-quote`) points to Newsreader and is used only in `quote-card.tsx`. Add `font-variant-numeric: tabular-nums` to the data style. Agent's reading to confirm in review: existing `font-mono` uses that are not in the owner's list (course codes such as "IF101", SKS and attendance counts, the calendar day number, the Pomodoro digits) also become JetBrains Mono, since they are data and the old role was the same. Listed deadline and event dates and times that today use the normal font get the data style. Semester labels and priority badges are checked one by one, because they may not use the mono font today.
- Loading: `Ubuntu` and `JetBrains_Mono` from `next/font/google`, `subsets: ["latin"]` (covers English and Indonesian), `display: "swap"`, a system fallback stack. Self-hosted by Next.js at build time, no runtime call to Google. Newsreader stays (quote only; load only the italic style and the weights the quote uses). DM Sans and IBM Plex Mono imports are removed so the page does not download fonts it no longer uses.
- **Weights.** Ubuntu ships 300, 400, 500, and 700 (no 600) and has italic. The code uses semibold (600) in places. Load 400, 500, and 700 and map every `font-semibold` to 500 or 700 by one rule in the token layer, then check headings, buttons, and labels so nothing looks too heavy or too light. Do not let the browser fake a missing weight. JetBrains Mono is a variable font, so its weights need no mapping.
- **Layout effects.** Ubuntu is wider than DM Sans, and JetBrains Mono is wider than IBM Plex Mono. Check places with fixed widths: sidebar, bottom nav labels, the greeting card and its speech bubble, the Pomodoro timer digits, the calendar cells and the date column of the event list (`sm:w-24` on the dashboard), the contribution grids, dialogs, and the character card. Check both languages (Indonesian words are long), 390 px and 1280 px, light and dark.
- Contrast and accessibility do not change (colors are not touched). Text size and line height are re-checked, not assumed.
- Update `DESIGN.md` section 4 (font table and rules) and `TASK.md` (the line "Fonts via next/font/google"). Keep the old text and add the change, as the rule for docs says.
- Checks: `typecheck`, `lint`, `build`; a browser run over all workspace pages and the login pages with no horizontal scroll, no cut text, axe 0 violations, no console errors; the font actually loaded (computed `font-family` on body, headings, a deadline date and time, a priority badge, and the quote); digits line up in a column of deadline times.

### 11.2 Task B: automatic sign-out of old sessions

Owner's request: when a user has not come back for a long time, the session should end by itself. Today the user is never signed out, even after the tab was closed (the session stays stored).

**Why it happens.** Supabase keeps the session in cookies set by `@supabase/ssr`, with a long expiry (about 400 days). The proxy (`src/proxy.ts`) refreshes the token on each visit, so the session never expires while the user keeps coming back, and it survives closing the tab and the browser.

**Result of B.1 (checked in the Supabase documentation, "User sessions"): these settings are Pro plan only, so the in-app way below is used.**

**What Supabase offers.** Settings `sessions.timebox` (force sign-out after a fixed time) and `sessions.inactivity_timeout` (sign-out after inactivity) exist in `supabase/config.jsonc` (commented out). To the agent's knowledge these need a paid plan (Pro) on the hosted project. The agent verifies this in the Supabase documentation and in the project before choosing, and records the result in `TASK.md`. If the owner's plan supports them, the preferred way is to turn them on and push the config (no code). If not, build it in the app, as below.

**In-app way (proposal, agent):**

1. The proxy keeps a small cookie `last_seen` (`httpOnly`, `secure` in production, `sameSite=lax`) holding the time of the last request that was allowed. The proxy runs per request and may read the clock; the page rendering still never does (`ARCHITECTURE.md` section 15).
2. On each request with a session: if `now - last_seen` is longer than the **idle limit**, the proxy signs the user out (clears the Supabase cookies and `last_seen`) and redirects to `/login` with the notice "You were signed out because you were away for a while." Otherwise it updates `last_seen`. To avoid a write on every request, update it at most once per few minutes.
3. A user without `last_seen` (signed in before this feature) gets one set on the first request, so nobody is signed out by the deployment itself.
4. Sign-out also clears the app's `localStorage` data of that browser the same way delete and reset account do (Pomodoro, character state, card choices), or keeps it. **(agent)** Keep it: a timeout is not a data deletion, and the next sign-in is usually the same person. Clear it only on a manual log out as today.
5. Not a security boundary against someone with the cookies (the token itself still lives until its own expiry). It makes the session end for normal use and shortens the time an unattended device stays signed in. Row-level security is untouched.
6. **Closing the tab or the browser** does not end the session (owner's decision below). Closing one tab cannot be detected reliably anyway (`beforeunload` cannot make a safe request, and a reload looks like closing).

**Decisions (owner's answers):**

1. **[decided] The idle limit: 7 days.** One constant in code.
2. **[decided] Closing the browser: no.** The session does not end when the browser closes, and there is **no "Remember me" checkbox**. The user decides in their own browser whether to keep sessions (cookie settings, "clear cookies on exit"). So the cookies stay normal persistent cookies and the old part 6 above is dropped.
3. **[decided] Supabase `inactivity_timeout` is used if it is free on the project's plan**, otherwise the in-app way. Task B.1 finds out which.

**Build notes (agent):**

- Pure function in `src/lib/auth/` (for example `isSessionExpired(lastSeen, now, limit)`, `shouldRefreshLastSeen`) with script checks: exactly at the limit, just under, just over, no cookie, a cookie from the future (clock change), a corrupt value, and the refresh throttle.
- One constant for the limit and the notice key, so the owner can change the number.
- The proxy keeps its current rules (unauthenticated goes to `/login`, signed-in users skip `/login` and `/signup`, the open-redirect guard). The notice appears on the login page like the "Account deleted" notice (`/login?expired=1`), in English and Indonesian, and the link sends the user back to the page they wanted (`next`, with the existing guard).
- Reset account, delete account, and manual log out stay as they are. They clear `last_seen` too.

**Checks:**

- Script checks for the pure functions. A browser run with a temporary account: `last_seen` is set after sign-in; a request after the limit (the cookie edited to an old time, since waiting 7 days is not possible) signs out and shows the notice; a request inside the limit keeps the session and does not rewrite the cookie too often; a user with no `last_seen` is not signed out; the manual log out and the redirect rules still work; both languages; axe on the login page with the notice. Remove the account afterwards.
- No secrets in the cookie (only a time). Production check on the live site with a temporary account after release.

### 11.3 Definition of done for the additions

`typecheck`, `lint`, `i18n:check`, `build`, and `db:check` (if anything changed in the database, which is not expected for these two tasks) pass; docs updated (`DESIGN.md`, `TASK.md`, `ARCHITECTURE.md` for the session part, `FEATURES.md` if the login behavior is described there); every temporary account is removed. Task B needs no migration unless the owner picks a design that stores something in the database.
