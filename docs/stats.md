# Stats engine

The stats engine lives in `src/lib/stats/` as pure TypeScript functions with no database or Worker
dependencies. The admin and public layers load raw rows from D1, map them to the engine's input
types, and call these functions. Everything is derived from completed match results and player box
scores — nothing is stored as a precomputed aggregate.

```ts
import {
  calculatePlayerSeasonStats,
  calculateStandings,
  calculateTeamSeasonStats,
} from "../lib/stats";
```

## Completed matches only

All three calculations ignore any match that is not `completed`, has a missing score, has a
non-integer or negative score, or pairs a team with itself. Scheduled, postponed, and cancelled
fixtures therefore have no effect on tables, form, or player totals.

## Team season stats

`calculateTeamSeasonStats({ matches, teamIds?, scoring?, formLength? })` returns one
`TeamSeasonStats` per team:

| Field            | Meaning                                                                                |
| ---------------- | -------------------------------------------------------------------------------------- |
| `played`         | Completed matches played                                                               |
| `won`            | Wins                                                                                   |
| `drawn`          | Draws                                                                                  |
| `lost`           | Losses                                                                                 |
| `goalsFor`       | Goals scored                                                                           |
| `goalsAgainst`   | Goals conceded                                                                         |
| `goalDifference` | `goalsFor - goalsAgainst`                                                              |
| `points`         | Sum of `pointsWin`, `pointsDraw`, or `pointsLoss` for each result                      |
| `cleanSheets`    | Matches in which the opponent scored zero goals                                        |
| `form`           | Last `formLength` (default 5) results, chronological oldest-first: `"W"`, `"D"`, `"L"` |

Scoring defaults to 3/1/0 and can be overridden with `scoring` (matching the season row's
`points_win`, `points_draw`, and `points_loss`). Teams listed in `teamIds` appear even with no
matches, and teams found only in completed matches are added automatically. Results are sorted by
`teamId`.

## Standings

`calculateStandings({ teams, matches, scoring?, tiebreakers?, playerMatchStats?, formLength? })`
returns `StandingsRow[]` sorted by rank with a 1-based `position` and all team season stats.

1. **Points first.** Teams are grouped by descending points.
2. **Tiebreakers in season order.** Each tied group applies the configured `tiebreakers` in order:
   - `goal_difference` (higher better)
   - `goals_scored` (higher better)
   - `head_to_head_points` (higher better)
   - `head_to_head_goal_difference` (higher better)
   - `head_to_head_goals_scored` (higher better)
   - `wins` (higher better)
   - `fewest_losses` (lower better)
   - `fair_play` (lower card points better)
3. **Head-to-head is scoped to the tied group.** Head-to-head criteria only count completed matches
   between the teams still tied in the current group and use the season's scoring values. If a
   criterion splits a group, remaining tiebreakers continue within each smaller tied group.
4. **Fair play.** Card points are `yellow_cards × 1 + red_cards × 3`, summed from
   `playerMatchStats` rows belonging to completed matches in the input. Lower totals rank higher.
5. **Deterministic fallback.** After all tiebreakers are exhausted, ties fall back to
   case-insensitive team name, then `teamId` ascending.

The default tiebreaker list (also stored in the schema as the default for `seasons.tiebreakers`) is
`goal_difference`, `goals_scored`, `head_to_head_points`, `head_to_head_goal_difference`, `wins`.

Standings do not store separate positions in the database: recalculating after a new result
automatically reflects the change.

## Player season stats

`calculatePlayerSeasonStats({ matches, stats })` aggregates per-match player box scores into one
`PlayerSeasonStats` per `playerId` and `teamId` pair (so a player who appears for two teams gets two
season lines), sorted by `playerId` then `teamId`:

- `appearances`: rows where `started` is true or `minutesPlayed > 0`
- `starts`: rows where `started` is true
- `minutesPlayed`, `goals`, `assists`, `yellowCards`, `redCards`, `goalsConceded`: summed
- `cleanSheets`: count of rows with `cleanSheet` true

Stats attached to matches that are not completed are ignored.

## Tests

The engine is covered by unit tests in `src/lib/stats/`:

- `team-stats.test.ts` — scoring, goals, clean sheets, form ordering/limits, filtering, team lists
- `standings.test.ts` — points/GD/GF ordering, every tiebreaker, head-to-head group scoping,
  configured order, fair play, fallback ordering, immutability
- `player-stats.test.ts` — appearances/starts rules, stat totals, multi-team seasons, filtering
- `tests/stats-integration.test.ts` — maps stored D1 schema rows into the engine and checks standings,
  team totals, player totals, and the `team_match_stats` view together
