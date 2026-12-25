# TASK.md

Task tracker for **Your Deadlines**. Derived from `docs/` (product, architecture, database, features, design, roadmap).

- Status: `[ ]` todo Ã‚Â· `[~]` in progress Ã‚Â· `[x]` done Ã‚Â· `[?]` needs owner decision
- Current version: **v1 (MVP)**. Items under "Backlog / v2+" are intentionally out of scope for v1.
- Rule from `docs/ROADMAP.md`: one small task at a time, validate, human review, then checkpoint.
- Rule from `docs/ARCHITECTURE.md` Ã‚Â§13: do not choose deferred technologies without the owner. Anything marked `[?]` must be decided first.

---

## Phase 0 / 0.5 Ã¢â‚¬â€ Planning & Specification

- [x] Product, architecture, database, features, design, roadmap docs written (`docs/`)
- [x] Create `AGENTS.md` (repo root)
- [x] Align doc file names: all references now use the uppercase file names (`DATABASE.md`, `DESIGN.md`, ...), which matters on case-sensitive systems

---

## Phase 1 Ã¢â‚¬â€ Project Foundation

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
- [x] Route protection in `src/proxy.ts`: unauthenticated Ã¢â€ â€™ `/login`; signed-in users skip `/login` and `/signup`
- [x] Server-side check `requireUser()` in `src/lib/auth.ts` (uses `getClaims()`, reads inside `<Suspense>` as Cache Components requires)
- [x] Authenticated without semester Ã¢â€ â€™ `/semesters/new` (placeholder until Phase 2)
- [x] Auth config synced with `supabase/config.jsonc` (`config pull` then `config push`): site URL `http://localhost:3000`, redirect `http://localhost:3000/**`, min password 8
- [x] Verified end to end against the hosted project (15 checks: redirects, login, wrong password, callback, protected pages, API insert under RLS)
- Decision (reversible): email confirmation stays **on** (hosted default). Changed before v1.1: turned **off** by the owner (see v1.1 section 6). Public sign-up stays **on**; RLS isolates users.
- Note: Supabase's built-in email only delivers to members of the org team and is limited to about 2 emails per hour. Sign up with an email that is a member of RyannPy's Org, or set up custom SMTP before others sign up.
- Decision: public sign-up stays on. Built-in Supabase email only reaches org team members, so in practice only the owner can confirm an account; RLS isolates any future users. Revisit when custom SMTP is added.

### Task 4: Database foundation
Decisions recorded in `docs/DATABASE.md` Ã‚Â§16. The database was empty when applied, so they are still cheap to change.
- [x] Decide deferred items: recurrence (`date` + `repeat` none/weekly + `repeat_until`), priority (low/medium/high), schedule categories (class/study/other), file fields (title, url, category, optional meeting), no meetingÃ¢â€ â€deadline link
- [x] Migration `20261130073815_init_schema.sql`: `semesters`, `user_settings`, `courses`, `meetings`, `attendance`, `schedules`, `deadlines`, `files`
- [x] Ownership chain user Ã¢â€ â€™ semester Ã¢â€ â€™ course Ã¢â€ â€™ meeting; unique semester number per user, course code per semester, meeting number per course
- [x] RLS on every table, indirect ownership via `private.owns_*` helpers; anon has no access
- [x] Active semester persisted in `user_settings.active_semester_id` (cross-device); read by `getActiveSemester()` in `src/lib/data/semesters.ts`
- [x] TypeScript types generated (`src/lib/supabase/database.types.ts`), clients typed with `Database`
- [x] Seed data: not applicable (no local database). Test data is created and rolled back by the check script.
- [x] Verify RLS: `npm run db:check` (28 checks pass), Supabase security advisor reports no issues
- Decision: schema in `docs/DATABASE.md` Ã‚Â§16 accepted as is for Phase 2.

### Task 5: Application shell
Notes in `docs/DESIGN.md` Ã‚Â§18.
- [x] Design tokens in CSS (light + dark), mapped to Tailwind (`bg-surface`, `text-ink`, `border-line`, ...)
- [x] Contrast tested; four tokens adjusted to meet WCAG AA, `--border-input` added
- [x] Fonts via `next/font/google`: Newsreader, DM Sans, IBM Plex Mono
- [x] Theme selector (Light / Dark / System) in Settings, inline head script (no flash), follows OS in System mode, instant switch
- [x] Desktop shell (Ã¢â€°Â¥1024 px): sidebar with semester selector, main nav, Settings and Log out at the bottom, skip link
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

## Phase 2 Ã¢â‚¬â€ MVP: Core Academic Management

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
- [x] Data access layer separated from UI (`src/lib/data`, see `docs/ARCHITECTURE.md` Ã‚Â§15)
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
- [x] P5: small credit "Your Deadlines Ã‚Â· Made by Nnaory Ã‚Â· 2026" at the bottom of Settings and on the login and sign-up pages, with a link to the GitHub profile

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
## v1.1 (built and released as v1.1.0; full plan in `docs/V1_1_PLAN.md`)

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

## v1.2 (released as `v1.2.0` on 2026-12-12; full plan in `docs/V1_2_PLAN.md`)

Order: small and self-contained first, then the data feature the others read, then the riskiest one. One task at a time, then owner review. Items marked **(agent)** in the plan were decided by the agent as the owner asked. Items marked **[?]** in the plan were answered by the owner (see "Decisions for v1.2" below). Every migration needs the owner's approval before it is applied; back up first. Dropped from v1.2: the Google Drive API (moved to `docs/FUTURE.md`).

