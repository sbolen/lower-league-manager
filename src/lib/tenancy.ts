import { dbAll, dbFirst } from "./db";

export const DEFAULT_LEAGUE_ID = 1;
export const DEFAULT_LEAGUE_SLUG = "default-league";
export const DEFAULT_TRIAL_DAYS = 14;

export type MemberRole = "owner" | "admin" | "volunteer";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "unpaid" | "canceled";

export interface League {
  id: number;
  name: string;
  slug: string;
  short_name: string | null;
  timezone: string;
  plan: string;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string | null;
  current_period_end: string | null;
  billing_email: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeagueMembership {
  league_id: number;
  user_id: number;
  role: MemberRole;
}

export interface AuthContext {
  kind: "user" | "legacy";
  userId: number | null;
  leagueId: number;
  role: MemberRole;
  name: string;
  email: string | null;
  tokenHash: string;
  expiresAt: string;
}

export interface PublicLeague {
  id: number;
  name: string;
  slug: string;
  short_name: string | null;
}

const LEAGUE_COLUMNS = `id, name, slug, short_name, timezone, plan, subscription_status,
  trial_ends_at, current_period_end, billing_email, stripe_customer_id, stripe_subscription_id,
  created_at, updated_at`;

export function isSubscriptionActive(
  league: Pick<League, "subscription_status" | "trial_ends_at">,
  now = new Date(),
): boolean {
  if (league.subscription_status === "active") {
    return true;
  }
  if (league.subscription_status === "trialing") {
    if (!league.trial_ends_at) {
      return true;
    }
    return league.trial_ends_at > now.toISOString();
  }
  return false;
}

export function subscriptionStatusLabel(status: string): string {
  switch (status) {
    case "trialing":
      return "Trial";
    case "active":
      return "Active";
    case "past_due":
      return "Past due";
    case "unpaid":
      return "Unpaid";
    case "canceled":
      return "Canceled";
    default:
      return status;
  }
}

export function roleLabel(role: string): string {
  switch (role) {
    case "owner":
      return "Owner";
    case "admin":
      return "League admin";
    case "volunteer":
      return "Club volunteer";
    default:
      return role;
  }
}

export function isLeagueAdminRole(role: MemberRole): boolean {
  return role === "owner" || role === "admin";
}

export function homePathForRole(role: MemberRole): string {
  return isLeagueAdminRole(role) ? "/admin" : "/club";
}

export function leagueBasePath(slug: string): string {
  return slug === DEFAULT_LEAGUE_SLUG ? "" : `/l/${slug}`;
}

export function leaguePublicHref(slug: string, path = "/"): string {
  const base = leagueBasePath(slug);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}` || "/";
}

export function publicPathWithBase(basePath: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${basePath}${normalizedPath}` || "/";
}

export async function getLeagueById(db: D1Database, id: number): Promise<League | null> {
  return dbFirst<League>(db, `SELECT ${LEAGUE_COLUMNS} FROM leagues WHERE id = ?`, id);
}

export async function resolveLeagueBySlug(db: D1Database, slug: string): Promise<League | null> {
  return dbFirst<League>(db, `SELECT ${LEAGUE_COLUMNS} FROM leagues WHERE slug = ?`, slug);
}

export async function listLeaguesForUser(
  db: D1Database,
  userId: number,
): Promise<Array<{ league: League; role: MemberRole }>> {
  const rows = await dbAll<League & { role: MemberRole }>(
    db,
    `SELECT l.id, l.name, l.slug, l.short_name, l.timezone, l.plan, l.subscription_status,
            l.trial_ends_at, l.current_period_end, l.billing_email, l.stripe_customer_id,
            l.stripe_subscription_id, l.created_at, l.updated_at, lm.role
     FROM league_memberships lm
     JOIN leagues l ON l.id = lm.league_id
     WHERE lm.user_id = ?
     ORDER BY CASE lm.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, l.name`,
    userId,
  );
  return rows.map(({ role, ...league }) => ({ league, role }));
}

export type SluggableTable = "seasons" | "venues" | "teams" | "players";

/**
 * Slugs are still globally unique at the database level for backwards
 * compatibility, while public URLs are league-scoped. When a new entity's slug
 * is already taken by another league, disambiguate it with the league id so two
 * leagues can both have a "Riverside Athletic". Duplicates inside the same
 * league are returned unchanged so the normal validation error explains them.
 */
export async function ensureUniqueSlugForLeague(
  db: D1Database,
  table: SluggableTable,
  desiredSlug: string,
  leagueId: number,
  currentId?: number,
): Promise<string> {
  let candidate = desiredSlug;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const row = await dbFirst<{ id: number; league_id: number }>(
      db,
      `SELECT id, league_id FROM ${table} WHERE slug = ?`,
      candidate,
    );
    if (!row) {
      return candidate;
    }
    if (currentId !== undefined && row.id === currentId) {
      return candidate;
    }
    if (attempt === 0 && row.league_id === leagueId) {
      return candidate;
    }
    candidate =
      attempt === 0 ? `${desiredSlug}-${leagueId}` : `${desiredSlug}-${leagueId}-${attempt + 1}`;
  }
  return `${desiredSlug}-${Date.now()}`;
}

export async function listTeamIdsForUser(db: D1Database, userId: number): Promise<number[]> {
  const rows = await dbAll<{ team_id: number }>(
    db,
    "SELECT team_id FROM team_assignments WHERE user_id = ? ORDER BY team_id",
    userId,
  );
  return rows.map((row) => row.team_id);
}
