import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { dbFirst } from "../../lib/db";
import { parsePositiveInteger } from "../../lib/validation";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const teamId = parsePositiveInteger(params.id ?? "");
  if (teamId === null) {
    return new Response("Crest not found.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const row = await dbFirst<{
    image: number[] | ArrayBuffer | Uint8Array;
    mime_type: string;
  }>(env.DB, "SELECT image, mime_type FROM team_crests WHERE team_id = ?", teamId);
  if (!row) {
    return new Response("Crest not found.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  // D1 returns BLOB columns as a number array; handle ArrayBuffer/view defensively too.
  let bytes: Uint8Array<ArrayBuffer>;
  const raw = row.image as unknown;
  if (Array.isArray(raw)) {
    bytes = new Uint8Array(raw as number[]) as Uint8Array<ArrayBuffer>;
  } else if (ArrayBuffer.isView(raw)) {
    bytes = new Uint8Array(
      raw.buffer as ArrayBuffer,
      raw.byteOffset,
      raw.byteLength,
    ).slice() as Uint8Array<ArrayBuffer>;
  } else if (raw instanceof ArrayBuffer) {
    bytes = new Uint8Array(raw).slice() as Uint8Array<ArrayBuffer>;
  } else {
    bytes = new Uint8Array(raw as ArrayBuffer).slice() as Uint8Array<ArrayBuffer>;
  }
  const headers = new Headers();
  headers.set("content-type", row.mime_type);
  headers.set("content-length", String(bytes.byteLength));
  headers.set(
    "cache-control",
    url.searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=300",
  );
  headers.set("x-content-type-options", "nosniff");
  return new Response(bytes, { headers });
};
