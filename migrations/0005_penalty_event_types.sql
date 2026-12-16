-- Migration number: 0005 	 2026-12-16T20:41:00.000Z
-- Expand live event types with penalty scored and penalty saved.

CREATE TABLE match_events_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams (id),
  player_id INTEGER REFERENCES players (id) ON DELETE SET NULL,
  related_player_id INTEGER REFERENCES players (id) ON DELETE SET NULL,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('goal', 'penalty_scored', 'penalty_saved', 'yellow_card', 'red_card')),
  minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 150),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  stoppage_minute INTEGER NOT NULL DEFAULT 0 CHECK (stoppage_minute BETWEEN 0 AND 30),
  CHECK (
    related_player_id IS NULL
    OR player_id IS NULL
    OR related_player_id <> player_id
  )
);

INSERT INTO match_events_new
  (id, match_id, team_id, player_id, related_player_id, event_type, minute, created_at, stoppage_minute)
SELECT
  id, match_id, team_id, player_id, related_player_id, event_type, minute, created_at, stoppage_minute
FROM match_events;

DROP TABLE match_events;
ALTER TABLE match_events_new RENAME TO match_events;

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
