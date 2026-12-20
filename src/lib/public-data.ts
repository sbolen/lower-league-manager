import { crestVersionUrl } from "./crests";
import { dbAll, dbFirst } from "./db";
import {
  calculatePlayerSeasonStats,
  calculateStandings,
  type FormResult,
  type MatchInput,
  type PlayerMatchStatsInput,
  type PlayerSeasonStats,
  type StandingsRow,
} from "./stats";
import { DEFAULT_LEAGUE_ID } from "./tenancy";
import { parseTiebreakersJson, type TiebreakerKey } from "./validation";

export interface PublicSeason {
  id: number;
  name: string;
  slug: string;
  start_date: string | null;
  end_date: string | null;
  is_current: number;
  points_win: number;
  points_draw: number;
  points_loss: number;
  tiebreakers: string;
}

export interface PublicCompetition {
  id: number;
  season_id: number;
  name: string;
  slug: string;
  kind: string;
  description: string | null;
  display_order: number;
}

export interface PublicTeam {
  id: number;
  name: string;
  slug: string;
  short_name: string | null;
  home_venue_name: string | null;
}

export interface PublicMatch extends MatchInput {
  competitionId: number;
  competitionName: string;
  competitionSlug: string;
  matchweek: number | null;
  venueName: string | null;
  homeTeamName: string;
  homeTeamSlug: string;
  awayTeamName: string;
  awayTeamSlug: string;
  live: {
    homeScore: number;
    awayScore: number;
    startedAt: string;
  } | null;
}

export interface PublicContext {
  leagueId: number;
  seasons: PublicSeason[];
  season: PublicSeason | null;
  competitions: PublicCompetition[];
  competition: PublicCompetition | null;
}

export interface StandingsTeamRow extends StandingsRow {
  teamName: string;
  teamSlug: string;
  teamShortName: string | null;
}

export interface PlayerStatsViewRow extends PlayerSeasonStats {
  playerName: string;
  playerSlug: string;
  position: string | null;
  teamName: string;
  teamSlug: string;
}

export interface PublicPlayer {
  id: number;
  name: string;
  slug: string;
  position: string | null;
  photoUrl: string | null;
}

export interface RosterMember extends PublicPlayer {
  shirtNumber: number | null;
}

export interface TeamRoster {
  team: PublicTeam;
  members: RosterMember[];
}

export interface PublicPlayerProfile extends PublicPlayer {
  nationality: string | null;
  bio: string | null;
  rosters: Array<{
    seasonName: string;
    seasonSlug: string;
    teamName: string;
    teamSlug: string;
    shirtNumber: number | null;
    isCurrent: boolean;
  }>;
}

export interface PublicTeamProfile {
  team: {
    id: number;
    name: string;
    slug: string;
    shortName: string | null;
    venueName: string | null;
    venueCity: string | null;
    venueRegion: string | null;
    crestUrl: string | null;
  };
  competitions: Array<{ id: number; name: string; slug: string; kind: string }>;
  roster: RosterMember[];
  matches: PublicMatch[];
}

export interface SeasonFixtures {
  season: PublicSeason | null;
  teams: PublicTeam[];
  matches: PublicMatch[];
  team: PublicTeam | null;
  opponent: PublicTeam | null;
}

interface MatchRow {
  id: number;
  competition_id: number;
  competition_name: string;
  competition_slug: string;
  matchweek: number | null;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  status: string;
  kickoff_at: string;
  venue_name: string | null;
  home_team_name: string;
  home_team_slug: string;
  away_team_name: string;
  away_team_slug: string;
  live_match_id: number | null;
  live_home_score: number | null;
  live_away_score: number | null;
  live_started_at: string | null;
}

const MATCH_SELECT = `
  SELECT
    m.id, m.competition_id, c.name AS competition_name, c.slug AS competition_slug,
    m.matchweek, m.home_team_id, m.away_team_id, m.home_score, m.away_score, m.status,
    m.kickoff_at, v.name AS venue_name,
    ht.name AS home_team_name, ht.slug AS home_team_slug,
    at.name AS away_team_name, at.slug AS away_team_slug,
    ls.match_id AS live_match_id, ls.home_score AS live_home_score,
    ls.away_score AS live_away_score, ls.started_at AS live_started_at
  FROM matches m
  JOIN competitions c ON c.id = m.competition_id
  JOIN teams ht ON ht.id = m.home_team_id
  JOIN teams at ON at.id = m.away_team_id
  LEFT JOIN venues v ON v.id = m.venue_id
  LEFT JOIN match_live_state ls ON ls.match_id = m.id
`;

