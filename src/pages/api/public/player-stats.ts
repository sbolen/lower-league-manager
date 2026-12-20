import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getPlayerStatsForCompetition, resolvePublicContext } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const context = await resolvePublicContext(env.DB, url, leagueId);
  if (!context.season || !context.competition) {
    return Response.json(
      { error: "No competition data is available." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const players = await getPlayerStatsForCompetition(
    env.DB,
    context.season,
    context.competition,
    leagueId,
  );
  return Response.json(
    {
      season: { name: context.season.name, slug: context.season.slug },
      competition: {
        name: context.competition.name,
        slug: context.competition.slug,
        kind: context.competition.kind,
      },
      players,
    },
    { headers: { "cache-control": "public, max-age=60" } },
  );
};
