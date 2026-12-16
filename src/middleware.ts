import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import { getAdminSession } from "./lib/auth";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  if (!pathname.startsWith("/admin")) {
    return next();
  }

  // State-changing admin requests must come from the same origin.
  if (!SAFE_METHODS.has(context.request.method)) {
    const origin = context.request.headers.get("origin");
    if (origin !== context.url.origin) {
      return new Response("Invalid request origin.", { status: 403 });
    }
  }

  if (pathname === "/admin/login") {
    return next();
  }

  const session = await getAdminSession(
    env.DB,
    env.SESSION_SECRET ?? "",
    context.request.headers.get("cookie"),
  );

  if (!session) {
    return context.redirect("/admin/login", context.request.method === "GET" ? 302 : 303);
  }

  context.locals.adminSession = session;
  return next();
});