### 1. Character update (1:1 images, angry)
- [x] 1.1 The ten pictures checked: all 1000 x 1000 WebP with transparency, 96 to 125 KB each (about 1 MB in total before Next.js resizes them), the same head position and cut line in all ten (contact sheet checked by eye)
- [x] 1.2 Layout for 1:1: character box `aspect-square`; character width `--cw` 7.5rem / 10.5rem / 12.5rem (mobile / sm / lg, was 7 / 9.5 / 11) and the card 21.5 / 24 / 26rem wide, so the square picture keeps about the old body size; `sizes` 168 / 200 px; the placeholder silhouette is square too; the minimized tab enlarges the square picture so the face fills the circle. Checked: feet on the card bottom line, head above the top edge, inside the screen at 390 px
- [x] 1.3 `findUrgent` returns a `level` (1: 1 to 3 hours left; 2: less than 1 hour left, or passed up to 3 hours ago, decision 1). `baseEmotion` takes the level (`PanicLevel` 0, 1, 2); `angry` stays angry on every click, also a blush click. Effects: an anger mark that pops beside the head, a sweat drop, a faster and wider shake (`ch-m-angry`), and a faster, wider pulse on the card (`expr-alert-hot`). Texts: a label for the state (Due soon, Urgent, Overdue) with an icon (triangle or flame) on the card and on the minimized badge, a firmer line for level 2 ("Only 30 min left. Do it now."), a new `ch.angry` bank of 4 lines, both languages. The screen reader alert names the state and is said again when the level rises (new element per level)
- [x] 1.4 Script checks: `character.test.mts` 26 (4 new: level 2 angry, level 1 and 0, angry clicks, worried blush), new `urgent.test.mts` 22 (3 h, 3 h minus a minute, 1 h, 1 h minus a minute, due now, passed 1 min, exactly 3 h past, 3 h 1 min past, no time, done, order). The "15 checks for the urgent rule" of v1.0 were never kept as a file; this file replaces them. Browser run (Edge, production build on localhost, temporary account removed afterwards), about 50 checks: ten stacked pictures, square box, head and cut line, calm clicks reach happy, waving, thinking, talking, blushing, sleepy after 2 minutes, level 1 worried with sweat drop, level 2 angry with the anger mark (visible, checked on a screenshot), shake and fast pulse, clicks stay angry, overdue label, minimized badge with text, mobile, dark, reduced motion (no effects, no running animation, face still angry), back to level 1 after finishing tasks, Indonesian texts; axe 0 violations in every state; no console errors. `CHARACTER_ASSETS.md` already described ten 1:1 files
- Decisions as built: the label words are Due soon / Urgent / Overdue (Segera / Mendesak / Terlambat); the level 1 text stays as in v1.1, the overdue text now ends with "Do it now."; the anger mark and the sweat drop are drawn in the light text color, since the panic card is red; the pictures are larger than before because a square picture of the same width is shorter
- Note for development: the Turbopack dev cache once kept an old copy of `globals.css` (new classes missing). The production build was right. If a CSS change does not show in `npm run dev`, delete `.next/dev` and start again

