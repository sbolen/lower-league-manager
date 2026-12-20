import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyStripeEvent } from "../src/lib/billing";
import {
  getPlayerStatsForSeason,
  listPublicSeasons,
  listPublicTeams,
  resolvePublicContext,
} from "../src/lib/public-data";
import {
  approveSubmission,
  parseSubmissionForm,
  rejectSubmission,
  saveMatchSubmission,
} from "../src/lib/submissions";
import { ensureUniqueSlugForLeague, getLeagueById } from "../src/lib/tenancy";
import { createTestD1 } from "./d1-shim";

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

function seedLeague(db: DatabaseSync, slug: string): number {
  const leagueId = insert(
    db,
    `INSERT INTO leagues (name, slug, subscription_status) VALUES (?, ?, 'active')`,
    `League ${slug}`,
    slug,
  );
  const seasonId = insert(
    db,
    `INSERT INTO seasons (league_id, name, slug, is_current)
     VALUES (?, '2026 Season', ?, 1)`,
    leagueId,
    `2026-season-${slug}`,
  );
  insert(
    db,
    `INSERT INTO competitions (season_id, name, slug) VALUES (?, 'Division One', 'division-one')`,
    seasonId,
  );
  insert(
    db,
    `INSERT INTO competitions (season_id, name, slug) VALUES (?, 'League Cup', 'league-cup')`,
    seasonId,
  );
  insert(
    db,
    `INSERT INTO teams (league_id, name, slug) VALUES (?, 'Riverside Athletic', ?)`,
    leagueId,
    `riverside-athletic-${slug}`,
  );
  insert(
    db,
    `INSERT INTO teams (league_id, name, slug) VALUES (?, 'Harbor City', ?)`,
    leagueId,
    `harbor-city-${slug}`,
  );
  return leagueId;
}

