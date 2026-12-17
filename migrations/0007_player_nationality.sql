-- Migration number: 0007 	 2026-12-17T00:00:00.000Z
-- Optional player nationality, stored as an ISO 3166-1 alpha-2 country code
-- (or a UK home-nation code such as GB-ENG). Display names and flag emoji are
-- derived in the app.

ALTER TABLE players ADD COLUMN nationality TEXT;
