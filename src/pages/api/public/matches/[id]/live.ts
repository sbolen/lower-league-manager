import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getMatchLiveSnapshot } from "../../../../../lib/live";
import { parsePositiveInteger } from "../../../../../lib/validation";

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const leagueId = locals.publicLeague?.id ?? 1;
  const matchId = parsePositiveInteger(params.id ?? "");
  if (matchId === null) {
    return Response.json(
      { error: "Match not found." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const snapshot = await getMatchLiveSnapshot(env.DB, matchId, leagueId);
  if (!snapshot) {
    return Response.json(
      { error: "Match not found." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json(snapshot, { headers: { "cache-control": "no-store" } });
};
