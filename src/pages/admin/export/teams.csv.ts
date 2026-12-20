import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { dbAll } from "../../../lib/db";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { teamsToCsv, type TeamExportRow } from "../../../lib/export/tables";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const leagueId = locals.league?.id ?? 1;
  const rows = await dbAll<{
    name: string;
    slug: string;
    short_name: string | null;
    home_venue_name: string | null;
    notes: string | null;
  }>(
    env.DB,
    `SELECT t.name, t.slug, t.short_name, v.name AS home_venue_name, t.notes
     FROM teams t
     LEFT JOIN venues v ON v.id = t.home_venue_id
     WHERE t.league_id = ?
     ORDER BY t.name`,
    leagueId,
  );
  const exportRows: TeamExportRow[] = rows.map((row) => ({
    name: row.name,
    slug: row.slug,
    shortName: row.short_name,
    homeVenueName: row.home_venue_name,
    notes: row.notes,
  }));
  return csvDownloadResponse(teamsToCsv(exportRows), exportFilename("teams"));
};
