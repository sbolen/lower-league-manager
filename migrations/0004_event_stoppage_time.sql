-- Migration number: 0004 	 2026-12-16T20:30:57.132Z
-- Optional stoppage-time minutes for match events (for example 90+3').

ALTER TABLE match_events
ADD COLUMN stoppage_minute INTEGER NOT NULL DEFAULT 0
  CHECK (stoppage_minute BETWEEN 0 AND 30);
