# Lower League Manager → EmDash Plugin Plan

Status: implemented — see plugin repository and release v0.2.0
Created: 2026-12-16
Last updated: 2026-12-17
Baseline commit: `0e0cbd6`

Plugin repository: https://github.com/sbolen/emdash-plugin-lower-league-manager  
Plugin release: https://github.com/sbolen/emdash-plugin-lower-league-manager/releases/tag/v0.2.0

## Implementation status

The plugin was implemented as a separate native EmDash package
(`emdash-plugin-lower-league-manager`, plugin ID `lower-league-manager`) with:

- EmDash plugin storage and typed mutation layer for seasons, competitions,
  venues, teams, players, rosters, fixtures, box scores, live matches, and events
- Public JSON, CSV, ICS, branding, and live snapshot routes plus public Astro
  components/loaders
- Admin UI for all models, live console, crest uploads/media selection, league
  crest branding, and CSV exports
- Editor (role 40+) + Admin access for league management, Admin-only settings
- System/light/dark theme conventions shared with this project
- Host integration and migration documentation

The original plan below remains as the design reference for future changes.

## Goal

Build an EmDash plugin that brings Lower League Manager’s league-management and public
league-display features into an EmDash-powered Astro site.

The plugin should remain:

- Club-agnostic and self-hostable
- MIT licensed
- Manual-data-entry focused
- Mobile-friendly and accessible
- Consistent with Lower League Manager’s existing domain model and design system

## What EmDash Provides

EmDash is an open-source Astro CMS with an admin panel, content collections, media,
authentication, REST/MCP APIs, and a plugin system.

Two plugin formats are available:

| Format    | Runtime                        | Admin UI            | Distribution             | Best for                                      |
| --------- | ------------------------------ | ------------------- | ------------------------ | --------------------------------------------- |
| Sandboxed | Isolated sandbox runner        | Block Kit (JSON UI) | Registry or npm          | Hooks, routes, storage, simple admin pages    |
| Native    | Same process as the Astro site | React or Block Kit  | npm + `astro.config.mjs` | Rich admin pages, Astro components, fragments |

### Key Plugin Capabilities

- Plugins can react to content/media/lifecycle hooks, store data, expose settings, add admin
  pages/widgets, serve API routes, and call external APIs.
- Plugin API routes mount at:
  `/_emdash/api/plugins/<plugin-slug>/<route-name>`
- Routes are authenticated and permission-checked by default. Public routes must be explicitly
  marked `public: true`.
- Raw responses can serve JSON, text, CSV, or bytes with limited response headers. They must not
  serve active same-origin HTML, JavaScript, or CSS.
- Sandboxed plugins use Block Kit for admin UI and cannot serve arbitrary public Astro routes.
- Native plugins can ship React admin pages, Portable Text rendering components, and
  `page:fragments` scripts/HTML.
- EmDash plugins do **not** automatically register arbitrary public Astro routes such as
  `/table`, `/fixtures`, or `/live/[id]`. Public HTML routes belong to the Astro theme.
- Plugin storage uses declared document collections with indexed queries and pagination, plus a
  per-plugin key-value store (`ctx.kv`) and settings (`ctx.settings`).

## Recommended Architecture

Use a **native EmDash plugin** plus a small, documented theme integration layer.

### Why Native

Lower League Manager needs:

- Full admin workflows (CRUD, rosters, box scores, live console)
- Public Astro display components with the LMM design system
- Media/crest integration
- Live polling endpoints
- Optional MCP tools for agent-driven updates

Block Kit is a good fit for simple forms and tables but would be awkward for the box-score grid,
live console, and rich public components. Native React admin pages and Astro rendering components
are the better fit.

### Public Route Strategy

The plugin will ship:

1. **Admin pages** inside EmDash
2. **Public Astro components** (league table, fixtures, teams, stats, live scoreboard/timeline)
3. **Plugin JSON/raw API routes** for live data, tables, CSV exports, and crest/media lookup
4. **A small theme route layer** for dynamic pages such as:
   - `/table`
   - `/fixtures`
   - `/teams` and `/teams/[slug]`
   - `/players` and `/players/[slug]`
   - `/player-stats`, `/team-stats`
   - `/live/[id]`

Dynamic route files can be thin wrappers around exported plugin components and loaders. A
companion EmDash starter theme can include these routes by default.

### Data Storage

Recommended default: **EmDash plugin storage (`ctx.storage` + `ctx.kv`)**.

Reasons:

