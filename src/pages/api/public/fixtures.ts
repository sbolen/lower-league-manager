import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getSeasonFixtures, resolveSeasonBySlug } from "../../../lib/public-data";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const season = await resolveSeasonBySlug(env.DB, url.searchParams.get("season"));
  if (!season) {
    return Response.json(
      { error: "No season data is available." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const fixtures = await getSeasonFixtures(
    env.DB,
    season,
    url.searchParams.get("team"),
    url.searchParams.get("opponent"),
  );
  return Response.json(
    {
      season: { name: season.name, slug: season.slug, isCurrent: season.is_current === 1 },
      filters: {
        team: fixtures.team?.slug ?? null,
        opponent: fixtures.opponent?.slug ?? null,
      },
      matches: fixtures.matches,
    },
    { headers: { "cache-control": "public, max-age=60" } },
  );
};
