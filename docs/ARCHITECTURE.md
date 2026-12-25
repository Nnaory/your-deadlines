# Architecture Specification

## 1. Architecture Overview

The application is a web-based student workspace built around a semester-based academic context.

The initial architecture intentionally uses a small number of technologies:

```text
User
  ↓
Next.js Application
  ├── UI
  ├── Application Logic
  └── Data Access
          ↓
      Supabase
      ├── Authentication
      └── PostgreSQL Database

External File Storage
      ↓
Google Drive
      ↑
Application stores URLs only on database.

Deployment
      ↓
Vercel
```

The architecture should remain simple during the MVP.

A separate backend service is not required unless a future requirement makes it necessary.

---

## 2. Technology Stack

### Frontend / Application

**Next.js**

Next.js is responsible for:

- Web application rendering
- Application routing
- UI
- Application logic
- Communication with Supabase

The application should use the standard capabilities of Next.js before introducing additional frameworks or infrastructure.

---

### Backend Services

The application does not use a separate custom backend in the MVP.

Supabase provides the backend infrastructure required by the initial product.

---

### Authentication

**Supabase Auth**

Authentication uses:

- Email
- Password

Authentication identifies the user and provides the user context required by the application.

---

### Database

**Supabase PostgreSQL**

The database stores application-owned data such as:

- Users / authentication references
- Semesters
- Courses
- Schedule data
- Deadlines
- File Manager data
- Course meetings
- Attendance

The detailed database schema is defined separately in `DATABASE.md`.

---

### Deployment

**Vercel**

The Next.js application is deployed through Vercel.

---

### External File Storage

**Google Drive**

Google Drive remains the external storage location for academic files.

The MVP does not upload files to application-owned storage.

The application stores the relevant Google Drive URL and organizes it within the academic context.

---

## 3. System Architecture

The application can be viewed as four major layers:

```text
┌──────────────────────────────┐
│            UI                │
│  Dashboard / Pages / Forms   │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│      Application Logic       │
│ Context / Validation / Rules │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│        Data Access           │
│       Supabase Client        │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│           Supabase           │
│      Auth + PostgreSQL       │
└──────────────────────────────┘
```

The exact implementation of these layers may evolve during development, but responsibilities should remain clear.

---

## 4. Application Layers

### 4.1 UI Layer

The UI layer is responsible for:

- Displaying information
- User interaction
- Forms
- Navigation
- Visualizations
- Responsive layouts

The UI should not contain unnecessary business rules when those rules can be handled by the application logic layer.

---

### 4.2 Application Logic Layer

The application logic layer handles product behavior such as:

- Semester context
- Validation
- Feature-specific rules
- Data transformations
- User actions

Business rules should be kept explicit and understandable.

---

### 4.3 Data Access Layer

The data access layer handles communication with Supabase.

Its responsibility is to:

- Read data
- Create data
- Update data
- Delete data
- Apply appropriate filters
- Respect the current user and semester context

Database-specific details should not unnecessarily spread throughout unrelated UI components.

---

### 4.4 Supabase Layer

Supabase provides:

- Authentication
- PostgreSQL database
- Database security mechanisms

The application should use Supabase capabilities directly where appropriate rather than introducing another backend abstraction without a clear reason.

---

## 5. Authentication & User Context

Authentication is based on Supabase Auth using email and password.

The authenticated user is the root context for application-owned academic data.

Conceptually:

```text
Authenticated User
       ↓
     Semesters
       ↓
     Courses
       ↓
Academic Information
```

Application data must be associated with the correct authenticated user.

Users must not be able to access another user's academic data.

Database-level security should be used where appropriate to enforce user data isolation.

---

## 6. Semester Context

Semester is a central architectural concept.

A user may have multiple semesters.

The active semester determines the academic context shown throughout the application.

Conceptually:

```text
User
 ├── Semester 1
 │    ├── Courses
 │    ├── Schedule
 │    ├── Deadlines
 │    ├── Files
 │    └── Attendance
 │
 ├── Semester 2
 │    ├── Courses
 │    ├── Schedule
 │    ├── Deadlines
 │    ├── Files
 │    └── Attendance
 │
 └── ...
```

When the active semester changes, the relevant academic data must also change.

The application should preserve the user's active semester when possible so that returning users can continue from their previous academic context.

