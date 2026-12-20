# Database

Lower League Manager stores all data in Cloudflare D1 (SQLite), bound to the Worker as `DB`. The
schema is managed with numbered SQL migrations in [`migrations/`](../migrations). There are no
stored season-aggregate or standings tables: those are derived from results and box scores so
data cannot drift.

## Migration workflow

Create a new migration (using the next number automatically):

```sh
npm run db:migrate:create -- add_example_table
```

Edit the generated file in `migrations/`, then apply it locally:

```sh
npm run db:migrate:local
```

This runs `cf d1 migrations apply <LOCAL_DATABASE_ID> --local` against the same local SQLite state
used by `npm run dev` (`.cloudflare/state/`). Additional `cf` arguments can be passed through after
`--`, for example `npm run db:migrate:local -- --persist-to ./tmp-state`. Never edit a migration
that has already been applied; add a new numbered migration instead.

To apply migrations to the remote Cloudflare database, find the database ID with `npx cf d1 list`
and run:

```sh
npx cf d1 migrations apply <DATABASE_ID>
```

`npm test` applies every migration to an in-memory SQLite database with Node's `node:sqlite`
module and verifies constraints and the `team_match_stats` view (see
[`tests/schema.test.ts`](../tests/schema.test.ts)). No database server or credentials are needed
for tests.

## Conventions

- Primary keys are integer rowids (`INTEGER PRIMARY KEY AUTOINCREMENT`); public URLs use unique
  `slug` columns so URLs stay readable and club-agnostic.
- Dates without a time use ISO-8601 calendar dates (`YYYY-MM-DD`); timestamps use ISO-8601 UTC
  strings (`YYYY-MM-DDTHH:MM:SS.sssZ`). `kickoff_at` stores the local wall-clock kickoff time
  entered by an admin as ISO-8601 without an offset (`YYYY-MM-DDTHH:MM:SS`); fixture feeds will pair
  it with the deployment's timezone in a later milestone.
- Booleans are `INTEGER` 0/1 with `CHECK` constraints.
- Foreign keys are declared with explicit delete behavior and enforced by D1.
- `updated_at` columns default to the insert time; the application updates them on edits.

## Tables

### `leagues`

A tenant/workspace for one league, added in `0008_league_platform.sql`. The seeded row `id = 1`
(`default-league`) owns all pre-existing data and stays active for legacy installs.

| Column                                                          | Notes                                                     |
| --------------------------------------------------------------- | --------------------------------------------------------- |
| `id`                                                            | Primary key                                               |
| `name`, `slug`                                                  | Display name and unique public slug (`/l/<slug>/`)        |
| `short_name`, `timezone`                                        | Optional compact name and league timezone (`UTC` default) |
| `plan`                                                          | Plan identifier; defaults to `standard`                   |
| `subscription_status`                                           | `trialing`, `active`, `past_due`, `unpaid`, or `canceled` |
| `trial_ends_at`, `current_period_end`                           | ISO timestamps for trial expiry and paid period end       |
| `billing_email`, `stripe_customer_id`, `stripe_subscription_id` | Billing contact and optional Stripe links                 |

### `seasons`

A season or playing year. Carries the scoring and tiebreaker configuration applied to every
competition in that season.

| Column                                     | Notes                                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                       | Primary key                                                                                                                                   |
| `league_id`                                | Owning league (defaults to `1`); one current season per league via a partial unique index on `(league_id)` where `is_current = 1`             |
| `name`, `slug`                             | Display name and unique URL slug                                                                                                              |
| `start_date`, `end_date`                   | Optional ISO dates; `start_date <= end_date` when both are set                                                                                |
| `is_current`                               | 0/1; a partial unique index allows only one current season per league                                                                         |
| `points_win`, `points_draw`, `points_loss` | Scoring values; defaults `3`, `1`, `0`                                                                                                        |
| `tiebreakers`                              | JSON array applied after points; defaults to `["goal_difference","goals_scored","head_to_head_points","head_to_head_goal_difference","wins"]` |

