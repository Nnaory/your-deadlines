# V1.0 Final Plan

Plan for everything that comes between the Phase 2.5 build and the first deploy of v1.0. Requested by the owner after trying Phase 2.5 and the profile. **Status: everything in sections 2, 3, and 4 is built and checked (see `TASK.md`); the owner reviews it next, then the deploy.**

Status marks follow `TASK.md`. Future ideas (v1.1 and later) are in `FUTURE.md`.

---

## 1. Order of work

Recommended order, with the reason for each step. The owner may change it.

1. **Language support (F2) first, infrastructure only.** Every later feature (greetings, the expression card, the import screen, the clock) contains text. If they are written after the language layer exists, they are bilingual from the start and nothing has to be rewritten.
2. **Move all existing text into the language files**, page by page (the largest and riskiest step; see F2).
3. **UI polish (P1 to P5):** header date and time, logo, background lines, loading animation, credit line.
4. **Expression card (F3)**, which replaces the dashboard greeting and also covers the greeting part of P1.
5. **Schedule import from a calendar file (F1).**
6. **Final checks for v1.0:** `typecheck`, `lint`, `build`, `db:check`, accessibility and responsive checks in both languages and both themes, docs updated. Then the deploy tasks that were postponed (see `TASK.md`, backlog).

One item at a time, with owner review between items (`ROADMAP.md` section 13).

---

## 2. UI polish

### P1. Real date and time, and more greetings

Owner request:

- Show the real date and time of the user's location, small, on the right side of the page header. The right side of the header is empty and looks too empty.
- Make the greeting phrases more varied. Example: **"Good Night, Nao."** and below it a second line such as **"How are you today?"**, **"What do you do now?"**, or **"Let's check your track"**.

Plan:

- "Real location" means the clock of the user's device, which already follows the user's time zone. No location permission is needed. The time zone name is not shown unless the owner wants it.
- A small `HeaderClock` component in `PageHeader` (right side, on desktop; on mobile it goes under the title or into the top bar, to be decided when built). It shows the weekday and date and the time (hours and minutes, updating every 30 seconds with the same helper as the dashboard, `src/lib/schedule/local.ts`). The server render shows nothing for it (no clock read on the server), so there is no hydration mismatch.
- Format follows the chosen language (F2): English `Mon, 30 Nov 2026` and `21:05`; Indonesian `Sen, 30 Nov 2026` and `21.05`.
- The greeting becomes two lines: line 1 is the time-of-day greeting with the first name ("Good night, Nao."), line 2 is a random friendly sentence from a list. The list has several phrases per time of day plus general ones. The owner's three examples are the first entries. The phrase is chosen on the server for each page open (so it changes on every refresh and there is no hydration mismatch), the same way the quote is chosen.
- This greeting is shown inside the expression card (F3), so P1 and F3 are built together.

Open points: show the time zone name next to the clock? 24-hour clock in English too? (Default proposal: 24-hour in both languages, because the schedule uses 24-hour times.)

### P2. Use the logo

Owner request: the logo was added in `src/icons/`. Check it and use it for the app.

What is there (checked):

- `logo-icon-dark.svg` and `logo-icon-light.svg`, 64 x 64, a rounded square tile with a "D" outline and a small diamond inside. Colors match the app tokens (dark tile `#1E1D1A` with `#D27A5C` and `#E5B77C`; light tile `#F4F0E8` with `#A6533A` and `#C99A54`).
- Each file is about 8 KB, but the drawing itself is only a few lines. The rest is an embedded `metadata` block (content credentials). It should be removed in the copies the app serves (smaller files, no hidden metadata).

Plan:

- Sidebar and mobile top bar: the logo next to the "Your Deadlines" name. The light file on the light theme and the dark file on the dark theme (swap with the theme class, no flash).
- Login, sign-up, and error pages: logo above the title.
- Favicon and app icons: a favicon (`src/app/icon.svg`) and an Apple touch icon (PNG made from the SVG), plus the page metadata. A favicon cannot follow the manual theme switch, only the system color scheme.
- Keep the two source files in `src/icons/` untouched. Make cleaned copies where the app needs them.
- Accessibility: decorative next to the visible name (empty `alt`), or labeled when it stands alone.