- Portable across EmDash’s D1 and Postgres adapters
- Avoids conflicts with host site tables and migration lifecycle
- LMM’s stats engine already computes standings and aggregates from fetched match rows in
  TypeScript; it does not depend on SQL joins
- Plugin storage supports indexed queries, pagination, batch writes, conditional updates, and
  count queries
- Crest images should use EmDash’s media library rather than storing large binary blobs in plugin
  JSON documents

Alternative: reuse LMM’s D1 schema directly through a native plugin and `cloudflare:workers` env
bindings. Faster initially, but Cloudflare-specific and introduces migration ownership issues.

## Open Decisions

Recommended defaults are listed first.

1. **Scope**
   - Recommended: full management plugin (admin + public display + live matchday)
   - Alternative: display-only plugin reading league data entered elsewhere
2. **Plugin format**
   - Recommended: native plugin
   - Alternative: sandboxed plugin with reduced features
3. **Storage**
   - Recommended: EmDash plugin storage + media library
   - Alternative: reuse existing D1 schema
4. **Repository layout**
   - Recommended: separate package/repository for plugin distribution, sharing pure logic from LMM
     under MIT attribution
   - Alternative: add a workspace package inside this repo
5. **Platform target**
   - Recommended: portable where possible (D1 + Postgres through EmDash)
   - Alternative: Cloudflare-only optimizations
6. **Package manager**
   - EmDash examples use pnpm; current LMM repo uses npm. Pick one for the plugin repo.

## Plugin Identity and Package Sketch

Suggested unscoped plugin ID: `lower-league-manager`

Suggested package name: `@<scope>/emdash-plugin-lower-league-manager`

Possible structure:

```text
emdash-plugin-lower-league-manager/
├── emdash-plugin.jsonc           # if sandboxed metadata is ever needed
├── package.json                  # native exports, peer dependency on emdash
├── src/
│   ├── index.ts                  # descriptor factory + createPlugin() + definePlugin()
│   ├── admin/                    # React admin pages/widgets
│   ├── components/               # Astro public components
│   ├── routes/                   # API route handlers
│   ├── lib/
│   │   ├── stats/                # ported pure stats engine
│   │   ├── validation.ts         # ported form/value helpers
│   │   ├── storage.ts            # collection schemas, queries, pagination
│   │   ├── csv.ts                # CSV exports
│   │   └── live.ts               # live snapshot helpers
│   └── types.ts
├── tests/
└── README.md                     # install, theme route setup, permissions
```

Native plugin essentials:

- Export a descriptor factory for `astro.config.mjs` with matching `id` and `version`
- Export named `createPlugin()` that returns `definePlugin({ ... })`
- Keep plugin ID unscoped and kebab-case
- Register in `astro.config.mjs` under `plugins: [...]`
- Add matching `admin` entrypoints/declarations for React pages and Portable Text components

## Data Model Mapping

Map LMM tables to EmDash plugin collections:

| LMM concept          | Plugin storage collection / mechanism | Notes                                         |
| -------------------- | ------------------------------------- | --------------------------------------------- |
| `seasons`            | `seasons`                             | Current-season flag, scoring, tiebreakers     |
| `competitions`       | `competitions`                        | League/cup/friendly, season reference         |
| `competition_teams`  | `competition_memberships`             | Composite uniqueness enforced in plugin logic |
| `venues`             | `venues`                              | Optional home venue per team                  |
| `teams`              | `teams`                               | Optional crest media reference                |
| `team_crests`        | EmDash media library                  | Store media ID/URL on team record             |
| `players`            | `players`                             | Photo consent controls, active flag           |
| `squad_members`      | `squad_members`                       | Season/team/player relation, shirt number     |
| `matches`            | `matches`                             | Fixture, status, final score, venue           |
| `player_match_stats` | `player_match_stats`                  | Box-score rows per match/player               |
| `match_live_state`   | `live_matches`                        | Live score, started/updated timestamps        |
| `match_events`       | `match_events`                        | Goals, penalties, cards, assists              |
| Admin sessions       | EmDash auth                           | Replace LMM’s single-password auth/session    |

Storage indexes should follow query patterns:

- Matches by competition, season, team, and kickoff
- Players by team/season/roster
- Events by match and minute
- Live matches by match ID or status
- Teams by slug; competitions/seasons by slug

Add pagination helpers that drain all pages when the stats engine needs the full dataset.

## Public Component Surface

Native plugin components to port from LMM:

- `LeagueTable`
- `FixturesTable`
- `TeamsDirectory`
- `TeamProfile`
- `PlayersDirectory`
- `PlayerProfile`
- `PlayerStatsTable`
- `TeamStatsTables`
- `LiveMatchScoreboard`
- `LiveEventTimeline`

Expose JSON/raw routes for:

- Live match snapshot/polling
- Public standings, fixtures, player stats, team stats
- CSV variants
- Any data required by client-side sorting/filtering if not server-rendered

Crests use EmDash media URLs. If a dedicated image endpoint is needed, it must be implemented as a
raw binary response route or served by the host media layer.

## Phased Delivery

### Phase 1 — Foundation and Read-Only Display

Deliverables:

- Native plugin scaffold and descriptors
- Storage collection definitions and query helpers
- Port `src/lib/stats/`, validation helpers, and existing unit tests
- Read-only API routes
- Public Astro components for:
  - League table
  - Fixtures and results
  - Teams directory / team profile
  - Player directory / profile
  - Player stats
  - Team stats
- Plugin settings page
- Basic README with installation and theme route examples

Acceptance:

- Plugin loads in a fresh EmDash site
- Data can be seeded/created in storage
- Components render tables and profiles from plugin data
- Stats tests match LMM results

### Phase 2 — Admin Management

Deliverables:

- React admin pages for:
  - Seasons
  - Competitions and memberships
  - Venues
  - Teams and crest selection via EmDash media
  - Players and photo consent rules
  - Season rosters
  - Fixtures/results
  - Player box scores
- CSV exports
- Permission checks and validation parity with LMM
- Optional MCP tools for safe league operations (read/write, with destructive flags where needed)

Acceptance:

- A volunteer can run an entire season from EmDash admin
- Entering results updates public tables/stats automatically
- Box-score entry validates minutes, cards, clean sheets, and goals

### Phase 3 — Live Matchday and Distribution

Deliverables:

- Admin live console (start, add event, undo event, finish/cancel)
- Public live scoreboard/timeline component with polling
- Public live JSON route
- Theme route wrappers for dynamic `/live/[id]` and profile pages
- Registry/npm packaging documentation
- Optional starter theme example
- Final accessibility/responsive verification

Acceptance:

- Live score and timeline update on public page
- Completed matches stop polling and show final copy
- Mobile touchline workflow is usable at 390px and 320px

## Testing Strategy

- Port existing Vitest coverage for stats, validation, crest helpers, and timeline formatting
- Add storage-query/pagination tests
- Add native plugin route tests for auth/public behavior where supported
- Add component smoke tests or Astro rendering checks
- Add a manual integration checklist for an EmDash host site:
  - Install/register plugin
  - Create season, teams, fixture
  - Enter result and verify table
  - Upload crest and verify public rendering
  - Run live match start → event → poll → finish
  - Verify CSV exports and permissions

## Risks and Constraints

- **Public route injection limitation**: EmDash plugins cannot register arbitrary public HTML routes; theme route wrappers or a starter theme are required for full LMM URL parity.
- **Native plugin trust**: native plugins run with host process access; document installation and trust clearly.
- **Storage query constraints**: plugin storage queries require declared indexes and max 100 items per page; drain cursors for stats computations.
- **Media/binary handling**: crests and images should use EmDash media rather than JSON blobs; verify public media URLs and caching behavior in the host theme.
- **Auth migration**: replace LMM’s single admin password/session model with EmDash authentication and permissions.
- **Licensing**: LMM is MIT; new plugin remains MIT with attribution. Do not copy GPL/AGPL code.
- **American English**: keep UI copy, docs, comments, and identifiers consistent with LMM conventions.

## New-Session Starting Checklist

1. Read this plan and `README.md` / `docs/` for LMM domain behavior.
2. Decide open questions above (recommended defaults are ready to use).
3. Create a fresh EmDash site for testing and inspect current plugin API versions in its installed
   `emdash` package.
4. Scaffold the native plugin package and implement Phase 1 storage + pure stats port first.
5. Add one read-only API route and one public Astro component; verify end-to-end in the test site
   before expanding.

## Reference Links

- EmDash: https://emdashcms.com/
- EmDash repository: https://github.com/emdash-cms/emdash
- EmDash Workers guide: https://developers.cloudflare.com/workers/framework-guides/web-apps/emdash/
- EmDash plugin overview:
  https://github.com/emdash-cms/emdash/tree/main/docs/src/content/docs/plugins