function mapMatchRow(row: MatchRow): PublicMatch {
  const live =
    row.live_match_id !== null && row.live_home_score !== null && row.live_away_score !== null
      ? {
          homeScore: row.live_home_score,
          awayScore: row.live_away_score,
          startedAt: row.live_started_at ?? "",
        }
      : null;
  return {
    id: row.id,
    competitionId: row.competition_id,
    competitionName: row.competition_name,
    competitionSlug: row.competition_slug,
    matchweek: row.matchweek,
    homeTeamId: row.home_team_id,
    awayTeamId: row.away_team_id,
    homeScore: row.home_score,
    awayScore: row.away_score,
    status: row.status,
    kickoffAt: row.kickoff_at,
    venueName: row.venue_name,
    homeTeamName: row.home_team_name,
    homeTeamSlug: row.home_team_slug,
    awayTeamName: row.away_team_name,
    awayTeamSlug: row.away_team_slug,
    live,
  };
}

export function getFormResultLabel(result: FormResult): string {
  if (result === "W") {
    return "Win";
  }
  if (result === "D") {
    return "Draw";
  }
  return "Loss";
}

export function getMatchStatusLabel(match: Pick<PublicMatch, "status">): string {
  switch (match.status) {
    case "completed":
      return "Completed";
    case "postponed":
      return "Postponed";
    case "cancelled":
      return "Canceled";
    default:
      return "Scheduled";
  }
}

export function formatMatchScore(
  match: Pick<PublicMatch, "status" | "homeScore" | "awayScore" | "live">,
): string {
  if (match.live) {
    return `Live ${match.live.homeScore}–${match.live.awayScore}`;
  }
  if (match.status === "completed" && match.homeScore !== null && match.awayScore !== null) {
    return `${match.homeScore}–${match.awayScore}`;
  }
  return getMatchStatusLabel(match);
}

export function getDisplayName(player: {
  display_name?: string | null;
  first_name: string;
  last_name: string;
}): string {
  const preferred = player.display_name?.trim();
  return preferred || `${player.first_name} ${player.last_name}`.trim();
}