describe("league platform workflow", () => {
  it("keeps existing data in the seeded default league and scopes current seasons", () => {
    const db = createDatabase();
    const defaultLeague = db
      .prepare("SELECT id, slug, subscription_status FROM leagues WHERE id = 1")
      .get();
    expect(defaultLeague).toEqual({
      id: 1,
      slug: "default-league",
      subscription_status: "active",
    });

    const seasonId = insert(
      db,
      "INSERT INTO seasons (name, slug, is_current) VALUES ('Legacy', 'legacy', 1)",
    );
    expect(db.prepare("SELECT league_id FROM seasons WHERE id = ?").get(seasonId)).toEqual({
      league_id: 1,
    });

    const leagueId = insert(
      db,
      "INSERT INTO leagues (name, slug) VALUES ('Metro League', 'metro-league')",
    );
    insert(
      db,
      "INSERT INTO seasons (league_id, name, slug, is_current) VALUES (?, '2026', '2026', 1)",
      leagueId,
    );
    expect(() =>
      insert(
        db,
        "INSERT INTO seasons (league_id, name, slug, is_current) VALUES (?, '2026b', '2026b', 1)",
        leagueId,
      ),
    ).toThrow();
    db.close();
  });

  it("only approves a club submission into official results and player stats", async () => {
    const db = createDatabase();
    const leagueId = insert(
      db,
      "INSERT INTO leagues (name, slug, subscription_status) VALUES ('Metro League', 'metro-league', 'active')",
    );
    const seasonId = insert(
      db,
      "INSERT INTO seasons (league_id, name, slug, is_current) VALUES (?, '2026', '2026', 1)",
      leagueId,
    );
    const competitionId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug) VALUES (?, 'Premier', 'premier')",
      seasonId,
    );
    const homeId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Riverside Athletic', 'riverside-athletic')",
      leagueId,
    );
    const awayId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Harbor City', 'harbor-city')",
      leagueId,
    );
    insert(
      db,
      "INSERT INTO competition_teams (competition_id, team_id) VALUES (?, ?)",
      competitionId,
      homeId,
    );
    insert(
      db,
      "INSERT INTO competition_teams (competition_id, team_id) VALUES (?, ?)",
      competitionId,
      awayId,
    );
    const matchId = insert(
      db,
      `INSERT INTO matches (competition_id, matchweek, home_team_id, away_team_id, kickoff_at)
       VALUES (?, 1, ?, ?, '2026-09-12T18:00:00')`,
      competitionId,
      homeId,
      awayId,
    );
    const playerId = insert(
      db,
      "INSERT INTO players (league_id, first_name, last_name, slug) VALUES (?, 'Sam', 'Rivera', 'sam-rivera')",
      leagueId,
    );
    insert(
      db,
      "INSERT INTO squad_members (season_id, team_id, player_id, shirt_number) VALUES (?, ?, ?, 8)",
      seasonId,
      homeId,
      playerId,
    );
    const userId = insert(
      db,
      "INSERT INTO users (email, name, password_hash) VALUES ('coach@example.com', 'Coach', 'hash')",
    );
    insert(
      db,
      "INSERT INTO league_memberships (league_id, user_id, role) VALUES (?, ?, 'volunteer')",
      leagueId,
      userId,
    );
    insert(db, "INSERT INTO team_assignments (team_id, user_id) VALUES (?, ?)", homeId, userId);

    const d1 = createTestD1(db);
    const submissionId = await saveMatchSubmission(d1, {
      matchId,
      teamId: homeId,
      userId,
      homeScore: 2,
      awayScore: 1,
      stats: [
        {
          playerId,
          started: 1,
          minutesPlayed: 90,
          goals: 2,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          cleanSheet: 0,
          goalsConceded: 0,
        },
      ],
    });

    // Pending report leaves the official match untouched.
    expect(db.prepare("SELECT status, home_score FROM matches WHERE id = ?").get(matchId)).toEqual({
      status: "scheduled",
      home_score: null,
    });
    expect(
      db
        .prepare("SELECT status, home_score, away_score FROM match_submissions WHERE id = ?")
        .get(submissionId),
    ).toEqual({ status: "pending", home_score: 2, away_score: 1 });

    const approved = await approveSubmission(d1, {
      submissionId,
      reviewerUserId: null,
      leagueId,
    });
    expect(approved).toEqual({ ok: true });
    expect(
      db.prepare("SELECT status, home_score, away_score FROM matches WHERE id = ?").get(matchId),
    ).toEqual({
      status: "completed",
      home_score: 2,
      away_score: 1,
    });
    expect(
      db
        .prepare(
          "SELECT player_id, team_id, started, minutes_played, goals FROM player_match_stats WHERE match_id = ?",
        )
        .get(matchId),
    ).toEqual({ player_id: playerId, team_id: homeId, started: 1, minutes_played: 90, goals: 2 });
    expect(
      db
        .prepare("SELECT status, reviewed_at FROM match_submissions WHERE id = ?")
        .get(submissionId),
    ).toMatchObject({ status: "approved", reviewed_at: expect.any(String) });

    // A different league cannot approve this report.
    const otherLeagueId = insert(
      db,
      "INSERT INTO leagues (name, slug, subscription_status) VALUES ('Other League', 'other-league', 'active')",
    );
    const crossLeague = await approveSubmission(d1, {
      submissionId,
      reviewerUserId: null,
      leagueId: otherLeagueId,
    });
    expect(crossLeague.ok).toBe(false);
    db.close();
  });

  it("rejects a report without changing official data", async () => {
    const db = createDatabase();
    const leagueId = insert(
      db,
      "INSERT INTO leagues (name, slug, subscription_status) VALUES ('Metro League', 'metro-league', 'active')",
    );
    const seasonId = insert(
      db,
      "INSERT INTO seasons (league_id, name, slug, is_current) VALUES (?, '2026', '2026', 1)",
      leagueId,
    );
    const competitionId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug) VALUES (?, 'Premier', 'premier')",
      seasonId,
    );
    const homeId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Riverside Athletic', 'riverside-athletic')",
      leagueId,
    );
    const awayId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Harbor City', 'harbor-city')",
      leagueId,
    );
    const matchId = insert(
      db,
      `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at)
       VALUES (?, ?, ?, '2026-09-12T18:00:00')`,
      competitionId,
      homeId,
      awayId,
    );
    const userId = insert(
      db,
      "INSERT INTO users (email, name, password_hash) VALUES ('coach@example.com', 'Coach', 'hash')",
    );
    const d1 = createTestD1(db);
    const submissionId = await saveMatchSubmission(d1, {
      matchId,
      teamId: homeId,
      userId,
      homeScore: 1,
      awayScore: 0,
      stats: [],
    });
    const rejected = await rejectSubmission(d1, {
      submissionId,
      reviewerUserId: userId,
      leagueId,
      note: "Check the score",
    });
    expect(rejected).toEqual({ ok: true });
    expect(
      db
        .prepare("SELECT status, review_note FROM match_submissions WHERE id = ?")
        .get(submissionId),
    ).toEqual({ status: "rejected", review_note: "Check the score" });
    expect(db.prepare("SELECT status FROM matches WHERE id = ?").get(matchId)).toEqual({
      status: "scheduled",
    });
    db.close();
  });

  it("aggregates league-wide player stats across every competition in a season", async () => {
    const db = createDatabase();
    const leagueId = insert(
      db,
      "INSERT INTO leagues (name, slug, subscription_status) VALUES ('Metro League', 'metro-league', 'active')",
    );
    const seasonId = insert(
      db,
      "INSERT INTO seasons (league_id, name, slug, is_current) VALUES (?, '2026', '2026', 1)",
      leagueId,
    );
    const divisionId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug) VALUES (?, 'Division One', 'division-one')",
      seasonId,
    );
    const cupId = insert(
      db,
      "INSERT INTO competitions (season_id, name, slug, kind) VALUES (?, 'League Cup', 'league-cup', 'cup')",
      seasonId,
    );
    const homeId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Riverside Athletic', 'riverside-athletic')",
      leagueId,
    );
    const awayId = insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Harbor City', 'harbor-city')",
      leagueId,
    );
    const playerId = insert(
      db,
      "INSERT INTO players (league_id, first_name, last_name, slug, position) VALUES (?, 'Sam', 'Rivera', 'sam-rivera', 'MF')",
      leagueId,
    );
    const leagueMatchId = insert(
      db,
      `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
       VALUES (?, ?, ?, '2026-09-01T18:00:00', 'completed', 2, 0)`,
      divisionId,
      homeId,
      awayId,
    );
    const cupMatchId = insert(
      db,
      `INSERT INTO matches (competition_id, home_team_id, away_team_id, kickoff_at, status, home_score, away_score)
       VALUES (?, ?, ?, '2026-10-01T18:00:00', 'completed', 3, 1)`,
      cupId,
      homeId,
      awayId,
    );
    insert(
      db,
      `INSERT INTO player_match_stats (match_id, player_id, team_id, started, minutes_played, goals, assists)
       VALUES (?, ?, ?, 1, 90, 1, 1)`,
      leagueMatchId,
      playerId,
      homeId,
    );
    insert(
      db,
      `INSERT INTO player_match_stats (match_id, player_id, team_id, started, minutes_played, goals, assists)
       VALUES (?, ?, ?, 1, 90, 2, 0)`,
      cupMatchId,
      playerId,
      homeId,
    );

    // Another league's data must never leak into queries.
    seedLeague(db, "other-league");

    const d1 = createTestD1(db);
    const seasons = await listPublicSeasons(d1, leagueId);
    expect(seasons.map((season) => season.slug)).toEqual(["2026"]);
    const teams = await listPublicTeams(d1, leagueId);
    expect(teams.map((team) => team.slug)).toEqual(["harbor-city", "riverside-athletic"]);

    const season = seasons[0]!;
    const context = await resolvePublicContext(
      d1,
      new URL("http://localhost/league-stats?season=2026"),
      leagueId,
    );
    expect(context.competition?.slug).toBe("division-one");
    const stats = await getPlayerStatsForSeason(d1, season, leagueId);
    expect(stats).toHaveLength(1);
    expect(stats[0]).toMatchObject({
      playerName: "Sam Rivera",
      teamName: "Riverside Athletic",
      appearances: 2,
      goals: 3,
      assists: 1,
      minutesPlayed: 180,
    });
    db.close();
  });

  it("disambiguates slugs that are already used by another league", async () => {
    const db = createDatabase();
    const leagueA = insert(db, "INSERT INTO leagues (name, slug) VALUES ('League A', 'league-a')");
    const leagueB = insert(db, "INSERT INTO leagues (name, slug) VALUES ('League B', 'league-b')");
    insert(
      db,
      "INSERT INTO teams (league_id, name, slug) VALUES (?, 'Riverside Athletic', 'riverside-athletic')",
      leagueA,
    );
    const d1 = createTestD1(db);
    expect(await ensureUniqueSlugForLeague(d1, "teams", "riverside-athletic", leagueA)).toBe(
      "riverside-athletic",
    );
    expect(await ensureUniqueSlugForLeague(d1, "teams", "riverside-athletic", leagueB)).toBe(
      `riverside-athletic-${leagueB}`,
    );
    db.close();
  });

  it("applies Stripe subscription events to the matching league", async () => {
    const db = createDatabase();
    const leagueId = insert(
      db,
      "INSERT INTO leagues (name, slug, subscription_status, trial_ends_at) VALUES ('Metro League', 'metro-league', 'trialing', '2026-01-01T00:00:00.000Z')",
    );
    const d1 = createTestD1(db);
    const now = new Date("2026-02-01T00:00:00.000Z");

    const handledCheckout = await applyStripeEvent(
      d1,
      {
        type: "checkout.session.completed",
        data: {
          object: {
            customer: "cus_123",
            subscription: "sub_123",
            metadata: { league_id: String(leagueId) },
          },
        },
      },
      now,
    );
    expect(handledCheckout).toBe(true);
    expect(await getLeagueById(d1, leagueId)).toMatchObject({
      subscription_status: "active",
      stripe_customer_id: "cus_123",
      stripe_subscription_id: "sub_123",
    });

    await applyStripeEvent(
      d1,
      {
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_123",
            customer: "cus_123",
            status: "canceled",
          },
        },
      },
      now,
    );
    expect((await getLeagueById(d1, leagueId))?.subscription_status).toBe("canceled");
    db.close();
  });
});

