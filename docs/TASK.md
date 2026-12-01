# TASK.md

Task tracker for **Your Deadlines**. Derived from `docs/` (product, architecture, database, features, design, roadmap).

- Status: `[ ]` todo · `[~]` in progress · `[x]` done · `[?]` needs owner decision
- Current version: **v1 (MVP)**. Items under "Backlog / v2+" are intentionally out of scope for v1.
- Rule from `docs/ROADMAP.md`: one small task at a time, validate, human review, then checkpoint.
- Rule from `docs/ARCHITECTURE.md` §13: do not choose deferred technologies without the owner. Anything marked `[?]` must be decided first.

---

## Phase 0 / 0.5 — Planning & Specification

- [x] Product, architecture, database, features, design, roadmap docs written (`docs/`)
- [x] Create `AGENTS.md` (repo root)
- [x] Align doc file names: all references now use the uppercase file names (`DATABASE.md`, `DESIGN.md`, ...), which matters on case-sensitive systems

---

## Phase 1 — Project Foundation

### Task 1: Initialize project
- [x] Git repository + public GitHub repo (`Nnaory/your-deadlines`) + initial push
- [x] Next.js (App Router, TypeScript, ESLint, Tailwind CSS, `src/` dir, `@/*` alias)
- [x] `typecheck` script, Supabase helper scripts in `package.json`
- [x] `.gitignore` covers env files, keeps `.env.example`

