# TASK.md

Task tracker for **Your Deadlines**. Derived from `docs/` (product, architecture, database, features, design, roadmap).

- Status: `[ ]` todo · `[~]` in progress · `[x]` done · `[?]` needs owner decision
- Current version: **v1 (MVP)**. Items under "Backlog / v2+" are intentionally out of scope for v1.
- Rule from `docs/ROADMAP.md`: one small task at a time, validate, human review, then checkpoint.
- Rule from `docs/ARCHITECTURE.md` §13: do not choose deferred technologies without the owner. Anything marked `[?]` must be decided first.

---

## Phase 0 / 0.5 — Planning & Specification

- [x] Product, architecture, database, features, design, roadmap docs written (`docs/`)
- [ ] Create `AGENTS.md` (referenced in `docs/ROADMAP.md` §5 but missing from the repo)
- [ ] Align doc file names: docs reference lowercase (`database.md`, `design.md`) but files are uppercase (`DATABASE.md`, `DESIGN.md`). Matters on case-sensitive systems.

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
- Decision (reversible): email confirmation stays **on** (hosted default). Public sign-up stays **on**; RLS isolates users.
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
- [ ] Accessibility pass (keyboard, focus, contrast, not color-only status)
- [ ] Responsive pass (mobile ≥ 44px touch targets)
- [ ] Update `docs/` for any decision made during implementation

---

## Backlog / v2+ (not in v1)

Keep v1 decisions upgrade-friendly: no speculative tables or abstractions, but avoid choices that block these.

- Phase 3: course progress (material/summary counts), attendance overview, richer meeting management
- Phase 4: reminders and notifications, Google Calendar, Google Drive API, cross-feature convenience (must keep feature boundaries)
- Phase 5: AI-assisted organization, summaries, prioritization
- Phase 6: testing architecture, CI/CD, monitoring, performance, security review
- Phase 7: multi-user/collaboration, analytics, native mobile
- Import/export, bulk operations, advanced search/filter
- Deployment (Vercel): deferred by owner until the app is complete. Then: create Vercel project, set env vars, first deploy, add Vercel URL to Supabase Auth redirect URLs.

### Upgrade-readiness notes
- Use versioned SQL migrations only; never edit applied migrations.
- Every table keeps a user-ownership path so RLS holds when more users are added.
- Keep the data access layer thin and centralized so a future backend or API can replace it.
- Keep design tokens semantic so themes can evolve.

---

## Open Decisions (summary)

1. Form validation library: none yet; revisit if Phase 2 forms grow
2. Testing strategy (browser checks are run ad hoc; no committed test suite yet)

Decided: hosted Supabase in RyannPy's Org, region Singapore; no Docker; public GitHub repo; deployment after the app is complete; Lucide icons; own Tailwind components; public sign-up on; schema §16 accepted.
