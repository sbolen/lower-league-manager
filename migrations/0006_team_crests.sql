-- Migration number: 0006 	 2026-12-16T20:45:00.000Z
-- Club crest images stored per team (PNG, JPEG, or WebP, max 1 MB enforced by app).

CREATE TABLE team_crests (
  team_id INTEGER PRIMARY KEY REFERENCES teams (id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
  image BLOB NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
