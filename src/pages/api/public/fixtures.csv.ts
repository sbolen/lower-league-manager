import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { fixturesToCsv } from "../../../lib/export/tables";
import { getSeasonFixtures, resolveSeasonBySlug } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const season = await resolveSeasonBySlug(env.DB, url.searchParams.get("season"), leagueId);
  if (!season) {
    return new Response("No season data is available.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const fixtures = await getSeasonFixtures(
    env.DB,
    season,
    url.searchParams.get("team"),
    url.searchParams.get("opponent"),
    leagueId,
  );
  const contextParts = [season.slug, fixtures.team?.slug, fixtures.opponent?.slug].filter(
    (part): part is string => Boolean(part),
  );
  return csvDownloadResponse(
    fixturesToCsv(fixtures.matches),
    exportFilename("fixtures", contextParts),
    { cacheControl: "public, max-age=60" },
  );
};
