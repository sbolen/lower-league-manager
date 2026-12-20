import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getStandingsForCompetition, resolvePublicContext } from "../../../lib/public-data";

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
  const standings = await getStandingsForCompetition(env.DB, context.season, context.competition);
  return Response.json(
    {
      season: {
        name: context.season.name,
        slug: context.season.slug,
        isCurrent: context.season.is_current === 1,
      },
      competition: {
        name: context.competition.name,
        slug: context.competition.slug,
        kind: context.competition.kind,
      },
      scoring: {
        win: context.season.points_win,
        draw: context.season.points_draw,
        loss: context.season.points_loss,
      },
      standings,
    },
    { headers: { "cache-control": "public, max-age=60" } },
  );
};