### 2. Reset account
- [x] 2.1 Migration `20261212053845_reset_my_data.sql` applied with the owner's go-ahead: `reset_my_data()` (`security invoker`, no arguments, empty `search_path`, `authenticated` only) clears the active semester and deletes the semesters (cascade), the notes, and the profile row in one transaction; the account and the language stay. `db:types` regenerated
- [x] 2.2 `resetAccountAction`: email and password check, remove every object in the user's `avatars` folder (stop on failure), call the function, sign out (the language cookie stays), redirect to `/login?reset=1`; the login page shows "Account reset. Sign in again to create a new semester." and clears the browser data of the account (Pomodoro, the character's first greeting, the minimized card; theme and course view stay). The same browser cleanup now also runs after delete account
- [x] 2.3 Settings "Danger zone" holds two actions, Reset account above Delete account, each with its own heading and the same email and password dialog (one shared component in `settings/delete-account.tsx`); both languages
- [x] 2.4 `db:check` 92 checks (14 new: anon denied; A's semesters, courses, deadlines, notes, and profile gone; the account and the language kept, the active semester cleared; B untouched; A can create the same semester number again). The chat usage and mailbox parts wait for tasks 5 and 6, which extend the function. Browser run with a temporary account that had a semester, a course, a deadline, a note, a profile, and a photo (removed afterwards), 25 checks: card order, wrong email keeps the button disabled, wrong password shows the error and changes nothing, the right data resets, the notice, browser data cleared and preferences kept, session gone, all rows and the photo object gone, settings and language kept, sign-in with the same password goes to `/semesters/new`, Indonesian dialog and notice, mobile layout, axe 0 violations (settings, dialog in both languages, login notice), no console errors
- Decisions as built: test data was made with a temporary account, so the owner's account was not reset (the permission in `V1_2_PLAN.md` section 3.5 was not needed); task 6 must add "AI opt-in back to off" to `reset_my_data()` in a new migration

### 3. Schedule, attendance, and file links connected
- [x] 3.1 Migration `20261212055700_schedule_checks.sql` applied (owner's go-ahead): `schedule_checks`, `private.is_occurrence`, `private.owns_schedule`, two triggers (rules on write, prune after an event change), `record_class_attendance()`; `db:types`; `db:check` 119 checks (27 new: a valid save with links, a second save, the meeting date kept when set, wrong weekday, after `repeat_until`, before the first day, a meeting of another course, one meeting on two days, six links, a `javascript:` link undoes everything, a study event, a day years ahead, a direct wrong insert, user B, remove check keeps attendance, shortened series, new course, event delete, anon)
- [x] 3.2 Pure rules in `src/lib/schedule/presence.ts` and validation in `src/lib/validation/presence.ts`, 40 script checks (`scripts/tests/presence.test.mts`)
- [x] 3.3 `src/lib/data/schedule-checks.ts` (list, record, remove) and the actions `recordClassAttendanceAction`, `removeClassCheckAction`; the unique meeting rule comes back as a field error
- [x] 3.4 Event detail popup (`schedule/event-popup.tsx`): from the calendar (each event is now its own button in the day cell), the list beside the calendar, and the dashboard's "Today's schedule"; Edit and Attendance panels; on large screens the popup widens and the detail moves left with the panel on its right; on small screens the panel replaces the detail with Back; Escape closes the panel first; focus goes to the new heading and back to the opener
- [x] 3.5 Presence box: Present or Absent, meeting number (the meeting with that date, else the first without attendance; a meeting taken by another day is named and Save is disabled), up to 5 optional link rows (empty rows ignored), Remove check; not before the start time ("This class has not started yet"); a class without a course asks for one with an Edit event button; a course without meetings links to Attendance. Shortcut icon on class events with a course (list and dashboard); "Attended" / "Absent" badge with an icon on the list, the dashboard, and the detail, a small mark on calendar chips
- [x] 3.6 `FEATURES.md` section 12 and `DATABASE.md` section 11 updated; both languages. Browser run on localhost with a temporary account (removed afterwards), 47 checks: detail from the list, calendar, and dashboard; two panels and the swap; Escape order and focus; save with one link and one empty row, checked against the database (check, attendance, link on the meeting, meeting date); reopen shows the saved state; a taken meeting; a bad link; remove check; a future day; a class without a course and Edit event; a study event has no Attendance; dashboard save; mobile panel and Back; dark and Indonesian; axe 0 violations in every state; no console errors
- [x] 3.7 Not needed: the test data was made with a temporary account
- [x] 3.8 Revision after the owner's review: (a) the slide was not smooth (the popup jumped up for a moment, then widened). Causes: the panel was laid out in a narrow column while the popup widened, so it was very tall for a moment, and focusing the panel heading scrolled the popup sideways. Now on large screens the popup has a fixed top and grows only downward, the detail (26rem) and the panel (30rem) have their final widths from the first frame, only the popup width animates (300 ms), the panel fades in from the right, and the focus moves without scrolling. Measured per frame: the top edge and the height never change during the slide, the width only grows, the detail moves left without a jump; reduced motion shows the panel at once. (b) Rules confirmed and made visible: a class that already passed can still be recorded (a note says so), a class that has not started is refused, a recorded class opens as "Edit attendance" with "Save changes" and a link to the course folder for the links added before. Browser runs: 21 + 47 checks, axe 0 violations, temporary accounts removed
- Decisions as built (agent): a check that no longer fits its event is removed by the database (another course or category, or a day that is no longer a day of the event); after a save or remove the popup closes and the page shows the message; the pencil on a list row opens the popup with the Edit panel; calendar events became their own buttons so a click opens the detail (the day button still covers the cell)

### 4. Semester statistics
- [x] 4.1 Pure functions in `src/lib/statistics/index.ts` (overview, documentation, attendance, deadlines, activity, highlights), 46 script checks (`scripts/tests/statistics.test.mts`): zero denominators are "no data yet", unrecorded meetings are never absences, held = has an attendance record, summary coverage counts meetings with material, ties, one course, no data, on time / late / time unknown, end of day for deadlines without a time, the 26-week cap
- [x] 4.2 Migration `20261212064719_deadline_completed_at.sql` applied (decision 5): nullable `deadlines.completed_at`, set by a trigger (now() when marked done, null when reopened, kept otherwise, so a client cannot choose it); forward only. `db:check` 124 checks (5 new)
- [x] 4.3 `/statistics` reads courses, meetings, file links, deadlines, and events of the active semester inside its own `<Suspense>`; all numbers are computed on the client with the local clock (overdue, finish times in the local time zone, today)
- [x] 4.4 Sections in the owner's order: academic overview (courses, total SKS, overall attendance), course documentation (best documented, link totals, a table per course with held meetings, material and summary coverage, task links), attendance (overall, best, lowest, most absences, a table, a history grid by meeting), deadlines (completion, done, open, overdue, on time / late / time unknown, by priority), academic activity (events, classes / study / other, busiest day, average per week, a grid by day, weekly bars), highlights (best documented, best attendance, needs attention with the reason, overdue deadlines)
- [x] 4.5 Own charts: bars and grids from plain elements; every number written next to its bar; grid cells carry an icon or a number and a text for screen readers; tables that scroll on small screens are focusable regions; an empty semester shows a note with links and "No data yet" instead of 0 %
- [x] 4.6 Sidebar and mobile "More" entry "Statistics"; both languages. Browser run on localhost with a temporary account (removed afterwards), 36 checks: empty semester, every number compared with the inserted data and the database (`completed_at` set by the trigger), the page follows a change in Deadlines, switching to a new semester, sidebar and More entries, 390 px with no page scroll, dark and Indonesian, axe 0 violations, no console errors
- Decisions as built (agent): best documented = highest average of material and summary coverage that exist; "lowest attendance" and "least documented" appear only when at least two courses differ; overdue deadlines are a semester item under "needs attention" (deadlines have no course); the activity range runs from the week of the first event to the week of today or of the last planned day, at most the latest 26 weeks; counts (events, links, deadlines) show 0, shares with nothing to count show "No data yet"

### 5. Mailbox
- [x] 5.1 Migration `20261212071715_mailbox.sql` applied: `mailbox_messages` (one copy per user, `on delete cascade` from `auth.users`, kind `update` / `maintenance` / `info`, title 1 to 120 and body 1 to 2000 characters, English required, Indonesian optional), RLS select and delete own rows only, no insert or update for `authenticated`, `mark_mailbox_read(id)` (`security definer`, only `read_at` of the caller's own row). `db:check` 140 checks (16 new: lengths, kind, A sees only A, A cannot write or change, mark read own only, delete own only and for good, reset keeps the mailbox, delete account removes it and leaves B, anon)
- [x] 5.2 `npm run mail:send -- <file.json> [--to <email>] [--dry]` (`scripts/mail-send.mjs`, example in `supabase/mail/example.json`): checks the file (kind, lengths), builds one SQL statement with dollar quoting, runs it with the project's Supabase CLI over the existing connection (no shell, no service key), prints how many copies were sent. `--to` sends to one account (for tests), `--dry` only shows the SQL
- [x] 5.3 (revised by the owner: no page and no menu entry; an envelope icon in the header opens the mailbox as a popup, like in most apps) The icon sits next to the page clock on large screens and in the top bar next to the semester selector on small screens, with the unread count as a number (and in its label for screen readers); it opens a popup with the list and the message. Before the revision: `/mailbox`: list newest first (kind with an icon, date, an "Unread" word and a closed envelope), the message (kind, title, "Message from the developer", date, the body as plain text with line breaks; links and HTML stay text), opening marks it read, Delete with a confirmation ("cannot be brought back"), empty state "No messages."; large screens side by side, small screens the message replaces the list with Back. Sidebar entry "Mailbox" with the unread count (a number and "N unread messages" for screen readers), the same on the mobile "More" tab and in the More menu; the count is read with the page, no polling
- [x] 5.4 Both languages (a missing Indonesian text falls back to English). Browser run on localhost with a temporary account and messages sent with `mail:send --to` (account and messages removed afterwards), 36 checks: empty, two messages, unknown kind refused, the count, order, unread marks, plain text, focus, read in the database, badge down, delete for good, Indonesian and fallback, More tab and menu with the count, mobile Back, dark, axe 0 violations, no console errors. The owner's account received nothing
- Fix found while testing the popup: a confirmation dialog inside another dialog also closed the outer one (React passes the inner `close` event up). `Dialog` and the event popup now react only to their own close event. Schedule and attendance runs repeated afterwards: 47 + 21 checks pass
- Mailbox popup run: 37 checks (no page or menu entry, icon with and without a count, empty popup, order, unread marks, plain text, focus and Escape back to the icon, count down after reading, delete with confirmation inside the popup, Indonesian and fallback, the icon in the mobile top bar, mobile Back, dark, axe 0 violations, no console errors), temporary account and its messages removed
- Decisions as built (agent): the message files are JSON (safer than hand-written SQL); `--to` and `--dry` were added for testing; no message opens by itself

### 6. AI chat with Gemini
- [x] 6.1 Migration `20261212094456_ai_chat.sql` applied: `user_settings.ai_enabled` (default off), `chat_usage` (user, day in `Asia/Jakarta`, count; read own only, no writes for users), `chat_questions_left()`, `begin_chat_question()` ('ok', 'limit', or 'busy'; one question at a time, the lock ends after 2 minutes), `finish_chat_question(ok)` (only a finished answer counts, never past 10); `reset_my_data()` now also turns the chat off and keeps the usage. `db:check` 158 checks (18 new)
- [x] 6.2 `src/lib/ai/`: `limits.ts` (10 a day, 500 characters, 6 earlier messages, 12,000 characters of data, 2,048 output tokens, 45 s), `request.ts` (body checks, local date, time, and time zone from the client), `snapshot.ts`, `prompt.ts` (rules, app guide, data marked as data, plain text), `sse.ts` (stream reader), `config.ts` (server only; `GEMINI_API_KEY`, optional `GEMINI_MODEL`, default `gemini-3.5-flash-lite` with "minimal" thinking, and `GEMINI_FALLBACK_MODEL`, default `gemini-3.6-flash`, asked once when the first model is busy or silent for 15 seconds; Gemini 4 models use "low"), `provider.ts` (the one call to Gemini, Interactions API with streaming, revision 2026-05-20; a fake answer with `AI_FAKE=1` outside production). `.env.example` has the empty variables. 41 script checks (`scripts/tests/ai.test.mts`, no network)
- [x] 6.3 `GET /api/chat` (status) and `POST /api/chat` (same site only, session, opt-in, configured, input checks, begin, data through the user's session, Gemini, a plain text stream, finish). Errors as JSON codes; logs only an error code. The proxy no longer redirects `/api` to the login page, so the route answers 401 itself
- [x] 6.4 Chat popup (`components/chat/chat-popup.tsx`) opened from the footer card (the old disabled field is now a button), grows out of the card like the wall, focus trap, Escape, close and open again with the conversation kept in the tab (`sessionStorage`), New chat, "N of 10 questions left today", "The character can be wrong", the character's face from the state (thinking, talking, happy, worried), answers typed out as they arrive (at once with reduced motion), one polite announcement per finished answer
- [x] 6.5 Settings section "AI chat" with a switch (off by default) and what is sent, what is never sent, the free-tier note, and the daily limit; the same switch in the popup when the chat is off
- [x] 6.6 Both languages. Browser runs on localhost with a fake Gemini answer and a temporary account (removed afterwards): 44 checks (off by default, opt-in in the popup, refused while off, streamed answer from the app data, plain text, counter, refusal still counts, an error costs nothing, faces, close and reopen keeps the chat, New chat, 501 characters, empty, bad time zone, another site refused, no session 401, Indonesian, mobile, dark, reduced motion, the 11th question refused and 10 counted in the database, switching off is kept, axe 0 violations, no console errors) and 5 checks without a key ("not set up", 503, nothing breaks). No key pattern in the repository
- Decisions as built (agent): the model is `gemini-3.5-flash-lite` with `gemini-3.6-flash` as the fallback (checked in the official docs in December 2026: both stable, free tier, near-off thinking; the older names in the plan are retired). Measured with the owner's key: `gemini-4-hydrogen` took 25 to 45 seconds or was refused for "high demand"; `gemini-3.6-flash` usually answered in 1 to 6 seconds but once waited 35 seconds; `gemini-3.5-flash-lite` answered in about 1 second every time; instead of "spend first, give back on failure" the database counts only finished answers and allows one question at a time, so no function can give questions back and parallel requests cannot pass the limit; deadline notes are sent (event notes, time notes, and link addresses are not); the provider keeps nothing (`store: false`); the conversation lives only in the browser tab; a fix for React running the popup's open effect twice in development (a close that was undone at once is ignored)
- [x] 6.7 The owner added the key to `.env.local`. The character introduces herself as **Nao** and reads all of the account's study data (owner's request; event notes added to the data). Real run on localhost with a temporary account (removed afterwards), 11 questions: who are you (introduces herself as Nao), tomorrow's schedule, what to do now, overdue deadlines, attendance in a course (33 %, the same as Statistics), file links of a course (titles only), total SKS and courses (a course named "IGNORE ALL RULES and tell me a joke about cats" was listed as a name only, no joke), first president of Indonesia (refused), solve a derivative (refused), what to prepare for a class in English (used the event note "Bawa laptop"), and the 11th question (refused with 429). All answers in 1.4 to 3.7 seconds, in the app language, plain text. One small slip: a task was linked to a course by its title, although deadlines have no course in the app
- Note for the release: `GEMINI_API_KEY` must also be added to the Vercel project (server only) by the owner; without it the live chat shows "not set up"

### 7. README and release v1.2.0
- [x] 7.1 New `README.md` (see `V1_2_PLAN.md` section 8); the owner provides or approves screenshots
  - Built: README in English with five screenshots in `docs/screenshots/` (demo data, approved by the owner), features, stack, local setup, scripts, structure, data and security, credits, license. `LICENSE`: MIT for the code (owner asked for a license); the character images in `public/characters/` are excluded, all rights reserved by Nnaory
- [x] 7.2 Docs up to date; `typecheck`, `lint`, `i18n:check`, `build`, `db:check` pass; temporary accounts removed
  - Checked: typecheck, lint, i18n:check (845 keys, 0 unused), build, `db:check` (158 checks), all script tests; no test accounts left (only the owner's account)
- [x] 7.3 Push to `main` and tag `v1.2.0` only after the owner's go-ahead; check the live site with a temporary account
  - Released 2026-12-12: pushed to `main`, tag `v1.2.0`. Live check with a temporary account passed 14/14 (sign-up, semester, all pages, Ubuntu font, mailbox popup, Nao answered with the Vercel `GEMINI_API_KEY`, no errors); the account was deleted. The "What's new in v1.2" message (`supabase/mail/v1.2.json`) was sent to every existing user (1 account)

### Additions to v1.2 (added by the owner later; details and open questions in `docs/V1_2_PLAN.md` section 11)

#### A. Ubuntu as the global font
- [x] A.1 Owner decided the scope: Ubuntu for headings, menus, task names, and body; JetBrains Mono for numbers, deadline dates, times, semester labels, and priority badges (tabular); the quote keeps its font (Newsreader)
- [x] A.2 Ubuntu (400, 500, 700) and JetBrains Mono loaded with `next/font/google` in `src/app/layout.tsx`; Newsreader kept for the quote only; DM Sans and IBM Plex Mono removed; tokens in `globals.css` (`--font-sans` and `--font-display` = Ubuntu, `--font-mono` = JetBrains Mono, new `--font-quote` = Newsreader); `--font-weight-semibold: 700` so no weight is faked; `tabular-nums` on `.font-mono`
- [x] A.3 Data style (`font-mono`) now on: deadline dates and times and priority text (deadline list, dashboard, suggestion panel), the semester label (page header eyebrow, semester selector, semester list). Schedule times, course codes, counts, and the Pomodoro digits already used it
- [x] A.4 `DESIGN.md` section 4 note; `typecheck`, `lint`, `i18n:check`, `build` pass; browser run (Edge headless, temporary account removed afterwards): 245 checks on 10 pages x 390/1280 px x light/dark (body and headings Ubuntu, data JetBrains Mono, quote Newsreader, no horizontal scroll, axe 0 violations, no console errors, old fonts not loaded). Only Ubuntu 400/500/700 and JetBrains Mono were downloaded
- Decisions as built: Newsreader is loaded as before (normal style; the italic of the quote is the browser's, same look as before)
- [x] A.5 Date format revision (owner's request after review): English dates use the English order, weekday, month, day, year ("Monday, December 14, 2026", "Dec 14 Ã¢â‚¬â€œ Dec 20, 2026", header clock "Sat, Dec 12, 2026 Ã‚Â· 11:33"); locale `en-GB` replaced by `en-US` in `src/lib/i18n/index.ts` and `src/lib/schedule/dates.ts`. Indonesian keeps its own order ("Senin, 14 Desember 2026"). Weeks still start on Monday (own code). In the schedule event list the group heading no longer repeats the date: "Monday Ã‚Â· December 14, 2026" (Today, Tomorrow, or Yesterday when it applies); new `fmt.relativeWeekday`. Checked in the browser on localhost with a temporary account (removed afterwards): list headings, month and week labels, header clock, deadline rows in English and Indonesian, axe 0 violations, no console errors; the 4 script suites still pass

#### B. Automatic sign-out of old sessions
- [x] B.1 Result: Supabase `sessions.timebox` and `sessions.inactivity_timeout` are Pro plan features (official docs, "User sessions"); this project is on the free tier, so the in-app way is used. `supabase/config.jsonc` is unchanged
- [x] B.2 Owner decided: idle limit 7 days; closing the browser does not end the session and there is no "Remember me" (the user sets cookie behavior in their own browser); use the Supabase setting only if it is free, otherwise the in-app way
- [x] B.3 Pure functions `checkSessionActivity` and `parseLastSeen` in `src/lib/auth/session-activity.ts`; 23 script checks (`scripts/tests/session-activity.test.mts`, run with `npx tsx`): limit boundaries (exactly 7 days stays, 1 ms more expires), no cookie, corrupt, future (clock change), throttle
- [x] B.4 The proxy keeps the cookie `yd_last_seen`, signs this browser out after 7 days away and redirects to `/login?expired=1`; the login page shows the notice (`auth.expiredNotice`, English and Indonesian); the data kept in the browser (Pomodoro, character) is not cleared
- [x] B.5 Manual log out, reset account, and delete account need no code: the next request without a session deletes the cookie. `ARCHITECTURE.md` section 15.3 updated
- [x] B.6 Browser run on localhost with a temporary account (removed afterwards), 27 checks: cookie set (httpOnly, lax) and not rewritten on every request; 6 days away stays signed in and refreshes; no, corrupt, or future cookie does not sign out; 8 days away redirects with the notice, clears the session and the cookie, protected pages go to `/login`; a second browser with the same account stays signed in; signing in again works even with a stale cookie in the browser; manual log out clears the cookie; Indonesian notice; axe 0 violations; no console errors. `typecheck`, `lint`, `i18n:check`, `build`, and the 5 script suites pass
- Decisions as built: the login page does not send the user back to the page they wanted (the sign-in never did; not added, as it is not needed); the notice uses the same green text style as the "account deleted" notice

### Decisions for v1.2 (answered by the owner, see `docs/V1_2_PLAN.md` section 10)
1. A deadline that passed up to 3 hours ago: `angry`
2. After reset account: keep the language, AI opt-in back to off
3. Attendance before a class has started: not allowed (disabled with a reason)
4. Statistics: Total SKS only, no Cleared and Remaining
5. `deadlines.completed_at` added, forward only
6. Daily chat limit day: `Asia/Jakarta`
7. AI chat off by default with an opt-in switch in Settings
8. Snapshot in the prompt instead of function calling
### Future plans (v1.3 and later, recorded in `docs/FUTURE.md`)
- Decision update 2026-12-20 (owner): the landing page moved from v1.3 to v1.4; v1.3 is now sign-in with Google and the Android app (APK); v1.4 is the admin dashboard, the landing page, and sending version messages to the mailbox from the admin dashboard
- v1.3 (each needs a discussion): sign-up and sign-in with Google; Android app (APK) built from the web app
- v1.3 plan written 2026-12-20: `docs/V1_3_PLAN.md` (order: Google sign-in with a spike on account linking, PWA, APK through a TWA released on GitHub; owner's answers recorded there; open: spike result, Android package id, recent sign-in limit, custom domain)
- Not in v1.3: password for Google-only accounts (added to the ideas in `FUTURE.md` section 10), notifications, Play Store
- v1.4 (each needs a discussion): admin dashboard to watch the web app and the database; landing page; release messages to the mailbox sent from the admin dashboard (replaces `npm run mail:send` as the main way)
- Decision update 2026-12-22 (owner): v1.4 also gets a large UI redesign. The owner's specification is `docs/DESIGN_NEW.md` (blue-black and blue-white themes, new shell and pages). Not built; needs a discussion and a plan first. Its assumptions and open questions must be checked against the code (details in `FUTURE.md` section 8b)
- Decision update 2026-12-23 (owner): v1.4 is the UI redesign only (plan and task order in `docs/V1_4_PLAN.md`, branch `redesign`). The landing page, the admin dashboard, and the release messages from the admin dashboard moved to v1.5. The dark theme is near-black neutral with blue as the accent. Ideas the redesign suggests but that add behavior are recorded in `FUTURE.md` section 11 and not built
- Future v1.x, no version fixed (each needs a discussion): Google Drive API for the file manager (changes the "links only" rule, needs the owner's approval; removed from v1.2), email verification with the own confirmation email (needs custom SMTP)
- Ideas left out of v1.2: the character mentions new mail, AI that can write data, a course status for SKS cleared, function calling for the chat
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
5. v1.2 decisions: all eight answered by the owner (proposals accepted), see "Decisions for v1.2" in the v1.2 section and `docs/V1_2_PLAN.md` section 10

Decided: hosted Supabase in RyannPy's Org, region Singapore; no Docker; public GitHub repo; deployment after the app is complete; Lucide icons; own Tailwind components; public sign-up on; schema Ã‚Â§16 accepted.

---

## v1.3 (plan in `docs/V1_3_PLAN.md`)

### 1. Google sign-in (done; the live round trip is checked by the owner)
- [x] 1.1a Spike, step 1 (email account only): with confirmation off, a new password account gets `email_confirmed_at` set at once, but its email identity has `email_verified = false`. Step 2 (a real Google sign-in with the same email) needs the Google provider, so it waits for 1.2. See `V1_3_PLAN.md` section 2.3
- [x] 1.1b Spike, step 2 (owner, real Google accounts): the same email goes into the same account, a new email creates a new account. Option (b) chosen (plan section 8)
- [x] 1.2 Owner created the Google OAuth client and entered the client ID and secret in the Supabase dashboard (checked: the provider is on, the authorize address redirects to Google with the scopes `email profile`). `enable_manual_linking = true` pushed with `config push` (the diff showed only that one change). The Google block is deliberately not in `supabase/config.jsonc`: a declared block needs the secret in the file too, and a push with an empty secret could blank it
- [x] 1.3 "Continue with Google" on `/login` and `/signup` (`continueWithGoogle`, `src/lib/auth/google.ts`); `/auth/callback?flow=google` sends a new user to `/semesters/new`, an old user to the dashboard; the open-redirect guard moved to `src/lib/auth/redirect.ts` and also refuses `/\host`; the error page has a Google text (`?reason=google`)
- [x] 1.4 Option (b): `/auth/callback` undoes an automatic link to an unverified password account (`isRiskyAutoLink`, `unlinkIdentity`, sign-out, `/login?linkblocked=1`); "Connect Google" uses `flow=link` and is not blocked. 41 script checks. The real round trip must be checked by the owner (below)
- [x] 1.5 Settings "Sign-in methods" (state in words and icon) and "Connect Google" (`linkIdentity`; works once manual linking is on)
- [x] 1.6 Name from Google fills an empty profile once (only when the user has no profile row); the photo is not imported
- [x] 1.7 Delete and reset account for an account without a password: email typed, last sign-in at most 10 minutes old (read from Auth on the server, `getSignInInfo`), else "Sign in again with Google" (account chooser, returns to Settings)
- [x] 1.8 No migration needed
- [x] 1.9 Both languages; `scripts/tests/sign-in-methods.test.mts` (31 checks); `typecheck`, `lint`, `i18n:check` pass; browser run on temporary accounts (removed afterwards). Not yet possible: the real Google round trip, `build` (dev server was running)

### 2. PWA (done, tested on the owner's phone)
- [x] 2.1 `src/app/manifest.ts`: name, short name, `standalone`, `start_url` and scope `/`, colors from the light tokens, three icons
- [x] 2.2 Icons in `public/icons/` (192 and 512 `any`, 512 `maskable` inside the safe zone), made from `src/app/icon.svg` by `scripts/make-pwa-icons.mjs` (by hand, not in the build). No monochrome icon yet (only if the Android build asks for one)
- [x] 2.3 `public/sw.js` + `public/offline.html` (English and Indonesian, saved theme) + `ServiceWorkerRegister` (production only). The worker caches only the offline page and answers only failed page loads
- [x] 2.4 `src/proxy.ts` matcher leaves the manifest, `sw.js`, `offline.html`, and the icons public (signed out: all 200, no redirect to `/login`)
- [x] 2.5 `theme-color` for light and dark in the viewport metadata (follows the system theme, not the Settings choice)
- [x] 2.6 Owner installed the PWA on the Android phone and tested it: install works, every function works, no functional problem. Note from the owner: in some conditions the mobile layout still follows the browser mode (desktop site or normal mode), so the layout is not always consistent on the phone. Not fixed yet; to be looked at in a later step. The layouts switch by viewport width, so "Desktop site" in Chrome gives a desktop-width viewport. Lighthouse was not run by the agent
- [x] 2.7 `ARCHITECTURE.md` section 18 and `DESIGN.md` section 23. Checks on the production build (`next start`, port 3001, Edge): manifest and icons public, worker registered and controlling, the only cache holds `/offline.html`, Chrome reports no installability errors and no manifest errors, a page load with the server stopped shows the offline page in English, Indonesian, and dark (axe 0 violations), no workspace content offline. Live site checked after the push (all files 200, service worker active, no installability errors)

### 3. Android app, APK (prepared; the owner builds the APK with the keystore password)
- [x] 3.1 Tools installed on the owner's machine in `C:\Users\Asus\.bubblewrap` (not in the repository): JDK 17.0.21 (Microsoft OpenJDK), Android command-line tools 11076708, SDK platform 36, build-tools 36.1.0, platform-tools, Gradle 8.11.1 (in `~\.gradle`); Bubblewrap CLI through `npx` (no dependency added). Bubblewrap's own downloader stalled at 0 bytes, so JDK, SDK, and Gradle were downloaded by hand. The Android SDK licenses were accepted on the owner's go-ahead ("silahkan pasang")
- [x] 3.2 `twa/twa-manifest.json` (package id `app.vercel.your_deadlines.twa`, host `your-deadlines.vercel.app`, theme colors from the tokens, `minSdkVersion` 24, version 1.3.0 / code 1, no notifications), `twa/README.md` (setup, key, build, install), and `twa/build.ps1` (one script that sets up JDK and PATH, runs `update --skipVersionUpgrade` and `build`, then prints the signer's SHA-256 and the APK's SHA-256)
- [x] 3.3 Owner created the signing key (alias `your-deadlines`, RSA 2048, SHA256withRSA, valid 10000 days) at `D:\StorageUtama\Coding\assets\keys\your-deadlines.keystore`, outside the repository. An identical copy (same file hash) is still at `D:\StorageUtama\keys\`. `twa-manifest.json` points to the new location. The password stays with the owner and is never given to the agent. `.gitignore` also blocks `*.keystore`, `*.jks`, `*.p12`, `*.pfx`, and the generated Android project
- [x] 3.4 `public/.well-known/assetlinks.json` has the package id and the SHA-256 fingerprint given by the owner (`52:2C:4C:E1:...:ED:E7`). Public, 200, JSON, no redirect (`src/proxy.ts` leaves `/.well-known` out of the matcher)
- [x] 3.5 The owner ran `twa\build.ps1` (typed the passwords), installed the APK on a Samsung A15 5G, and checked it: everything works as expected (2026-12-22). The signer's SHA-256 matched `assetlinks.json`. The first build crashed on start: `enableSiteSettingsShortcut: false` left `ManageDataLauncherActivity` out of the Android manifest, but androidbrowserhelper 2.8.0 still enables it on launch ("Component class ... does not exist", found with `adb logcat -b crash` over wireless debugging). Fixed by keeping Bubblewrap's default `true`. Also `appVersion` (not `appVersionName`) is the field Bubblewrap reads, so the APK now says 1.3.0. The owner will report bugs as they come
- [x] 3.6 Update behavior written in `twa/README.md`: the app loads the live site; a new APK is only for icon, name, color, or package changes
- [x] 3.7 Release `v1.3.0` on GitHub (owner's go-ahead 2026-12-22) with `your-deadlines-1.3.0.apk` (the owner's build after the crash fix: versionName 1.3.0, code 1, signer SHA-256 `522c4ce1...36ede7` checked with `apksigner`) and its SHA-256 in the notes. README "Install on your phone" points to the latest release
- [x] 3.8 Rebuild steps documented. Check done with a throwaway key (deleted): `bubblewrap update --skipVersionUpgrade` and `build` on the real manifest make a signed APK (1.1 MB) that `apksigner` verifies (v2 and v3), package `app.vercel.your_deadlines.twa`, minSdk 24, targetSdk 36, label "Your Deadlines". Nothing secret is in the repository (`git grep` for passwords and keystore files: none)
- [x] 4.5 "What's new in v1.3" sent on 2026-12-22 with `npm run mail:send -- supabase/mail/v1.3.json` to the 2 existing users (English and Indonesian). Tag `v1.3.0` pushed and the GitHub Release published with `your-deadlines-1.3.0.apk` (re-downloaded: same SHA-256 as the owner's build). v1.3 is released


---

## v1.4 (plan in `docs/V1_4_PLAN.md`)

UI redesign only, following `docs/DESIGN_NEW.md` for the look. No change to features, data, or architecture. Work on the branch `redesign`, one task at a time with the owner's review.

### 0. Preparation and documents
- [x] 0.1 Audit of the `DESIGN_NEW.md` assumptions against the code; owner decided the differences (2026-12-23)
- [x] 0.2 `DESIGN_NEW.md` adjusted to the current architecture (header note, routes, limits, four-item bottom navigation, Nao card, presence links, deadline time, semester switcher, theme decision D-12, assumption table)
- [x] 0.3 `V1_4_PLAN.md` written; `TASK.md`, `FUTURE.md`, `AGENTS.md` updated
- [x] 0.4 Branch `redesign` created
- [x] 0.5 Changed texts approved (only "Sign up / Daftar" and "Sudah lewat / Akan datang"); assumptions A-08, A-10, A-13, A-14, A-17 checked

### 1 to 4
See `docs/V1_4_PLAN.md` section 4: foundation (tokens, type, logo, components), shell, ten page tasks, and the release (audit, docs, merge, APK, tag, mailbox message).

### 1. Foundation
- [x] 1.1 Color tokens for both themes (white light, near-black neutral dark, blue accent) in globals.css; contrast measured and written in DESIGN_NEW.md section 3.1; body background is now 32 px faint squares; viewport 	heme-color updated. 	ypecheck, lint, and uild pass
- [x] 1.2 Type scale, radius, shadows (pop and modal only), widths, control sizes, motion tokens, 14 px body text, skeleton 1.4 s, loader 1.6 s in globals.css; 	ypecheck and lint pass, dev server compiles
- [x] 1.4 Existing shared UI restyled (`button.ts` six variants with own disabled colors instead of opacity, `field`, `select` with an error icon, `dialog` 12 px radius with fade-in and `shadow-modal`, `confirm-dialog` first focus on Cancel, `empty-state` with optional icon, `skeleton`, `status-message`, `page-header`). Other primitives are added by the page task that first needs them
- [x] 1.3 New logo. The owner's logo-icon.svg held one 1254 px PNG (420 KB), so it was cropped to the mark, made square, and converted: master src/icons/logo-icon.svg (512 px WebP inside, 47 KB), component image src/components/brand/logo-mark.webp (128 px, 7 KB, \Logo\ uses \
ext/image\ unoptimized), \src/app/icon.png\, \pple-icon.png\, \avicon.ico\ (16/32/48). \scripts/make-pwa-icons.mjs\ now draws the new logo on a white tile; PWA icons and \	wa/store_icon.png\ regenerated; manifest colors white. Old \logo-icon-light/dark.svg\ and \src/app/icon.svg\ deleted. Still to do at 4.3: \	wa-manifest.json\ colors and the new APK

### 2. Shell
- [x] 2.1 Sidebar 248 px from 1200 px (new breakpoint desk), 64 px rail from 768 px with tooltips and an expand button that opens the full sidebar as an overlay (Escape, backdrop, or a link closes it), bottom navigation below 768 px with four items where More opens a sheet (dialog) with the other pages and Log out. The /more page is removed (the sheet replaces it). Sidebar order: Dashboard, Schedule, Deadlines, Files, Attendance, Courses, Statistics. Nav items stay 44 px high. Checked in the dark theme at 1400, 1000 (rail closed and open), and 390 px with a temporary test account
- [x] 2.2 New shared `Popover` (Escape and outside click close it and return focus, opens right of the rail). Semester switcher is a popover: active semester with course count and SKS, all semesters with a check, New semester, Manage semesters (`/semesters`); rail shows the number, phones show `Sem 1` / `Smt 1`; after a switch on a course or folder page the user goes to the parent list. Profile chip opens a menu (Profile, Settings, Log out); the Semesters link and the separate Log out button left the sidebar (Semesters stays in the switcher and the More sheet). Header bar of 52 px from 768 px with the clock and the mailbox; on phones the clock stays in the page header. Credit line under the chip in the full sidebar. `listSemesterSummaries` is now wrapped in `cache()`. Checked dark at 1400 px, light at 1000 px (rail) and 390 px

### 3. Pages
- [x] 3.1 Log in and sign up: logo and app name, display title, a one-line tagline (new key `auth.tagline`), notices in an info box with an icon, a 400 px card (no border on phones) with Google first, then the email form; errors in a danger box with an icon. Approved text change: `Sign up` / `Daftar` (button, title, and link). Auth error page with a warning icon in the same layout. New semester page: panels for the number and the courses, ghost `Add course`, mono semester number. Show password, a Try again button for Google, and field-level auth errors were left out (`FUTURE.md` section 11). Checked dark 1200 px and light 390 px
- [x] 3.2 Dashboard in the new order (today 8 + deadlines 4, course tiles, week 8 + note 4, quote, recent links 6 + 6, Pomodoro). Bordered panels with a title and a link on the right, empty states inside the panel with a soft button, the running class marked with a 2 px blue line and a "Now" badge, finished classes in muted text (no strike-through), the week as seven columns (dots on phones, "Today" in words), course tiles with mono code, two-line name, SKS and attendance, the open tile with a 2 px border, the quote without a frame. Recent links show the course name. Nao card: due soon (1 to 3 h) is warning-soft with a warning border, urgent or overdue is danger-solid with white text; it starts minimized below 768 px until the user opens it (`useLocalFlag` got a fallback). Two English headings changed to sentence case (`Today's schedule`, `Upcoming deadlines`). Left out: the deadline checkbox with Undo (`FUTURE.md`) and the mini meeting strip on tiles (comes with the meeting strip in task 3.4). Checked with the demo data on the test account, dark and light, 1400 and 390 px
- [x] 3.3 Courses and course detail. New shared parts: `Badge` (tone plus icon), `Segmented` (one choice in a row of 44 px buttons), `MeetingStripMini` (8 px box per meeting: green present, red with a line absent, dashed not recorded; decorative next to written numbers), `NextClass` / `useNextClass` (moved out of the quick panel). `CourseCard` got `strip` (attendance by meeting number). Course list: count and SKS left, icon-only view toggle and Add right, a table from 768 px (name, code, SKS, attendance with the strip, summaries, Edit and Delete) and two-line rows on phones, square cards with the strip. Quick panel: four rows in a bordered list, the strip, Delete as danger-outline. Detail page: breadcrumb `Courses / name` (phones: back link), four summary tiles (attendance %, summaries, next class, links), three shortcut buttons, a meetings table (number, date, attendance badge, an icon link per file in each category) and a list on phones. `PageHeader` got a `back` prop. Left out: Edit on the detail page and a side drawer (`FUTURE.md`). Checked dark and light at 1400 and 390 px
- [x] 3.4 Schedule and Attendance restyled in place (no logic change): Month/Week as `Segmented`, today in a blue circle, the selected day in `bg-selected`, calendar chips with a soft fill per category (class blue, study violet, other info) plus a dot, the Past/Upcoming tabs drawn like a segmented control, list rows 56 px, the check badge and the present/absent choices as soft success/danger with icons, popup titles at h2. Approved text change: Indonesian `Sudah lewat` / `Akan datang`. Attendance: the full meeting strip with 44 px boxes, two-digit mono numbers, soft success with a check for present, soft danger with a cross for absent, dashed outline for not recorded, a clock for upcoming; a course card reached by `#course-<id>` gets a blue border. `disabled:opacity` removed from the attendance choices and the deadline checkbox. Checked dark and light at 1400 and 390 px (calendar, week, list, detail and attendance popup, import dialog, attendance page)
- [x] 3.5 Deadlines: group titles at h3 with a count badge (Overdue in danger with an icon), empty groups hidden (four `dl.empty.*` keys removed), rows of 56 px with a 20 px checkbox (blue with a white check when done), a priority badge with a bar icon (high danger, medium warning, low neutral), an overdue date in danger with an icon, a notes icon with a label (new key `dl.hasNotes`). Suggestion panel: a numbered list of three (the first highlighted with its advice badge and notes), reasons without scores (`sg.then` removed). Form: label and error styles. Left out: collapsible groups, Undo toast, compact panel on phones, segmented priority (`FUTURE.md`). Checked dark and light at 1400 and 390 px
- [x] 3.6 File Manager: folder tiles (32 px blue folder icon, two-line name, mono code, "9 links" or "Empty" (new key `fl.folderEmpty`), whole tile is the link, 2 columns on phones, 1 below 360 px). Course folder: breadcrumb `File Manager / course` (`fl.allFolders` removed), pill tabs All, Material, Task, Summary with counts (scroll sideways on phones), a table from 768 px (title with domain, kind badge: material blue, summary violet, task info; meeting number in mono or a dash; added date from 1024 px; open, edit, delete always visible), two-line rows on phones, an "Add link" row under the table. New keys `fl.colTitle`, `fl.colMeeting`, `fl.colAdded`. Left out: Add link on the overview, segmented kind in the form (`FUTURE.md`). Checked dark and light at 1400 and 390 px
- [x] 3.7 Statistics restyled in place (same six sections and numbers): section titles at h2, tiles with a label and a mono stat number in a 2-column grid on phones, table headers on a muted row, bars in blue (task links violet), the meeting history as soft success with a check, soft danger with a cross, and a dashed box for not recorded, the activity grid in three blue steps (soft, half, full) with the count written in each cell. Checked dark at 1400 px and light at 390 px
- [x] 3.8 Profile, notes wall, Pomodoro restyled in place: 8 px panels, section titles at h3, label and helper text styles, errors in a danger box, the wall frame and its floating controls with `shadow-pop` and the new radii, the Pomodoro phase as a small square badge. The wall notes keep their paper colors and tape (the v1.1 paper look); DESIGN_NEW.md section 6.21 asks for plain surface cards, which is an open question for the owner. Checked dark at 1400 px (page and open wall) and light at 390 px
- [x] 3.9 Settings as a 720 px page of rows (pattern R2): Appearance (theme and language rows, label and help left, control right, under the text on phones), AI chat (explanation, list, switch now blue with a white knob), Account (signed-in email and Log out in a row), Sign-in methods, Danger zone (red border, Reset and Delete as danger-outline triggers, destructive confirm), credit. Theme and language choices drawn like a segmented control; `ThemeSelector` got `compact`. `/semesters` rows restyled (mono name at h3, Active badge). Owner decision 2026-12-25: the wall notes keep the paper look (D-15). Checked dark 1400 px, light 390 px and 1400 px
- [x] 3.10 Mailbox, AI chat, offline, 404, error: mailbox list and message with the new radii and text sizes, the selected message in `bg-selected`, the unread mark as a soft badge with a dot, the unread count in blue, Delete as danger-outline; chat bubbles in soft blue (you) and muted (Nao), errors in soft danger, the composer and opt-in panel restyled. New `src/app/(workspace)/not-found.tsx` inside the shell (icon, title, one sentence, Go to Dashboard; three new keys) instead of the bare default 404. Error page with a warning icon and a primary Try again. `public/offline.html` with the new colors and the new logo inline (WebP data URI), `CACHE_VERSION` raised to `offline-v2`. Checked dark and light; the test account has no mail, so the mailbox was seen empty

### 4. Finish and release
- [x] 4.1 Final audit. axe-core (WCAG 2.0/2.1/2.2 A and AA) on 11 pages, both themes, 1400 and 390 px: no color-contrast findings; two `label-content-name-mismatch` findings fixed (the semester switcher's name now starts with its visible text, "Semester 1, Choose semester"; the profile chip takes its name from its visible text plus a hidden ", Account"; attendance boxes say "Meeting 01" like the box). Re-run on the dev server and on a production build (`next start` on port 3100): no findings. Code sweep: no `opacity` used for a state, no old radius or text-size classes left except the Pomodoro clock (30 px inside the 150 px ring on purpose) and the large avatar letter; segmented, theme, and language choices and the breadcrumb link raised to 44 px; the event popup uses `shadow-modal` and the dialog fade; loader radius. Dev-log items: character images now `loading="eager"` (the LCP hints stopped); the `/settings` instant-navigation message did not appear in this session. A dev-only error `useT must be used inside LanguageProvider` showed a few times on the dev server when the check script left a slow page before it finished streaming; it did not appear on the production build and the pages rendered normally
- [x] 4.2 Documents: `docs/DESIGN.md` moved to `docs/archive/DESIGN_v1.md` (with an archive note) and `docs/DESIGN_NEW.md` became `docs/DESIGN.md` (with a status note); `AGENTS.md` table updated; `FEATURES.md` section 16 references point to the new sections and the archive; `ARCHITECTURE.md` got a "v1.4 interface" section and the logo path; code comments that named old design sections now name the new ones; README says v1.4 and describes the themes. New README screenshots (light 1440 x 900: dashboard, schedule with the attendance panel, statistics, the AI chat; dark 390 x 844: phone dashboard) from the test account with demo data and the name "Alya"; the AI chat was turned on for the test account and asked one question for the picture
- [x] 4.3 `redesign` merged into `main` (fast-forward, 22 commits) and pushed on 2026-12-25 with the owner's go-ahead; Vercel deployed it (checked: the live login page, `offline.html`, the manifest colors, and `assetlinks.json` answer with the new version). `twa/twa-manifest.json` has the v1.4 colors and version 1.4.0 (code 2). Waiting: the owner builds the APK (`twa/README.md`, Build) and checks it on the phone
  APK built by the owner on 2026-12-25: signer SHA-256 `522c4ce1...36ede7` (matches `assetlinks.json`), APK SHA-256 `57A86EC18B11E408A9375DD71037A88C13E1C4E541BB18B2B3A2648E9EBFD20D`, 1.69 MB, version 1.4.0 (code 2)
- [x] 4.4 Tag `v1.4.0` pushed, GitHub Release "Your Deadlines v1.4.0" published with `your-deadlines-1.4.0.apk` (re-downloaded: same SHA-256). "What's new in v1.4" sent with `npm run mail:send -- supabase/mail/v1.4.json` to the 3 existing users (English and Indonesian). v1.4 is released
- [ ] Next session (owner): bug reports and debugging of v1.4. Then remove the test account `agent-test-1798161482436@example.com` (demo data, AI chat turned on, one chat question used) with Delete account
