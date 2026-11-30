# Your Deadlines

Personal student workspace: semesters, courses, schedule, deadlines, external file links (Google Drive), and attendance.

Stack: Next.js (App Router, TypeScript, Tailwind CSS), Supabase (Auth + PostgreSQL), Vercel.

Specs are in [`docs/`](./docs). Work is tracked in [`docs/TASK.md`](./docs/TASK.md).

## Getting started

Development runs locally against the hosted Supabase project (no Docker).

Requirements: Node.js, npm, and a logged-in Supabase CLI (`npx supabase login`) with access to the project.

```bash
npm install
cp .env.example .env.local  # fill in URL and publishable key from the Supabase dashboard
npx supabase link --project-ref tpiettelfjsegmiekoyx
npm run dev
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run db:migration <name>` | Create a new migration file in `supabase/migrations` |
| `npm run db:migrations` | Compare local and remote migrations |
| `npm run db:push` | Apply pending migrations to the hosted database |
| `npm run db:types` | Generate TypeScript types from the hosted schema |
| `npm run i18n:check` | Find unused texts and text written directly in components (English and Indonesian files must match; `typecheck` enforces that) |
| `npm run db:check` | Run RLS and constraint checks on the hosted database (rolls back) |
| `npm run db:demo` | Fill the oldest user's Semester 1 with demo data (week 5). Replaces attendance, schedule, deadlines, and files. Hosted database, owner testing only |

## Structure

```text
src/app/              routes
src/app/(workspace)/  app shell (sidebar, bottom nav) and workspace pages
src/app/(auth)/       login, signup, auth server actions
src/app/auth/         email confirmation callback and error page
src/components/ui/    shared UI pieces (button styles, page header, empty state, skeleton)
src/components/shell/ navigation, semester selector
src/components/theme/ theme selector and sync
src/lib/auth.ts       requireUser() for server components and actions
src/lib/theme.ts      theme preference (light / dark / system)
src/lib/data/         data access (queries scoped by RLS)
src/lib/validation/   input validation shared by actions and forms
src/lib/supabase/     Supabase clients, proxy session refresh, generated DB types
src/proxy.ts          refreshes the auth session on each request
supabase/             CLI config, migrations, tests/rls_check.sql
docs/                 product and technical specs
```

## Deployment

Production: https://your-deadlines.vercel.app (Vercel project `your-deadlines`, team `ryannpys-projects`). The project is connected to the GitHub repository, so every push to `main` deploys to production.

Environment variables on Vercel: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Database changes are applied with `npm run db:push` (not by Vercel). The Supabase Auth site URL and redirect URLs are in `supabase/config.jsonc`.