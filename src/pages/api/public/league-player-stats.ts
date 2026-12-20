import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getPlayerStatsForSeason, resolvePublicContext } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const context = await resolvePublicContext(env.DB, url, leagueId);
  if (!context.season) {
    return Response.json(
      { error: "No season data is available." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const players = await getPlayerStatsForSeason(env.DB, context.season, leagueId);
  return Response.json(
    {
      league: locals.publicLeague
        ? { name: locals.publicLeague.name, slug: locals.publicLeague.slug }
        : null,
      season: { name: context.season.name, slug: context.season.slug },
      scope: "all-competitions",
      players,
    },
    { headers: { "cache-control": "public, max-age=60" } },
  );
};
