# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** non-technical league administrators who run an amateur football league and need to
  manage the season, competitions/divisions, teams, players, venues, fixtures, and league-wide
  statistics across all clubs.
- **Club volunteers:** volunteers with individual clubs who submit scores and match box scores for
  their own teams during matchdays from a phone or laptop on the touchline. Their submissions enter
  a central league review queue before changing official results.
- **Secondary:** players, supporters, and visitors who read the published rosters, player and team
  statistics, league tables, and fixture calendars.
- **Pilot context (confirmed):** Forest Park Rangers FC, operated by Gateway Football Group (a
  501(c)(3) nonprofit), playing in the 4th division of the US Soccer Pyramid. The project stays
  generic: nothing in the application is specific to, or hard-coded for, any one club or league.

**Success:** a league administrator sets up the season and clubs, club volunteers submit matchday
scores and box scores from their touchlines, and approved reports automatically update the public
standings, team stats, and league-wide player totals.

## Product Purpose

Lower League Manager is a paid, multi-league platform (with an MIT-licensed open-source codebase)
that lets amateur football leagues and their clubs publish and maintain their own data centrally.
The public site displays:

- **Players** — squad rosters and player profiles.
- **Player stats** — per-season and per-competition statistics derived from match box scores.
- **League stats** — league-wide player totals across all teams and all competitions in a season.
- **Teams** — team profiles, including opponents in the division.
- **Team stats** — season records, form, and match results.
- **League table** — standings calculated from entered results, with configurable tiebreakers and
  client-side sortable columns.
- **Fixture calendar** — a filterable season calendar and subscribable feed.

## Positioning

Manual data entry is the product's core mechanism: every number starts with data a volunteer types
in. No ESPN, SportsPress, API-Football, or other third-party score provider or feed is required or
assumed, and no external API dependency exists. One hosted deployment serves multiple leagues as
tenants, each with its own public site under `/l/<league-slug>/`, seasons, competitions, teams,
venues, players, accounts, and subscription. League administrators manage the competition centrally;
club volunteers submit matchday reports for their assigned teams, and league staff approve those
reports before they become official.

## Operating Context

- **Stack:** Astro 7 with on-demand rendering, Cloudflare Workers with static assets (configured via
  `cloudflare.config.ts` and the `cf` CLI), Cloudflare D1 (SQLite) via binding `DB`, TypeScript,
  Vitest, and Prettier. Node.js 22.23.4+, 24.22+, or 26.12+ recommended 26.
- **Local development:** `npm run dev` (Workers runtime + local D1, default `http://localhost:4321`);
  no Cloudflare account needed until deploy. `npm run check` runs typecheck, format check, and tests;
  CI runs the same plus a build on every pull request.
- **Deployment:** Cloudflare-first (`cf auth login`, `npm run deploy`), with low-cost hosting as a
  design goal. CI deployment credentials are not set up yet.
- **League workflow:** sign up a league at `/signup`, manage seasons → competitions/divisions →
  venues → teams → players → rosters → fixtures/results, invite club volunteers, review their match
  reports, and rely on derived tables and stats updating automatically.
- **Club volunteer workflow:** sign in with an email/password account assigned to one or more teams,
  open `/club`, enter the final score and their club's box score, and track review status. Only
  league-approved reports affect official standings, records, and league-wide stats.
- **Public pages:** mobile-friendly, accessible, fast, with client-side table sorting that does not
  require a full page reload; usable without client-side JavaScript unless interactivity requires it.

## Capabilities and Constraints

- **Roadmap state:** Milestones 1–7 are complete (scaffold, MIT license, README, checks/CI, D1
  schema/migrations, single-admin data entry, standings/stat aggregation, public pages and JSON/CSV
  endpoints, sample seed data, deployment and volunteer docs). Milestone 8 adds the league platform:
  multi-tenant leagues, user accounts with owner/admin/club-volunteer roles, the club matchday report
  workflow with league approval, league-wide stats across all competitions, and subscription state
  with optional Stripe Checkout/webhook support. `GET /api/health` checks the D1 binding.
- **Scoring:** 3 points for a win, 1 for a draw, 0 for a loss.
- **Tiebreakers:** configurable per season; default order is points → goal difference → goals
  scored → head-to-head points → head-to-head goal difference → wins.
