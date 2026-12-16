import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

const noStoreHeaders = { "cache-control": "no-store" };

export const GET: APIRoute = async () => {
  try {
    const result = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();

    if (result?.ok !== 1) {
      return Response.json(
        { status: "error", database: "unexpected-response" },
        { status: 503, headers: noStoreHeaders },
      );
    }

    return Response.json({ status: "ok", database: "ok" }, { headers: noStoreHeaders });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json(
      { status: "error", database: "unavailable" },
      { status: 503, headers: noStoreHeaders },
    );
  }
};
