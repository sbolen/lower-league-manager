import { dbFirst } from "./db";
import { checkboxValue, parseNonNegativeInteger, textValue } from "./validation";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface SubmissionPlayer {
  id: number;
  name: string;
}

export interface ParsedSubmissionStatRow {
  playerId: number;
  started: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheet: number;
  goalsConceded: number;
}

export interface ParsedSubmissionForm {
  values: { home_score: string; away_score: string };
  homeScore: number | null;
  awayScore: number | null;
  stats: ParsedSubmissionStatRow[];
  errors: string[];
}

const NUMERIC_FIELDS = [
  { formKey: "minutes", column: "minutesPlayed", label: "Minutes played" },
  { formKey: "goals", column: "goals", label: "Goals" },
  { formKey: "assists", column: "assists", label: "Assists" },
  { formKey: "yellow", column: "yellowCards", label: "Yellow cards" },
  { formKey: "red", column: "redCards", label: "Red cards" },
  { formKey: "conceded", column: "goalsConceded", label: "Goals conceded" },
] as const;

export function parseSubmissionForm(
  form: FormData,
  players: SubmissionPlayer[],
): ParsedSubmissionForm {
  const errors: string[] = [];
  const home_score = textValue(form.get("home_score"));
  const away_score = textValue(form.get("away_score"));
  const homeScore = parseNonNegativeInteger(home_score);
  const awayScore = parseNonNegativeInteger(away_score);

  if (homeScore === null) {
    errors.push("Home score must be a whole number of 0 or more.");
  }
  if (awayScore === null) {
    errors.push("Away score must be a whole number of 0 or more.");
  }

  const stats: ParsedSubmissionStatRow[] = [];
  for (const player of players) {
    const prefix = `p_${player.id}_`;
    const started = checkboxValue(form.get(`${prefix}started`)) ? 1 : 0;
    const cleanSheet = checkboxValue(form.get(`${prefix}clean_sheet`)) ? 1 : 0;
    const numeric: Record<string, number> = {};

    for (const field of NUMERIC_FIELDS) {
      const raw = textValue(form.get(`${prefix}${field.formKey}`));
      if (raw === "") {
        numeric[field.column] = 0;
        continue;
      }
      const parsed = parseNonNegativeInteger(raw);
      if (parsed === null) {
        errors.push(`${player.name}: ${field.label} must be a whole number of 0 or more.`);
        numeric[field.column] = 0;
        continue;
      }
      if (field.column === "minutesPlayed" && parsed > 150) {
        errors.push(`${player.name}: Minutes played must be 150 or fewer.`);
      }
      numeric[field.column] = parsed;
    }

    const row: ParsedSubmissionStatRow = {
      playerId: player.id,
      started,
      minutesPlayed: numeric.minutesPlayed ?? 0,
      goals: numeric.goals ?? 0,
      assists: numeric.assists ?? 0,
      yellowCards: numeric.yellowCards ?? 0,
      redCards: numeric.redCards ?? 0,
      cleanSheet,
      goalsConceded: numeric.goalsConceded ?? 0,
    };
    const hasStats =
      started === 1 ||
      cleanSheet === 1 ||
      row.minutesPlayed > 0 ||
      row.goals > 0 ||
      row.assists > 0 ||
      row.yellowCards > 0 ||
      row.redCards > 0 ||
      row.goalsConceded > 0;
    if (hasStats) {
      stats.push(row);
    }
  }

  return {
    values: { home_score, away_score },
    homeScore,
    awayScore,
    stats,
    errors,
  };
}

