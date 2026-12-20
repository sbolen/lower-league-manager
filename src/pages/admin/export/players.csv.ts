import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { dbAll } from "../../../lib/db";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { playersToCsv, type PlayerExportRow } from "../../../lib/export/tables";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const leagueId = locals.league?.id ?? 1;
  const rows = await dbAll<{
    first_name: string;
    last_name: string;
    display_name: string | null;
    slug: string;
    position: string | null;
    is_active: number;
    photo_url: string | null;
    photo_consent: number;
    bio: string | null;
  }>(
    env.DB,
    `SELECT first_name, last_name, display_name, slug, position, is_active,
            photo_url, photo_consent, bio
     FROM players
     WHERE league_id = ?
     ORDER BY last_name, first_name`,
    leagueId,
  );
  const exportRows: PlayerExportRow[] = rows.map((row) => ({
    firstName: row.first_name,
    lastName: row.last_name,
    displayName: row.display_name,
    slug: row.slug,
    position: row.position,
    active: row.is_active === 1,
    photoUrl: row.photo_url,
    photoConsent: row.photo_consent === 1,
    bio: row.bio,
  }));
  return csvDownloadResponse(playersToCsv(exportRows), exportFilename("players"));
};
