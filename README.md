# Your Deadlines

A personal workspace for university students: semesters, courses, weekly schedule, deadlines, file links, and attendance in one place.

**Live:** https://your-deadlines.vercel.app

![Dashboard](docs/screenshots/dashboard.jpg)

| Schedule and attendance | Statistics |
|---|---|
| ![Schedule with the attendance popup](docs/screenshots/schedule-attendance.jpg) | ![Semester statistics](docs/screenshots/statistics.jpg) |

| Chat with Nao | Mobile, dark theme |
|---|---|
| ![AI chat with Nao](docs/screenshots/chat-nao.jpg) | ![Mobile layout in the dark theme](docs/screenshots/mobile-dark.jpg) |

Screenshots use demo data.

## Features (v1.4)

- **Semesters and courses.** Every page follows the active semester. Courses have a name, code, and SKS.
- **Schedule.** Weekly recurring classes and one-off events in a calendar and a list. Import a calendar file (`.ics`) from Google Calendar, Outlook, or a university timetable, with a preview before saving.
- **Deadlines.** Status, priority, and a suggestion of what to work on next.
- **File manager.** Links to material, task, and summary files you keep in Google Drive or elsewhere, grouped by course and meeting. The app stores only the links.
- **Attendance.** Present or absent per meeting. Open a class in the schedule to record it, optionally add the meeting's file links, and the class is checked off in the calendar. Past classes can be recorded and edited; classes that have not started cannot.
- **Statistics.** Per semester: documentation coverage, attendance, deadlines, an activity grid, and highlights. Real data only, "No data yet" when there is nothing to count.
- **Nao, the AI assistant.** A chat (Google Gemini) that answers questions about your own deadlines, schedule, courses, and attendance, and politely refuses other topics. Off until you turn it on in Settings. 10 questions a day, read only.
- **Greeting card with a character.** An anime character in the corner of every page with ten expressions. She gets worried when a deadline is less than 3 hours away and angry when it is less than an hour away or just passed.
- **Mailbox.** Messages from the developer behind an envelope icon in the header.
- **Helpers.** Pomodoro timer, a notes wall with draggable notes, profile with photo and bio.
- **Account.** Sign in with email and password or with Google, sign-out after 7 days without use, reset all data (keeps the account), delete the account.
- **English and Indonesian**, a calm light theme and a near-black dark theme with one blue accent (redesigned in v1.4), keyboard and screen reader support.

## Sign in with Google

"Continue with Google" is on the log in and sign-up pages. Only your name and email are used (scopes `openid email profile`); the Google photo is not copied. A Google account with a new email makes a new account. If the email already has an account with a password, Google sign-in is refused at first (nobody has proved that the address is theirs): log in with the password, then press **Connect Google** in Settings, and from then on both ways work. Settings also lists your sign-in methods. An account that signs in with Google only has no password, so deleting or resetting it asks for your email and a sign-in from the last 10 minutes.

## Install on your phone