The exact persistence mechanism is an implementation decision and should be determined during development.

---

## 7. Feature Boundaries

The main features are separate systems within the same application.

```text
Semester
 ├── Schedule
 ├── Deadlines
 ├── File Manager
 └── Attendance
```

### Schedule

Responsible for time-based events and recurring activities.

### Deadlines

Responsible for tasks and obligations that need to be completed by a specific date/time.

### File Manager

Responsible for organizing external file URLs.

### Attendance

Responsible for attendance associated with course meetings.

These features may interact through user workflows, but they should not be merged into one generic data model without an explicit architectural reason.

---

## 8. Course Meeting Context

Course meetings provide the academic context for attendance and meeting-level progress.

Conceptually:

```text
Course
  ↓
Meetings
  ├── Attendance
  ├── Material information
  └── Task information
```

A meeting may result in a task that the user manages through the Deadline system.

A meeting may also have academic materials stored through the File Manager.

These relationships should be modeled explicitly rather than creating unnecessary coupling between feature systems.

---

## 9. Data Flow

A typical authenticated workflow is:

```text
User Action
    ↓
Next.js UI
    ↓
Application Logic
    ↓
Data Access
    ↓
Supabase
    ↓
Database
    ↓
Response
    ↓
UI Update
```

For example, creating a deadline:

```text
User submits deadline form
        ↓
Validate input
        ↓
Identify authenticated user
        ↓
Identify active semester
        ↓
Create deadline
        ↓
Supabase PostgreSQL
        ↓
Return result
        ↓
Update UI
```

The exact implementation may vary depending on the Next.js and Supabase patterns used during Phase 1.

---

## 10. External Services

The MVP intentionally minimizes external dependencies.

### Supabase

Used for:

- Authentication
- Database

### Vercel

Used for:

- Application deployment

### Google Drive

Used for:

- External academic file storage

The application stores Google Drive URLs rather than managing the files themselves.

### Future Integrations

Potential integrations such as Google Drive API or Google Calendar API are not part of the initial architecture.

They should only be introduced when an explicit product requirement exists.

---

## 11. Scalability & Extensibility

The initial architecture is optimized for personal use and simplicity.

However, the system should avoid decisions that make future expansion unnecessarily difficult.

Potential future directions include:

- More users
- Additional academic tools
- External integrations
- Automation
- AI-assisted features
- More advanced analytics

These possibilities should not drive unnecessary complexity into the MVP.

The architecture should be extended when an actual requirement appears.

---

## 12. Architecture Principles

### Principle 1 — Keep the stack small

Prefer the existing stack before adding another technology.

Current core stack:

- Next.js
- Supabase
- Vercel

---

### Principle 2 — Separate responsibilities

UI, application logic, data access, and database responsibilities should remain understandable and appropriately separated.

---

### Principle 3 — Preserve feature boundaries

Schedule, Deadlines, File Manager, and Attendance are related features but are not automatically one system.

---

### Principle 4 — Semester is an important context boundary

Academic data must belong to the correct semester.

Changing semesters must change the academic context consistently.

---

### Principle 5 — Avoid unnecessary abstraction

Do not create abstractions merely because they might be useful later.

Prefer simple solutions that clearly satisfy current requirements.

---

### Principle 6 — Protect user data

Authenticated users must only be able to access their own academic data.

Database security must support this requirement.

---

### Principle 7 — Architecture follows requirements

Do not introduce architectural complexity without a product or technical requirement.

If a new requirement conflicts with the current architecture, document the conflict before making a major architectural change.

---

## 13. Deferred Decisions

The following decisions are intentionally not finalized during Phase 0:

- Exact Next.js project/folder structure
- Server Component vs Client Component boundaries
- Exact Supabase client architecture
- Data fetching patterns
- Server Actions vs API routes
- State management approach
- Form/validation library
- UI/component library
- Exact database schema
- Database indexes
- Detailed authorization policies
- Caching strategy
- Testing architecture
- CI/CD configuration

These decisions should be made during the relevant implementation phase rather than being guessed during Phase 0.

The AI agent must not introduce these technologies or patterns simply because they are familiar or convenient.

---

## 14. Architecture Decision Rule

When implementing a new feature:

1. Check the product requirements.
2. Check the current architecture.
3. Check the database and feature documentation when relevant.
4. Reuse existing architectural patterns.
5. Prefer the smallest solution that satisfies the requirement.
6. Avoid introducing new infrastructure without justification.
7. If a major architectural decision is required but has not been defined, stop and request clarification.

The architecture should evolve deliberately rather than through uncontrolled agent-generated decisions.

---

## 15. Implementation Conventions (v1)

Decided during Phase 1 and the start of Phase 2. These resolve part of §13.

### 15.1 Structure

| Concern | Location |
|---|---|
| Routes and pages | `src/app/`. Workspace pages live in the `(workspace)` route group, which provides the shell. |
| Server actions | Next to the route that uses them (`actions.ts`). |
| Data access | `src/lib/data/`. The only place that queries Supabase. |
| Validation | `src/lib/validation/`. Shared by server actions and client forms. |
| Supabase clients | `src/lib/supabase/`. |
| Shared UI | `src/components/ui/`, `src/components/shell/`. |

### 15.2 Data flow

- Reads: Server Components call `src/lib/data` functions. RLS scopes every query to the signed-in user.
- Writes: Server Actions (no API routes). Each action calls `requireUser()`, validates input, calls the data layer, and returns a `FormResult`. Known constraint violations become field errors; anything else throws to the error boundary.
- Atomic multi-row writes use a Postgres function with `SECURITY INVOKER`, so RLS still applies (`create_semester`).
- After a write, actions call `revalidatePath("/", "layout")`. Client lists use `useServerUpdate` to keep a dialog pending until the updated server data has rendered.

### 15.3 Rules learned from Next.js 16 (Cache Components)

