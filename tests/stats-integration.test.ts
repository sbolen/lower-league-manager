import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  calculatePlayerSeasonStats,
  calculateStandings,
  calculateTeamSeasonStats,
  type MatchInput,
  type PlayerMatchStatsInput,
  type TeamInput,
} from "../src/lib/stats";
import { parseTiebreakersJson, type TiebreakerKey } from "../src/lib/validation";

const migrationsDir = fileURLToPath(new URL("../migrations", import.meta.url));
const migrationFiles = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

function createDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  for (const file of migrationFiles) {
    db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return db;
}

function insert(db: DatabaseSync, sql: string, ...params: Array<string | number | null>): number {
  return Number(db.prepare(sql).run(...params).lastInsertRowid);
}

describe("stats engine against the database schema", () => {
  it("derives standings, team stats, and player stats from stored rows", () => {
    const db = createDatabase();
    const seasonId = insert(
      db,
      "INSERT INTO seasons (name, slug, is_current) VALUES ('2026 Fall', '2026-fall', 1)",
    );
    const competitionId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug) VALUES (?, '4th Division', '4th-division')",
      seasonId,
    );
    const riversideId = insert(
      db,
      "INSERT INTO teams (name, slug) VALUES ('Riverside Athletic', 'riverside-athletic')",
    );
    const harborId = insert(
      db,
      "INSERT INTO teams (name, slug) VALUES ('Harbor City', 'harbor-city')",
    );
    const northsideId = insert(
      db,
      "INSERT INTO teams (name, slug) VALUES ('Northside FC', 'northside-fc')",
    );
    for (const teamId of [riversideId, harborId, northsideId]) {
      insert(
        db,
        "INSERT INTO competition_teams (competition_id, team_id) VALUES (?, ?)",
        competitionId,
        teamId,
      );
    }

    const match1 = insert(
      db,
      `INSERT INTO matches
         (competition_id, matchweek, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
       VALUES (?, 1, ?, ?, '2026-09-01T18:00:00', 'completed', 2, 0)`,
      competitionId,
      riversideId,
      harborId,
    );
    insert(
      db,
      `INSERT INTO matches
         (competition_id, matchweek, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
       VALUES (?, 2, ?, ?, '2026-09-08T18:00:00', 'completed', 1, 1)`,
      competitionId,
      harborId,
      northsideId,
    );
    insert(
      db,
      `INSERT INTO matches
         (competition_id, matchweek, home_team_id, away_team_id, kickoff_at)
       VALUES (?, 3, ?, ?, '2026-09-15T18:00:00')`,
      competitionId,
      riversideId,
      northsideId,
    );

    const riversidePlayer = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Sam', 'Rivera', 'sam-rivera')",
    );
    const harborPlayer = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Alex', 'Kim', 'alex-kim')",
    );
    insert(
      db,
      `INSERT INTO player_match_stats
         (match_id, player_id, team_id, started, minutes_played, goals, assists, clean_sheet, goals_conceded)
       VALUES (?, ?, ?, 1, 90, 2, 1, 0, 0)`,
      match1,
      riversidePlayer,
      riversideId,
    );
    insert(
      db,
      `INSERT INTO player_match_stats
         (match_id, player_id, team_id, started, minutes_played, goals, assists, clean_sheet, goals_conceded)
       VALUES (?, ?, ?, 1, 90, 0, 0, 0, 2)`,
      match1,
      harborPlayer,
      harborId,
    );

    const season = db
      .prepare("SELECT points_win, points_draw, points_loss, tiebreakers FROM seasons WHERE id = ?")
      .get(seasonId) as {
      points_win: number;
      points_draw: number;
      points_loss: number;
      tiebreakers: string;
    };

    const teamRows = db
      .prepare(
        `SELECT t.id, t.name
         FROM competition_teams ct
         JOIN teams t ON t.id = ct.team_id
         WHERE ct.competition_id = ?
         ORDER BY t.id`,
      )
      .all(competitionId) as Array<{ id: number; name: string }>;
    const teams: TeamInput[] = teamRows.map((row) => ({ id: row.id, name: row.name }));

    const matchRows = db
      .prepare(
        `SELECT id, home_team_id, away_team_id, home_score, away_score, status, kickoff_at
         FROM matches WHERE competition_id = ? ORDER BY kickoff_at, id`,
      )
      .all(competitionId) as Array<{
      id: number;
      home_team_id: number;
      away_team_id: number;
      home_score: number | null;
      away_score: number | null;
      status: string;
      kickoff_at: string;
    }>;
    const matches: MatchInput[] = matchRows.map((row) => ({
      id: row.id,
      homeTeamId: row.home_team_id,
      awayTeamId: row.away_team_id,
      homeScore: row.home_score,
      awayScore: row.away_score,
      status: row.status,
      kickoffAt: row.kickoff_at,
    }));

    const statRows = db
      .prepare(
        `SELECT pms.match_id, pms.player_id, pms.team_id, pms.started, pms.minutes_played,
                pms.goals, pms.assists, pms.yellow_cards, pms.red_cards,
                pms.clean_sheet, pms.goals_conceded
         FROM player_match_stats pms
         JOIN matches m ON m.id = pms.match_id
         WHERE m.competition_id = ?`,
      )
      .all(competitionId) as Array<{
      match_id: number;
      player_id: number;
      team_id: number;
      started: number;
      minutes_played: number;
      goals: number;
      assists: number;
      yellow_cards: number;
      red_cards: number;
      clean_sheet: number;
      goals_conceded: number;
    }>;
    const playerStats: PlayerMatchStatsInput[] = statRows.map((row) => ({
      matchId: row.match_id,
      playerId: row.player_id,
      teamId: row.team_id,
      started: row.started,
      minutesPlayed: row.minutes_played,
      goals: row.goals,
      assists: row.assists,
      yellowCards: row.yellow_cards,
      redCards: row.red_cards,
      cleanSheet: row.clean_sheet,
      goalsConceded: row.goals_conceded,
    }));

    const standings = calculateStandings({
      teams,
      matches,
      scoring: {
        pointsWin: season.points_win,
        pointsDraw: season.points_draw,
        pointsLoss: season.points_loss,
      },
      tiebreakers: parseTiebreakersJson(season.tiebreakers) as TiebreakerKey[],
      playerMatchStats: playerStats,
    });

    expect(
      standings.map((row) => ({
        position: row.position,
        teamId: row.teamId,
        played: row.played,
        points: row.points,
        goalDifference: row.goalDifference,
        form: row.form,
      })),
    ).toEqual([
      { position: 1, teamId: riversideId, played: 1, points: 3, goalDifference: 2, form: ["W"] },
      { position: 2, teamId: northsideId, played: 1, points: 1, goalDifference: 0, form: ["D"] },
      { position: 3, teamId: harborId, played: 2, points: 1, goalDifference: -2, form: ["L", "D"] },
    ]);

    const teamStats = calculateTeamSeasonStats({
      matches,
      teamIds: teams.map((team) => team.id),
      scoring: {
        pointsWin: season.points_win,
        pointsDraw: season.points_draw,
        pointsLoss: season.points_loss,
      },
    });
    const riverside = teamStats.find((row) => row.teamId === riversideId);
    expect(riverside).toMatchObject({
      played: 1,
      won: 1,
      goalsFor: 2,
      goalsAgainst: 0,
      points: 3,
      cleanSheets: 1,
    });

    const viewRow = db
      .prepare(
        `SELECT goals_for, goals_against, result, points, clean_sheet
         FROM team_match_stats WHERE match_id = ? AND team_id = ?`,
      )
      .get(match1, riversideId) as {
      goals_for: number;
      goals_against: number;
      result: string;
      points: number;
      clean_sheet: number;
    };
    expect(viewRow).toEqual({
      goals_for: 2,
      goals_against: 0,
      result: "win",
      points: riverside?.points,
      clean_sheet: 1,
    });

    const playerStatsResult = calculatePlayerSeasonStats({ matches, stats: playerStats });
    expect(playerStatsResult).toEqual([
      expect.objectContaining({
        playerId: riversidePlayer,
        teamId: riversideId,
        appearances: 1,
        starts: 1,
        minutesPlayed: 90,
        goals: 2,
        assists: 1,
      }),
      expect.objectContaining({
        playerId: harborPlayer,
        teamId: harborId,
        appearances: 1,
        goalsConceded: 2,
      }),
    ]);

    db.close();
  });
});
