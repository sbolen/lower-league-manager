import {
  createSignedSessionToken,
  generateSessionToken,
  sha256Base64Url,
  verifySignedSessionToken,
} from "./security";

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
