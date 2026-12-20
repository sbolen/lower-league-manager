# Public site

Public pages are server-rendered from D1 through `src/lib/public-data.ts` and the pure stats engine
in `src/lib/stats/`. They work without client-side JavaScript; the only browser script enhances
tables with click-to-sort column headings.

## Routes

| Route             | Description                                                                  |
| ----------------- | ---------------------------------------------------------------------------- |
| `/`               | Home page with live matches, league snapshot, public links, and toolkit info |
| `/live`           | List of matches currently in progress                                        |
| `/live/[id]`      | Live Match Center with auto-refreshing score and event timeline              |
| `/table`          | Sortable league table with configurable columns                              |
| `/fixtures`       | Season fixture calendar, filterable by team and opponent/matchup             |
| `/fixtures.ics`   | Calendar subscription feed (ICS) for the same season/team/opponent filters   |
| `/teams`          | All teams with crests, short names, home venues, and season competitions     |
| `/teams/[slug]`   | Team profile: crest, details, squad roster, and fixtures/results             |
| `/crests/[id]`    | Team crest image (PNG/JPEG/WebP; cached, versioned by upload time)           |
| `/players`        | Season squad rosters and the active player directory                         |
| `/players/[slug]` | Public player profile and squad history                                      |
| `/player-stats`   | Per-season player statistics table for one competition                       |
| `/league-stats`   | League-wide player totals across every competition in the selected season    |
| `/team-stats`     | Team season table and completed match results                                |

## Multi-league public sites

Every league in the platform has its own public site under `/l/<league-slug>/...`, using the same
routes as above (for example `/l/cascade-metro/table` and `/l/cascade-metro/league-stats`).
Middleware resolves the league from the path, rewrites to the normal route, and prefixes navigation,
API, CSV, and calendar links with the league base path. The seeded Default League stays at the root
routes (`/table`, `/fixtures`, ...) for backwards compatibility. Data queries are scoped by
`league_id`, and live match snapshots are checked against the requested league.

Season and competition selection uses query parameters with public slugs, for example:

```text
/table?season=2026-fall&competition=4th-division
```

When omitted, pages default to the current season (or the most recent season) and the first
league competition in that season, falling back to the first competition if no league exists.

## League table

- Standings are calculated by `calculateStandings` from completed results and the season's scoring
  and tiebreaker configuration. No standings are stored.
- Columns can be shown or hidden with the "Choose columns" form on `/table`. The selection is
  encoded in the URL as `columns_submitted=1` plus repeated `columns=<key>` parameters.
- Column headings are buttons with `aria-sort` state and sort the rendered rows client-side without
  reloading the page. The script is in `src/scripts/table-sort.ts` and is loaded by
  `BaseLayout.astro`.

## Fixtures and calendar feed

`/fixtures` lists every match in the selected season with kickoff time, competition, home and away
teams, score/status, and venue. Filters:

- `season` — season slug
- `team` — team slug: matches involving that team
- `opponent` — team slug: when combined with `team`, only matches between the two teams; when used
  alone, matches involving that opponent

The "Subscribe to calendar (.ics)" link points to `/fixtures.ics` with the same filters. The feed
emits one 2-hour VEVENT per match using the stored local kickoff time as a floating calendar time;
pairing with a deployment timezone is planned for later.

## Public JSON endpoints

Same-origin JSON endpoints expose the same derived data and accept the same query parameters:

| Endpoint                          | Response                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `/api/public/standings`           | Season, competition, scoring values, and `standings` rows                    |
| `/api/public/player-stats`        | Season, competition, and aggregated `players` rows                           |
| `/api/public/league-player-stats` | League, season, and `players` rows aggregated across all competitions        |
| `/api/public/team-stats`          | Season, competition, `teams` standings rows, and completed `results`         |
| `/api/public/fixtures`            | Season, applied team/opponent filters, and `matches` rows                    |
| `/api/public/matches/[id]/live`   | Live/completed match snapshot: score, status, teams, and events (`no-store`) |

Responses use `cache-control: public, max-age=60`; missing season/competition data returns `404`
with an `error` message. Add `?season=<slug>&competition=<slug>` (or `?team=<slug>&opponent=<slug>`
for fixtures) to select a context.

CSV variants of these datasets are available at `/api/public/standings.csv`,
`/api/public/fixtures.csv`, `/api/public/player-stats.csv`, `/api/public/league-player-stats.csv`,
and `/api/public/team-stats.csv` with the same query parameters, and the public tables/fixtures
pages include **Export CSV** links.
Admin-only exports live under `/admin/export`; see [export.md](./export.md).

## Live matchday

While an admin runs the live console, the match has a `match_live_state` row. The home page shows a
**Live now** banner, `/live` lists in-progress matches, and the fixture table shows **Live 1–0** with
a link to `/live/[id]`. The live match page server-renders the current score and timeline, then
polls `/api/public/matches/[id]/live` every 12 seconds (also on tab focus) and updates the score,
status, and event timeline without a full reload.

Team crests, when uploaded from the admin team page, appear centered above each club name on the
live scoreboard in both the public Match Center and the admin live console.

Live matches do not affect league tables or season statistics until the admin finishes the match,
which marks it `completed` and copies the final score into the match record. Completed matches keep
their event timeline on the same page.

## Club crests

Teams may optionally have a crest image uploaded from the admin team edit page (PNG, JPEG, or
WebP, up to 1 MB and 2048 px per side). Public team links append a `?v=<updated_at>` version and
crests are served by `/crests/[id]` with a one-year immutable cache for versioned requests (five
minutes without a version), so replacing a crest refreshes browsers. The team profile shows the
crest beside the team name, and the teams directory shows a small lazy-loaded crest thumbnail.

## Privacy and content rules

- Only active players (`is_active = 1`) appear in public player lists, profiles, and rosters.
- A player's `photo_url` is only exposed when `photo_consent = 1`; otherwise the public profile
  returns `null` for the photo.
- Public pages never expose admin notes, private operational fields, or admin-only routes.
- All displays are club-agnostic; club identities come only from data entered in the deployment's
  database.