- **Chrome (any phone or computer):** open https://your-deadlines.vercel.app and choose **Install app** (the ⋮ menu). It opens in its own window. When there is no connection it shows a short offline page; your data is never stored on the device.
- **Android app (APK):** the same site in a full-screen Android app. Download `your-deadlines-1.3.0.apk` from the [latest release](https://github.com/Nnaory/your-deadlines/releases/latest), check its SHA-256 against the release notes, and open the file. Android will ask you to allow installs from this source, and Google Play Protect may warn about an app from outside the store: choose "Install anyway". Chrome must be installed. The app shows the live site, so every web update reaches it without a new APK. Build steps: `twa/README.md`.

## Tech stack

- [Next.js](https://nextjs.org) 16.4 (App Router, Cache Components, server actions) and React 19.3, TypeScript
- [Tailwind CSS](https://tailwindcss.com) 4.3 with own components and semantic color tokens, [Lucide](https://lucide.dev) icons
- [Supabase](https://supabase.com): Auth, PostgreSQL with row level security, Storage (profile photos only)
- [Google Gemini](https://ai.google.dev) through the Interactions API, called only from the server
- Hosted on [Vercel](https://vercel.com)

No UI library, no form library, no state library.

## Run locally

Development runs against a hosted Supabase project (no Docker).

Requirements: Node.js 20 or later, npm, and the Supabase CLI logged in (`npx supabase login`) with access to the project.

```bash
npm install
cp .env.example .env.local
npx supabase link --project-ref tpiettelfjsegmiekoyx
npm run dev   # http://localhost:3000
```

Variables in `.env.local` (see `.env.example`):

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable key |
| `SUPABASE_DB_PASSWORD` | for `db:*` scripts | Database password, used only by the Supabase CLI |
| `GEMINI_API_KEY` | no | Turns on the AI chat. Server only. Without it the chat says it is not set up |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | no | Override the default models (`gemini-3.5-flash-lite`, fallback `gemini-3.6-flash`) |

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check (also checks that the English and Indonesian texts match) |
| `npm run i18n:check` | Find unused texts and text written directly in components |
| `npm run db:migration <name>` | Create a migration file in `supabase/migrations` |
| `npm run db:migrations` | Compare local and remote migrations |
| `npm run db:push` | Apply pending migrations to the hosted database |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` |
| `npm run db:check` | RLS and constraint checks on the hosted database (rolled back, ends with `RLS_CHECK_PASSED`) |
| `npm run db:demo` | Fill the oldest user's Semester 1 with demo data (replaces that data; owner testing only) |
| `npm run mail:send -- <file.json> [--to <email>] [--dry]` | Send a mailbox message from a JSON file (example in `supabase/mail/example.json`) |

Logic tests run with `npx tsx scripts/tests/<name>.test.mts`.

## Structure

```text
src/app/(auth)/        login and sign-up
src/app/(workspace)/   app shell and pages: schedule, deadlines, courses, files,
                       attendance, statistics, profile, settings
src/app/api/chat/      AI chat route (streams the answer)
src/components/        shared UI, shell, character card, chat, mailbox, wall, pomodoro
src/lib/data/          all data access (server only, scoped by RLS)
src/lib/validation/    input rules, mirroring the database limits
src/lib/ai/            prompt, data snapshot, Gemini client, limits
src/lib/statistics/    statistics calculations
src/lib/i18n/          English and Indonesian texts, date formats
src/proxy.ts           session refresh and idle sign-out
supabase/              migrations, RLS checks, demo data, mailbox messages
docs/                  product and technical specs
```

## Docs

The specs are in [`docs/`](./docs): product ([`PRODUCT.md`](./docs/PRODUCT.md)), features ([`FEATURES.md`](./docs/FEATURES.md)), architecture ([`ARCHITECTURE.md`](./docs/ARCHITECTURE.md)), database ([`DATABASE.md`](./docs/DATABASE.md)), design ([`DESIGN.md`](./docs/DESIGN.md)), and the plans per version. Current work is in [`docs/TASK.md`](./docs/TASK.md). Rules for coding agents are in [`AGENTS.md`](./AGENTS.md).

## Data and security

- Row level security on every table: a user can only read and change their own rows. Schema changes go through versioned migrations, checked by `npm run db:check`.
- File contents are never stored, only `http`/`https` links. The one upload is the profile photo (private bucket, 300 KB limit).
- The Gemini key lives only on the server. The chat sends Gemini a short summary of the user's own data (no links, passwords, or photo), asks Gemini not to store it, and the conversation stays in the browser tab.
- Inputs are validated in the form, again in the server action, and finally by database constraints.

## Deployment

Every push to `main` deploys to production on Vercel. Environment variables on Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and optionally `GEMINI_API_KEY`. Database changes are applied with `npm run db:push`, not by Vercel.

## Credits

Made by [Nnaory](https://github.com/Nnaory), 2026. The character is drawn by the author.

## License

The code is under the [MIT License](./LICENSE). The character images in `public/characters/` are not covered by it: they are drawn by Nnaory, all rights reserved.
