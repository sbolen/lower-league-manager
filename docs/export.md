# CSV exports

League, team, player, fixture, roster, and club reference data can be downloaded as CSV files.

## Public CSV downloads

Public pages include **Export CSV** links that preserve the page's current filters:

- `/table` → `/api/public/standings.csv?season=<slug>&competition=<slug>`
- `/fixtures` → `/api/public/fixtures.csv?season=<slug>&team=<slug>&opponent=<slug>`
- `/player-stats` → `/api/public/player-stats.csv?season=<slug>&competition=<slug>`
- `/league-stats` → `/api/public/league-player-stats.csv?season=<slug>`
- `/team-stats` → `/api/public/team-stats.csv?season=<slug>&competition=<slug>`

These endpoints expose only public league data, accept the same query parameters as their pages,
and send `cache-control: public, max-age=60`. League-scoped public pages under `/l/<league-slug>/`
prefix the same CSV and JSON paths with the league base path.

## Admin exports

Sign in and open `/admin/export` (also in the **Export** nav item). It exports the selected season /
competition plus club reference data:

| Dataset            | Endpoint                         | Notes                                                       |
| ------------------ | -------------------------------- | ----------------------------------------------------------- |
| League table       | `/admin/export/standings.csv`    | Position, results, goals, points, clean sheets, form        |
| Fixtures & results | `/admin/export/fixtures.csv`     | Every match in the selected season                          |
| Player stats       | `/admin/export/player-stats.csv` | Season totals from box scores                               |
| Team stats         | `/admin/export/team-stats.csv`   | Team season table                                           |
| Rosters            | `/admin/export/rosters.csv`      | Season squads with shirt numbers and player slugs           |
| Players            | `/admin/export/players.csv`      | Includes inactive players, bio, photo URL, and consent flag |
| Teams              | `/admin/export/teams.csv`        | Names, slugs, short names, home venues, notes               |
| Venues             | `/admin/export/venues.csv`       | Names, slugs, addresses, notes                              |

Admin exports require a signed-in league admin session (the `/admin` middleware protects them),
are scoped to the signed-in league, and are sent with `cache-control: no-store`. Files include
admin-only fields such as notes, inactive players, and photo consent flags — keep them private.

## Format details

- UTF-8 with a BOM (`\uFEFF`) at the start so Excel detects accented and non-ASCII names correctly.
- RFC 4180 quoting for commas, quotes, newlines, and leading/trailing whitespace.
- CRLF line endings and a trailing newline.
- Numeric cells (including negative goal differences and blank scores) remain numbers/empty cells.
- Text cells that start with `=`, `+`, `-`, `@`, tab, or carriage return are prefixed with an
  apostrophe to prevent spreadsheet formula injection.
- Filenames include the dataset, season/competition slugs, and UTC date, for example
  `lower-league-manager_2026-fall_4th-division_standings_2026-12-16.csv`.

CSV files open directly in Excel, Google Sheets, Numbers, and LibreOffice. A multi-sheet Excel
`.xlsx` workbook export is a planned later enhancement (low priority).

The serializers live in `src/lib/export/csv.ts` and `src/lib/export/tables.ts` with unit tests in
`src/lib/export/*.test.ts`.