### P3. Background that is not plain

Owner request: the background is too plain. Add lines or something similar so it is not boring.

Plan:

- A very light line pattern on the page background, matching the "fieldbook / study journal" identity in `DESIGN.md` (for example faint ruled lines or a fine grid). Pure CSS (a repeating gradient on the body or main area), no image file.
- Separate colors for light and dark in the design tokens (a new `--bg-line` token). Low contrast on purpose.
- It must never reduce text contrast: cards keep their solid surface color, and the pattern is checked with the accessibility tests (both themes). It does not move, so reduced-motion settings are not affected.
- Not behind forms or dialogs where it could look noisy.

Open points: ruled lines, grid, or dots? (Proposal: faint horizontal ruled lines with a slightly stronger line every few rows, like a notebook.)

### P4. Own loading animation

Owner request: build our own loading animation instead of empty card shadows. Imagined as a circle like a planet, with a broken (dashed) line circling it diagonally, as if it were 3D. It speeds up and slows down, again and again.

Plan:

- A `Loader` component: a filled circle (the planet) and a dashed ring around it, tilted at an angle so it looks like a 3D orbit. The part of the ring behind the planet is hidden by the planet and the part in front is drawn over it, which gives the depth effect.
- Motion: the dashes travel around the ring with an easing curve that goes fast, slow, fast, slow, repeating. CSS or SVG animation only, no library.
- Colors from the tokens (accent for the ring, muted surface for the planet) so it works in both themes.
- Used where `PageSkeleton` and the skeleton blocks are shown now: page loading, the dashboard and quote placeholders, and button-sized variants where it makes sense. Short labels for screen readers (`role="status"` and a visually hidden "Loading").
- `prefers-reduced-motion`: no spinning, a static planet with a slow fade instead.
- Do not block fast pages: show the loader only after a short delay (about 150 ms), so quick navigations do not flash it.

### P5. Small credit

Owner request: add a small credit for the maker, the nickname **Nnaory** (the GitHub nickname), made in **2026**. Anywhere, in a place that is not eye-catching. Settings, or wherever fits.

Plan:

- An "About" block at the bottom of the Settings page: "Your Deadlines · made by Nnaory · 2026", small and muted. A link to the GitHub profile `https://github.com/Nnaory` with `rel="noopener noreferrer"`.
- The same one-line credit in small text at the bottom of the login and sign-up pages. Not in the sidebar or the dashboard, so it stays unobtrusive.
- Translated line ("dibuat oleh Nnaory") when the language is Indonesian (F2); the nickname stays as is.

---

## 3. Final features for v1.0

### F1. Import the schedule from a calendar file

Owner request: add schedule upload. Support the calendar file format that is commonly used to upload schedules. The user uploads a file and does not need to enter events one by one.

Format: **iCalendar (`.ics`)**, the standard calendar file. It is what Google Calendar, Apple Calendar, and Outlook export, and what many universities publish for class timetables. CSV is not planned for v1.0 (can be added later if the owner wants).

Flow:

1. On the Schedule page a button "Import". The user picks an `.ics` file (drag and drop optional).
2. The file is read and checked. Nothing is saved yet.
3. A preview lists the events that were found: title, day or date, start and end, location, repeat, and the proposed course and category. Each row has a checkbox, and the user can change category and course. Rows that look like duplicates of existing events (same title, date, and time) are marked and unchecked by default.
4. Events that cannot be imported are listed with the reason (see "What is supported").
5. The user confirms. All chosen events are saved in one step (all or nothing) into the active semester.
6. A summary says how many were added and how many were skipped.

What is supported (mapped to the existing schedule fields in `DATABASE.md` section 7):

| In the file | In the app |
|---|---|
| `SUMMARY` | title (cut to 200 characters) |
| `DTSTART` / `DTEND` (or `DURATION`) | date, start time, end time |
| `LOCATION` | location |
| `DESCRIPTION` | notes (plain text, cut to 5000 characters) |
| `RRULE` with `FREQ=WEEKLY` (with `UNTIL` or `COUNT`) | repeat weekly, `repeat_until` |
| time zones (`TZID`, `Z`) | converted to the user's local time |