- **Player stats:** appearances, starts, minutes, goals, assists, yellow cards, red cards, clean
  sheets, and goals conceded (goalkeepers).
- **Team stats:** played, won, drawn, lost, goals for, goals against, goal difference, points, clean
  sheets, and recent form.
- **Admin authentication:** league accounts use email/password with PBKDF2-SHA256 hashes and signed,
  HttpOnly cookies backed by D1 (`user_sessions`). The legacy deployment-wide admin password still
  signs in as owner of the seeded Default League.
- **Subscriptions:** each league carries a plan and subscription status (`trialing`, `active`,
  `past_due`, `unpaid`, `canceled`). New leagues get a 14-day trial; inactive leagues are kept on
  their billing page while their public data stays available. Stripe Checkout, billing portal, and
  signed webhook integration are enabled when Stripe secrets are configured; no pricing is
  hard-coded.
- **Club reports:** volunteers can only manage matches for their assigned teams; submissions are
  stored separately from official data (`match_submissions` + stats) until a league admin approves
  or returns them. Approval updates the match result and that team's box score atomically.
- **Public profiles:** text profiles are public; photos are optional, off by default, and require an
  admin to confirm consent before publishing.
- **Live matchday:** league admins can start a scheduled match live, record goals/assists/cards on a
  mobile console, and finish or cancel the session; the public live page and fixtures show live
  scores while standings wait for full time. Approved club reports wait until a live session ends.
- **CSV/spreadsheet import/export:** CSV exports are available for public league data (including
  league-wide player stats) and admin reference data; CSV import and a multi-sheet Excel (.xlsx)
  workbook export are planned later.
- **Open decisions:** CSV import/export scope is not fixed; deployment credentials in CI are not yet
  configured; pricing tiers and a league switcher for users in multiple leagues are not decided.

## Brand Commitments

- **Name:** Lower League Manager — an original project name; must not use "SportsPress" or imply
  affiliation with ThemeBoy or AnWP.
- **License:** MIT License, copyright (c) 2026 Stephen Bolen. Contributions are released under MIT;
  do not copy code, styles, templates, or assets from GPL/AGPL projects such as SportsPress or AnWP
  Football Leagues (feature inspiration only).
- **Voice:** plain, practical, volunteer-focused; the product speaks to leagues and volunteers about
  owning and publishing their own data.
- **Content guardrail:** club-specific content — club names, crests, branding, photos, player
  personal data, and private operational data — remains the club's property and must not be
  committed to the open-source repository. Use fictional sample data for demos, docs, and tests;
  obtain consent before publishing player photos or personal details, especially for youth players.

## Evidence on Hand

- `README.md` (product overview, features, planned defaults, roadmap, licensing), `CONTRIBUTING.md`
  (contribution and licensing rules), `NEW_PROJECT_PROMPT.md` (originating brief), `LICENSE` (MIT),
  `docs/league-platform.md` (tenancy, roles, club reports, billing).
- Existing implementation: public pages, shared layouts, admin area, stats engine, live matchday,
  D1 migrations including `0008_league_platform.sql`, and tests.
- No real club content, pricing, testimonials, or production usage data exist in the repo; do not
  fabricate them.

## Product Principles

1. **Volunteers first:** a non-technical volunteer doing manual data entry is the primary user; both
   league admin tasks and club matchday reports must stay simple and fast enough that the public site
   stays current.
2. **Manual entry is the source of truth:** every standing and statistic is derived automatically
   from approved results and box scores; no third-party feed is required or assumed.
3. **League-agnostic and self-hostable:** one deployment can serve multiple leagues with no
   hard-coding; each league owns its own data and public site.
4. **Derived data stays consistent:** approving a report updates the league table, team stats, and
   league-wide player stats without duplicate manual calculation.
5. **Club data belongs to the club:** publish personal details and photos only with consent, keep
   real club content out of the open-source repo, and use fictional data for demos and tests.

## Accessibility & Inclusion

WCAG 2.2 AA is the target standard for both the public pages and the admin/club areas (confirmed).
Public pages must be mobile-friendly and usable without client-side JavaScript unless interactivity
requires it, with semantic HTML, keyboard operability, visible focus, and sufficient color contrast.
