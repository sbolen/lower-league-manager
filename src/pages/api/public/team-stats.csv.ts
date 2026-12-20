import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { teamStatsToCsv } from "../../../lib/export/tables";
import { getStandingsForCompetition, resolvePublicContext } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const context = await resolvePublicContext(env.DB, url, leagueId);
  if (!context.season || !context.competition) {
    return new Response("No competition data is available.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const rows = await getStandingsForCompetition(env.DB, context.season, context.competition);
  return csvDownloadResponse(
    teamStatsToCsv(rows),
    exportFilename("team-stats", [context.season.slug, context.competition.slug]),
    { cacheControl: "public, max-age=60" },
  );
};
