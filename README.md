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

## Structure

```text
src/app/              routes
src/lib/supabase/     Supabase clients (browser, server, proxy session refresh)
src/proxy.ts          refreshes the auth session on each request
supabase/             CLI config and migrations
docs/                 product and technical specs
```