### Task 2: Configure Supabase
- [x] Supabase CLI as a dev dependency (`npx supabase`), `supabase/config.jsonc` initialized
- [x] `@supabase/supabase-js` + `@supabase/ssr` installed
- [x] Client helpers: `src/lib/supabase/{client,server,proxy}.ts`, session refresh in `src/proxy.ts`
- [x] `.env.example` with required variables
- [x] Hosted Supabase project `your-deadlines` (ref `tpiettelfjsegmiekoyx`, org RyannPy's Org, region `ap-southeast-1` Singapore), linked via `npx supabase link`
- [x] `.env.local` filled with project URL, publishable key, and DB password (CLI only)
- [x] Connection verified: Auth health endpoint and `supabase migration list --linked`
- Decision: no local Docker stack. Development runs locally against the hosted project. Migrations go through `npm run db:push`.

### Task 3: Configure authentication
- [x] Email + password sign up / login / logout with Supabase Auth (`src/app/(auth)/`, server actions + `useActionState`, no form library)
- [x] Email confirmation callback (PKCE): `src/app/auth/callback/route.ts`, error page `/auth/error`, open-redirect guard on `next`
- [x] Route protection in `src/proxy.ts`: unauthenticated → `/login`; signed-in users skip `/login` and `/signup`
- [x] Server-side check `requireUser()` in `src/lib/auth.ts` (uses `getClaims()`, reads inside `<Suspense>` as Cache Components requires)
- [x] Authenticated without semester → `/semesters/new` (placeholder until Phase 2)
- [x] Auth config synced with `supabase/config.jsonc` (`config pull` then `config push`): site URL `http://localhost:3000`, redirect `http://localhost:3000/**`, min password 8
- [x] Verified end to end against the hosted project (15 checks: redirects, login, wrong password, callback, protected pages, API insert under RLS)
- Decision (reversible): email confirmation stays **on** (hosted default). Changed before v1.1: turned **off** by the owner (see v1.1 section 6). Public sign-up stays **on**; RLS isolates users.
- Note: Supabase's built-in email only delivers to members of the org team and is limited to about 2 emails per hour. Sign up with an email that is a member of RyannPy's Org, or set up custom SMTP before others sign up.
- Decision: public sign-up stays on. Built-in Supabase email only reaches org team members, so in practice only the owner can confirm an account; RLS isolates any future users. Revisit when custom SMTP is added.

### Task 4: Database foundation
Decisions recorded in `docs/DATABASE.md` §16. The database was empty when applied, so they are still cheap to change.
- [x] Decide deferred items: recurrence (`date` + `repeat` none/weekly + `repeat_until`), priority (low/medium/high), schedule categories (class/study/other), file fields (title, url, category, optional meeting), no meeting↔deadline link
- [x] Migration `20261130073815_init_schema.sql`: `semesters`, `user_settings`, `courses`, `meetings`, `attendance`, `schedules`, `deadlines`, `files`
- [x] Ownership chain user → semester → course → meeting; unique semester number per user, course code per semester, meeting number per course
- [x] RLS on every table, indirect ownership via `private.owns_*` helpers; anon has no access
- [x] Active semester persisted in `user_settings.active_semester_id` (cross-device); read by `getActiveSemester()` in `src/lib/data/semesters.ts`
- [x] TypeScript types generated (`src/lib/supabase/database.types.ts`), clients typed with `Database`
- [x] Seed data: not applicable (no local database). Test data is created and rolled back by the check script.
- [x] Verify RLS: `npm run db:check` (28 checks pass), Supabase security advisor reports no issues
- Decision: schema in `docs/DATABASE.md` §16 accepted as is for Phase 2.

### Task 5: Application shell
Notes in `docs/DESIGN.md` §18.
- [x] Design tokens in CSS (light + dark), mapped to Tailwind (`bg-surface`, `text-ink`, `border-line`, ...)
- [x] Contrast tested; four tokens adjusted to meet WCAG AA, `--border-input` added
- [x] Fonts via `next/font/google`: Newsreader, DM Sans, IBM Plex Mono
- [x] Theme selector (Light / Dark / System) in Settings, inline head script (no flash), follows OS in System mode, instant switch
- [x] Desktop shell (≥1024 px): sidebar with semester selector, main nav, Settings and Log out at the bottom, skip link
- [x] Mobile/tablet shell: top bar (page title + semester) and bottom nav (Home, Schedule, Deadlines, More), `/more` page
- [x] Semester selector switches `user_settings.active_semester_id` via server action; choice persists
- [x] Patterns: `PageHeader`, `EmptyState`, `Skeleton`/`PageSkeleton`, `buttonClasses()`, workspace `error.tsx` with retry
- [x] Placeholder routes: `/schedule`, `/deadlines`, `/courses`, `/files`, `/attendance`, `/settings`, `/more`
- [x] Login, signup, auth error, and new-semester pages restyled with tokens
- [x] Fix: `await connection()` in the server Supabase client, so route prefetches no longer log `Date.now()` prerender errors
- [x] Browser check (Edge, headless): 28 checks for login form, semester restore and switch, nav active state, theme persistence and no flash, keyboard skip link, mobile layout, 44 px targets, no horizontal scroll, logout, no console or hydration errors
- Decision: Lucide icons, own Tailwind components (no UI library), native forms with server actions (no form library yet)

### Task 6: Validate foundation
- [x] `npm run lint`, `npm run typecheck`, `npm run build` pass
- [x] App runs locally (`next start`) against the hosted Supabase project; a user can log in and read protected routes
- [x] `npm run db:check` passes; database left empty after tests
- [x] Owner review and checkpoint (end of Phase 1)

---

## Phase 2 — MVP: Core Academic Management

### Semester
- [x] Create semester with its courses in one step (`/semesters/new`), atomic via `create_semester`; new semester becomes active
- [x] Next semester number suggested; duplicate number, empty courses, duplicate codes, and out-of-range SKS rejected with field errors; input kept on error
- [x] Manage semesters (`/semesters`): list with course count and SKS, open (switch), change number, delete with confirmation
- [x] Switch active semester; restore last active on return
- [x] Empty state "Your academic year starts here." (first login goes straight to the create form; after deleting the last semester the workspace shows it)

### Courses
- [x] Create / edit / delete / list (name, code, SKS only, no lecturer, section, or notes) in dialogs; delete asks for confirmation
- [x] Course count and total SKS; code unique per semester
- [x] Course detail (`/courses/[id]`, read-only): attendance summary, `Summary x/y` progress, meetings with their links, other links. Opened from the course name

Verified in Edge (43 browser checks: create flow and validation, course CRUD, semester switch/rename/delete, returning-user login, mobile bottom sheet, no console errors) and `npm run db:check` (34 checks).

### Schedule
- [x] Create / view / edit / delete events (name, date/day, start, end, location, category, repeater, notes)
- [x] Recurring (weekly) events (expansion logic tested; edit/delete applies to the whole series)
- [x] View style decided: list + calendar, switchable between month and week; no calendar library (native date/time inputs, own Tailwind grid)
- [x] Mobile: calendar shows dots, the list below carries the details

### Deadlines
- [x] Create / view / edit / delete (name, date, time, priority, notes); status via the done checkbox
- [x] Mark done / not done
- [x] Grouped view: Overdue, Today, Upcoming, Completed (today with a passed time counts as overdue)
- [x] Independent from files and schedule (no automatic links)

### File Manager
- [x] Add / edit / delete external URL (Google Drive)
- [x] Organize by course and category (Material, Task, Summary); optional meeting link
- [x] Filter by course and category; open external link; show domain
- [x] URL validation at the input boundary (http/https only)

### Attendance & Meetings
- [x] Create / manage numbered meetings per course (add several at once, edit number/date, delete)
- [x] Record / change attendance (Present / Absent only, can be cleared)
- [x] Contribution-grid view, legend, per-course summary (present, absent, not recorded, % attended)
- [x] Meeting detail: number, date, attendance, linked links by category (Files form has an optional meeting). Summary progress counts (`Summary 4/5`) left to Phase 3 course progress

### Dashboard
- [x] Today's Schedule (time range, title, category, location, weekly mark; finished events dimmed)
- [x] Upcoming Deadlines (overdue first, then due soon; Today / Tomorrow labels; up to 6, link to all)
- [x] Empty states

### Cross-cutting
- [x] Data access layer separated from UI (`src/lib/data`, see `docs/ARCHITECTURE.md` §15)
- [x] Input validation on every form (shared modules in `src/lib/validation`, same limits as the database CHECKs)
- [x] Delete confirmations, save feedback (`ConfirmDialog`, `StatusMessage`; all features)
- [x] Accessibility pass: axe-core on all 9 workspace pages, on the open dialogs (schedule, attendance, deadlines, files), and on course detail, in light and dark, desktop and mobile: 0 violations. Fixed: finished events lost contrast through `opacity`, calendar day buttons had a name that did not match their visible text, short links and the month/week toggle. Status is never color-only (icon or text). Escape closes dialogs
- [x] Responsive pass (390 px and 1280 px): no horizontal scroll, all touch targets at least 44 px (sidebar, toggles, links); schedule and dashboard event rows stack time above title on small screens so titles are not cut off
- [x] Update `docs/` for decisions made during implementation (this round: Phase 2.5, planned features, conventions)

---

## Phase 2.5 - UX refinement (owner requests, built, waiting for owner review)

Requested by the owner after trying the Phase 2 build with demo data. Details and layouts are in `docs/FEATURES.md` section 16 and `docs/DESIGN.md` section 19. Do one item at a time, then review.

### Done in the polish round
- [x] Warning "Instant: uncached data outside Suspense" fixed: each workspace page renders its data inside its own `<Suspense>`, and the path-aware navigation components (`usePathname`) sit inside `<Suspense>` in the layout. Verified: no console errors on any page
- [x] Demo data: `npm run db:demo` (`supabase/demo/demo_data.sql`) fills the owner's Semester 1 as if it were week 5 (dated meetings, attendance, weekly timetable, one-off events, 13 deadlines, 68 placeholder file links). It keeps existing courses and meetings and replaces attendance, schedule, deadlines, and files. A backup of the earlier data is in `.backup/` (git-ignored)

### 1. Dashboard
- [x] Course tiles: every course of the semester as a card. Click opens a short info panel (attendance, summary progress, next class, link count) with shortcuts: Attendance (scrolls to the course), File Manager folder of that course, Schedule filtered to that course, Course detail. Deadlines are not linked to courses, so "next deadline" is not shown
- [x] Random quote (English, DummyJSON, new on every page load, with the author). Streams in by itself; skips long or unsuitable quotes (religion, war, violence, death, sex); built-in fallback list when the API is slow or down
- [x] Recently added links and recently opened links (opening a link from the app records `files.last_opened_at`)
- [x] Other: greeting with the date, Now / Next / Finished marks on today's events, "Do this first" mark on the top deadline, and "This week at a glance" (seven days with event and deadline marks)
- [ ] Latest time note (from the future time-notes feature) once it exists

### 2. Schedule layout
- [x] Two columns: calendar on the left (about 2/3), event list on the right (about 1/3) with its own scroll; only the list scrolls, the calendar stays in place
- [x] Small switch on the list: Past (left) and Upcoming (right), with counts. Works by click, arrow keys, and swipe on touch screens. Looks 30 days back and ahead, since weekly events can repeat without an end. Choosing a calendar day shows that day's events
- [x] Events can belong to a course (optional). The calendar can be filtered by course, and `/schedule?course=<id>` opens it filtered. Needed for the "schedule filtered by course" shortcut. New column `schedules.course_id` (migration)
- [x] Mobile: the columns stack; the switch stays

### 3. Deadlines layout
- [x] Two thirds of the screen (left) for the grouped deadline list; the remaining third (right) for the work suggestion panel. On mobile the panel is on top
- [x] The suggestion takes priority and time left into account (scoring in `docs/FEATURES.md` 16.3, covered by 8 script checks). Shows one "Do this first" item plus the next four, each with advice and a plain reason

### 4. Courses
- [x] Two views the user can switch between (like Google Drive): the list, and square cards. A card opens the same quick info panel as the dashboard tiles, with Edit and Delete inside it. The choice is remembered in the browser

### 5. File Manager
- [x] Folder style: one folder tile per course (`/files`), with link counts per type. Opening a folder (`/files/[courseId]`) shows only that course's links. No mixed view of all courses
- [x] Inside a folder: filter by type (All, Material, Summary, Task) with counts
- [x] Deep links `/files/[courseId]`, used by the course shortcuts

### 6. Attendance
- [x] Course cards sit two per row on large screens; the meeting grid fills the card width and grows downward

### Profile and time notes (built, waiting for owner review)
- [x] Edit profile (`/profile`): photo, name, bio. No username, the email identifies the user. Sidebar shows a profile chip (photo, name, email); the dashboard greets by first name. On mobile the profile is in the More menu
- [x] Photo upload: the browser scales the picture to a 384 px square (WebP, JPG fallback) and the server accepts at most 300 KB. The server checks the real file type from the first bytes (JPG, PNG, WebP only), so SVG, HTML, and GIF are refused. Stored in the private `avatars` bucket under `<user id>/<random name>`, shown through a signed address that expires after an hour
- [x] The old photo object is deleted whenever the photo is replaced or removed (upload new, save path, delete old; a failed save removes the new object again). Checked against the real storage: replace leaves one object, remove leaves none
- [x] Time notes (section "Time notes" on the profile page): add, edit, delete a note for a chosen date, several per date allowed. The newest note (latest date, then latest written) shows on the dashboard under the quote
- Checks: 50 `db:check` checks (profile, notes, and avatar folder isolation between users), 11 script checks for image type and profile validation, an end-to-end browser run (upload, replace, refuse non-image, save name and bio, notes, remove) and axe on the profile page and dialogs: no violations
- Note: deleting a user account does not delete the files in Storage. The v1.1 "delete account" feature (`docs/V1_1_PLAN.md` section 3) removes the photo first, then the account

### Decisions for Phase 2.5 (owner answers)
1. Deadlines layout: list on the left (2/3), work suggestion on the right (1/3). The earlier "right" was a typing slip
2. "Recently opened files": approved. Adds a nullable `files.last_opened_at` column (migration)
3. Profile photo: not a link. The user uploads an image, size-limited, and it is stored in Supabase Storage (treated as our own server). When the user replaces or removes the photo, the old file is deleted from Storage so storage does not fill up. Replaces the earlier "link only" idea. Pinterest-style page links are no longer needed. Built: private bucket, 300 KB limit, signed addresses
4. Quotes: free API chosen by the agent, shown with the author's name when available. Chosen: DummyJSON `https://dummyjson.com/quotes/random` (no key, English, includes author). A built-in fallback list is used when it is unreachable
5. Work suggestion scoring: weights in FEATURES.md 16.3 are a proposal, adjust after the owner tries it
6. Order of work: chosen by the agent, in line with the plan (Schedule, Attendance, Deadlines, Courses, File Manager, Dashboard)
## v1.0 final (built, reviewed, released; details in `docs/V1_PLAN.md`)

One item at a time, then owner review. Recommended order: language layer first, then moving the text, then UI polish, then the expression card, then calendar import, then final checks and deploy.

### Bugs (fixed)
- [x] B1/B2: after a course shortcut (course detail, files, schedule, attendance), from the Courses page and from the dashboard tiles, the next page could not be clicked until a refresh. Cause: a modal `<dialog>` stayed open in the hidden previous page and made the document inert. Fix: `Dialog` closes the native dialog when hidden or unmounted, and the shortcut links close their dialog first. Verified with real mouse clicks on all 9 paths (4 shortcuts x 2 pages, plus the Files link in the meeting dialog)

### UI polish (not started)
- [x] P1: small real date and time (device clock, 24-hour) on the right of every page header, in the chosen language. Greeting in the expression card: two lines (time of day with the first name, then one of 14 friendly sentences such as "How are you today?", "What do you do now?", "Let^s check your track."), new on every page open
- [x] P2: logo in the sidebar, mobile top bar, login, sign-up, and new-semester pages (one component using the theme colors, same drawing as `src/icons/` light and dark files), favicon `src/app/icon.svg` (follows the system color scheme), and `src/app/apple-icon.png`. The two source files in `src/icons/` are untouched
- [x] P3: background with faint ruled lines every 32 px (`--bg-line` token, light and dark). Cards keep solid surfaces, so no text sits on a line. Accessibility checks unchanged
- [x] P4: own loading animation (`components/ui/loader.tsx`): a planet with a dashed ring orbiting at a slant, back half behind the planet and front half in front, dashes moving fast, slow, fast, slow. Replaces the empty card placeholders. Shown after a 150 ms delay, still with reduced motion
- [x] P5: small credit "Your Deadlines · Made by Nnaory · 2026" at the bottom of Settings and on the login and sign-up pages, with a link to the GitHub profile

### Final features (not started)
- [x] F1: import the schedule from a calendar file (.ics): "Import" on the Schedule page, preview with a checkbox, course, and category per row, duplicates marked and unchecked, skipped events listed with the reason, all-or-nothing save validated again on the server. Parser: own, in `src/lib/schedule/ics.ts` (44 checks in `scripts/tests/ics.test.mts`, run with `npx tsx`)
- [x] F2: two languages, English (default) and Indonesian, chosen in Settings (and with a small switch on the login pages). Saved per user in `user_settings.language` with a cookie copy for the pages before sign-in. All screens, messages from the server, validation, dates, and weekday names follow it. Own small layer (the owner chose this over a library). `npm run i18n:check` finds unused keys and text written directly in components
- [x] F3: expression card on the dashboard: moving text faces at random, the greeting next to it, and a panic state (striking color, panic faces, the unfinished task named, time left, a request to finish it, a link to Deadlines) when an open deadline is less than 3 hours away or passed less than 3 hours ago. 15 script checks for the urgent rule

### Release v1.0.0 (done)
- [x] All commits pushed to GitHub (`Nnaory/your-deadlines`, branch `main`); the Vercel project is connected to the repository, so a push to `main` deploys to production
- [x] Vercel project `your-deadlines` in the team `ryannpys-projects`; production address https://your-deadlines.vercel.app
- [x] Environment variables on Vercel: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (production and development). Preview deployments have none yet (add them if branch previews are wanted). `SUPABASE_DB_PASSWORD` stays on the developer machine only
- [x] Supabase Auth: site URL is now the production address, redirect URLs allow the production address and `http://localhost:3000` (`supabase/config.jsonc`, pushed with `supabase config push`)
- [x] Checked on the live site with a temporary account (removed afterwards): sign-in redirect, sign-in, dashboard with data and quote, 7 pages with axe, no console errors
- [x] Git tag `v1.0.0`
- The owner's own account and its data are kept for further development

### Before the release
- [x] `npm run build` passes (checked after F1 to F3; the production server was smoke-tested with axe on 8 pages in both viewports)
- [x] Accessibility and responsive checks: English and Indonesian (all 10 workspace pages, axe, overflow, no English left in the Indonesian pages), light and dark, desktop and mobile, login and sign-up pages, the import preview, and the expression card in both states: no violations
- [ ] Postponed deploy tasks (see Backlog), then release v1.0

### Decisions for v1.0 final
1. Language layer: own small layer (owner's answer)
2. Calendar import: own parser; repeats other than weekly are skipped with a reason (agent's choice, following the proposal)
3. Expression card: text faces; tasks that passed less than 3 hours ago also make it panic (agent's choice, following the proposal)
4. Background: faint ruled lines (proposal)
5. Clock: 24-hour in both languages, no time zone name; language switch on the login pages: yes (proposal)
6. Tab titles stay English for now (the page title text comes from static metadata). Translating them needs dynamic metadata; left for later. Confirmed by the owner for v1.1: English is fine
7. v1.1 decisions: see `docs/V1_1_PLAN.md` (marked **(agent)**). Delete account: removes all data and the profile photo, keeps nothing (owner's answer)
## v1.1 (planned, not started; full plan in `docs/V1_1_PLAN.md`)

Order: simple first. One task at a time, then owner review. Items marked **(agent)** in the plan were decided by the agent as the owner asked and can be changed.

### 1. Pomodoro timer (browser only, no database)
- [x] 1.1 Pure logic in `src/lib/pomodoro/` (phases, remaining time from an end timestamp, long break after N rounds, limits) with script checks
- [x] 1.2 Shared client component and `localStorage` hook (state survives refresh, tabs stay in step): start, pause, reset, skip, label, today's round count, sound switch, lengths in a small settings disclosure
- [x] 1.3 Card at the bottom of the dashboard (no sidebar or nav entry)
- [x] 1.4 Section "Other features" below the bio on the profile page (same timer)
- [x] 1.5 English and Indonesian text, accessibility (timer not a live region, one polite announcement at phase end, reduced motion), tab title shows time while running
- [x] 1.6 Checks: typecheck, lint, i18n:check, 47 script checks (scripts/tests/pomodoro.test.mts, run with 
px tsx), 30 + 5 browser checks (Edge headless, temporary account removed afterwards): start, pause, resume, reset, label, settings, phase end, end while the page was closed, corrupt storage, same timer on dashboard and profile, English and Indonesian, light and dark, 390 px and 1280 px, axe 0 violations, no console errors
- Decisions as built: settings are saved when the field is left (Tab or Enter), so typing "500" does not pass through 5 and 50; Reset restarts the current phase; the next phase never starts by itself

### 2. Delete account
- [x] 2.1 Migration 20261201031853_delete_my_account.sql applied with the owner's go-ahead: `delete_my_account()` (`security definer`, fixed `search_path`, no arguments, execute for `authenticated` only) (needs the owner's approval to apply)
- [x] 2.2 `db:check` now 61 checks (11 new): user A deleted leaves no rows, user B untouched, anon cannot call it
- [x] 2.3 Server action: verify password, remove every object in the user's `avatars` folder (stop on failure), call the function, sign out, clear cookie
- [x] 2.4 Settings "Danger zone": dialog with a plain warning, email and password fields, field errors, redirect to login with "Account deleted"
- [x] 2.5 Client cleanup of the app's `localStorage` keys; both languages; accessibility
- [x] 2.6 End-to-end run in Edge with a temporary account that had a photo, a note, and demo data (run twice): wrong email keeps the button disabled, wrong password shows an error and changes nothing, correct data redirects to `/login?deleted=1` with the notice, session cookies and the Pomodoro data of the browser are gone, sign-in with the old account fails, the account row, its note, and its photo object are gone from the database and Storage, the owner's data is untouched. axe 0 violations on the dialog (English and Indonesian). Temporary account removed
- Decisions as built: the server action redirects itself (so no page of the deleted account is rendered again); the login page clears the browser's Pomodoro data when it shows the notice; the dialog starts with focus on the email field (the shared Dialog behavior), not on Cancel

### 3. Greeting footer card (no images yet)
- [x] 3.1 Fixed footer card on every workspace page: above the content, bottom and toward the right, small; above the bottom nav on mobile; bottom padding so nothing is covered
- [x] 3.2 Minimize and restore (remembered), reduced motion, labelled region
- [x] 3.3 Greeting and friendly sentences reused from v1.0; remove the old dashboard expression card
- [x] 3.4 Panic state: striking card, task name, time left, link to Deadlines, danger badge when minimized, one announcement
- [x] 3.5 Chat placeholder: disabled field and button, "Chat is coming soon"
- [x] 3.6 Both languages; axe and responsive checks (390 px and 1280 px, light and dark): 15 + 12 browser checks with a temporary account (removed afterwards), axe 0 violations in calm and panic, light, dark, and mobile
- Built together with the card (needed to size it): the character is shown as a still picture (idle, and worried in panic) at the card's bottom line, rising above its top. Emotions, motion, effects, and clicking are task 4. The pictures are served resized by Next.js (about 20 KB instead of 1 MB)
- Owner's pictures: 1024 x 1536 px, about 1 MB each (the doc suggested 800 x 1000 and under 150 KB). They work as they are; the originals add about 9 MB to the repository
- Decisions as built: the card is chosen once per page load by the server (so it does not change when moving between pages); the minimized choice is remembered in the browser; the old dashboard expression card and its text faces are removed

### 4. Anime character
- [x] 4.1 Character component with placeholder silhouette, folder `public/characters/default/`, preloaded stacked images, cross-fade (owner draws the nine images, see `docs/CHARACTER_ASSETS.md`)
- [x] 4.2 Placement: starts at the card's bottom line, larger than the card, head above the top edge
- [x] 4.3 Emotion engine (pure function and script checks): idle, blink, talking, happy, thinking, worried, sleepy, waving, blushing; priority panic > click > sleepy > first open > random
- [x] 4.4 Motion per emotion and effects (sparkles, hearts, sweat drop, Zzz, question marks), CSS only, at most about 6 effects at once, paused when the tab is hidden, off with reduced motion
- [x] 4.5 Click interaction: new emotion, new line (line banks in both languages), typed speech bubble; many clicks cause blushing
- [x] 4.6 Checks: 22 script checks (`scripts/tests/character.test.mts`, run with `npx tsx`) for the rules (priority, no repeat, blushing after 5 clicks in 8 s, line banks, timing). About 45 browser checks with a temporary account (removed afterwards): first greeting of the day, blinking, click, typing, blushing with hearts, return to rest, a random moment within 30 s, night (sleepy with Z), finishing a deadline (happy), panic (worried, sweat drop, stays worried on clicks, no cheerful moments), reduced motion (whole line at once, no effects, no running animation), axe 0 violations (light, dark, mobile, English, Indonesian), no console problems. Idle breathing caused 0 layout passes in 4 s
- Decisions as built: all nine pictures are in the page at once (stacked, 236 KB in total after resizing), so changing emotion never waits for a download; blink, talking, and idle swap at once, the others fade in over 160 ms; only a click is announced to screen readers; a deadline marked done (not deleted) makes it happy; the first greeting of the day is remembered per browser; reduced motion turns off blinking, random moments, effects, and typing (the face still changes on a click)
- Open: the pictures are 1 MB each; the owner will resize them later

### 5. Time-notes wall
- [x] 5.1 Migration `20261201041502_add_notes_board.sql` applied (owner's go-ahead: "lanjutkan"). On `notes`: `on_board`, `board_x`, `board_y`, `board_z`, CHECKs, cap of 60 notes on the board (needs the owner's approval to apply); `db:types`; `db:check`
- [x] 5.2 Data layer and server actions (move, bring to front, store, add to board, create from the board), validation, renumbering of the pile
- [x] 5.3 Pure helpers (clamp to board, free spot, renumber) with script checks
- [x] 5.4 Small wall card on the profile (empty area on the right) and the expanding board (grow from the card, focus trap, Escape, reduced motion)
- [x] 5.5 Board with grid motif, same-size notes, stacking, drag with pointer events (transform only, save on drop)
- [x] 5.6 Folder at the bottom right and the manager (stored notes, "Add to board", edit, delete with confirmation)
- [x] 5.7 Keyboard and non-drag alternatives (arrow keys, bring to front, "Move to storage"), touch support, reading order
- [x] 5.8 Dashboard card keeps showing the newest note overall
- [x] 5.9 Performance check with 60 notes on the board: while one note is dragged the other 59 are not touched (0 changes), 0 layout passes, frames at 16.7 ms (p95 16.9 ms). `db:check` 78 checks (17 new: positions, the 60-note limit, bring to front, renumbering, B and anon cannot place A's notes). 19 script checks (`scripts/tests/board.test.mts`). About 45 browser checks with a temporary account (removed afterwards): card on the right, open as a modal, new note on the board, drag and stack, positions kept after a reload, drop on the folder, manager and Add to board, keyboard (arrows, Shift, F, Enter, S), touch drag, full board, Escape and focus back to the Open button; axe 0 violations (profile, wall, manager, edit dialog, 60 notes, mobile dark). Indonesian texts are checked by `i18n:check` only, not by a browser run
- Decisions as built: board 2400 x 1600 px, notes 176 x 176 px; a click on a note opens it (edit and delete there); each note has a small storage button (top right) as a second way besides dragging; a new note goes to the first free spot in the visible part of the board (a cascade of 28 px steps); the profile list shows a small mark "On the wall" or "In storage"; the board grows out of the card when opened (no animation with reduced motion); `place_note()` puts a note on top and renumbers the pile when it passes 1000

### Polish after the owner's review
- [x] The wall is a popup over the page (the page behind is darkened, a click on the dark area or Escape closes it). Layout: the board on the left (only the grid), a narrow column on the right with the title and counts, a small "How it works" link that opens the explanation, "New note", and at the bottom the folder with the close button next to it. On small screens the column moves below the board. 16 browser checks, axe 0 violations (light, dark, mobile)
- [x] The note list under the Pomodoro timer on the profile is removed. Notes are only reached through the wall (board, click to edit or delete, the folder for stored notes). The dashboard link "All notes" now goes to the wall card (`/profile#wall`)

### 6. Final feature: own confirmation email (`docs/V1_1_PLAN.md` section 6) - cancelled for v1.1 by the owner
- [x] Owner's decision: email verification turned off (`enable_confirmations = false`, pushed). Sign-up signs in right away and goes to `/semesters/new` (checked in the browser with a temporary account, removed afterwards). The prepared work below is kept for a later version (`docs/FUTURE.md` section 7)
- [x] Own confirmation email `supabase/templates/confirmation.html` (app colors and logo, English or Indonesian from the sign-up language), preview checked at 800 and 390 px in both languages
- [x] New route `/auth/confirm` (token hash, works on another device); sign-up sends the language in the user metadata
- [ ] (later version) Custom SMTP: the owner chooses a provider (Brevo, Gmail SMTP, or Resend with an own domain) and creates the account. Needed both to send to anyone outside the project team and to use the own template on this free-tier project. Then: secrets in `.env.local`, uncomment `smtp` and `template` in `supabase/config.jsonc`, `npx supabase config push`, one real sign-up test

### Release v1.1.0 (done)
- [x] All items reviewed by the owner; `typecheck`, `lint`, `i18n:check`, `build`, `db:check` (78) pass; docs updated; temporary test accounts removed
- [x] Pushed to `main` with the owner's go-ahead; Vercel deployed to https://your-deadlines.vercel.app
- [x] Checked on the live site with a temporary account: sign-up without email confirmation, sign-in, dashboard with the greeting card, character picture, and Pomodoro, the wall popup, Settings danger zone, and delete account (which also removed the temporary account and its rows); axe 0 violations on the dashboard and the wall; no page errors
- [x] Git tag `v1.1.0`

### Future plans (v1.2 and later, recorded in `docs/FUTURE.md`)
- AI question and answer (needs a discussion first): Gemini API, how the AI finds information in the database, privacy and limits; the v1.1 chat placeholder is its entry point
- Semester statistics
- Google Drive API for the file manager (changes the "links only" rule, needs the owner's approval and a discussion about tokens and scopes)
- Mailbox: messages from the developer (what's new, maintenance, other news), each user can delete their own
- Later than v1.2: email verification with the own confirmation email (needs custom SMTP)
- More plans from the owner will be added over time
## Backlog / v2+ (not in v1)

Keep v1 decisions upgrade-friendly: no speculative tables or abstractions, but avoid choices that block these.

- Phase 3: course progress (material/summary counts), attendance overview, richer meeting management
- Phase 4: reminders and notifications, Google Calendar, Google Drive API, cross-feature convenience (must keep feature boundaries)
- Phase 5: AI-assisted organization, summaries, prioritization
- Phase 6: testing architecture, CI/CD, monitoring, performance, security review
- Phase 7: multi-user/collaboration, analytics, native mobile
- Import/export, bulk operations, advanced search/filter
- Deployment (Vercel): done for v1.0, see "Release v1.0.0" below.

### Upgrade-readiness notes
- Use versioned SQL migrations only; never edit applied migrations.
- Every table keeps a user-ownership path so RLS holds when more users are added.
- Keep the data access layer thin and centralized so a future backend or API can replace it.
- Keep design tokens semantic so themes can evolve.

---

## Open Decisions (summary)

1. Form validation library: none yet; revisit if Phase 2 forms grow
2. Testing strategy (browser and axe checks are run ad hoc with a temporary test user; no committed test suite yet)
3. Phase 2.5 decisions: answered, see above
4. v1.0 final decisions: listed above

Decided: hosted Supabase in RyannPy's Org, region Singapore; no Docker; public GitHub repo; deployment after the app is complete; Lucide icons; own Tailwind components; public sign-up on; schema §16 accepted.
