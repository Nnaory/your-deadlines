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
- [ ] Email + password sign up / login / logout with Supabase Auth
- [ ] Route protection: unauthenticated → login; authenticated without semester → create semester
- [ ] `[?]` Email confirmation on/off for v1 (personal use)
- [ ] `[?]` Allow public sign-up, or restrict to the owner only

### Task 4: Database foundation
Schema details are deferred in `docs/DATABASE.md` §14. Propose the schema and get owner approval before writing migrations.
- [ ] Draft schema proposal (tables, columns, keys, constraints) for owner review
- [ ] `[?]` Decide deferred items: recurrence representation, file metadata, meeting↔file link, meeting↔deadline link, priority levels, schedule categories
- [ ] Migration: `semesters`, `courses`, `meetings`, `attendance`, `schedules`, `deadlines`, `files`
- [ ] Enforce ownership chain user → semester → course → meeting; unique meeting number per course
- [ ] RLS policies on every table (including indirect ownership via semester/course)
- [ ] Persist active semester (e.g. user preference record or cookie) — `[?]` mechanism
- [ ] Generate TypeScript types from the schema
- [ ] Seed data for local development
- [ ] Verify RLS: user A cannot read or write user B's data

### Task 5: Application shell
- [ ] Design tokens in CSS (light + dark) from `docs/DESIGN.md` §14
- [ ] Fonts via `next/font/google`: Newsreader, DM Sans, IBM Plex Mono
- [ ] Theme selector (Light / Dark / System), no flash on first load
- [ ] Desktop shell: sidebar (Dashboard, Schedule, Deadlines, Courses, File Manager, Attendance; Settings at bottom)
- [ ] Mobile shell: top bar + bottom nav (Home, Schedule, Deadlines, More)
- [ ] Semester selector in the shell
- [ ] Empty/loading/error state patterns
- [ ] Placeholder routes for each section
- [ ] `[?]` Icon library (design recommends Lucide), form/validation library, UI primitives approach (see `docs/ARCHITECTURE.md` §13)

### Task 6: Validate foundation
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` pass
- [ ] App runs locally against the hosted Supabase project; a user can log in and read a protected route
- [ ] Owner review and checkpoint

---

## Phase 2 — MVP: Core Academic Management

### Semester
- [ ] Create semester (semester number + courses)
- [ ] List / manage semesters
- [ ] Switch active semester; restore last active on return
- [ ] Empty state: "Your academic year starts here."

### Courses
- [ ] Create / edit / delete / list (name, code, SKS only — no lecturer, section, or notes)
- [ ] Course detail: meetings, materials, progress

### Schedule
- [ ] Create / view / edit / delete events (name, date/day, start, end, location, category, repeater, notes)
- [ ] Recurring (weekly) events
- [ ] `[?]` View style: calendar, weekly timeline, or list + calendar; calendar/date-picker library
- [ ] Mobile list alternative

### Deadlines
- [ ] Create / view / edit / delete (name, date, time, priority, status, notes)
- [ ] Mark done / not done
- [ ] Grouped view: Overdue, Today, Upcoming, Completed
- [ ] Independent from files and schedule (no automatic links)

### File Manager
- [ ] Add / edit / delete external URL (Google Drive)
- [ ] Organize by course and category (Material, Task, Summary)
- [ ] Filter by course and category; open external link; show domain
- [ ] URL validation at the input boundary

### Attendance & Meetings
- [ ] Create / manage numbered meetings per course
- [ ] Record / change attendance (Present / Absent only)
- [ ] Contribution-grid view, legend, per-course summary
- [ ] Meeting detail: number, date, attendance, material, summary status

### Dashboard
- [ ] Today's Schedule
- [ ] Upcoming Deadlines
- [ ] Empty states

### Cross-cutting
- [ ] Data access layer separated from UI (`docs/ARCHITECTURE.md` §4)
- [ ] Input validation on every form
- [ ] Delete confirmations, save feedback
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

1. Email confirmation and sign-up policy
2. Recurrence representation for schedule
3. Priority levels and schedule categories
4. File metadata fields; meeting↔file and meeting↔deadline relationships
5. Active semester persistence mechanism
6. Schedule view and calendar/date-picker library
7. Form/validation library, icon library, UI primitives
8. Testing strategy

Decided: hosted Supabase in RyannPy's Org, region Singapore; no Docker; public GitHub repo; deployment after the app is complete.
