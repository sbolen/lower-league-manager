-- Migration number: 0003 	 2026-12-16T20:24:51.163Z
-- Live matchday state and event timeline.
--
-- A match stays `scheduled` in the matches table while it is live. The
-- match_live_state row holds the in-progress score, and match_events keeps the
-- manually entered goal/card timeline. Finishing a live match copies the live
-- score into matches, sets status to `completed`, and removes the live row, so
-- standings and season stats continue to include completed matches only.

CREATE TABLE match_live_state (
  match_id INTEGER PRIMARY KEY REFERENCES matches (id) ON DELETE CASCADE,
  home_score INTEGER NOT NULL DEFAULT 0 CHECK (home_score >= 0),
  away_score INTEGER NOT NULL DEFAULT 0 CHECK (away_score >= 0),
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE match_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id),
  player_id INTEGER REFERENCES players (id) ON DELETE SET NULL,
  -- Assist provider for goal events; unused for cards.
  related_player_id INTEGER REFERENCES players (id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('goal', 'yellow_card', 'red_card')),
  minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 150),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (
    related_player_id IS NULL
    OR player_id IS NULL
    OR related_player_id <> player_id
  )
);

CREATE INDEX match_events_match_idx ON match_events (match_id, minute, id);
CREATE INDEX match_events_match_team_idx ON match_events (match_id, team_id);

CREATE TRIGGER match_events_team_participant_insert
BEFORE INSERT ON match_events
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM matches m
  WHERE m.id = NEW.match_id
    AND NEW.team_id IN (m.home_team_id, m.away_team_id)
)
BEGIN
  SELECT RAISE(ABORT, 'match_events.team_id must be a participant in the match');
END;
