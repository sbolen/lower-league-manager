import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { destroyAuthSession, serializeClearSessionCookie } from "../../lib/auth";

export const POST: APIRoute = async ({ locals, url }) => {
  if (locals.auth) {
    await destroyAuthSession(env.DB, locals.auth);
  }
  const headers = new Headers();
  headers.set("Location", "/admin/login");
  headers.set("Set-Cookie", serializeClearSessionCookie(url.protocol === "https:"));
  return new Response(null, { status: 303, headers });
};
