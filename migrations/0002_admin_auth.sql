-- Migration number: 0002 	 2026-12-16T19:41:03.870Z
-- Admin authentication: D1-backed sessions and login throttling.
--
-- Sessions are signed, HttpOnly cookies whose raw token is never stored; only
-- the SHA-256 hash of the token is kept in admin_sessions. Login attempts are
-- tracked per hashed client identifier to throttle repeated failures.

CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL
);

CREATE INDEX admin_sessions_expires_idx ON admin_sessions (expires_at);

CREATE TABLE admin_login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  identifier TEXT NOT NULL,
  succeeded INTEGER NOT NULL CHECK (succeeded IN (0, 1)),
  attempted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX admin_login_attempts_identifier_idx
  ON admin_login_attempts (identifier, attempted_at);
