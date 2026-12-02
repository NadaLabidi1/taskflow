# TaskFlow — Project Management SaaS for Small Agencies

TaskFlow is a full-stack project management platform for small digital agencies:
organise client projects, run tasks through a Kanban workflow, collaborate with the
team, keep an eye on deadlines and see how work is progressing.

![TaskFlow dashboard](docs/screenshots/dashboard.png)

**Try it without signing up:** on the sign-in page, choose **Explore the demo**. You get
a private copy of *Pixel Studio*, a sample agency with five people, six client projects
and 33 tasks, that you can change freely. Each copy is deleted after 24 hours.

> Live demo: coming with the first deployment.

## Features

- **Workspaces and roles.** Owner, admin and member roles, invitation links, a
  workspace switcher. Every workspace is isolated from every other one.
- **Projects.** Client, status, dates, owner and colour, plus progress calculated from
  the project's tasks. Projects can be archived or deleted (with confirmation).
- **Tasks.** Priorities, assignees, due dates, comments and a full change history,
  with search and filters kept in the URL so a filtered view can be shared.
- **Kanban board.** Drag and drop with the mouse, by touch or with the keyboard, plus
  a status menu on every card. Changes show instantly and are saved in the background.
- **My Tasks.** Your own work, grouped by status, with quick status changes.
- **Dashboard.** Active projects, total, completed and overdue tasks (each one links
  to the matching list), weekly completions, project progress and upcoming deadlines.
- **Notifications.** Assignments and status changes, plus "due soon" and "overdue"
  notices created by a scheduled database job in each person's own time zone.
- **Responsive, accessible, light and dark.** Built for phones up, checked against
  WCAG 2.1 AA with automated tests.

| | |
|---|---|
| ![Kanban board](docs/screenshots/board.png) | ![Project page](docs/screenshots/project.png) |
| ![Projects](docs/screenshots/projects.png) | ![Team workload](docs/screenshots/team.png) |
| ![Dark theme](docs/screenshots/dashboard-dark.png) | ![On a phone](docs/screenshots/mobile-dashboard.png) |

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Cache Components) |
| Language | TypeScript (strict) |
| UI | React 19, Tailwind CSS 4, shadcn/ui on Base UI, Recharts, dnd-kit |
| Forms and validation | React Hook Form and Zod, with the same schemas on client and server |
| Backend | Supabase: Postgres 17, Auth, Row Level Security, pg_cron |
| Tests | Vitest (unit), pgTAP (database), Playwright with axe-core (end-to-end, accessibility) |

## Architecture

```
Browser ──► proxy.ts ──► Server Components (read) ──► data access layer ──► Supabase (RLS)
                      └► Server Actions (write)  ──► Zod + role check   ──┘
```

**Security in layers.** Each layer assumes the one before it can be bypassed:

1. `src/proxy.ts` refreshes the session and redirects signed-out visitors. This is a
   convenience, not a security boundary.
2. The data access layer (`src/lib/auth/session.ts`) verifies the token on the server
   for every page and action, and works out the current workspace and role.
3. Server Actions are public HTTP endpoints, so each one validates its input with Zod
   and checks the person's role again.
4. **Postgres has the final say.** Row Level Security limits every table to the
   person's own workspaces. Column-level grants stop clients from writing ids,
   timestamps or other people's data. Composite foreign keys mean a task can't point
   at a project or assignee from another workspace.

**The database does the bookkeeping.** Triggers record the activity history,
notify assignees, keep `completed_at` and `updated_at` correct and guard the owner
role, so no code path can forget. Time-based notifications come from a pg_cron job
that is safe to run repeatedly (a dedupe key turns repeats into no-ops).

**Pure business rules.** Overdue, upcoming, completion rate and project progress live
in `src/lib/business-rules.ts` as plain functions that take "today" in the person's
time zone. They're unit-tested without a database.

**The demo** (`supabase/migrations/*_demo_workspaces.sql`): "Explore the demo" signs
the visitor in as a Supabase anonymous (guest) user and calls `start_demo()`. That
function builds their own Pixel Studio, with dates relative to today so there is
always overdue and upcoming work. The local seed uses the same function, so the two
can't drift apart. Guests can't create real workspaces, demo workspaces can't send
invitations, and an hourly job deletes copies older than 24 hours.

## Project structure

```
src/
  app/            routes: (auth) sign-in pages, (app) the signed-in product
  features/       one folder per feature: actions, queries, schemas, components
  components/     shared UI (layout, forms, shadcn/ui primitives)
  lib/            business rules, dates, auth/session, Supabase clients
  types/          domain types and generated database types
supabase/
  migrations/     schema, access control, triggers, jobs (applied in order)
  tests/database/ pgTAP tests for integrity, access control, collaboration, demo
  seed.sql        local development data
e2e/              Playwright end-to-end and accessibility tests
scripts/          README screenshot generator
```

## Getting started

Requirements: Node.js 20.9 or later, and Docker (for the local Supabase stack).

```bash
npm install
npm run db:start        # starts local Supabase (first run downloads the images)
cp .env.example .env.local
```

Fill `.env.local` with the URL and publishable key printed by `npm run db:start`, then:

```bash
npm run dev             # http://localhost:3000
```

Sign in with **Explore the demo**, create your own account, or use one of the local
test accounts listed at the top of `supabase/seed.sql`.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` | ESLint, and TypeScript with generated route types |
| `npm test` | Unit tests (Vitest) |
| `npm run db:test` | Database tests (pgTAP): RLS, triggers, jobs, demo |
| `npm run test:e2e` | End-to-end and accessibility tests against a production build |
| `npm run db:reset` | Recreates the local database from migrations and the seed |
| `npm run db:types` | Regenerates `src/types/database.types.ts` from the schema |
| `npm run screenshots` | Regenerates the screenshots in this README |

## Testing

- **Unit (138 tests):** business rules, dates and time zones, dashboard metrics, board
  and list logic, validation schemas.
- **Database (97 pgTAP tests):** that people can never read or change another
  workspace's data, role permissions, triggers, the deadline job, invitations, the demo
  and its cleanup.
- **End-to-end (12 Playwright tests):** the full journey from sign-up to a completed
  task (including a keyboard move on the board), sign-in redirects, workspace isolation
  on direct links, invitations, the demo, and axe-core WCAG 2.1 AA scans of every page
  in light and dark themes.

## Decisions and trade-offs

- **All members see every project in their workspace.** Small agencies work across
  projects. Per-project access would add complexity the PRD doesn't ask for.
- **No manual ordering on the Kanban board.** Cards sort by priority, then due date,
  which is predictable and stays the same for everyone.
- **Hard-delete tasks, archive projects.** Archived projects keep their history but
  leave the dashboard and working views. Activity rows don't reference the entities
  they describe, so history survives deletes.
- **Optimistic UI where it matters** (board moves, status changes): the screen updates
  first and the save follows. A failure puts the card back and shows why.
- **Never cache data that RLS filters across users:** every query that depends on who
  is signed in runs per request.

## Status

Built milestone by milestone from the product requirements in [`PRD.md`](PRD.md).
Still to come: production deployment (Vercel and hosted Supabase), and testing the
password-reset email flow against a real mail provider.
