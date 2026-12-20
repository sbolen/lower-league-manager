# Lower League Manager

A multi-league platform (MIT-licensed source) for amateur football leagues to run their season,
collect matchday scores and box scores from club volunteers, and publish their own data. Everything
is built around **manual data entry** — no ESPN, SportsPress, API-Football, or other third-party
feeds are required or assumed.

Each league gets its own workspace, public site under `/l/<league-slug>/`, accounts, and
subscription. League administrators manage seasons, competitions/divisions, teams, players, venues,
fixtures, and league-wide statistics. Club volunteers sign in to submit scores and box scores for
their assigned teams; reports enter a central review queue and update official standings and stats
only when the league approves them. The seeded **Default League** keeps existing single-deployment
installs working at the root URLs with the legacy admin password.

## What it does

- **Players** — squad rosters and player profiles.
- **Player stats** — per-season and per-competition statistics derived from match box scores.
- **League stats** — league-wide player totals across all teams and all competitions in a season.
- **Teams** — team profiles with optional club crests, including division opponents.
- **Team stats** — season records and match results.
- **League table** — standings calculated from entered results, with configurable tiebreakers and
  client-side sortable columns.
- **Fixture calendar** — a filterable season calendar and subscribable feed.
- **Club matchday reports** — volunteers submit final scores and their club's box score; league
  admins review, approve, or return reports before they become official.
- **Subscriptions** — league accounts with trials and optional Stripe Checkout/webhook support.

## Stack

