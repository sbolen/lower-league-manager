import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { dbAll } from "../../../lib/db";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { rostersToCsv, type RosterExportRow } from "../../../lib/export/tables";
import { getDisplayName, resolveSeasonBySlug } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.league?.id ?? 1;
  const season = await resolveSeasonBySlug(env.DB, url.searchParams.get("season"), leagueId);
  if (!season) {
    return new Response("No season data is available.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const rows = await dbAll<{
    season_name: string;
    team_name: string;
    shirt_number: number | null;
    first_name: string;
    last_name: string;
    display_name: string | null;
    position: string | null;
    is_active: number;
    slug: string;
  }>(
    env.DB,
    `SELECT s.name AS season_name, t.name AS team_name, sm.shirt_number,
            p.first_name, p.last_name, p.display_name, p.position, p.is_active, p.slug
     FROM squad_members sm
     JOIN seasons s ON s.id = sm.season_id
     JOIN teams t ON t.id = sm.team_id
     JOIN players p ON p.id = sm.player_id
     WHERE s.id = ?
     ORDER BY t.name, sm.shirt_number IS NULL, sm.shirt_number, p.last_name, p.first_name`,
    season.id,
  );
  const exportRows: RosterExportRow[] = rows.map((row) => ({
    seasonName: row.season_name,
    teamName: row.team_name,
    shirtNumber: row.shirt_number,
    playerName: getDisplayName(row),
    position: row.position,
    active: row.is_active === 1,
    playerSlug: row.slug,
  }));
  return csvDownloadResponse(rostersToCsv(exportRows), exportFilename("rosters", [season.slug]));
};
