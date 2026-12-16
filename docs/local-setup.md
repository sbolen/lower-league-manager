# Local setup for another club

This guide walks through running Lower League Manager locally from a fresh clone, including the
sample league data, so a new club or league can explore the toolkit before entering its own data.

## Requirements

- Node.js 26 recommended (Node 22.23.4+, 24.22+, or 26.12+ are supported; see `.nvmrc`)
- npm
- git
- No Cloudflare account is needed for local development; the Workers runtime and local D1 database
  run on your machine.

## 1. Clone and install

```sh
git clone <your-repository-url> lower-league-manager
cd lower-league-manager
npm install
```

## 2. Create local admin secrets

Admin sign-in uses a password hash and session secret. Generate both:

```sh
node scripts/hash-admin-password.mjs "choose-a-local-password"
```

Copy the generated values into a new `.dev.vars` file in the project root (see
`.dev.vars.example`):

```text
ADMIN_PASSWORD_HASH="pbkdf2_sha256$..."
SESSION_SECRET="..."
```

`.dev.vars` is ignored by git — never commit it. To change the password later, generate a new hash;
you can keep the existing `SESSION_SECRET` or replace it (replacing it signs everyone out).

## 3. Apply database migrations

```sh
npm run db:migrate:local
```

Local D1 state is stored under `.cloudflare/state/`. Re-running the command applies only new
migrations. Migrations live in `migrations/` and are documented in
[database.md](./database.md).

## 4. Seed sample data (optional)

```sh
npm run db:seed:local
```

The seed script adds a fictional sample league called **2026 Fall / 4th Division** with:

- 6 fictional teams and 6 venues (Riverside Athletic, Harbor City, Northside FC, Oakwood United,
  Summit Park FC, Valley SC)
- 24 fictional players with season rosters and shirt numbers
- 15 fixtures — 9 completed results and 6 upcoming matches
- 72 player match-stat rows (goals, assists, cards, goalkeeper clean sheets/goals conceded)

This populates every public page (standings, fixtures, teams, players, player/team stats) so you
can see how the toolkit works before replacing it with your own club's data. All sample data is
fictional and safe to delete.

- If the local database already has seasons, the seed script leaves it untouched.
- To replace local league data with the sample set again, run
  `npm run db:seed:local -- --force`. This clears league/competition/team/player/venue/match data
  only; admin sessions and login-attempt records are kept.
- To start completely fresh, stop the dev server, remove `.cloudflare/state`, run
  `npm run db:migrate:local`, and optionally seed again.

## 5. Start the app

```sh
npm run dev
```

Open the URL printed in the terminal (default `http://localhost:4321`).

- Public site: `http://localhost:4321/` — league table, fixture calendar, teams, players, player
  stats, team stats.
- Admin: `http://localhost:4321/admin` — sign in with the password you hashed in step 2.

Typical first data-entry order:

1. **Seasons** — create a season, set points values, and choose tiebreaker order.
2. **Competitions** — create a division/league inside the season and tick participating teams.
3. **Venues & Teams** — add grounds and teams, including opponents.
4. **Players** and **Rosters** — create player profiles and assign them to season squads with
   optional shirt numbers. Photos require confirmed consent.
5. **Fixtures & results** — schedule fixtures, mark completed matches with final scores, then open
   the box score to record player match stats.

Public pages and tables recalculate automatically from the entered results and box scores.

## 6. Run checks

```sh
npm run check   # typecheck, formatting check, unit/schema tests
npm run build   # production Worker build
```

## Making it your club's deployment

- **Site identity:** edit `src/lib/site.ts` (`SITE.name` and `SITE.description`) and replace
  `public/favicon.svg` with your own mark if desired.
- **Worker/database names:** edit `cloudflare.config.ts` (`worker.name` and the D1 database `name`)
  before deploying to your own Cloudflare account. See [deployment.md](./deployment.md) for
  deployment steps and [database.md](./database.md) for remote migration notes.
- **Club content:** keep real crests, photos, personal details, and private operational data out of
  the open-source repository. They belong in your deployment's data, not in git.
- **Sample data:** remove or replace the sample league before entering real data, or start from a
  fresh local database as described above.

## Troubleshooting

- **`Could not read the local database`** when seeding: run `npm run db:migrate:local` first.
- **Admin sign-in says it is not configured:** check that `.dev.vars` exists in the project root and
  contains both `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`, then restart `npm run dev`.
- **Port already in use:** stop the existing dev server with `npx astro dev stop` or run
  `npm run dev -- -- --port 4322`.
- **Local data looks wrong:** stop the dev server, remove `.cloudflare/state`, re-run
  `npm run db:migrate:local`, then seed or enter data again.
