-- Migration number: 0001 	 2026-12-16T19:36:03.108Z
-- Initial schema for Lower League Manager.
--
-- Conventions:
-- - Primary keys are integer rowids; public URLs use unique slugs.
-- - Timestamps are ISO-8601 UTC strings.
-- - Dates without a time use ISO-8601 calendar dates (YYYY-MM-DD).
-- - Booleans are stored as INTEGER 0/1 with CHECK constraints.
-- - Foreign keys are enforced by D1; delete behavior is declared per relation.

CREATE TABLE seasons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  start_date TEXT,
  end_date TEXT,
  is_current INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1)),
  points_win INTEGER NOT NULL DEFAULT 3 CHECK (points_win >= 0),
  points_draw INTEGER NOT NULL DEFAULT 1 CHECK (points_draw >= 0),
  points_loss INTEGER NOT NULL DEFAULT 0 CHECK (points_loss >= 0),
  -- Ordered JSON array of tiebreaker keys applied after points:
  -- "goal_difference", "goals_scored", "head_to_head_points",
  -- "head_to_head_goal_difference", "head_to_head_goals_scored", "wins",
  -- "fewest_losses", "fair_play".
  tiebreakers TEXT NOT NULL DEFAULT '["goal_difference","goals_scored","head_to_head_points","head_to_head_goal_difference","wins"]'
    CHECK (json_valid(tiebreakers) AND json_type(tiebreakers) = 'array'),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (start_date IS NULL OR end_date IS NULL OR start_date <= end_date)
);

CREATE UNIQUE INDEX seasons_single_current_idx ON seasons (is_current) WHERE is_current = 1;

CREATE TABLE competitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  season_id INTEGER NOT NULL REFERENCES seasons (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'league' CHECK (kind IN ('league', 'cup', 'friendly')),
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (season_id, slug),
  UNIQUE (season_id, name)
);

CREATE INDEX competitions_season_idx ON competitions (season_id, display_order);

CREATE TABLE venues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  region TEXT,
  postal_code TEXT,
  country TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE teams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_name TEXT CHECK (short_name IS NULL OR length(short_name) BETWEEN 1 AND 12),
  home_venue_id INTEGER REFERENCES venues (id) ON DELETE SET NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX teams_home_venue_idx ON teams (home_venue_id);

CREATE TABLE competition_teams (
  competition_id INTEGER NOT NULL REFERENCES competitions (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (competition_id, team_id)
);

CREATE INDEX competition_teams_team_idx ON competition_teams (team_id);

CREATE TABLE players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  display_name TEXT,
  slug TEXT NOT NULL UNIQUE,
  position TEXT CHECK (position IS NULL OR position IN ('GK', 'DF', 'MF', 'FW')),
  photo_url TEXT,
  -- Photos are off by default and may only be stored once an admin confirms consent.
  photo_consent INTEGER NOT NULL DEFAULT 0 CHECK (photo_consent IN (0, 1)),
  bio TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (photo_url IS NULL OR photo_consent = 1)
);

CREATE TABLE squad_members (
  season_id INTEGER NOT NULL REFERENCES seasons (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  shirt_number INTEGER CHECK (shirt_number IS NULL OR shirt_number BETWEEN 1 AND 99),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (season_id, team_id, player_id)
);

CREATE INDEX squad_members_team_season_idx ON squad_members (team_id, season_id);
CREATE INDEX squad_members_player_idx ON squad_members (player_id);
CREATE UNIQUE INDEX squad_members_team_season_number_idx
  ON squad_members (season_id, team_id, shirt_number)
  WHERE shirt_number IS NOT NULL;

CREATE TABLE matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  competition_id INTEGER NOT NULL REFERENCES competitions (id) ON DELETE CASCADE,
  matchweek INTEGER CHECK (matchweek IS NULL OR matchweek > 0),
  home_team_id INTEGER NOT NULL REFERENCES teams (id),
  away_team_id INTEGER NOT NULL REFERENCES teams (id),
  venue_id INTEGER REFERENCES venues (id) ON DELETE SET NULL,
  -- ISO-8601 local wall-clock date-time as entered by an admin, e.g. "2026-09-12T18:00:00".
  kickoff_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'completed', 'postponed', 'cancelled')),
  home_score INTEGER CHECK (home_score IS NULL OR home_score >= 0),
  away_score INTEGER CHECK (away_score IS NULL OR away_score >= 0),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (home_team_id <> away_team_id),
  -- Completed matches require both scores; all other statuses must leave them empty.
  CHECK (
    (status = 'completed' AND home_score IS NOT NULL AND away_score IS NOT NULL)
    OR
    (status <> 'completed' AND home_score IS NULL AND away_score IS NULL)
  )
);