Allowed tiebreaker keys: `goal_difference`, `goals_scored`, `head_to_head_points`,
`head_to_head_goal_difference`, `head_to_head_goals_scored`, `wins`, `fewest_losses`, `fair_play`.
The default order already matches points → goal difference → goals scored → head-to-head points →
head-to-head goal difference → wins.

### `competitions`

A league division, cup, or friendly competition belonging to one season.

| Column                         | Notes                                                     |
| ------------------------------ | --------------------------------------------------------- |
| `id`                           | Primary key                                               |
| `season_id`                    | References `seasons(id)`; deletes cascade                 |
| `name`, `slug`                 | Unique within the season                                  |
| `kind`                         | `league` (default), `cup`, or `friendly`                  |
| `description`, `display_order` | Optional notes and ordering among a season's competitions |

### `venues`

Physical grounds or locations for fixtures.

| Column                                                                       | Notes                           |
| ---------------------------------------------------------------------------- | ------------------------------- |
| `id`                                                                         | Primary key                     |
| `league_id`                                                                  | Owning league (defaults to `1`) |
| `name`, `slug`                                                               | Display name and unique slug    |
| `address_line1`, `address_line2`, `city`, `region`, `postal_code`, `country` | Optional address fields         |
| `notes`                                                                      | Optional free text              |

### `teams`

A club or team — the deployment's own teams and division opponents are stored the same way, with no
hard-coded club identity.

| Column          | Notes                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| `id`            | Primary key                                                               |
| `league_id`     | Owning league (defaults to `1`)                                           |
| `name`, `slug`  | Display name and unique slug                                              |
| `short_name`    | Optional 1–12 character abbreviation for compact tables                   |
| `home_venue_id` | Optional reference to `venues(id)`; set to `NULL` if the venue is deleted |
| `notes`         | Optional free text                                                        |

### `team_crests`

Optional club crest image per team, added in `0006_team_crests.sql`.

| Column       | Notes                                                                             |
| ------------ | --------------------------------------------------------------------------------- |
| `team_id`    | Primary key; references `teams(id)` with cascade delete                           |
| `mime_type`  | `image/png`, `image/jpeg`, or `image/webp` (validated from file bytes by the app) |
| `image`      | Image bytes (`BLOB`, max 1 MB enforced by the admin upload)                       |
| `updated_at` | Last upload timestamp; used as a version query string on public URLs              |

Crests are served from `/crests/[team_id]` with `nosniff`; versioned `?v=` URLs use a one-year
immutable public cache, while unversioned requests cache for five minutes. Deletion removes the
crest via cascade.

### `competition_teams`

Which teams participate in each competition/division. Composite primary key
`(competition_id, team_id)`; deleting a competition or team removes its entries.

### `players`

Public player profiles.

| Column                    | Notes                                                            |
| ------------------------- | ---------------------------------------------------------------- |
| `id`                      | Primary key                                                      |
| `league_id`               | Owning league (defaults to `1`)                                  |
| `first_name`, `last_name` | Required legal/display names                                     |
| `display_name`            | Optional preferred name for public display                       |
| `slug`                    | Unique profile slug                                              |
| `position`                | `GK`, `DF`, `MF`, `FW`, or `NULL`                                |
| `nationality`             | Optional ISO 3166-1 alpha-2 country code or UK home-nation code  |
| `photo_url`               | Optional; **requires `photo_consent = 1`** (enforced by `CHECK`) |
| `photo_consent`           | 0/1, defaults to `0`; set only after an admin confirms consent   |
| `bio`                     | Optional short biography                                         |
| `is_active`               | 0/1, defaults to `1`                                             |

Public pages must only show a photo when `photo_url` is present and `photo_consent = 1`, and
must follow the consent guidance in [PRODUCT.md](../PRODUCT.md) — especially for youth players.

### `squad_members`

Season roster entries linking a player to a team for a season, with an optional shirt number.

- Composite primary key `(season_id, team_id, player_id)`.
- `shirt_number` is optional, 1–99, and unique per team and season when present (partial unique
  index, so multiple unnumbered players are allowed).