- [Astro](https://astro.build/) 7 with on-demand rendering
- [Cloudflare Workers](https://workers.cloudflare.com/) with static assets, configured through
  `cloudflare.config.ts` and the [`cf` CLI](https://developers.cloudflare.com/cf/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite) for data storage
- TypeScript, [Vitest](https://vitest.dev/), and [Prettier](https://prettier.io/)

## Requirements

- Node.js 26 is recommended (see `.nvmrc`). The supported versions are Node 22.23.4+, 24.22+, or
  26.12+.
- npm
- A Cloudflare account is only needed when you deploy; local development runs entirely on your
  machine using the Workers runtime.

## Getting started

```sh
npm install
npm run db:migrate:local
npm run db:seed:local   # optional fictional sample league
npm run dev
```

Apply the schema to your local D1 database before starting the dev server. Migrations are
idempotent — re-running `npm run db:migrate:local` applies only new migration files. The optional
seed script adds a fictional sample league so every public page has data to browse; see
[docs/local-setup.md](./docs/local-setup.md) for the full fresh-clone setup guide for another club.

Open the URL printed by `npm run dev` (by default `http://localhost:4321`). The public site includes
the home page, league table, fixture calendar, teams, players, player stats, and team stats;
`GET /api/health` checks that the Worker can reach the D1 binding and returns
`{"status":"ok","database":"ok"}` when everything is wired up.

### Scripts

| Command                               | Purpose                                                     |
| ------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                         | Start the local dev server with Workers runtime + local D1. |
| `npm run build`                       | Build the Worker and static assets for Cloudflare.          |
| `npm run preview`                     | Preview the production build locally.                       |
| `npm run deploy`                      | Build and deploy to Cloudflare (requires `cf auth login`).  |
| `npm run db:migrate:local`            | Apply pending D1 migrations to the local database.          |
| `npm run db:migrate:create -- <name>` | Create a new numbered D1 migration file in `migrations/`.   |
| `npm run db:seed:local`               | Add fictional sample league data to the local database.     |
| `npm run typecheck`                   | Generate Worker binding types and run `astro check`.        |
| `npm test`                            | Run unit and schema tests once.                             |
| `npm run test:watch`                  | Run tests in watch mode.                                    |
| `npm run format`                      | Format the project with Prettier.                           |
| `npm run format:check`                | Check formatting without changing files.                    |
| `npm run check`                       | Run typecheck, formatting check, and tests (used by CI).    |

### Configuration

Worker settings and bindings live in [`cloudflare.config.ts`](./cloudflare.config.ts):

```ts
import { bindings, defineConfig } from "cf/config";

export const LOCAL_DATABASE_ID = "00000000-0000-4000-8000-000000000001";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "lower-league-manager",
    compatibilityDate: "2026-12-16",
    env: {
      DB: bindings.d1(
        mode === "development" || mode === "test"
          ? { id: LOCAL_DATABASE_ID, name: "lower-league-manager-db" }
          : { name: "lower-league-manager-db" },
      ),
    },
    observability: { enabled: true },
  },
}));
```

- To rename the Worker for your own deployment, change `worker.name`.
- The D1 binding is named `DB`. In development and test modes it uses a fixed local ID
  (`LOCAL_DATABASE_ID`) so `npm run db:migrate:local` and the dev server share the same local
  database. In production the `id` is omitted, so `cf deploy` provisions `lower-league-manager-db`
  automatically if it does not exist; add an explicit `id` to the production binding to reuse an
  existing database.
- Local D1 state is stored under `.cloudflare/state/` and is not committed.
- Do not put secrets in `cloudflare.config.ts`. Secrets and local development variables belong in
  `.dev.vars` / `.dev.vars.*` (ignored by git) or in Cloudflare secrets.

### Database

D1 migrations live in `migrations/`. The schema covers seasons, competitions/divisions, venues,
teams, competition entries, players, squad members, fixtures/results, and player match stats, plus a
derived `team_match_stats` view and admin auth tables. See [docs/database.md](./docs/database.md) for
the full table reference, constraints, and remote migration workflow.

### Stats engine

Standings and season aggregates are calculated in pure TypeScript from entered results and box
scores — no precomputed standings tables. The engine supports configurable points values,
configurable tiebreaker order (goal difference, goals scored, head-to-head, wins, fewest losses,
fair play), recent form, and player/team season totals. See [docs/stats.md](./docs/stats.md) for the
formulas, inputs, and test coverage.

### Public site

Public pages live at `/table` (sortable, configurable-column league table), `/fixtures` (season
fixture calendar with team/opponent filters and `/fixtures.ics` subscription feed), `/live` and
`/live/[id]` (auto-refreshing live matchday score and event timeline), `/teams`, `/teams/[slug]`,
`/players`, `/players/[slug]`, `/player-stats`, `/league-stats` (league-wide player totals across
every competition), and `/team-stats`. Additional leagues are served under
`/l/<league-slug>/...` with the same routes and league-scoped data. Data is server-rendered from D1;
client-side JavaScript only enhances tables with click-to-sort headings and live match polling.
Same-origin JSON endpoints are available under `/api/public/` (`standings`, `player-stats`,
`league-player-stats`, `team-stats`, `fixtures`). CSV exports are available from the public pages,
admin **Export** page, and `/api/public/...csv` endpoints — see
[docs/export.md](./docs/export.md). See [docs/public-site.md](./docs/public-site.md) for routes,
filters, privacy rules, and endpoint details.

### League admin and club volunteers

Create a league and owner account at `/signup`, or visit `/admin` to sign in. League admins manage
seasons, competitions/divisions, venues, teams, players, rosters, fixtures, results, and player box
scores, review club match reports at `/admin/submissions`, invite volunteers at `/admin/volunteers`,
and manage the subscription at `/admin/billing`. Scheduled matches also have a mobile-friendly live
console for recording goals, assists, cards, and a timeline during the game; finishing it publishes
the result to standings and season stats.

Club volunteers sign in at `/admin/login` and use the `/club` portal. They only see matches for
their assigned teams and submit a final score plus their club's box score. Reports stay separate
from official data until a league admin approves them. See
[docs/league-platform.md](./docs/league-platform.md) for roles, tenancy, report review, and
billing details.

Sessions are signed, HttpOnly cookies backed by D1, last 14 days, and state-changing requests are
checked for the same origin. Sign-in is rate-limited per client network (5 failed attempts per 15
minutes). Player photos require confirmed consent before a photo URL can be saved.

For local development, set `SESSION_SECRET` and optionally the legacy deployment admin password in
`.dev.vars` (ignored by git; see `.dev.vars.example`):

```sh
node scripts/hash-admin-password.mjs "choose-a-password"
```

Copy the printed `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` lines into `.dev.vars`, then restart
`npm run dev`. The legacy deployment admin password signs in as owner of the seeded Default League.
Optional Stripe billing can be enabled with `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, and
`STRIPE_WEBHOOK_SECRET`; without them, new leagues still run through their 14-day trial and the
billing page explains what is needed.

### EmDash plugin

A native [EmDash](https://emdashcms.com/) plugin for publishing and managing
Lower League Manager data is maintained separately:

- Repository: https://github.com/sbolen/emdash-plugin-lower-league-manager
- Latest release: `v0.2.0`
- Integration guide: https://github.com/sbolen/emdash-plugin-lower-league-manager/blob/main/docs/HOST_INTEGRATION.md

The plugin reuses this project's domain model, stats engine, validation, and
public design system under the MIT license.

### Deploying

Deployment targets Cloudflare Workers + D1 with the pinned `cf` CLI. The short version:

```sh
npx cf auth login
npx cf d1 create --name lower-league-manager-db   # copy the ID into cloudflare.config.ts
node scripts/hash-admin-password.mjs "choose-a-production-password" > .secrets
npx cf d1 migrations apply <DATABASE_ID>
npx cf deploy --secrets-file .secrets
```

The production secrets (`ADMIN_PASSWORD_HASH` and `SESSION_SECRET`) are attached from a gitignored
`.secrets` file, and remote migrations must be applied to the D1 database before the public pages
work. To validate a production build without uploading anything or signing in, run
`npx cf deploy --dry-run`.

See [docs/deployment.md](./docs/deployment.md) for the complete deployment, secret, database,
custom-domain, update, and troubleshooting guide. GitHub Actions runs type checks, formatting
checks, tests, and a build on every pull request (see `.github/workflows/ci.yml`); it does not deploy
automatically.

For day-to-day data entry instructions to hand to volunteers, see
[docs/volunteer-guide.md](./docs/volunteer-guide.md).

## Project structure

```text
.
├── .github/workflows/ci.yml   # CI checks
├── docs/                      # Setup, deployment, volunteer, database, and public-site docs
├── migrations/                # D1 SQL migrations
├── public/                    # Static assets copied as-is (favicon, etc.)
├── scripts/                   # Local tooling (migration helper)
├── src/
│   ├── layouts/               # Shared page layouts
│   ├── lib/                   # Pure TypeScript helpers (stats engine to come)
│   ├── pages/                 # Routes; `api/` holds JSON endpoints
│   └── styles/                # Global CSS
├── tests/                     # Schema tests (unit tests live beside source)
├── astro.config.mjs           # Astro + Cloudflare adapter configuration
├── cloudflare.config.ts       # Worker name, bindings, compatibility date
└── vitest.config.ts           # Unit test configuration
```

## Roadmap

- [x] **Milestone 1** — Scaffold the project, MIT LICENSE, README, and basic CI/checks.
- [x] **Milestone 2** — Database schema and migrations for seasons, competitions/divisions, teams,
      players, venues, fixtures/results, player match stats, and team match stats.
- [x] **Milestone 3** — Admin authentication and admin flow for managing seasons, divisions, venues,
      teams, players, rosters, fixtures, results, and player box scores.
- [x] **Milestone 4** — Standings and stat aggregation with unit tests.
- [x] **Milestone 5** — Public pages for Players, Player Stats, Teams, Team Stats, the sortable
      configurable-column League Table, and the filterable Fixture Calendar with ICS feed.
- [x] **Milestone 6** — Sample/seed data and local setup instructions for other clubs.
- [x] **Milestone 7** — Deployment and volunteer data-entry documentation.
- [x] **Milestone 8** — League platform: multi-tenant leagues, role-based accounts, club matchday
      reports with league review, league-wide stats across all competitions, and subscriptions with
      optional Stripe Checkout/webhook support.

### Planned defaults

These decisions guide the implementation; they are documented here so contributors know what the
finished toolkit should do:

- **Scope:** one deployment can host multiple leagues as tenants, each with its own seasons,
  competitions or divisions, teams, venues, players, accounts, and public site. No club-specific
  hard-coding.
- **Scoring:** 3 points for a win, 1 for a draw, 0 for a loss.
- **Tiebreakers:** configurable per season. The default order is points → goal difference → goals
  scored → head-to-head points → head-to-head goal difference → wins.
- **Player stats:** appearances, starts, minutes, goals, assists, yellow cards, red cards, clean
  sheets and goals conceded (goalkeepers).
- **Team stats:** played, won, drawn, lost, goals for, goals against, goal difference, points, clean
  sheets, and recent form.
- **Admin authentication:** league accounts with email/password hashes, roles (owner, league admin,
  club volunteer), D1-backed sessions, and signed HttpOnly cookies. The legacy deployment admin
  password still works for the Default League.
- **Public profiles:** text profiles are public; photos are optional, off by default, and require
  an admin to confirm consent before publishing.

## Licensing and club content

The source code in this repository is available under the [MIT License](./LICENSE). Copyright (c)
2026 Stephen Bolen.

The MIT License covers the software, not your club's data or identity. Club-specific content — club
names, crests, branding, photos, player personal data, and private operational data — remains the
property of the club and should not be committed to the open-source repository. Obtain consent
before publishing player photos or personal details, especially for youth players. Use the
fictional sample data for demos, docs, and tests.

See [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution and licensing guidelines.