describe("club submission form parsing", () => {
  it("parses scores and keeps only players with recorded activity", () => {
    const form = new FormData();
    form.set("home_score", "2");
    form.set("away_score", "1");
    form.set("p_10_started", "on");
    form.set("p_10_minutes", "90");
    form.set("p_10_goals", "2");
    form.set("p_11_minutes", "0");
    form.set("p_12_conceded", "3");

    const parsed = parseSubmissionForm(form, [
      { id: 10, name: "Sam Rivera" },
      { id: 11, name: "Bench Player" },
      { id: 12, name: "Keeper" },
    ]);
    expect(parsed.errors).toEqual([]);
    expect(parsed.homeScore).toBe(2);
    expect(parsed.awayScore).toBe(1);
    expect(parsed.stats).toEqual([
      {
        playerId: 10,
        started: 1,
        minutesPlayed: 90,
        goals: 2,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheet: 0,
        goalsConceded: 0,
      },
      {
        playerId: 12,
        started: 0,
        minutesPlayed: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheet: 0,
        goalsConceded: 3,
      },
    ]);
  });

  it("reports invalid scores and minutes", () => {
    const form = new FormData();
    form.set("home_score", "-1");
    form.set("away_score", "1");
    form.set("p_10_minutes", "200");
    const parsed = parseSubmissionForm(form, [{ id: 10, name: "Sam Rivera" }]);
    expect(parsed.errors).toContain("Home score must be a whole number of 0 or more.");
    expect(parsed.errors).toContain("Sam Rivera: Minutes played must be 150 or fewer.");
  });
});
