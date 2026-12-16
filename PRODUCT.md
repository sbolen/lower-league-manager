# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** non-technical volunteers at amateur football clubs and leagues who record seasons, competitions/divisions, teams, players, venues, fixtures, results, and box scores by hand so their club or league's public site stays current.
- **Secondary:** players, supporters, and visitors who read the published rosters, player and team statistics, league table, and fixture calendar.
- **Pilot context (confirmed):** Forest Park Rangers FC, operated by Gateway Football Group (a 501(c)(3) nonprofit), playing in the 4th division of the US Soccer Pyramid. The project stays generic: nothing in the application is specific to, or hard-coded for, any one club.

**Success:** a volunteer can enter a season's fixtures, results, and box scores quickly from a simple admin area, and the public standings and season aggregates update automatically from that data.

## Product Purpose

Lower League Manager is an open-source, MIT-licensed, self-hostable toolkit that lets amateur football clubs and leagues publish and maintain their own data. The public site displays:

- **Players** — squad rosters and player profiles.
- **Player stats** — per-season statistics derived from match box scores and events.
- **Teams** — team profiles, including opponents in the division.
- **Team stats** — season records, form, and match results.
- **League table** — standings calculated from entered results, with configurable tiebreakers and client-side sortable columns.
- **Fixture calendar** — a filterable season calendar and subscribable feed.

## Positioning

Manual data entry is the product's core mechanism: every number starts with data a volunteer types in. No ESPN, SportsPress, API-Football, or other third-party score provider or feed is required or assumed, and no external API dependency exists. One deployment serves one club or league, supporting multiple seasons, competitions or divisions, and opponent teams, with data stored in the deployment's own database. The goal is a simple, mobile-friendly, low-cost way for a club or league to own and publish its data.

## Operating Context

- **Stack:** Astro 7 with on-demand rendering, Cloudflare Workers with static assets (configured via `cloudflare.config.ts` and the `cf` CLI), Cloudflare D1 (SQLite) via binding `DB`, TypeScript, Vitest, and Prettier. Node.js 22.23.4+, 24.22+, or 26.12+ recommended 26.
- **Local development:** `npm run dev` (Workers runtime + local D1, default `http://localhost:4321`); no Cloudflare account needed until deploy. `npm run check` runs typecheck, format check, and tests; CI runs the same plus a build on every pull request.
- **Deployment:** Cloudflare-first (`cf auth login`, `npm run deploy`), with low-cost hosting as a design goal. CI deployment credentials are not set up yet.
- **Volunteer workflow:** seasons → competitions/divisions → teams (including division opponents), players, venues, fixtures, results, and player/team match stats are entered in an authenticated admin area; entering a result updates the league table and entering match stats updates season aggregates automatically.
- **Public pages:** mobile-friendly, accessible, fast, with client-side table sorting that does not require a full page reload; usable without client-side JavaScript unless interactivity requires it.

## Capabilities and Constraints

- **Roadmap state:** Milestones 1–7 are complete: scaffold, MIT license, README, checks/CI, the D1 schema/migrations for all league entities, the authenticated admin area for manual data entry, the tested standings/stat aggregation engine, the public pages for standings, fixtures, teams, players, and stats plus public JSON endpoints, sample seed data with local setup guide, and the deployment and volunteer data-entry documentation. `GET /api/health` checks the D1 binding.
- **Scoring:** 3 points for a win, 1 for a draw, 0 for a loss.
- **Tiebreakers:** configurable per season; default order is points → goal difference → goals scored → head-to-head points → head-to-head goal difference → wins.
- **Player stats:** appearances, starts, minutes, goals, assists, yellow cards, red cards, clean sheets, and goals conceded (goalkeepers).
- **Team stats:** played, won, drawn, lost, goals for, goals against, goal difference, points, clean sheets, and recent form.
- **Admin authentication:** a single admin password hash stored as a secret, with sessions in D1 and a signed, HttpOnly cookie.
- **Public profiles:** text profiles are public; photos are optional, off by default, and require an admin to confirm consent before publishing.
- **Live matchday:** volunteers can start a scheduled match live, record goals/assists/cards (with optional player attribution) on a mobile console, and finish or cancel the session; the public live page and fixtures show live scores while standings wait for full time.
- **CSV/spreadsheet import/export:** CSV exports are available for public league data and admin reference data; CSV import and a multi-sheet Excel (.xlsx) workbook export are planned later.
- **Scope constraint:** one deployment per club or league; no club-specific hard-coding.
- **Open decisions:** CSV import/export scope is not fixed; deployment credentials in CI are not yet configured.

## Brand Commitments

- **Name:** Lower League Manager — an original project name; must not use "SportsPress" or imply affiliation with ThemeBoy or AnWP.
- **License:** MIT License, copyright (c) 2026 Stephen Bolen. Contributions are released under MIT; do not copy code, styles, templates, or assets from GPL/AGPL projects such as SportsPress or AnWP Football Leagues (feature inspiration only).
- **Voice:** plain, practical, volunteer-focused; the product speaks to clubs and volunteers about owning and publishing their own data.
- **Content guardrail:** club-specific content — club names, crests, branding, photos, player personal data, and private operational data — remains the club's property and must not be committed to the open-source repository. Use fictional sample data for demos, docs, and tests; obtain consent before publishing player photos or personal details, especially for youth players.

## Evidence on Hand

- `README.md` (product overview, features, planned defaults, roadmap, licensing), `CONTRIBUTING.md` (contribution and licensing rules), `NEW_PROJECT_PROMPT.md` (originating brief), `LICENSE` (MIT).
- Existing implementation: placeholder home page (`src/pages/index.astro`), shared layout (`src/layouts/BaseLayout.astro`), global styles (`src/styles/global.css`), site metadata helpers and tests (`src/lib/site.ts`, `src/lib/site.test.ts`), health endpoint (`src/pages/api/health.ts`), favicon (`public/favicon.svg`), CI workflow (`.github/workflows/ci.yml`).
- No real club content, player data, photos, testimonials, pricing, benchmarks, or production usage data exist in the repo; do not fabricate them.

## Product Principles

1. **Volunteers first:** a non-technical volunteer doing manual data entry is the primary user; the admin flow must stay simple and fast enough that the public site stays current.
2. **Manual entry is the source of truth:** every standing and statistic is derived automatically from entered results and box scores; no third-party feed is required or assumed.
3. **Club-agnostic and self-hostable:** one deployment per club or league with no hard-coding; any amateur club or league can run it at low cost.
4. **Derived data stays consistent:** entering a result updates the league table, and entering match stats updates season aggregates, without duplicate manual calculation.
5. **Club data belongs to the club:** publish personal details and photos only with consent, keep real club content out of the open-source repo, and use fictional data for demos and tests.

## Accessibility & Inclusion

WCAG 2.2 AA is the target standard for both the public pages and the admin area (confirmed). Public pages must be mobile-friendly and usable without client-side JavaScript unless interactivity requires it, with semantic HTML, keyboard operability, visible focus, and sufficient color contrast.
