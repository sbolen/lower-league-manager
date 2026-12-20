import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { playerStatsToCsv } from "../../../lib/export/tables";
import { getPlayerStatsForSeason, resolvePublicContext } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const context = await resolvePublicContext(env.DB, url, leagueId);
  if (!context.season) {
    return new Response("No season data is available.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const rows = await getPlayerStatsForSeason(env.DB, context.season, leagueId);
  return csvDownloadResponse(
    playerStatsToCsv(rows),
    exportFilename("league-player-stats", [context.season.slug]),
    { cacheControl: "public, max-age=60" },
  );
};