Not supported in v1.0, shown in the preview as skipped with a reason: all-day events, events that cross midnight (the schedule needs the end after the start on the same day), repeat rules other than weekly (daily, monthly, yearly, intervals above 1), and single-day exceptions (`EXDATE`, edited single occurrences), because the schedule stores a whole weekly series without exceptions. An optional alternative to skipping a non-weekly repeat is to expand it into single events up to a limit; to be decided with the owner.

Course matching: the course code or name found in the event title proposes a course (the optional course link added in Phase 2.5). The user can change it in the preview. Category defaults to "class" and can be changed.

Safety and limits (the file is untrusted data):

- At most 1 MB and 500 events per import. Text content only.
- The file is only read. No address inside the file is ever fetched or opened.
- Texts are cut to the database limits and shown as plain text.
- The check runs on the server too, not only in the browser. The server action receives the already chosen events and validates every field again with the same validators as the form (`src/lib/validation/schedule.ts`).

Technical options (decision needed, see section 5): write a small parser for the subset above (no new dependency, easy to test, but recurrence rules must be handled carefully), or add a maintained iCalendar library (less code to maintain, one more dependency). Proposal: a small own parser for the supported subset plus script tests with real exports from Google Calendar, Apple Calendar, and a university timetable.

Where in the code: a parser in `src/lib/schedule/ics.ts` (pure functions, script-tested), the preview screen as a dialog or `/schedule/import`, one server action for the final save. Texts in both languages (F2).

Checks: parser tests on sample files (normal, weekly with `UNTIL`, weekly with `COUNT`, time zones, all-day, unsupported rules, broken file, huge file, hostile text), the `db:check` script unchanged, accessibility of the preview table, and an end-to-end import in the browser with a test account.

### F2. Two languages: English (default) and Indonesian

Owner request: make **two language options** for the app, set in Settings: Bahasa Indonesia and English. Default is English. The owner marked this as big and asked for careful work.

Scope (everything the user reads):

- Navigation, page titles, buttons, forms, labels, hints, empty states, confirmations, status and error messages (including messages that come from the server), the greeting and expression card (F3), the import screen (F1), the loading label, and the credit line.
- Dates and times: weekday and month names, order, and clock style follow the language (`Intl` with `en-GB` and `id-ID`), including "Today / Tomorrow / Yesterday" and the calendar headers.
- Browser tab titles (page metadata).
- Not translated: names and notes the user typed, course names, link titles, quotes (the quote service is English), and the documentation in `docs/`.
- Demo data stays as it is (Indonesian course names).

Where the language is stored:

- In the database, in `user_settings` (a new column `language` with the values `en` and `id`, default `en`), so it follows the user across devices, like the active semester.
- A cookie copy (`yd-lang`) so pages before sign-in (login, sign-up) and the very first render use the right language. Changing the language in Settings updates both.
- The page language attribute (`<html lang>`) follows the setting, updated the same way the theme is applied (no flash).

How (proposal, decision needed):

- A small own text layer, not a library: typed dictionaries `src/lib/i18n/en.ts` and `src/lib/i18n/id.ts` (the English file defines the keys, the Indonesian file must have exactly the same keys, checked by TypeScript and by a script), a `t(key, values)` function for server code, and a provider with a `useT()` hook for client components. The alternative is the library `next-intl`; it is the standard for the App Router but is a new dependency and changes how routes and layouts work.
- The pure validation functions (`src/lib/validation/*`) currently return English sentences. They will return message keys with values, and the screen translates them, so the same rules serve both languages.
- Plural forms and values (for example "3 events") use small helpers per language.
- A script `i18n:check` lists missing or unused keys and finds text that is still written directly in components.

Steps (each one is reviewed and tested before the next):