- Deleting a season, team, or player cascades to its roster entries.

### `matches`

Fixtures and results in one table. A fixture becomes a result when it is marked `completed`.

| Column                         | Notes                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `id`                           | Primary key                                                                                            |
| `competition_id`               | References `competitions(id)`; deletes cascade                                                         |
| `matchweek`                    | Optional positive integer                                                                              |
| `home_team_id`, `away_team_id` | References `teams(id)`; must differ                                                                    |
| `venue_id`                     | Optional reference to `venues(id)`; set to `NULL` if the venue is deleted                              |
| `kickoff_at`                   | ISO-8601 date-time                                                                                     |
| `status`                       | `scheduled` (default), `completed`, `postponed`, or `cancelled` (legacy token displayed as "Canceled") |
| `home_score`, `away_score`     | Non-negative integers; required for `completed` and must be `NULL` for every other status              |
| `notes`                        | Optional free text                                                                                     |

### `player_match_stats`

One row per player per match, keyed by `(match_id, player_id)` — the manually entered box score.

| Column                      | Notes                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| `match_id`, `player_id`     | Primary key; both cascade on delete                                                             |
| `team_id`                   | Which side the player appeared for; a trigger enforces that it is the match's home or away team |
| `started`                   | 0/1                                                                                             |
| `minutes_played`            | Non-negative integer                                                                            |
| `goals`, `assists`          | Non-negative integers                                                                           |
| `yellow_cards`, `red_cards` | Non-negative integers                                                                           |
| `clean_sheet`               | 0/1 (goalkeeper/team clean-sheet credit)                                                        |
| `goals_conceded`            | Non-negative integer (goalkeeper)                                                               |

Season appearances (any row with `started = 1` or `minutes_played > 0`) and other season aggregates
are calculated from these rows by the stats engine rather than stored.

### `team_match_stats` (view)

A derived view, not a stored table. It produces two rows per completed match (home and away) with:

`match_id`, `season_id`, `competition_id`, `team_id`, `opponent_team_id`, `is_home`, `goals_for`,
`goals_against`, `goal_difference`, `result` (`win`/`draw`/`loss`), `points`, and `clean_sheet`.

`points` uses the season's `points_win`/`points_draw`/`points_loss`, and `clean_sheet` is `1` when
`goals_against = 0`. Because the view is derived, entering or editing a result — or changing a
season's scoring values — updates team match stats and all downstream team aggregates automatically.
Scheduled, postponed, and canceled fixtures are excluded.

### `admin_sessions`

D1-backed admin sessions added in `0002_admin_auth.sql`. Only a SHA-256 hash of the session token is
stored; the raw token lives in a signed, HttpOnly, SameSite=Lax cookie. Expired sessions are removed
when new sessions are created or when an expired cookie is presented.

| Column       | Notes                                                 |
| ------------ | ----------------------------------------------------- |
| `token_hash` | Primary key (SHA-256 of the session token, base64url) |
| `created_at` | Session creation timestamp                            |
| `expires_at` | Expiry timestamp (sessions last 14 days)              |

### `admin_login_attempts`

Tracks failed admin sign-in attempts per hashed client IP for rate limiting: after 5 failed attempts
within 15 minutes, sign-in is paused for that client until the window passes. Older rows are pruned
when new failures are recorded.

| Column         | Notes                                              |
| -------------- | -------------------------------------------------- |
| `id`           | Primary key                                        |
| `identifier`   | Hashed client identifier (`ip:<sha256 base64url>`) |
| `succeeded`    | 0/1                                                |
| `attempted_at` | Attempt timestamp                                  |

### `match_live_state`

Added in `0003_live_matchday.sql`. One row exists per in-progress match; its presence marks the
match as live on admin and public pages. While a match is live, `matches.status` remains `scheduled`
and scores stay `NULL`, so standings and season stats ignore it until it is finished.

