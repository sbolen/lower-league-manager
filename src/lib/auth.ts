import {
  createSignedSessionToken,
  generateSessionToken,
  sha256Base64Url,
  verifySignedSessionToken,
} from "./security";
import { DEFAULT_LEAGUE_ID, type AuthContext, type MemberRole } from "./tenancy";

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 14 * 24 * 60 * 60;
export const LOGIN_WINDOW_MINUTES = 15;
export const MAX_FAILED_LOGINS = 5;

export interface AdminSession {
  tokenHash: string;
  expiresAt: string;
}

export function parseCookies(header: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) {
    return cookies;
  }
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const name = part.slice(0, separator).trim();
    const rawValue = part.slice(separator + 1).trim();
    if (!name) {
      continue;
    }
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

export function getSessionCookieValue(cookieHeader: string | null): string | null {
  return parseCookies(cookieHeader)[ADMIN_SESSION_COOKIE] ?? null;
}

export function serializeSessionCookie(
  value: string,
  options: { maxAge?: number; secure?: boolean } = {},
): string {
  const maxAge = options.maxAge ?? ADMIN_SESSION_TTL_SECONDS;
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function serializeClearSessionCookie(secure = false): string {
  const parts = [`${ADMIN_SESSION_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export async function createAdminSession(
  db: D1Database,
  secret: string,
  now = new Date(),
): Promise<{ cookieValue: string; session: AdminSession }> {
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }
  const token = generateSessionToken();
  const cookieValue = await createSignedSessionToken(token, secret);
  const tokenHash = await sha256Base64Url(token);
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_SECONDS * 1000).toISOString();

  await db.batch([
    db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(createdAt),
    db
      .prepare("INSERT INTO admin_sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)")
      .bind(tokenHash, createdAt, expiresAt),
  ]);

  return {
    cookieValue,
    session: { tokenHash, expiresAt },
  };
}

export async function getAdminSession(
  db: D1Database,
  secret: string,
  cookieHeader: string | null,
  now = new Date(),
): Promise<AdminSession | null> {
  const cookieValue = getSessionCookieValue(cookieHeader);
  if (!cookieValue) {
    return null;
  }
  const token = await verifySignedSessionToken(cookieValue, secret);
  if (!token) {
    return null;
  }
  const tokenHash = await sha256Base64Url(token);
  const row = await db
    .prepare("SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ token_hash: string; expires_at: string }>();
  if (!row) {
    return null;
  }
  if (row.expires_at <= now.toISOString()) {
    await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return { tokenHash: row.token_hash, expiresAt: row.expires_at };
}

export async function destroyAdminSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
}

export async function createUserSession(
  db: D1Database,
  secret: string,
  userId: number,
  leagueId: number,
  now = new Date(),
): Promise<{ cookieValue: string; tokenHash: string; expiresAt: string }> {
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }
  const token = generateSessionToken();
  const cookieValue = await createSignedSessionToken(token, secret);
  const tokenHash = await sha256Base64Url(token);
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_SECONDS * 1000).toISOString();

  await db.batch([
    db.prepare("DELETE FROM user_sessions WHERE expires_at <= ?").bind(createdAt),
    db
      .prepare(
        "INSERT INTO user_sessions (token_hash, user_id, league_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(tokenHash, userId, leagueId, createdAt, expiresAt),
  ]);

  return { cookieValue, tokenHash, expiresAt };
}

export async function destroyUserSession(db: D1Database, tokenHash: string): Promise<void> {
  await db.prepare("DELETE FROM user_sessions WHERE token_hash = ?").bind(tokenHash).run();
}

/**
 * Resolve the signed session cookie to either a user account session or a
 * legacy deployment admin session. Legacy sessions act as the owner of the
 * default league so existing single-password deployments keep working.
 */
export async function getAuthSession(
  db: D1Database,
  secret: string,
  cookieHeader: string | null,
  now = new Date(),
): Promise<AuthContext | null> {
  const cookieValue = getSessionCookieValue(cookieHeader);
  if (!cookieValue) {
    return null;
  }
  const token = await verifySignedSessionToken(cookieValue, secret);
  if (!token) {
    return null;
  }
  const tokenHash = await sha256Base64Url(token);
  const nowIso = now.toISOString();

  const userRow = await db
    .prepare(
      `SELECT us.user_id, us.league_id, us.expires_at, u.name, u.email, u.is_active, lm.role
       FROM user_sessions us
       JOIN users u ON u.id = us.user_id
       JOIN league_memberships lm ON lm.user_id = us.user_id AND lm.league_id = us.league_id
       WHERE us.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<{
      user_id: number;
      league_id: number;
      expires_at: string;
      name: string;
      email: string;
      is_active: number;
      role: MemberRole;
    }>();

  if (userRow) {
    if (userRow.expires_at <= nowIso) {
      await destroyUserSession(db, tokenHash);
      return null;
    }
    if (userRow.is_active !== 1) {
      return null;
    }
    return {
      kind: "user",
      userId: userRow.user_id,
      leagueId: userRow.league_id,
      role: userRow.role,
      name: userRow.name,
      email: userRow.email,
      tokenHash,
      expiresAt: userRow.expires_at,
    };
  }

  const legacyRow = await db
    .prepare("SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ token_hash: string; expires_at: string }>();
  if (!legacyRow) {
    return null;
  }
  if (legacyRow.expires_at <= nowIso) {
    await destroyAdminSession(db, tokenHash);
    return null;
  }
  return {
    kind: "legacy",
    userId: null,
    leagueId: DEFAULT_LEAGUE_ID,
    role: "owner",
    name: "Deployment admin",
    email: null,
    tokenHash: legacyRow.token_hash,
    expiresAt: legacyRow.expires_at,
  };
}

export async function destroyAuthSession(db: D1Database, auth: AuthContext): Promise<void> {
  if (auth.kind === "user") {
    await destroyUserSession(db, auth.tokenHash);
  } else {
    await destroyAdminSession(db, auth.tokenHash);
  }
}

export async function getLoginIdentifier(headers: Headers): Promise<string> {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = headers.get("cf-connecting-ip")?.trim() || forwarded || "local";
  return `ip:${await sha256Base64Url(ip)}`;
}

export async function isLoginRateLimited(
  db: D1Database,
  identifier: string,
  now = new Date(),
): Promise<boolean> {
  const cutoff = new Date(now.getTime() - LOGIN_WINDOW_MINUTES * 60 * 1000).toISOString();
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM admin_login_attempts
       WHERE identifier = ? AND succeeded = 0 AND attempted_at >= ?`,
    )
    .bind(identifier, cutoff)
    .first<{ count: number }>();
  return (row?.count ?? 0) >= MAX_FAILED_LOGINS;
}

export async function recordLoginFailure(
  db: D1Database,
  identifier: string,
  now = new Date(),
): Promise<void> {
  const cleanupCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  await db.batch([
    db.prepare("DELETE FROM admin_login_attempts WHERE attempted_at < ?").bind(cleanupCutoff),
    db
      .prepare(
        "INSERT INTO admin_login_attempts (identifier, succeeded, attempted_at) VALUES (?, 0, ?)",
      )
      .bind(identifier, now.toISOString()),
  ]);
}

export async function clearLoginFailures(db: D1Database, identifier: string): Promise<void> {
  await db
    .prepare("DELETE FROM admin_login_attempts WHERE identifier = ? AND succeeded = 0")
    .bind(identifier)
    .run();
}