1. Layer and setting: dictionaries, `t`/`useT`, `user_settings.language` (migration), the Settings control, the cookie, the `lang` attribute.
2. Move text out of the shell and shared components (navigation, dialogs, buttons, empty states).
3. Move page by page: Auth, Semesters, Courses, Schedule, Deadlines, Files, Attendance, Dashboard, Profile, Settings.
4. Validation messages, server messages, and date and time formatting.
5. Indonesian wording written by the agent, reviewed by the owner (the owner knows the intended tone, for example "Tugas", "Jadwal", "Kehadiran").
6. Tests: both languages through the accessibility and responsive checks, a screenshot review of long Indonesian words in narrow places (buttons, tabs, tiles), and the key-parity script.

Risks: text that is longer in Indonesian can break narrow layouts (checked in step 6); server messages that were hard-coded (the `FormResult` strings) are easy to miss (the script finds them); the first render before the cookie exists is English.

Open points: should the language be chosen on the first login screen too (a small switch on the login page)? Proposal: yes, a small link, because the cookie already supports it.

### F3. Expression card

Owner request, restated:

- Move the cards that sit below the greeting, and **replace the greeting with a card**. In that card there is an **emoji expression that moves**: for example glancing around, surprised, happy, feeling odd, and so on, changing **randomly and in real time**. Example face: `(>_<)`. **Next to it is the greeting** (see P1).
- **Urgent condition:** when a task has **less than 3 hours** left before its deadline and the user **has not finished it**, the emoji **panics**, the card turns a **striking color**, and a note says that the task is not finished and tells the user to do it as soon as possible.
- The card panics **only** in that condition. Otherwise it is just a cute card that gives a **random greeting on every refresh or open**.

Plan:

**Placement.** The card is at the top of the dashboard, full width on mobile and about the width of the two main columns on desktop, below the page header and above "Today's Schedule". The old plain greeting text is removed (its content moves into the card). The other cards stay in their current order.

**Normal state.**

- Left: the animated face. Right: the greeting from P1, line 1 "Good night, Nao." and line 2 a random sentence, plus the date.
- The face is a set of small expressions drawn as text faces (kaomoji, in the style of `(>_<)`) so it matches the owner's example and stays crisp at any size: happy `(^_^)`, glancing left and right `(o_O)` / `(O_o)` / `(._.)`, surprised `(O_O)`, odd `(¬_¬)`, sleepy `(-_-)zzz`, wink `(^_~)`, and similar. Alternative: faces drawn as SVG shapes that animate smoothly. Decision for the owner (proposal: text faces first, with a gentle CSS motion between them).
- Behavior: a small loop picks the next expression at random every 1.5 to 4 seconds, never the same one twice in a row, with a short transition (a tiny bounce or fade). Some expressions have their own movement (eyes slide left and right, a surprise jump). The loop pauses when the browser tab is hidden and stops completely with `prefers-reduced-motion` (a single calm face then).
- The greeting phrase and the first face are chosen on the server per page open, so the content differs on every refresh and there is no hydration mismatch. After that the face changes in the browser.

**Urgent state.**

- Condition: there is at least one deadline that is not done and whose due moment is **less than 3 hours from now**. The due moment is the date plus the time; a deadline with no time counts as due at the end of its day (23:59), the same rule as the work suggestion in `FEATURES.md` 16.3, so such a task only becomes urgent after 20:59.
- Overdue tasks: the owner's wording covers "less than 3 hours left". Proposal: tasks that are already past their time by less than 3 hours also count as urgent (the user can still hand them in late); older overdue tasks do not, so the card does not panic forever about something from last week. Open point for the owner.
- Look: the face switches to panic expressions (wide eyes, sweating, shaking: `(O□O;)`, `(>_<;)`), the card uses a strong warning color with enough contrast, and the shake is short and repeated rather than constant. The color is never the only signal: the text and the face carry the message too.
- Text: which task is not finished and how much time is left, and a clear request to do it now ("Finish *Quiz Aljabar* now. It is due in 1 h 20 min and not done yet."). With several urgent tasks the nearest one is named and the number of the others is shown. A button goes to the Deadlines page.
- The state updates in real time (the clock already refreshes every 30 seconds) and ends as soon as the task is marked done or the deadline is more than 3 hours away.
- Accessibility: the urgent message is announced politely once when it appears (`aria-live`), motion respects reduced-motion (no shaking, the color and the text stay), contrast checked in both themes.

