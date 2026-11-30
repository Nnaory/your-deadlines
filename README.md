# Your Deadlines

Personal student workspace: semesters, courses, schedule, deadlines, external file links (Google Drive), and attendance.

Stack: Next.js (App Router, TypeScript, Tailwind CSS), Supabase (Auth + PostgreSQL), Vercel.

Specs are in [`docs/`](./docs). Work is tracked in [`TASK.md`](./TASK.md).

## Getting started

Requirements: Node.js, npm, Docker (for local Supabase).

```bash
npm install
npm run supabase:start      # starts local Supabase, prints URL and keys
cp .env.example .env.local  # then fill in the publishable key from the output above
npm run dev
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run supabase:start` / `:stop` / `:status` | Local Supabase stack |
| `npm run supabase:reset` | Reapply migrations and seed locally |
| `npm run supabase:migration <name>` | Create a new migration file |

## Structure

```text
src/app/              routes
src/lib/supabase/     Supabase clients (browser, server, proxy session refresh)
src/proxy.ts          refreshes the auth session on each request
supabase/             CLI config and migrations
docs/                 product and technical specs
```