- Anything that reads the session must sit inside `<Suspense>`. The server Supabase client calls `await connection()` first.
- Do not call `redirect()` from a component inside a streamed `<Suspense>` boundary. Next.js keeps visited routes alive and replays that redirect when the route is shown again. Decide redirects in the proxy, a server action, or a route handler, or render an empty state instead.
- Do not call `redirect()` in a server action that the client awaits inside `try/catch`; the redirect is caught as an error. Return `{ ok: true }` and navigate on the client.
- Pages render in parallel with their layout. A layout check (such as the semester gate) does not stop the page from running, so pages must handle missing data themselves.
- Functions (such as icon components) cannot be passed from Server to Client Components. Pass a key and resolve it on the client.
- **AI chat (v1.2).** `src/app/api/chat/route.ts` (GET status, POST answer as a text stream). Pure code in `src/lib/ai/` (limits, request checks, snapshot, prompt, stream reader), server-only `config.ts` (default model `gemini-3.5-flash-lite`, fallback `gemini-3.6-flash`) and `provider.ts` (the single call to the Gemini Interactions API; `AI_FAKE=1` gives a fake answer outside production for checks). The snapshot is built from the user's own data through their session, so row-level security applies; the AI has no tools. `GEMINI_API_KEY` is server-only. The proxy lets `/api` through without a session so the route can answer 401 itself.
- **Automatic sign-out of old sessions (v1.2).** Supabase keeps a session alive as long as the user returns, and its own session timeout is a Pro plan feature. So the proxy (`src/lib/supabase/proxy.ts`) keeps the cookie `yd_last_seen` (httpOnly, lax, secure in production; only a time) and decides with the pure function `checkSessionActivity` in `src/lib/auth/session-activity.ts`: away longer than 7 days signs out this browser only (`signOut({ scope: "local" })`, other devices keep theirs) and redirects to `/login?expired=1`; a missing, corrupt, or future value starts over instead of signing out; the cookie is rewritten at most every 10 minutes; any request without a session deletes the cookie, so an old time never carries over to the next sign-in. The proxy is the only place that reads the clock for this. Closing the browser does not end a session (owner
## 16. Implementation Notes After Phase 2

Conventions learned while building the MVP. They add to section 15.

- **Suspense per page.** With Cache Components, each workspace page is a small sync component that renders `<Suspense fallback={<PageSkeleton />}>` around an async content component. The page reads data (`getActiveSemester()` and so on) inside that content component. Reading data directly in the page triggers the development warning "uncached data outside Suspense". Client components that call `usePathname()` (sidebar, mobile title, bottom nav) are wrapped in `<Suspense>` in the workspace layout, because dynamic routes such as `/courses/[id]` have no static pathname.
- **Time on the client.** The server never reads the clock. Today's date and time come from `src/lib/schedule/local.ts` through `useSyncExternalStore` with a `null` server snapshot, so there is no hydration mismatch and no prerender error.
- **Calendar math.** Dates are plain `YYYY-MM-DD` strings handled in UTC (`src/lib/schedule/dates.ts`), weeks start on Monday, and weekly events expand in `src/lib/schedule/occurrences.ts`. No date library.
- **Feature logic in `src/lib/`**: `schedule/`, `deadlines/` (grouping), `courses/` (progress), `validation/`. Pure functions, easy to test with a script.
- **Demo data** lives in `supabase/demo/demo_data.sql` (`npm run db:demo`). It is not a migration and is never pushed. It writes to the hosted project, so it is for the owner's own account only.
- **Checks.** Accessibility and responsive checks run ad hoc: headless Edge with `puppeteer-core` and `axe-core` from a temporary folder, using a temporary test user that is deleted afterwards. No test dependency is added to the project.

### Deferred decisions for the planned features (owner approval needed)

- **Quotes API** (dashboard): decided. DummyJSON `quotes/random` (free, no key, returns text and author), called on the server with a short timeout, inside its own `<Suspense>` so it never blocks the page. A built-in list is the fallback.
- **Recently opened files:** decided. Opens are recorded in `files.last_opened_at` (`DATABASE.md` section 17).
- **Profile photo:** built. Private bucket with per-user folder policies, a 300 KB limit enforced by the bucket and by the server action, the file type read from the first bytes (not from the browser), and deletion of the old object whenever the photo is replaced or removed. The page uses a plain `<img>` with a signed address, because the address changes on every load and the Next.js image optimizer would only copy it.

### Routes and modules added in Phase 2.5

- `/files` shows folders; `/files/[courseId]` shows one course folder (404 for a course of another semester).
- `/schedule?course=<id>` opens the schedule filtered by course (unknown ids are ignored). `/attendance#course-<id>` scrolls to a course.
- `src/lib/quotes.ts` (server only): DummyJSON call with a 2.5 s timeout, up to 3 tries, a suitability filter, and a fallback list. `src/app/(workspace)/quote-card.tsx` renders it inside its own `<Suspense>`, passed to the client dashboard as a prop.
- `src/lib/deadlines/suggestions.ts`: work suggestion scoring (pure function).
- `src/lib/courses/cards.ts` and `src/components/course/course-quick-panel.tsx`: course numbers and the shared info panel.
- Opening a link calls `markFileOpenedAction` (no revalidation, fire and forget). Migration history: `supabase/migrations/` has three files; `npm run db:push --yes` is needed outside a terminal.

### Profile, photo, and notes modules

- `src/lib/data/profile.ts`: `getProfile()` (with the signed photo address), `saveProfile`, `replaceAvatar` (upload, save path, delete old, undo on failure), `removeAvatar`.
- `src/lib/validation/profile.ts`: limits, `detectImageType()`, profile validation. `src/lib/validation/notes.ts` and `src/lib/data/notes.ts` for notes.
- `src/app/(workspace)/profile/`: page, `avatar-editor.tsx` (scales the picture in the browser), `profile-form.tsx`, `notes-list.tsx`, and the server actions.
- `src/components/shell/profile-chip.tsx` and `src/components/profile/avatar.tsx`: sidebar chip and round photo with a letter fallback.
- Server actions receive the photo as `FormData`. The default body limit (1 MB) is enough because the browser sends at most 300 KB.

## 17. Architecture for v1.0 Final (built) and Later (not built)

Details in `V1_PLAN.md`. The language layer, calendar import, expression card, loader, and background are built as described below. The AI item is still a plan.

- **Language layer (F2).** Proposal: typed dictionaries `src/lib/i18n/en.ts` and `id.ts`, `t()` for server code, a provider and `useT()` for client components, language stored in `user_settings.language` with a cookie copy `yd-lang`. The `<html lang>` attribute follows the setting, applied on the client the way the theme is (the root layout must not read cookies outside `<Suspense>`). Validation functions return message keys, and the screen translates them. A script checks key parity and finds hard-coded text. Alternative: `next-intl`.
- **Calendar import (F1).** Proposal: a pure parser in `src/lib/schedule/ics.ts` for the supported subset, a preview in the browser, one server action that validates every field again and saves all events in a single insert. No file content or address inside the file is ever fetched. Alternative: an iCalendar library.
- **Expression card (F3).** Pure function for the urgent state in `src/lib/deadlines/`, a client component for the face loop (pauses when the tab is hidden, stops with reduced motion), the greeting and first face chosen on the server per request like the quote.
- **Loader (P4) and background (P3).** CSS only, theme tokens, no library.
- **AI question and answer (future).** Server-side only API key, function calling over the signed-in user's own database access (row-level security stays in force), read only, per-user limits, opt-in. See `FUTURE.md` section 3.

### Architecture for v1.1 (planned, not built)

Details in `V1_1_PLAN.md`.

- **Pomodoro.** Pure logic in `src/lib/pomodoro/` (end timestamp, not a counter). One client component and a `localStorage` hook (with the `storage` event) shared by the dashboard card and the profile section. No database, no server clock.
- **Delete account.** A server action: verify the password, remove the user's objects in the `avatars` bucket with the user's own session, then call `delete_my_account()` (`security definer`, fixed `search_path`, no arguments, `authenticated` only), then sign out. The service-role key is **not** used, so no new secret exists. If Supabase refuses the delete from a function, the fallback is the Auth Admin API, which needs the owner's approval for a server-only key.
- **Greeting footer card and character.** A client component mounted once in the workspace layout (inside `<Suspense>`), fixed position, above page content and below dialogs. The greeting sentence and urgent state come from the server per request (`pickGreeting`, `findUrgent`); the emotion engine is a pure function (script-checked) driven by one timer on the client. Images are stacked and preloaded, motion and effects are CSS only. No animation library. Card state (minimized) in `localStorage`. The chat field is a disabled placeholder with no network call (v1.2: it is a button that opens the chat popup).
- **Notes wall.** Board and note components are client components. Drag uses pointer events and writes `transform` through a ref during the drag, so React state does not change while moving. One server action saves the position on drop. Only the board-visible fields (id, date, first lines, position) are sent for the board. Pure helpers (clamp, free spot, renumber) live in `src/lib/notes/` with script checks.
- **v1.2 (built; the notes below were the plan, the state as built is in the "as built" items above and in `TASK.md`).** Details in `V1_2_PLAN.md`:
  - **AI chat.** A route handler `POST /api/chat`, server only. The API key (`GEMINI_API_KEY`) is read in one server-only module and never sent to the browser. The server builds a compact snapshot of the signed-in user's data through the user's own session (row-level security stays in force), sends it with the question to Gemini, and streams the answer. Read only, no tools, a daily limit through a database function, opt-in in Settings. The question, the answer, and the snapshot are never logged. This replaces the function-calling proposal in the AI item above for the first version.
  - **Statistics.** Pure functions in `src/lib/statistics/` over the active semester's rows; values that need "today" are finished on the client; own charts, no chart library.
  - **Class attendance.** One database function saves attendance, the check, and the optional file links in one transaction; the UI is a detail popup with two panels.
  - **Mailbox and reset account.** Plain tables and functions with row-level security; messages are sent by a developer script, with no service-role key in the app.
  - **Drive API** is not in v1.2 (`FUTURE.md` section 5).

### Language layer as built

- Root layout wraps the app in `<Suspense>` and `LanguageRoot`, which reads the language once per request (signed in: `user_settings.language`; otherwise the `yd-lang` cookie; default English) and gives it to client components through `LanguageProvider`. Server components call `getT()`.
- `useT()` returns `t`, `tp` (counts: `key_one` and `key_other`), `tm` (a message that came from the server), and `fmt` (dates in the right language). Outside the provider (the first loading screen) `useOptionalT()` answers in English.
- Server actions and validators return `Msg` objects (`{ key, values }`). `FormResult` carries `Msg`, never sentences.
- Language is changed with `setLanguageAction` (database and cookie). Sign-in copies the saved language into the cookie.
- Rule for new work: every user-visible text is a key in both language files. `npm run i18n:check` and `npm run typecheck` enforce it.
- `<html lang>` is set on the client by the provider, like the theme.

### Other additions

- **Calendar import:** pure parser, runs in the browser for the preview. The server action validates each row again with `validateSchedule` and saves all rows in one insert.
- **Expression card:** the greeting sentence and first face are chosen on the server (`pickGreeting`) so the browser agrees. The urgent rule is `findUrgent`.
- **Client components that use hooks need `"use client"`.** A component without it fails only when a server page renders it (found with the Settings credit line).

## 18. v1.3 additions (Google sign-in and PWA)

### Sign in with Google
- Provider: Supabase Auth, set up in the Supabase dashboard (client ID and secret live there, not in the repository and not in `supabase/config.jsonc`: a declared block needs the secret too, and a `config push` with an empty secret could blank it). Scopes: `openid email profile` only. `enable_manual_linking = true` is in the config for "Connect Google".
- Flow (PKCE): `continueWithGoogle` / `startGoogleFlow` (`src/lib/auth/google.ts`) builds the authorize address and redirects. Supabase returns to `/auth/callback?flow=google&next=...`. The callback exchanges the code, then (only for `flow=google`) fills an empty profile name once, applies the saved language, and sends a new user (no semester, `next` is `/`) to `/semesters/new`. A failure goes to `/auth/error?reason=google`. `next` goes through `safeNextPath` (`src/lib/auth/redirect.ts`).
- Rules without a clock or a server call are in `src/lib/auth/sign-in-methods.ts` (has a password, recent sign-in, name from metadata) and have script checks in `scripts/tests/sign-in-methods.test.mts`.
- Delete and reset account: an account with an `email` identity keeps the email and password check. A Google-only account confirms with the email and a sign-in at most 10 minutes old, read from Auth on the server (`getSignInInfo`).

### PWA
- `src/app/manifest.ts` (name, `standalone`, colors from the light tokens, three icons). Icons are PNG files in `public/icons/`, made from the logo `src/icons/logo-icon.svg` by `scripts/make-pwa-icons.mjs` (not part of the build; needs Edge or Chrome).
- `public/sw.js` is the service worker. **Rule: it never caches academic data, API responses, or pages of the signed-in workspace.** It stores only `/offline.html` and answers only a failed page load (navigation) with it. Raise `CACHE_VERSION` when the offline page changes.
- `public/offline.html` is static and self-contained. It cannot use `src/lib/i18n`, so its English and Indonesian text is written in the file; it reads the `yd-lang` cookie and the saved theme.
- `ServiceWorkerRegister` (`src/components/pwa/`) registers the worker in production only.
- `src/proxy.ts` leaves `manifest.webmanifest`, `sw.js`, `offline.html`, and the icons out of the matcher, so they are public. `next.config.ts` sends `no-cache` headers for `sw.js` and `offline.html`.
- The viewport metadata sets `theme-color` for light and dark (it follows the system theme, not the choice in Settings).

## v1.4 interface (2026-12-25)

- Design rules: `docs/DESIGN.md` (the old rules are in `docs/archive/DESIGN_v1.md`). The redesign changed the look only: no route, data, or logic changed.
- Tokens: `src/app/globals.css` holds both themes (white light, near-black neutral dark, one blue accent). `--accent` is the blue for text, icons, and links; `--primary` fills buttons. The type scale (`text-h1`, `text-body`, `text-stat`, ...), the radii (`rounded-xs` to `rounded-lg`), two shadows (`shadow-pop`, `shadow-modal`), and the breakpoint `desk` (1200 px) are Tailwind theme values there.
- Shell: sidebar 248 px from 1200 px, a 64 px rail from 768 px that opens as an overlay, a bottom navigation below 768 px with a "More" sheet (the `/more` page is gone). Rail variants live in `src/components/shell/rail.ts` and must be written out in full (Tailwind reads class names from the source).
- Shared UI added: `Popover` (semester switcher, profile menu), `Segmented`, `Badge`, `MeetingStripMini`, `NextClass`; `PageHeader` has a `back` breadcrumb; a workspace `not-found.tsx`.
- Logo: `src/icons/logo-icon.svg` (a WebP picture inside an SVG). The component image is `src/components/brand/logo-mark.webp`; favicon, Apple icon, and PWA icons are made from it. `public/offline.html` carries its own copy, and `CACHE_VERSION` in `public/sw.js` is `offline-v2`.