export async function saveMatchSubmission(
  db: D1Database,
  input: {
    matchId: number;
    teamId: number;
    userId: number;
    homeScore: number;
    awayScore: number;
    stats: ParsedSubmissionStatRow[];
    now?: Date;
  },
): Promise<number> {
  const nowIso = (input.now ?? new Date()).toISOString();
  await db
    .prepare(
      `INSERT INTO match_submissions
         (match_id, team_id, submitted_by_user_id, home_score, away_score, status,
          submitted_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)
       ON CONFLICT (match_id, team_id) DO UPDATE SET
         submitted_by_user_id = excluded.submitted_by_user_id,
         home_score = excluded.home_score,
         away_score = excluded.away_score,
         status = 'pending',
         review_note = NULL,
         reviewed_by_user_id = NULL,
         reviewed_at = NULL,
         submitted_at = excluded.submitted_at,
         updated_at = excluded.updated_at`,
    )
    .bind(
      input.matchId,
      input.teamId,
      input.userId,
      input.homeScore,
      input.awayScore,
      nowIso,
      nowIso,
      nowIso,
    )
    .run();

  const row = await dbFirst<{ id: number }>(
    db,
    "SELECT id FROM match_submissions WHERE match_id = ? AND team_id = ?",
    input.matchId,
    input.teamId,
  );
  if (!row) {
    throw new Error("Could not load the saved match submission.");
  }

  const statements: D1PreparedStatement[] = [
    db.prepare("DELETE FROM match_submission_player_stats WHERE submission_id = ?").bind(row.id),
    ...input.stats.map((stat) =>
      db
        .prepare(
          `INSERT INTO match_submission_player_stats
             (submission_id, player_id, started, minutes_played, goals, assists,
              yellow_cards, red_cards, clean_sheet, goals_conceded)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          row.id,
          stat.playerId,
          stat.started,
          stat.minutesPlayed,
          stat.goals,
          stat.assists,
          stat.yellowCards,
          stat.redCards,
          stat.cleanSheet,
          stat.goalsConceded,
        ),
    ),
  ];
  await db.batch(statements);
  return row.id;
}

export type SubmissionReviewResult = { ok: true } | { ok: false; error: string };

export async function approveSubmission(
  db: D1Database,
  input: {
    submissionId: number;
    reviewerUserId: number | null;
    leagueId: number;
    now?: Date;
  },
): Promise<SubmissionReviewResult> {
  const submission = await dbFirst<{
    id: number;
    match_id: number;
    team_id: number;
    home_score: number;
    away_score: number;
    status: SubmissionStatus;
  }>(
    db,
    `SELECT ms.id, ms.match_id, ms.team_id, ms.home_score, ms.away_score, ms.status
     FROM match_submissions ms
     JOIN matches m ON m.id = ms.match_id
     JOIN competitions c ON c.id = m.competition_id
     JOIN seasons s ON s.id = c.season_id
     WHERE ms.id = ? AND s.league_id = ?`,
    input.submissionId,
    input.leagueId,
  );
  if (!submission) {
    return { ok: false, error: "Submission not found." };
  }
  if (submission.status !== "pending") {
    return { ok: false, error: "This submission has already been reviewed." };
  }
  const liveState = await dbFirst<{ match_id: number }>(
    db,
    "SELECT match_id FROM match_live_state WHERE match_id = ?",
    submission.match_id,
  );
  if (liveState) {
    return {
      ok: false,
      error: "This match is still live. Finish or cancel the live session before approving.",
    };
  }

  const nowIso = (input.now ?? new Date()).toISOString();
  await db.batch([
    db
      .prepare(
        `UPDATE matches
         SET status = 'completed', home_score = ?, away_score = ?,
             updated_at = ?
         WHERE id = ?`,
      )
      .bind(submission.home_score, submission.away_score, nowIso, submission.match_id),
    db
      .prepare("DELETE FROM player_match_stats WHERE match_id = ? AND team_id = ?")
      .bind(submission.match_id, submission.team_id),
    db
      .prepare(
        `INSERT INTO player_match_stats
           (match_id, player_id, team_id, started, minutes_played, goals, assists,
            yellow_cards, red_cards, clean_sheet, goals_conceded, created_at, updated_at)
         SELECT ?, player_id, ?, started, minutes_played, goals, assists,
                yellow_cards, red_cards, clean_sheet, goals_conceded, ?, ?
         FROM match_submission_player_stats
         WHERE submission_id = ?`,
      )
      .bind(submission.match_id, submission.team_id, nowIso, nowIso, submission.id),
    db
      .prepare(
        `UPDATE match_submissions
         SET status = 'approved', review_note = NULL, reviewed_by_user_id = ?,
             reviewed_at = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(input.reviewerUserId, nowIso, nowIso, submission.id),
  ]);
  return { ok: true };
}

export async function rejectSubmission(
  db: D1Database,
  input: {
    submissionId: number;
    reviewerUserId: number | null;
    leagueId: number;
    note: string | null;
    now?: Date;
  },
): Promise<SubmissionReviewResult> {
  const submission = await dbFirst<{ id: number; status: SubmissionStatus }>(
    db,
    `SELECT ms.id, ms.status
     FROM match_submissions ms
     JOIN matches m ON m.id = ms.match_id
     JOIN competitions c ON c.id = m.competition_id
     JOIN seasons s ON s.id = c.season_id
     WHERE ms.id = ? AND s.league_id = ?`,
    input.submissionId,
    input.leagueId,
  );
  if (!submission) {
    return { ok: false, error: "Submission not found." };
  }
  if (submission.status !== "pending") {
    return { ok: false, error: "This submission has already been reviewed." };
  }
  const nowIso = (input.now ?? new Date()).toISOString();
  await db
    .prepare(
      `UPDATE match_submissions
       SET status = 'rejected', review_note = ?, reviewed_by_user_id = ?, reviewed_at = ?,
           updated_at = ?
       WHERE id = ?`,
    )
    .bind(input.note, input.reviewerUserId, nowIso, nowIso, submission.id)
    .run();
  return { ok: true };
}

export function submissionStatusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Awaiting review";
    case "approved":
      return "Approved";
    case "rejected":
      return "Needs changes";
    default:
      return status;
  }
}
