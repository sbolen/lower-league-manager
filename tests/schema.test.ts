import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const migrationsDir = fileURLToPath(new URL("../migrations", import.meta.url));
const migrationFiles = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

type SqlValue = string | number | null;

function createDatabase(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  for (const file of migrationFiles) {
    db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return db;
}

function insert(db: DatabaseSync, sql: string, ...params: SqlValue[]): number {
  return Number(db.prepare(sql).run(...params).lastInsertRowid);
}

function insertSeason(
  db: DatabaseSync,
  overrides: { name?: string; slug?: string; isCurrent?: number; pointsWin?: number } = {},
): number {
  return insert(
    db,
    `INSERT INTO seasons (name, slug, start_date, end_date, is_current, points_win)
     VALUES (?, ?, '2026-08-01', '2026-12-01', ?, ?)`,
    overrides.name ?? "2026 Fall",
    overrides.slug ?? "2026-fall",
    overrides.isCurrent ?? 0,
    overrides.pointsWin ?? 3,
  );
}

function insertTeam(db: DatabaseSync, name: string, slug: string): number {
  return insert(db, "INSERT INTO teams (name, slug) VALUES (?, ?)", name, slug);
}

function seedMatchFixture(db: DatabaseSync): {
  seasonId: number;
  competitionId: number;
  homeTeamId: number;
  awayTeamId: number;
  matchId: number;
} {
  const seasonId = insertSeason(db);
  const competitionId = insert(
    db,
    "INSERT INTO competitions (season_id, name, slug) VALUES (?, '4th Division', '4th-division')",
    seasonId,
  );
  const homeTeamId = insertTeam(db, "Riverside Athletic", "riverside-athletic");
  const awayTeamId = insertTeam(db, "Harbor City", "harbor-city");
  const matchId = insert(
    db,
    `INSERT INTO matches (competition_id, matchweek, home_team_id, away_team_id, kickoff_at)
     VALUES (?, 1, ?, ?, '2026-09-12T18:00:00Z')`,
    competitionId,
    homeTeamId,
    awayTeamId,
  );
  return { seasonId, competitionId, homeTeamId, awayTeamId, matchId };
}

function listObjects(db: DatabaseSync): Array<{ type: string; name: string }> {
  return db
    .prepare(
      `SELECT type, name FROM sqlite_master
       WHERE type IN ('table', 'view', 'trigger')
         AND name NOT LIKE 'sqlite_%'
         AND name NOT LIKE 'd1_%'
       ORDER BY type, name`,
    )
    .all() as Array<{ type: string; name: string }>;
}

describe("database migrations", () => {
  it("applies cleanly and creates the expected schema objects", () => {
    const db = createDatabase();
    const objects = listObjects(db);

    expect(objects.filter((o) => o.type === "table").map((o) => o.name)).toEqual([
      "admin_login_attempts",
      "admin_sessions",
      "competition_teams",
      "competitions",
      "league_memberships",
      "leagues",
      "match_events",
      "match_live_state",
      "match_submission_player_stats",
      "match_submissions",
      "matches",
      "player_match_stats",
      "players",
      "seasons",
      "squad_members",
      "team_assignments",
      "team_crests",
      "teams",
      "user_sessions",
      "users",
      "venues",
    ]);
    expect(objects.filter((o) => o.type === "view").map((o) => o.name)).toEqual([
      "team_match_stats",
    ]);
    expect(objects.filter((o) => o.type === "trigger").map((o) => o.name)).toEqual([
      "match_events_team_participant_insert",
      "match_submissions_team_participant_insert",
      "match_submissions_team_participant_update",
      "player_match_stats_team_participant_insert",
      "player_match_stats_team_participant_update",
    ]);
    db.close();
  });

  it("seeds football scoring and tiebreaker defaults on a season", () => {
    const db = createDatabase();
    const seasonId = insertSeason(db);
    const season = db.prepare("SELECT * FROM seasons WHERE id = ?").get(seasonId) as {
      points_win: number;
      points_draw: number;
      points_loss: number;
      tiebreakers: string;
    };

    expect(season.points_win).toBe(3);
    expect(season.points_draw).toBe(1);
    expect(season.points_loss).toBe(0);
    expect(JSON.parse(season.tiebreakers)).toEqual([
      "goal_difference",
      "goals_scored",
      "head_to_head_points",
      "head_to_head_goal_difference",
      "wins",
    ]);
    db.close();
  });

  it("enforces season, competition, and venue integrity", () => {
    const db = createDatabase();
    insertSeason(db, { slug: "2026-fall", isCurrent: 1 });

    expect(() => insertSeason(db, { name: "Duplicate", slug: "2026-fall" })).toThrow();
    expect(() =>
      insertSeason(db, { name: "Second Current", slug: "2026-spring", isCurrent: 1 }),
    ).toThrow();
    expect(() =>
      insert(
        db,
        "INSERT INTO seasons (name, slug, start_date, end_date) VALUES ('Bad Dates', 'bad-dates', '2026-12-01', '2026-08-01')",
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        "INSERT INTO seasons (name, slug, tiebreakers) VALUES ('Bad JSON', 'bad-json', '{}')",
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        "INSERT INTO competitions (season_id, name, slug, kind) VALUES (999, 'Orphan', 'orphan', 'league')",
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        "INSERT INTO competitions (season_id, name, slug, kind) VALUES (1, 'Bad Kind', 'bad-kind', 'tournament')",
      ),
    ).toThrow();

    const venueId = insert(
      db,
      "INSERT INTO venues (name, slug, city, region) VALUES ('Riverside Park', 'riverside-park', 'Springfield', 'IL')",
    );
    expect(() =>
      insert(db, "INSERT INTO venues (name, slug) VALUES ('Another Park', 'riverside-park')"),
    ).toThrow();
    expect(venueId).toBeGreaterThan(0);

    db.close();
  });

  it("enforces team, competition entry, player, and squad integrity", () => {
    const db = createDatabase();
    const seasonId = insertSeason(db);
    const competitionId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug) VALUES (?, '4th Division', '4th-division')",
      seasonId,
    );
    const homeTeamId = insertTeam(db, "Riverside Athletic", "riverside-athletic");
    const awayTeamId = insertTeam(db, "Harbor City", "harbor-city");

    expect(() => insertTeam(db, "Duplicate", "riverside-athletic")).toThrow();
    expect(() =>
      insert(
        db,
        "INSERT INTO teams (name, slug, short_name) VALUES ('Long Name', 'long-name', 'ABCDEFGHIJKLM')",
      ),
    ).toThrow();

    insert(
      db,
      "INSERT INTO competition_teams (competition_id, team_id) VALUES (?, ?)",
      competitionId,
      homeTeamId,
    );
    expect(() =>
      insert(
        db,
        "INSERT INTO competition_teams (competition_id, team_id) VALUES (?, ?)",
        competitionId,
        homeTeamId,
      ),
    ).toThrow();

    const playerId = insert(
      db,
      `INSERT INTO players (first_name, last_name, slug, position)
       VALUES ('Sam', 'Rivera', 'sam-rivera', 'MF')`,
    );

    expect(() =>
      insert(
        db,
        `INSERT INTO players (first_name, last_name, slug, position)
         VALUES ('Bad', 'Position', 'bad-position', 'ST')`,
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        `INSERT INTO players (first_name, last_name, slug, photo_url)
         VALUES ('No', 'Consent', 'no-consent', '/photos/no-consent.jpg')`,
      ),
    ).toThrow();

    const consentedPlayerId = insert(
      db,
      `INSERT INTO players (first_name, last_name, slug, photo_url, photo_consent)
       VALUES ('Alex', 'Kim', 'alex-kim', '/photos/alex-kim.jpg', 1)`,
    );
    expect(consentedPlayerId).toBeGreaterThan(0);

    insert(
      db,
      `INSERT INTO squad_members (season_id, team_id, player_id, shirt_number)
       VALUES (?, ?, ?, 8)`,
      seasonId,
      homeTeamId,
      playerId,
    );
    expect(() =>
      insert(
        db,
        `INSERT INTO squad_members (season_id, team_id, player_id, shirt_number)
         VALUES (?, ?, ?, 8)`,
        seasonId,
        homeTeamId,
        consentedPlayerId,
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        `INSERT INTO squad_members (season_id, team_id, player_id, shirt_number)
         VALUES (?, ?, ?, NULL)`,
        seasonId,
        homeTeamId,
        playerId,
      ),
    ).toThrow();
    insert(
      db,
      `INSERT INTO squad_members (season_id, team_id, player_id, shirt_number)
       VALUES (?, ?, ?, 8)`,
      seasonId,
      awayTeamId,
      consentedPlayerId,
    );

    db.close();
  });

  it("enforces match result rules and player match stat integrity", () => {
    const db = createDatabase();
    const { competitionId, homeTeamId, awayTeamId, matchId } = seedMatchFixture(db);
    const playerId = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Jordan', 'Lee', 'jordan-lee')",
    );

    expect(() =>
      insert(
        db,
        `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
         VALUES (?, ?, ?, '2026-09-19T18:00:00Z', 'completed', 1, 0)`,
        competitionId,
        homeTeamId,
        homeTeamId,
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at, status)
         VALUES (?, ?, ?, '2026-09-19T18:00:00Z', 'completed')`,
        competitionId,
        awayTeamId,
        homeTeamId,
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at, status, home_score)
         VALUES (?, ?, ?, '2026-09-19T18:00:00Z', 'scheduled', 1)`,
        competitionId,
        awayTeamId,
        homeTeamId,
      ),
    ).toThrow();

    // The match is still scheduled, which is fine for a player stat row in principle;
    // wrong team and duplicate player rows must fail.
    expect(() =>
      insert(
        db,
        `INSERT INTO player_match_stats (match_id, player_id, team_id, started, minutes_played, goals)
         VALUES (?, ?, 999, 1, 90, 1)`,
        matchId,
        playerId,
      ),
    ).toThrow(/participant/);

    insert(
      db,
      `INSERT INTO player_match_stats
         (match_id, player_id, team_id, started, minutes_played, goals, assists, clean_sheet, goals_conceded)
       VALUES (?, ?, ?, 1, 90, 1, 1, 1, 0)`,
      matchId,
      playerId,
      homeTeamId,
    );

    expect(() =>
      insert(
        db,
        `INSERT INTO player_match_stats (match_id, player_id, team_id)
         VALUES (?, ?, ?)`,
        matchId,
        playerId,
        homeTeamId,
      ),
    ).toThrow();

    const otherPlayerId = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Taylor', 'Brooks', 'taylor-brooks')",
    );
    expect(() =>
      insert(
        db,
        `INSERT INTO player_match_stats (match_id, player_id, team_id, goals)
         VALUES (?, ?, ?, -1)`,
        matchId,
        otherPlayerId,
        homeTeamId,
      ),
    ).toThrow();
    expect(() =>
      insert(
        db,
        `INSERT INTO player_match_stats (match_id, player_id, team_id, started)
         VALUES (?, ?, ?, 2)`,
        matchId,
        otherPlayerId,
        homeTeamId,
      ),
    ).toThrow();
    expect(() =>
      db
        .prepare("UPDATE player_match_stats SET team_id = 999 WHERE match_id = ? AND player_id = ?")
        .run(matchId, playerId),
    ).toThrow(/participant/);

    db.close();
  });

  it("stores live match state and events with participant validation and cascade cleanup", () => {
    const db = createDatabase();
    const { matchId, homeTeamId, awayTeamId } = seedMatchFixture(db);
    const playerId = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Live', 'Scorer', 'live-scorer')",
    );

    insert(
      db,
      "INSERT INTO match_live_state (match_id, home_score, away_score) VALUES (?, 1, 0)",
      matchId,
    );
    insert(
      db,
      `INSERT INTO match_events (match_id, team_id, player_id, event_type, minute)
       VALUES (?, ?, ?, 'goal', 12)`,
      matchId,
      homeTeamId,
      playerId,
    );
    expect(() =>
      insert(
        db,
        `INSERT INTO match_events (match_id, team_id, event_type, minute)
         VALUES (?, 999, 'yellow_card', 20)`,
        matchId,
      ),
    ).toThrow(/participant/);
    expect(
      db
        .prepare("SELECT home_score, away_score FROM match_live_state WHERE match_id = ?")
        .get(matchId),
    ).toEqual({ home_score: 1, away_score: 0 });
    expect(
      db.prepare("SELECT COUNT(*) AS count FROM match_events WHERE match_id = ?").get(matchId),
    ).toEqual({ count: 1 });
    expect(
      db.prepare("SELECT COUNT(*) AS count FROM match_events WHERE team_id = ?").get(awayTeamId),
    ).toEqual({ count: 0 });

    db.prepare("DELETE FROM matches WHERE id = ?").run(matchId);
    expect(
      db.prepare("SELECT COUNT(*) AS count FROM match_live_state WHERE match_id = ?").get(matchId),
    ).toEqual({ count: 0 });
    expect(
      db.prepare("SELECT COUNT(*) AS count FROM match_events WHERE match_id = ?").get(matchId),
    ).toEqual({ count: 0 });
    db.close();
  });

  it("derives team match stats for completed results only and respects season scoring", () => {
    const db = createDatabase();
    const { seasonId, competitionId, homeTeamId, awayTeamId, matchId } = seedMatchFixture(db);
    insert(db, "INSERT INTO venues (name, slug) VALUES ('Riverside Park', 'riverside-park')");

    // Scheduled fixture must not appear in team_match_stats.
    expect(db.prepare("SELECT COUNT(*) AS count FROM team_match_stats").get()).toEqual({
      count: 0,
    });

    db.prepare(
      "UPDATE matches SET status = 'completed', home_score = 2, away_score = 0 WHERE id = ?",
    ).run(matchId);

    const rows = db
      .prepare(
        `SELECT team_id, opponent_team_id, is_home, goals_for, goals_against, goal_difference,
                result, points, clean_sheet
         FROM team_match_stats
         WHERE match_id = ?
         ORDER BY is_home DESC`,
      )
      .all(matchId);

    expect(rows).toEqual([
      {
        team_id: homeTeamId,
        opponent_team_id: awayTeamId,
        is_home: 1,
        goals_for: 2,
        goals_against: 0,
        goal_difference: 2,
        result: "win",
        points: 3,
        clean_sheet: 1,
      },
      {
        team_id: awayTeamId,
        opponent_team_id: homeTeamId,
        is_home: 0,
        goals_for: 0,
        goals_against: 2,
        goal_difference: -2,
        result: "loss",
        points: 0,
        clean_sheet: 0,
      },
    ]);

    // A 0-0 draw with custom season scoring is reflected immediately.
    db.prepare(
      "UPDATE seasons SET points_win = 2, points_draw = 0, points_loss = 0 WHERE id = ?",
    ).run(seasonId);
    const drawMatchId = insert(
      db,
      `INSERT INTO matches
         (competition_id, matchweek, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
       VALUES (?, 2, ?, ?, '2026-09-19T18:00:00Z', 'completed', 0, 0)`,
      competitionId,
      homeTeamId,
      awayTeamId,
    );

    const drawRows = db
      .prepare(
        `SELECT team_id, result, points, clean_sheet
         FROM team_match_stats WHERE match_id = ? ORDER BY team_id`,
      )
      .all(drawMatchId);
    expect(drawRows).toEqual([
      { team_id: homeTeamId, result: "draw", points: 0, clean_sheet: 1 },
      { team_id: awayTeamId, result: "draw", points: 0, clean_sheet: 1 },
    ]);

    // Updating a score immediately updates the derived view.
    db.prepare("UPDATE matches SET home_score = 2, away_score = 0 WHERE id = ?").run(drawMatchId);
    const updatedRows = db
      .prepare(
        `SELECT team_id, result, points, clean_sheet
         FROM team_match_stats WHERE match_id = ? ORDER BY team_id`,
      )
      .all(drawMatchId);
    expect(updatedRows).toEqual([
      { team_id: homeTeamId, result: "win", points: 2, clean_sheet: 1 },
      { team_id: awayTeamId, result: "loss", points: 0, clean_sheet: 0 },
    ]);

    // Deleting a match cleans up dependent player match stats.
    const playerId = insert(
      db,
      "INSERT INTO players (first_name, last_name, slug) VALUES ('Casey', 'Morgan', 'casey-morgan')",
    );
    insert(
      db,
      `INSERT INTO player_match_stats (match_id, player_id, team_id, started, minutes_played, goals)
       VALUES (?, ?, ?, 1, 90, 2)`,
      matchId,
      playerId,
      homeTeamId,
    );
    db.prepare("DELETE FROM matches WHERE id = ?").run(matchId);
    expect(
      db
        .prepare("SELECT COUNT(*) AS count FROM player_match_stats WHERE match_id = ?")
        .get(matchId),
    ).toEqual({ count: 0 });

    db.close();
  });
});
