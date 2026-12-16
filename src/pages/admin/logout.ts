import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { destroyAdminSession, serializeClearSessionCookie } from "../../lib/auth";

export const POST: APIRoute = async ({ locals, url }) => {
  if (locals.adminSession) {
    await destroyAdminSession(env.DB, locals.adminSession.tokenHash);
  }
  const headers = new Headers();
  headers.set("Location", "/admin/login");
  headers.set("Set-Cookie", serializeClearSessionCookie(url.protocol === "https:"));
  return new Response(null, { status: 303, headers });
};