CREATE INDEX matches_competition_kickoff_idx ON matches (competition_id, kickoff_at);
CREATE INDEX matches_kickoff_idx ON matches (kickoff_at);
CREATE INDEX matches_home_team_idx ON matches (home_team_id, kickoff_at);
CREATE INDEX matches_away_team_idx ON matches (away_team_id, kickoff_at);
CREATE INDEX matches_venue_idx ON matches (venue_id);

CREATE TABLE player_match_stats (
  match_id INTEGER NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id),
  started INTEGER NOT NULL DEFAULT 0 CHECK (started IN (0, 1)),
  minutes_played INTEGER NOT NULL DEFAULT 0 CHECK (minutes_played >= 0),
  goals INTEGER NOT NULL DEFAULT 0 CHECK (goals >= 0),
  assists INTEGER NOT NULL DEFAULT 0 CHECK (assists >= 0),
  yellow_cards INTEGER NOT NULL DEFAULT 0 CHECK (yellow_cards >= 0),
  red_cards INTEGER NOT NULL DEFAULT 0 CHECK (red_cards >= 0),
  -- Goalkeeper / team clean-sheet flags and goals conceded.
  clean_sheet INTEGER NOT NULL DEFAULT 0 CHECK (clean_sheet IN (0, 1)),
  goals_conceded INTEGER NOT NULL DEFAULT 0 CHECK (goals_conceded >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (match_id, player_id)
);

CREATE INDEX player_match_stats_player_idx ON player_match_stats (player_id);
CREATE INDEX player_match_stats_team_idx ON player_match_stats (team_id);
CREATE INDEX player_match_stats_match_team_idx ON player_match_stats (match_id, team_id);

-- A player's stat row must belong to one of the two teams playing that match.
CREATE TRIGGER player_match_stats_team_participant_insert
BEFORE INSERT ON player_match_stats
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM matches m
  WHERE m.id = NEW.match_id
    AND NEW.team_id IN (m.home_team_id, m.away_team_id)
)
BEGIN
  SELECT RAISE(ABORT, 'player_match_stats.team_id must be a participant in the match');
END;

CREATE TRIGGER player_match_stats_team_participant_update
BEFORE UPDATE OF match_id, team_id ON player_match_stats
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM matches m
  WHERE m.id = NEW.match_id
    AND NEW.team_id IN (m.home_team_id, m.away_team_id)
)
BEGIN
  SELECT RAISE(ABORT, 'player_match_stats.team_id must be a participant in the match');
END;

-- Team match statistics are derived from completed results and the season's
-- scoring rules, so this view updates automatically when a result or scoring
-- value changes. Two rows are produced per completed match (home and away).
CREATE VIEW team_match_stats AS
SELECT
  m.id AS match_id,
  c.season_id AS season_id,
  m.competition_id AS competition_id,
  m.home_team_id AS team_id,
  m.away_team_id AS opponent_team_id,
  1 AS is_home,
  m.home_score AS goals_for,
  m.away_score AS goals_against,
  m.home_score - m.away_score AS goal_difference,
  CASE
    WHEN m.home_score > m.away_score THEN 'win'
    WHEN m.home_score = m.away_score THEN 'draw'
    ELSE 'loss'
  END AS result,
  CASE
    WHEN m.home_score > m.away_score THEN s.points_win
    WHEN m.home_score = m.away_score THEN s.points_draw
    ELSE s.points_loss
  END AS points,
  CASE WHEN m.away_score = 0 THEN 1 ELSE 0 END AS clean_sheet
FROM matches m
JOIN competitions c ON c.id = m.competition_id
JOIN seasons s ON s.id = c.season_id
WHERE m.status = 'completed'
UNION ALL
SELECT
  m.id AS match_id,
  c.season_id AS season_id,
  m.competition_id AS competition_id,
  m.away_team_id AS team_id,
  m.home_team_id AS opponent_team_id,
  0 AS is_home,
  m.away_score AS goals_for,
  m.home_score AS goals_against,
  m.away_score - m.home_score AS goal_difference,
  CASE
    WHEN m.away_score > m.home_score THEN 'win'
    WHEN m.away_score = m.home_score THEN 'draw'
    ELSE 'loss'
  END AS result,
  CASE
    WHEN m.away_score > m.home_score THEN s.points_win
    WHEN m.away_score = m.home_score THEN s.points_draw
    ELSE s.points_loss
  END AS points,
  CASE WHEN m.home_score = 0 THEN 1 ELSE 0 END AS clean_sheet
FROM matches m
JOIN competitions c ON c.id = m.competition_id
JOIN seasons s ON s.id = c.season_id
WHERE m.status = 'completed';
