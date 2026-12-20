import { crestVersionUrl } from "./crests";
import { dbAll, dbFirst } from "./db";
import type { TimelineEventType } from "./live-timeline";
import { getDisplayName } from "./public-data";

export type LiveMatchStatus = "scheduled" | "live" | "completed" | "postponed" | "cancelled";

export interface LiveEventView {
  id: number;
  minute: number;
  stoppageMinute: number;
  teamId: number;
  teamName: string;
  teamSlug: string;
  eventType: TimelineEventType;
  playerName: string | null;
  playerSlug: string | null;
  assistName: string | null;
  assistSlug: string | null;
}

export interface LiveMatchSnapshot {
  id: number;
  competitionId: number;
  competitionName: string;
  competitionSlug: string;
  seasonName: string;
  seasonSlug: string;
  matchweek: number | null;
  kickoffAt: string;
  venueName: string | null;
  homeTeamId: number;
  homeTeamName: string;
  homeTeamSlug: string;
  homeCrestUrl: string | null;
  awayTeamId: number;
  awayTeamName: string;
  awayTeamSlug: string;
  awayCrestUrl: string | null;
  status: LiveMatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  startedAt: string | null;
  updatedAt: string;
  events: LiveEventView[];
}

export interface LiveMatchSummary {
  id: number;
  competitionName: string;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  startedAt: string;
  updatedAt: string;
}

export interface LiveSquadPlayer {
  id: number;
  name: string;
  position: string | null;
  shirtNumber: number | null;
}

export function formatEventMinute(minute: number, stoppageMinute = 0): string {
  return `${minute}${stoppageMinute > 0 ? `+${stoppageMinute}` : ""}'`;
}

export function getLiveEventLabel(event: Pick<LiveEventView, "eventType">): string {
  switch (event.eventType) {
    case "goal":
      return "Goal";
    case "penalty_scored":
      return "Penalty scored";
    case "penalty_saved":
      return "Penalty saved";
    case "yellow_card":
      return "Yellow card";
    case "red_card":
      return "Red card";
  }
}

export async function getMatchLiveSnapshot(
  db: D1Database,
  matchId: number,
  leagueId?: number,
): Promise<LiveMatchSnapshot | null> {
  const match = await dbFirst<{
    id: number;
    competition_id: number;
    competition_name: string;
    competition_slug: string;
    season_name: string;
    season_slug: string;
    matchweek: number | null;
    home_team_id: number;
    away_team_id: number;
    home_score: number | null;
    away_score: number | null;
    status: string;
    kickoff_at: string;
    match_updated_at: string;
    venue_name: string | null;
    home_team_name: string;
    home_team_slug: string;
    home_crest_updated_at: string | null;
    away_team_name: string;
    away_team_slug: string;
    away_crest_updated_at: string | null;
    live_match_id: number | null;
    live_home_score: number | null;
    live_away_score: number | null;
    live_started_at: string | null;
    live_updated_at: string | null;
  }>(
    db,
    `SELECT
       m.id, m.competition_id, c.name AS competition_name, c.slug AS competition_slug,
       s.name AS season_name, s.slug AS season_slug, m.matchweek,
       m.home_team_id, m.away_team_id, m.home_score, m.away_score, m.status,
       m.kickoff_at, m.updated_at AS match_updated_at, v.name AS venue_name,
       ht.name AS home_team_name, ht.slug AS home_team_slug,
       (SELECT tc.updated_at FROM team_crests tc WHERE tc.team_id = ht.id) AS home_crest_updated_at,
       at.name AS away_team_name, at.slug AS away_team_slug,
       (SELECT tc.updated_at FROM team_crests tc WHERE tc.team_id = at.id) AS away_crest_updated_at,
       ls.match_id AS live_match_id, ls.home_score AS live_home_score,
       ls.away_score AS live_away_score, ls.started_at AS live_started_at,
       ls.updated_at AS live_updated_at
     FROM matches m
     JOIN competitions c ON c.id = m.competition_id
     JOIN seasons s ON s.id = c.season_id
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     LEFT JOIN venues v ON v.id = m.venue_id
     LEFT JOIN match_live_state ls ON ls.match_id = m.id
     WHERE m.id = ?${leagueId === undefined ? "" : " AND s.league_id = ?"}`,
    ...(leagueId === undefined ? [matchId] : [matchId, leagueId]),
  );
  if (!match) {
    return null;
  }

  const eventRows = await dbAll<{
    id: number;
    minute: number;
    stoppage_minute: number;
    team_id: number;
    team_name: string;
    team_slug: string;
    event_type: TimelineEventType;
    player_display_name: string | null;
    player_first_name: string | null;
    player_last_name: string | null;
    player_slug: string | null;
    assist_display_name: string | null;
    assist_first_name: string | null;
    assist_last_name: string | null;
    assist_slug: string | null;
  }>(
    db,
    `SELECT
       e.id, e.minute, e.stoppage_minute, e.team_id, t.name AS team_name, t.slug AS team_slug, e.event_type,
       p.display_name AS player_display_name, p.first_name AS player_first_name,
       p.last_name AS player_last_name, p.slug AS player_slug,
       rp.display_name AS assist_display_name, rp.first_name AS assist_first_name,
       rp.last_name AS assist_last_name, rp.slug AS assist_slug
     FROM match_events e
     JOIN teams t ON t.id = e.team_id
     LEFT JOIN players p ON p.id = e.player_id
     LEFT JOIN players rp ON rp.id = e.related_player_id
     WHERE e.match_id = ?
     ORDER BY e.minute ASC, e.stoppage_minute ASC, e.id ASC`,
    matchId,
  );

  const isLive = match.live_match_id !== null;
  const events: LiveEventView[] = eventRows.map((row) => ({
    id: row.id,
    minute: row.minute,
    stoppageMinute: row.stoppage_minute ?? 0,
    teamId: row.team_id,
    teamName: row.team_name,
    teamSlug: row.team_slug,
    eventType: row.event_type,
    playerName:
      row.player_first_name && row.player_last_name
        ? getDisplayName({
            display_name: row.player_display_name,
            first_name: row.player_first_name,
            last_name: row.player_last_name,
          })
        : null,
    playerSlug: row.player_slug,
    assistName:
      row.assist_first_name && row.assist_last_name
        ? getDisplayName({
            display_name: row.assist_display_name,
            first_name: row.assist_first_name,
            last_name: row.assist_last_name,
          })
        : null,
    assistSlug: row.assist_slug,
  }));

  return {
    id: match.id,
    competitionId: match.competition_id,
    competitionName: match.competition_name,
    competitionSlug: match.competition_slug,
    seasonName: match.season_name,
    seasonSlug: match.season_slug,
    matchweek: match.matchweek,
    kickoffAt: match.kickoff_at,
    venueName: match.venue_name,
    homeTeamId: match.home_team_id,
    homeTeamName: match.home_team_name,
    homeTeamSlug: match.home_team_slug,
    homeCrestUrl: crestVersionUrl(match.home_team_id, match.home_crest_updated_at),
    awayTeamId: match.away_team_id,
    awayTeamName: match.away_team_name,
    awayTeamSlug: match.away_team_slug,
    awayCrestUrl: crestVersionUrl(match.away_team_id, match.away_crest_updated_at),
    status: isLive ? "live" : (match.status as LiveMatchStatus),
    homeScore: isLive ? match.live_home_score : match.home_score,
    awayScore: isLive ? match.live_away_score : match.away_score,
    startedAt: isLive ? match.live_started_at : null,
    updatedAt: match.live_updated_at ?? match.match_updated_at,
    events,
  };
}