**Data.** No new table. It reads the deadlines the dashboard already loads. The phrase lists and the face list live in the language files and a small module.

**Tests.** Pure function for "is it urgent and which task" (script tests: no time, exactly 3 hours, just under, done tasks, overdue by 2 hours and by 2 days, midnight crossing). Browser test with a test deadline created 2 hours ahead, then marked done. Both languages and both themes.

Open points: face style (text or SVG), the overdue rule above, and whether the card may be dismissed for the day (not requested, so not planned).

---

## 4. Bugs (fixed)

### B1 and B2. The page after a course shortcut could not be clicked

Owner report: after opening a course card and using a shortcut (course detail, files, schedule, attendance), the new page did not react to any click until the page was refreshed. It happened both from the Courses page and from the dashboard tiles, for all four shortcuts.

Cause: the course summary panel is a modal `<dialog>`. Next.js keeps the previous page mounted but hidden while the next page is shown. The hidden page still had its modal dialog open, and an open modal dialog makes the rest of the document inert, so the new page could not be used.

Fix:

- `Dialog` now closes the native dialog whenever the component is hidden, unmounted, or its state changes.
- The shortcut links in the course panel, and the "Files" link in the meeting dialog, also close their dialog before navigating.

Verification (headless browser with a test account, real mouse clicks): before the fix all 9 paths failed (4 shortcuts from the Courses page, 4 from the dashboard, and the Files link in the meeting dialog), with one modal dialog left open. After the fix all 9 pass, no dialog is left open, and the sidebar works on the next page. All other places where a link sits inside a dialog were checked (only these two exist).

---

## 5. Definition of done for v1.0 and open decisions

Done when:

- P1 to P5, F1 to F3 are built, each reviewed by the owner.
- `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run db:check` pass.
- Accessibility and responsive checks pass in English and Indonesian, light and dark, desktop and mobile.
- Docs are up to date (`TASK.md`, `FEATURES.md`, `DESIGN.md`, `DATABASE.md`, `ARCHITECTURE.md`).
- The postponed deployment tasks are done (Vercel project, environment variables, first deploy, add the Vercel address to the Supabase Auth redirect URLs), then v1.0 is released.

Decisions needed from the owner:

1. Language layer: own small layer (proposed) or `next-intl`.
2. Calendar import: own small parser (proposed) or a library; and whether non-weekly repeats are skipped (proposed) or expanded into single events.
3. Expression card: text faces (proposed) or SVG faces; whether tasks overdue by less than 3 hours also make the card panic (proposed: yes).
4. Background pattern style (proposed: faint ruled lines).
5. Clock: 24-hour in both languages (proposed), time zone name shown or not.
6. A language switch on the login page (proposed: yes).

---

## 6. What was built (notes from the build)

- **Language:** `src/lib/i18n/` (`index.ts`, `server.ts`, `client.tsx`, `actions.ts`, `messages/en.ts` and `id.ts`). About 490 texts. English defines the keys; Indonesian must have the same keys or the project does not compile. Server code sends message keys (`Msg`), not sentences. Dates and weekday names come from `Intl` with `en-GB` or `id-ID`. A language switch is in Settings and on the login pages.
- **Greeting and faces:** `src/lib/expressions.ts`, `src/lib/greeting.ts`, `src/lib/deadlines/urgent.ts`, `src/app/(workspace)/expression-card.tsx`.
- **Import:** `src/lib/schedule/ics.ts`, `schedule-import.tsx`, `importSchedulesAction`. Events that repeat on several weekdays (`BYDAY=MO,WE`) become one weekly event per weekday. Times in other time zones are converted to the device time zone. A second import marks events that are already saved.
- **Polish:** planet loader, logo, ruled background, header clock, credit line.
- **Differences from the plan:** the page title in the browser tab is still English (see `TASK.md`, decision 6). The loader is not used for the very small placeholders in the sidebar.