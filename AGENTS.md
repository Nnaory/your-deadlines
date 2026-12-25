# AGENTS.md

Rules for AI coding agents working on **Your Deadlines**, a personal student workspace (semesters, courses, schedule, deadlines, external file links, attendance).

## Read first

Specs live in `docs/`. Read the ones that apply before changing code:

| File | Use it for |
|---|---|
| `docs/PRODUCT.md` | What the product is and is not |
| `docs/FEATURES.md` | Behavior of each feature, feature boundaries, planned refinements (section 16) |
| `docs/ARCHITECTURE.md` | Stack, layers, conventions (sections 15 and 16) |
| `docs/DATABASE.md` | Schema, RLS, decisions (section 16), planned data (section 17) |
| `docs/DESIGN.md` | Visual and interaction rules since v1.4 ("Buku semester": neutral light and dark themes with a blue accent, sidebar, rail, and bottom navigation, page by page). It is design only: routes, limits, data, and logic follow the code and `ARCHITECTURE.md` (its header note and decisions D-12 to D-15). Written in Indonesian by the owner |
| `docs/archive/DESIGN_v1.md` | The design rules of v1.0 to v1.3 (the warm look), kept as a record. Its "as built" notes and section 19 (page refinements) explain why pages work the way they do |
| `docs/ROADMAP.md` | Phases and the agent execution rules (section 13) |
| `docs/V1_PLAN.md` | The plan for everything between Phase 2.5 and the v1.0 release (polish, language, calendar import, expression card) |
| `docs/V1_1_PLAN.md` | The plan for v1.1 (Pomodoro, delete account, greeting footer card with character, notes wall) and its task order |
| `docs/V1_2_PLAN.md` | The plan for v1.2 (character update, reset account, schedule-attendance-files, statistics, mailbox, AI chat with Gemini, README) and its task order |
| `docs/V1_3_PLAN.md` | The plan for v1.3 (sign-in with Google, PWA, Android APK) and its task order |
| `docs/V1_4_PLAN.md` | The plan for v1.4 (the UI redesign only) and its task order. Built on the branch `redesign`; `DESIGN.md` (then `DESIGN_NEW.md`) is design only, technical content follows the code |
| `docs/CHARACTER_ASSETS.md` | File names and image rules for the anime character (the owner draws the images) |
| `docs/FUTURE.md` | Ideas for v1.3 and later (landing page, Android app, Google sign-in, Drive API, own confirmation email, admin dashboard). Do not build them without the owner's go-ahead |
| `docs/TASK.md` | Current task list and open decisions. Update it as you finish work |

If documents conflict, the order is: the owner's latest instruction, then `FEATURES.md` and `DATABASE.md`, then `ARCHITECTURE.md`, then `DESIGN.md`.

## How to work

- One meaningful task at a time. Validate it, show the result, wait for the owner's review.
- Read the code you are about to change. Follow the patterns already used (for example `src/app/(workspace)/courses/` for a list with dialogs).
- Keep changes focused. Do not add features, abstractions, or dependencies the task does not need.
- Anything marked `[?]` in `TASK.md`, or listed as a deferred decision in the docs, needs the owner's decision first. Ask, do not choose.
- Do not create automatic links between Schedule, Deadlines, and Files (`FEATURES.md` section 12).
- Update `docs/` when a decision changes. Keep what the owner wrote; add, do not rewrite.

## Commands

```bash
npm run dev         # http://localhost:3000, against the hosted Supabase project
npm run typecheck
npm run lint
npm run build
npm run db:check    # RLS and constraint checks (rolls back, prints RLS_CHECK_PASSED)
npm run db:push     # apply pending migrations to the hosted database
npm run db:types    # regenerate src/lib/supabase/database.types.ts
npm run db:demo     # fill the oldest user's Semester 1 with demo data (replaces data)
```

Run `typecheck` and `lint` after every change. Run `db:check` after any schema or policy change.

## Conventions

- Next.js 16 with Cache Components. Each workspace page wraps its data reading in its own `<Suspense>`. Components using `usePathname()` sit inside `<Suspense>`. The server never reads the clock; use `src/lib/schedule/local.ts` on the client.
- Data access only in `src/lib/data/` (server only). Validation in `src/lib/validation/`, mirroring the database CHECK limits. Server actions validate again and return field errors.
- The database is the final guard: RLS on every table, versioned migrations only. Never edit an applied migration.
- Own Tailwind components with semantic tokens (`bg-surface`, `text-ink`, ...). Lucide icons. No UI or form library.
- Languages: English (default) and Indonesian. Never write user-visible text directly in a component or a server action. Add a key to `src/lib/i18n/messages/en.ts` and `id.ts`, use `t()` / `getT()`, and send `msg("key")` from server code. Dates come from `fmt`. Run `npm run i18n:check`.
- Accessibility is part of done: keyboard use, visible focus, AA contrast, touch targets of at least 44 px, status never shown by color alone. Do not use `opacity` to mark a state.
- External links are stored as URLs only (http/https). Never store file contents. The only exception is the profile photo, which the user uploads to the private `avatars` bucket in Supabase Storage (300 KB limit; the old object must be deleted on replace or remove). A future "delete account" feature must delete the photo first.

## Safety

- The app runs against the hosted Supabase project. Never put secrets in code or logs. `.env.local` and `.backup/` are git-ignored.
- Ask before destructive database actions. Back up first (the `.backup/` folder).
- Demo and test accounts must be removed when the check is finished.
- Deployment is deferred by the owner until the app is complete.
