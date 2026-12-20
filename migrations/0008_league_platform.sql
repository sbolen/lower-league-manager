-- Migration number: 0008 	 2026-12-20T00:00:00.000Z
-- League platform: multi-tenant leagues, user accounts with roles, club matchday
-- submissions, and subscription state.
--
-- Existing single-deployment data belongs to the seeded default league (id 1).
-- Root league entities (seasons, venues, teams, players) carry a league_id;
-- competitions inherit their league through seasons, and matches inherit it
-- through competitions. Child tables are reached through those relations.

CREATE TABLE leagues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_name TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  plan TEXT NOT NULL DEFAULT 'standard',
  subscription_status TEXT NOT NULL DEFAULT 'trialing'
    CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'unpaid', 'canceled')),
  trial_ends_at TEXT,
  current_period_end TEXT,
  billing_email TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX leagues_stripe_customer_idx ON leagues (stripe_customer_id);
CREATE INDEX leagues_stripe_subscription_idx ON leagues (stripe_subscription_id);

-- Existing installations keep working as the default, active league.
INSERT INTO leagues (id, name, slug, short_name, subscription_status)
VALUES (1, 'Default League', 'default-league', 'Default', 'active');

ALTER TABLE seasons ADD COLUMN league_id INTEGER NOT NULL DEFAULT 1;
ALTER TABLE venues ADD COLUMN league_id INTEGER NOT NULL DEFAULT 1;
ALTER TABLE teams ADD COLUMN league_id INTEGER NOT NULL DEFAULT 1;
ALTER TABLE players ADD COLUMN league_id INTEGER NOT NULL DEFAULT 1;

CREATE INDEX seasons_league_idx ON seasons (league_id, is_current, start_date);
CREATE INDEX venues_league_idx ON venues (league_id, name);
CREATE INDEX teams_league_idx ON teams (league_id, name);
CREATE INDEX players_league_idx ON players (league_id, last_name, first_name);

-- Only one current season per league.
DROP INDEX seasons_single_current_idx;
CREATE UNIQUE INDEX seasons_league_current_idx ON seasons (league_id) WHERE is_current = 1;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE user_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  league_id INTEGER NOT NULL REFERENCES leagues (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL
);

CREATE INDEX user_sessions_expires_idx ON user_sessions (expires_at);
CREATE INDEX user_sessions_user_idx ON user_sessions (user_id);

CREATE TABLE league_memberships (
  league_id INTEGER NOT NULL REFERENCES leagues (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'volunteer')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (league_id, user_id)
);

CREATE INDEX league_memberships_user_idx ON league_memberships (user_id, league_id);

-- Club volunteers are assigned to one or more teams in their league.
CREATE TABLE team_assignments (
  team_id INTEGER NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (team_id, user_id)
);

CREATE INDEX team_assignments_user_idx ON team_assignments (user_id, team_id);

-- A club volunteer's matchday report for one side of a fixture. Submissions
-- stay separate from official data until a league admin approves them.
CREATE TABLE match_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  submitted_by_user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  home_score INTEGER NOT NULL CHECK (home_score >= 0),
  away_score INTEGER NOT NULL CHECK (away_score >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note TEXT,
  reviewed_by_user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (match_id, team_id)
);

CREATE INDEX match_submissions_status_idx ON match_submissions (status, submitted_at);
CREATE INDEX match_submissions_match_idx ON match_submissions (match_id);
CREATE INDEX match_submissions_team_idx ON match_submissions (team_id);

CREATE TRIGGER match_submissions_team_participant_insert
BEFORE INSERT ON match_submissions
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM matches m
  WHERE m.id = NEW.match_id
    AND NEW.team_id IN (m.home_team_id, m.away_team_id)
)
BEGIN
  SELECT RAISE(ABORT, 'match_submissions.team_id must be a participant in the match');
END;

CREATE TRIGGER match_submissions_team_participant_update
BEFORE UPDATE OF match_id, team_id ON match_submissions
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM matches m
  WHERE m.id = NEW.match_id
    AND NEW.team_id IN (m.home_team_id, m.away_team_id)
)
BEGIN
  SELECT RAISE(ABORT, 'match_submissions.team_id must be a participant in the match');
END;

CREATE TABLE match_submission_player_stats (
  submission_id INTEGER NOT NULL REFERENCES match_submissions (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  started INTEGER NOT NULL DEFAULT 0 CHECK (started IN (0, 1)),
  minutes_played INTEGER NOT NULL DEFAULT 0 CHECK (minutes_played >= 0),
  goals INTEGER NOT NULL DEFAULT 0 CHECK (goals >= 0),
  assists INTEGER NOT NULL DEFAULT 0 CHECK (assists >= 0),
  yellow_cards INTEGER NOT NULL DEFAULT 0 CHECK (yellow_cards >= 0),
  red_cards INTEGER NOT NULL DEFAULT 0 CHECK (red_cards >= 0),
  clean_sheet INTEGER NOT NULL DEFAULT 0 CHECK (clean_sheet IN (0, 1)),
  goals_conceded INTEGER NOT NULL DEFAULT 0 CHECK (goals_conceded >= 0),
  PRIMARY KEY (submission_id, player_id)
);

CREATE INDEX match_submission_player_stats_player_idx
  ON match_submission_player_stats (player_id);