export async function listPublicSeasons(
  db: D1Database,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicSeason[]> {
  return dbAll<PublicSeason>(
    db,
    `SELECT id, name, slug, start_date, end_date, is_current,
            points_win, points_draw, points_loss, tiebreakers
     FROM seasons
     WHERE league_id = ?
     ORDER BY is_current DESC, start_date DESC, name DESC`,
    leagueId,
  );
}

export async function resolveSeasonBySlug(
  db: D1Database,
  slug: string | null,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicSeason | null> {
  const seasons = await listPublicSeasons(db, leagueId);
  return (
    (slug ? seasons.find((season) => season.slug === slug) : undefined) ??
    seasons.find((season) => season.is_current === 1) ??
    seasons[0] ??
    null
  );
}

export async function listPublicCompetitions(
  db: D1Database,
  seasonId: number,
): Promise<PublicCompetition[]> {
  return dbAll<PublicCompetition>(
    db,
    `SELECT id, season_id, name, slug, kind, description, display_order
     FROM competitions
     WHERE season_id = ?
     ORDER BY display_order, name`,
    seasonId,
  );
}

export async function resolvePublicContext(
  db: D1Database,
  url: URL,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicContext> {
  const seasons = await listPublicSeasons(db, leagueId);
  const requestedSeason = url.searchParams.get("season");
  const season =
    (requestedSeason ? seasons.find((entry) => entry.slug === requestedSeason) : undefined) ??
    seasons.find((entry) => entry.is_current === 1) ??
    seasons[0] ??
    null;
  const competitions = season ? await listPublicCompetitions(db, season.id) : [];
  const requestedCompetition = url.searchParams.get("competition");
  const competition =
    (requestedCompetition
      ? competitions.find((entry) => entry.slug === requestedCompetition)
      : undefined) ??
    competitions.find((entry) => entry.kind === "league") ??
    competitions[0] ??
    null;
  return { leagueId, seasons, season, competitions, competition };
}

export async function listPublicTeams(
  db: D1Database,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicTeam[]> {
  return dbAll<PublicTeam>(
    db,
    `SELECT t.id, t.name, t.slug, t.short_name, v.name AS home_venue_name
     FROM teams t
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE t.league_id = ?
     ORDER BY t.name`,
    leagueId,
  );
}

export async function listCompetitionTeams(
  db: D1Database,
  competitionId: number,
): Promise<PublicTeam[]> {
  return dbAll<PublicTeam>(
    db,
    `SELECT t.id, t.name, t.slug, t.short_name, v.name AS home_venue_name
     FROM competition_teams ct
     JOIN teams t ON t.id = ct.team_id
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE ct.competition_id = ?
     ORDER BY t.name`,
    competitionId,
  );
}

export async function listCompetitionMatches(
  db: D1Database,
  competitionId: number,
): Promise<PublicMatch[]> {
  const rows = await dbAll<MatchRow>(
    db,
    `${MATCH_SELECT}
     WHERE m.competition_id = ?
     ORDER BY m.kickoff_at ASC, m.id ASC`,
    competitionId,
  );
  return rows.map(mapMatchRow);
}

export async function listSeasonMatches(db: D1Database, seasonId: number): Promise<PublicMatch[]> {
  const rows = await dbAll<MatchRow>(
    db,
    `${MATCH_SELECT}
     WHERE c.season_id = ?
     ORDER BY m.kickoff_at ASC, m.id ASC`,
    seasonId,
  );
  return rows.map(mapMatchRow);
}

interface PlayerMatchStatsRow {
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
}

function mapPlayerMatchStatsRow(row: PlayerMatchStatsRow): PlayerMatchStatsInput {
  return {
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
  };
}

const PLAYER_MATCH_STATS_COLUMNS = `pms.match_id, pms.player_id, pms.team_id, pms.started,
  pms.minutes_played, pms.goals, pms.assists, pms.yellow_cards, pms.red_cards,
  pms.clean_sheet, pms.goals_conceded`;

export async function listPlayerMatchStatsForCompetition(
  db: D1Database,
  competitionId: number,
): Promise<PlayerMatchStatsInput[]> {
  const rows = await dbAll<PlayerMatchStatsRow>(
    db,
    `SELECT ${PLAYER_MATCH_STATS_COLUMNS}
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     WHERE m.competition_id = ?`,
    competitionId,
  );
  return rows.map(mapPlayerMatchStatsRow);
}

/** Box-score rows across every competition in a season (league-wide stats). */
export async function listPlayerMatchStatsForSeason(
  db: D1Database,
  seasonId: number,
): Promise<PlayerMatchStatsInput[]> {
  const rows = await dbAll<PlayerMatchStatsRow>(
    db,
    `SELECT ${PLAYER_MATCH_STATS_COLUMNS}
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN competitions c ON c.id = m.competition_id
     WHERE c.season_id = ?`,
    seasonId,
  );
  return rows.map(mapPlayerMatchStatsRow);
}

export async function getStandingsForCompetition(
  db: D1Database,
  season: PublicSeason,
  competition: PublicCompetition,
): Promise<StandingsTeamRow[]> {
  const teams = await listCompetitionTeams(db, competition.id);
  const matches = await listCompetitionMatches(db, competition.id);
  const playerMatchStats = await listPlayerMatchStatsForCompetition(db, competition.id);
  const standings = calculateStandings({
    teams: teams.map((team) => ({ id: team.id, name: team.name })),
    matches,
    scoring: {
      pointsWin: season.points_win,
      pointsDraw: season.points_draw,
      pointsLoss: season.points_loss,
    },
    tiebreakers: parseTiebreakersJson(season.tiebreakers) as TiebreakerKey[],
    playerMatchStats,
  });
  const teamById = new Map(teams.map((team) => [team.id, team]));
  return standings.map((row) => {
    const team = teamById.get(row.teamId);
    return {
      ...row,
      teamName: team?.name ?? `Team ${row.teamId}`,
      teamSlug: team?.slug ?? "",
      teamShortName: team?.short_name ?? null,
    };
  });
}

async function buildPlayerStatsViewRows(
  db: D1Database,
  matches: PublicMatch[],
  stats: PlayerMatchStatsInput[],
  leagueId: number,
): Promise<PlayerStatsViewRow[]> {
  const aggregates = calculatePlayerSeasonStats({ matches, stats });

  const players = await dbAll<{
    id: number;
    first_name: string;
    last_name: string;
    display_name: string | null;
    slug: string;
    position: string | null;
  }>(
    db,
    `SELECT id, first_name, last_name, display_name, slug, position
     FROM players
     WHERE league_id = ?`,
    leagueId,
  );
  const teams = await dbAll<{ id: number; name: string; slug: string }>(
    db,
    "SELECT id, name, slug FROM teams WHERE league_id = ?",
    leagueId,
  );
  const playerById = new Map(players.map((player) => [player.id, player]));
  const teamById = new Map(teams.map((team) => [team.id, team]));

  const rows = aggregates.map((row) => {
    const player = playerById.get(row.playerId);
    const team = teamById.get(row.teamId);
    return {
      ...row,
      playerName: player ? getDisplayName(player) : `Player ${row.playerId}`,
      playerSlug: player?.slug ?? "",
      position: player?.position ?? null,
      teamName: team?.name ?? `Team ${row.teamId}`,
      teamSlug: team?.slug ?? "",
    };
  });

  rows.sort(
    (left, right) =>
      right.goals - left.goals ||
      right.assists - left.assists ||
      right.appearances - left.appearances ||
      left.playerName.localeCompare(right.playerName) ||
      left.teamName.localeCompare(right.teamName),
  );
  return rows;
}

export async function getPlayerStatsForCompetition(
  db: D1Database,
  _season: PublicSeason,
  competition: PublicCompetition,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PlayerStatsViewRow[]> {
  const matches = await listCompetitionMatches(db, competition.id);
  const stats = await listPlayerMatchStatsForCompetition(db, competition.id);
  return buildPlayerStatsViewRows(db, matches, stats, leagueId);
}

/**
 * League-wide player totals across every competition in a season, so a league
 * can rank all players from all teams in one table.
 */
export async function getPlayerStatsForSeason(
  db: D1Database,
  season: PublicSeason,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PlayerStatsViewRow[]> {
  const matches = await listSeasonMatches(db, season.id);
  const stats = await listPlayerMatchStatsForSeason(db, season.id);
  return buildPlayerStatsViewRows(db, matches, stats, leagueId);
}

export async function listAllActivePlayers(
  db: D1Database,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicPlayer[]> {
  const rows = await dbAll<{
    id: number;
    first_name: string;
    last_name: string;
    display_name: string | null;
    slug: string;
    position: string | null;
    photo_url: string | null;
    photo_consent: number;
  }>(
    db,
    `SELECT id, first_name, last_name, display_name, slug, position, photo_url, photo_consent
     FROM players
     WHERE is_active = 1 AND league_id = ?
     ORDER BY last_name, first_name`,
    leagueId,
  );
  return rows.map((row) => ({
    id: row.id,
    name: getDisplayName(row),
    slug: row.slug,
    position: row.position,
    photoUrl: row.photo_consent === 1 ? row.photo_url : null,
  }));
}

export async function listSquadRostersForSeason(
  db: D1Database,
  seasonId: number | null,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<TeamRoster[]> {
  if (seasonId === null) {
    return [];
  }
  const teams = await dbAll<PublicTeam>(
    db,
    `SELECT DISTINCT t.id, t.name, t.slug, t.short_name, v.name AS home_venue_name
     FROM teams t
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE t.league_id = ? AND (
       t.id IN (
         SELECT ct.team_id
         FROM competition_teams ct
         JOIN competitions c ON c.id = ct.competition_id
         WHERE c.season_id = ?
       ) OR t.id IN (
         SELECT sm.team_id FROM squad_members sm WHERE sm.season_id = ?
       )
     )
     ORDER BY t.name`,
    leagueId,
    seasonId,
    seasonId,
  );
  const members = await dbAll<{
    team_id: number;
    shirt_number: number | null;
    id: number;
    first_name: string;
    last_name: string;
    display_name: string | null;
    slug: string;
    position: string | null;
    photo_url: string | null;
    photo_consent: number;
  }>(
    db,
    `SELECT sm.team_id, sm.shirt_number, p.id, p.first_name, p.last_name, p.display_name,
            p.slug, p.position, p.photo_url, p.photo_consent
     FROM squad_members sm
     JOIN players p ON p.id = sm.player_id
     WHERE sm.season_id = ? AND p.is_active = 1 AND p.league_id = ?
     ORDER BY sm.shirt_number IS NULL, sm.shirt_number, p.last_name, p.first_name`,
    seasonId,
    leagueId,
  );
  const byTeam = new Map<number, RosterMember[]>();
  for (const member of members) {
    const list = byTeam.get(member.team_id) ?? [];
    list.push({
      id: member.id,
      name: getDisplayName(member),
      slug: member.slug,
      position: member.position,
      photoUrl: member.photo_consent === 1 ? member.photo_url : null,
      shirtNumber: member.shirt_number,
    });
    byTeam.set(member.team_id, list);
  }
  return teams.map((team) => ({ team, members: byTeam.get(team.id) ?? [] }));
}

export async function getPublicPlayerBySlug(
  db: D1Database,
  slug: string,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicPlayerProfile | null> {
  const player = await dbFirst<{
    id: number;
    first_name: string;
    last_name: string;
    display_name: string | null;
    slug: string;
    position: string | null;
    nationality: string | null;
    bio: string | null;
    photo_url: string | null;
    photo_consent: number;
  }>(
    db,
    `SELECT id, first_name, last_name, display_name, slug, position, nationality, bio,
            photo_url, photo_consent
     FROM players
     WHERE slug = ? AND is_active = 1 AND league_id = ?`,
    slug,
    leagueId,
  );
  if (!player) {
    return null;
  }
  const rosters = await dbAll<{
    season_name: string;
    season_slug: string;
    is_current: number;
    team_name: string;
    team_slug: string;
    shirt_number: number | null;
  }>(
    db,
    `SELECT s.name AS season_name, s.slug AS season_slug, s.is_current,
            t.name AS team_name, t.slug AS team_slug, sm.shirt_number
     FROM squad_members sm
     JOIN seasons s ON s.id = sm.season_id
     JOIN teams t ON t.id = sm.team_id
     WHERE sm.player_id = ?
     ORDER BY s.is_current DESC, s.start_date DESC, s.name DESC, t.name`,
    player.id,
  );
  return {
    id: player.id,
    name: getDisplayName(player),
    slug: player.slug,
    position: player.position,
    nationality: player.nationality,
    photoUrl: player.photo_consent === 1 ? player.photo_url : null,
    bio: player.bio,
    rosters: rosters.map((row) => ({
      seasonName: row.season_name,
      seasonSlug: row.season_slug,
      teamName: row.team_name,
      teamSlug: row.team_slug,
      shirtNumber: row.shirt_number,
      isCurrent: row.is_current === 1,
    })),
  };
}

export async function getPublicTeamBySlug(
  db: D1Database,
  slug: string,
  seasonId: number | null,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<PublicTeamProfile | null> {
  const team = await dbFirst<{
    id: number;
    name: string;
    slug: string;
    short_name: string | null;
    venue_name: string | null;
    venue_city: string | null;
    venue_region: string | null;
    crest_updated_at: string | null;
  }>(
    db,
    `SELECT t.id, t.name, t.slug, t.short_name,
            v.name AS venue_name, v.city AS venue_city, v.region AS venue_region,
            (SELECT tc.updated_at FROM team_crests tc WHERE tc.team_id = t.id) AS crest_updated_at
     FROM teams t
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE t.slug = ? AND t.league_id = ?`,
    slug,
    leagueId,
  );
  if (!team) {
    return null;
  }

  const competitions =
    seasonId !== null
      ? await dbAll<{ id: number; name: string; slug: string; kind: string }>(
          db,
          `SELECT c.id, c.name, c.slug, c.kind
           FROM competitions c
           JOIN competition_teams ct ON ct.competition_id = c.id
           WHERE c.season_id = ? AND ct.team_id = ?
           ORDER BY c.display_order, c.name`,
          seasonId,
          team.id,
        )
      : [];

  const roster =
    seasonId !== null
      ? (
          await dbAll<{
            shirt_number: number | null;
            id: number;
            first_name: string;
            last_name: string;
            display_name: string | null;
            slug: string;
            position: string | null;
            photo_url: string | null;
            photo_consent: number;
          }>(
            db,
            `SELECT sm.shirt_number, p.id, p.first_name, p.last_name, p.display_name,
                    p.slug, p.position, p.photo_url, p.photo_consent
             FROM squad_members sm
             JOIN players p ON p.id = sm.player_id
             WHERE sm.season_id = ? AND sm.team_id = ? AND p.is_active = 1 AND p.league_id = ?
             ORDER BY sm.shirt_number IS NULL, sm.shirt_number, p.last_name, p.first_name`,
            seasonId,
            team.id,
            leagueId,
          )
        ).map((member) => ({
          id: member.id,
          name: getDisplayName(member),
          slug: member.slug,
          position: member.position,
          photoUrl: member.photo_consent === 1 ? member.photo_url : null,
          shirtNumber: member.shirt_number,
        }))
      : [];

  const matches =
    seasonId !== null
      ? (await listSeasonMatches(db, seasonId)).filter(
          (match) => match.homeTeamId === team.id || match.awayTeamId === team.id,
        )
      : [];

  return {
    team: {
      id: team.id,
      name: team.name,
      slug: team.slug,
      shortName: team.short_name,
      venueName: team.venue_name,
      venueCity: team.venue_city,
      venueRegion: team.venue_region,
      crestUrl: crestVersionUrl(team.id, team.crest_updated_at),
    },
    competitions,
    roster,
    matches,
  };
}

export async function listTeamsWithSeasonCompetitions(
  db: D1Database,
  seasonId: number | null,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<Array<PublicTeam & { competitions: string[]; crestUrl: string | null }>> {
  const teams = await dbAll<PublicTeam & { crest_updated_at: string | null }>(
    db,
    `SELECT t.id, t.name, t.slug, t.short_name, v.name AS home_venue_name,
            (SELECT tc.updated_at FROM team_crests tc WHERE tc.team_id = t.id) AS crest_updated_at
     FROM teams t
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE t.league_id = ?
     ORDER BY t.name`,
    leagueId,
  );
  const membership =
    seasonId !== null
      ? await dbAll<{ team_id: number; name: string }>(
          db,
          `SELECT ct.team_id, c.name
           FROM competition_teams ct
           JOIN competitions c ON c.id = ct.competition_id
           WHERE c.season_id = ?
           ORDER BY c.display_order, c.name`,
          seasonId,
        )
      : [];
  const byTeam = new Map<number, string[]>();
  for (const row of membership) {
    const list = byTeam.get(row.team_id) ?? [];
    if (!list.includes(row.name)) {
      list.push(row.name);
    }
    byTeam.set(row.team_id, list);
  }
  return teams.map((team) => ({
    id: team.id,
    name: team.name,
    slug: team.slug,
    short_name: team.short_name,
    home_venue_name: team.home_venue_name,
    competitions: byTeam.get(team.id) ?? [],
    crestUrl: crestVersionUrl(team.id, team.crest_updated_at),
  }));
}

export async function getSeasonFixtures(
  db: D1Database,
  season: PublicSeason | null,
  teamSlug: string | null,
  opponentSlug: string | null,
  leagueId = DEFAULT_LEAGUE_ID,
): Promise<SeasonFixtures> {
  const teams = await listPublicTeams(db, leagueId);
  const team = teamSlug ? (teams.find((entry) => entry.slug === teamSlug) ?? null) : null;
  const opponent = opponentSlug
    ? (teams.find((entry) => entry.slug === opponentSlug) ?? null)
    : null;

  let matches = season ? await listSeasonMatches(db, season.id) : [];
  if (team && opponent) {
    matches = matches.filter(
      (match) =>
        (match.homeTeamId === team.id && match.awayTeamId === opponent.id) ||
        (match.homeTeamId === opponent.id && match.awayTeamId === team.id),
    );
  } else if (team) {
    matches = matches.filter(
      (match) => match.homeTeamId === team.id || match.awayTeamId === team.id,
    );
  } else if (opponent) {
    matches = matches.filter(
      (match) => match.homeTeamId === opponent.id || match.awayTeamId === opponent.id,
    );
  }

  return { season, teams, matches, team, opponent };
}