export async function listLiveMatchSummaries(
  db: D1Database,
  leagueId?: number,
): Promise<LiveMatchSummary[]> {
  const rows = await dbAll<{
    id: number;
    competition_name: string;
    home_team_name: string;
    away_team_name: string;
    home_score: number;
    away_score: number;
    started_at: string;
    updated_at: string;
  }>(
    db,
    `SELECT
       m.id, c.name AS competition_name,
       ht.name AS home_team_name, at.name AS away_team_name,
       ls.home_score, ls.away_score, ls.started_at, ls.updated_at
     FROM match_live_state ls
     JOIN matches m ON m.id = ls.match_id
     JOIN competitions c ON c.id = m.competition_id
     JOIN seasons s ON s.id = c.season_id
     JOIN teams ht ON ht.id = m.home_team_id
     JOIN teams at ON at.id = m.away_team_id
     ${leagueId === undefined ? "" : "WHERE s.league_id = ?"}
     ORDER BY ls.started_at ASC, m.id ASC`,
    ...(leagueId === undefined ? [] : [leagueId]),
  );
  return rows.map((row) => ({
    id: row.id,
    competitionName: row.competition_name,
    homeTeamName: row.home_team_name,
    awayTeamName: row.away_team_name,
    homeScore: row.home_score,
    awayScore: row.away_score,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
  }));
}

export async function listLiveSquadPlayers(
  db: D1Database,
  seasonId: number,
  teamId: number,
): Promise<LiveSquadPlayer[]> {
  const rows = await dbAll<{
    id: number;
    first_name: string;
    last_name: string;
    display_name: string | null;
    position: string | null;
    shirt_number: number | null;
  }>(
    db,
    `SELECT p.id, p.first_name, p.last_name, p.display_name, p.position, sm.shirt_number
     FROM squad_members sm
     JOIN players p ON p.id = sm.player_id
     WHERE sm.season_id = ? AND sm.team_id = ?
     ORDER BY sm.shirt_number IS NULL, sm.shirt_number, p.last_name, p.first_name`,
    seasonId,
    teamId,
  );
  return rows.map((row) => ({
    id: row.id,
    name: getDisplayName(row),
    position: row.position,
    shirtNumber: row.shirt_number,
  }));
}