| Column                     | Notes                                                     |
| -------------------------- | --------------------------------------------------------- |
| `match_id`                 | Primary key; references `matches(id)` with cascade delete |
| `home_score`, `away_score` | Current live goals, non-negative integers (default 0)     |
| `started_at`, `updated_at` | Live session timestamps                                   |

Finishing a live match copies the live scores into `matches`, sets `status = 'completed'`, and
deletes the `match_live_state` row. Canceling deletes the live row, its events, and its live
player stats.

### `match_events`

Manual matchday timeline for live matches, added in `0003_live_matchday.sql`.

| Column              | Notes                                                                            |
| ------------------- | -------------------------------------------------------------------------------- |
| `id`                | Primary key                                                                      |
| `match_id`          | References `matches(id)`; cascade delete                                         |
| `team_id`           | References `teams(id)`; a trigger enforces that the team is playing in the match |
| `player_id`         | Optional reference to `players(id)`; `NULL` for team-only events                 |
| `related_player_id` | Optional assist provider for goal events (different from scorer)                 |
| `event_type`        | `goal`, `penalty_scored`, `penalty_saved`, `yellow_card`, or `red_card`          |
| `minute`            | 0–150                                                                            |
| `created_at`        | Entry timestamp                                                                  |

Recording a goal updates the live score and the scorer's/assister's `player_match_stats` row in the
same D1 batch; cards update the player's yellow/red card totals. Events remain as the match timeline
after the match is finished.

### `users`

League and club accounts added in `0008_league_platform.sql`.

| Column          | Notes                                         |
| --------------- | --------------------------------------------- |
| `id`            | Primary key                                   |
| `email`         | Unique, case-insensitive sign-in email        |
| `name`          | Display name                                  |
| `password_hash` | PBKDF2-SHA256 hash produced by `hashPassword` |
| `is_active`     | 0/1; inactive accounts cannot sign in         |

### `user_sessions`

Server-side record of signed user sessions. Only the SHA-256 hash of the session token is stored;
the raw token lives in the signed, HttpOnly cookie. Each session is bound to one user and one
active league.

### `league_memberships` and `team_assignments`

- `league_memberships (league_id, user_id, role)` — `role` is `owner`, `admin`, or `volunteer`.
- `team_assignments (team_id, user_id)` — links club volunteers to the teams they can submit reports
  for. Deleting a team or user removes the assignment.

### `match_submissions`

Club volunteer matchday reports, unique per `(match_id, team_id)`, kept separate from official data
until reviewed. Stores proposed `home_score`, `away_score`, `status` (`pending`, `approved`,
`rejected`), optional `review_note`, submitter/reviewer ids, and timestamps. Triggers verify the
submitting team participates in the match. Approval sets the match completed with the reported
score, replaces that team's `player_match_stats` rows, and marks the submission approved in one
batch; rejection only records the note and status.

### `match_submission_player_stats`

Proposed player box-score rows for a submission, keyed by `(submission_id, player_id)`, mirroring
the `player_match_stats` stat columns. They are copied into `player_match_stats` when the report is
approved.

## Entity relationships

- A **league** owns many **seasons**, **venues**, **teams**, **players**, **accounts**
  (memberships), and **subscriptions** (columns on the league row).
- A **season** has many **competitions**; each competition has many **competition teams** entries
  linking to **teams**, and many **matches**.
- A **match** belongs to one competition, references a home **team**, an away **team**, and an
  optional **venue**.
- A **season** has many **squad members** entries linking a **player** to a **team** with an
  optional shirt number.
- A **match** has many **player match stats** rows, each linking one **player** and the **team**
  they played for in that match.
- A **match** and **team** can have one **match submission** with many proposed player stats rows;
  volunteers are linked to teams through **team assignments**.
- **Teams** may reference a home **venue**.
- `team_match_stats` is a view over completed **matches**, **competitions**, and **seasons**.

Matches access their season through `competitions.season_id`; season-level scoring and tiebreaker
settings therefore apply uniformly to every competition in that season, and league scoping flows
from seasons to competitions to matches and stats.
