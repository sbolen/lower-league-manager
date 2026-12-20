import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import { getAuthSession } from "./lib/auth";
import {
  DEFAULT_LEAGUE_ID,
  getLeagueById,
  isLeagueAdminRole,
  isSubscriptionActive,
  resolveLeagueBySlug,
  type PublicLeague,
} from "./lib/tenancy";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const PUBLIC_ONLY_SEGMENTS = ["admin", "club", "signup", "api/billing"];

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/club" ||
    pathname.startsWith("/club/") ||
    pathname.startsWith("/api/billing/")
  );
}

function isAuthPublicPath(pathname: string): boolean {
  return (
    pathname === "/admin/login" ||
    pathname === "/admin/login/" ||
    pathname === "/admin/signup" ||
    pathname === "/api/billing/webhook"
  );
}

function redirectTo(location: string, status: 302 | 303 = 302): Response {
  return new Response(null, { status, headers: { Location: location } });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (isProtectedPath(pathname) && !isAuthPublicPath(pathname)) {
    // State-changing authenticated requests must come from the same origin.
    if (!SAFE_METHODS.has(context.request.method)) {
      const origin = context.request.headers.get("origin");
      if (origin !== context.url.origin) {
        return new Response("Invalid request origin.", { status: 403 });
      }
    }

    const auth = await getAuthSession(
      env.DB,
      env.SESSION_SECRET ?? "",
      context.request.headers.get("cookie"),
    );

    if (!auth) {
      const status = context.request.method === "GET" ? 302 : 303;
      const nextPath = pathname.startsWith("/club") ? "/club" : pathname;
      const loginUrl =
        nextPath === "/admin"
          ? "/admin/login"
          : `/admin/login?next=${encodeURIComponent(nextPath)}`;
      return redirectTo(loginUrl, status);
    }

    const league = await getLeagueById(env.DB, auth.leagueId);
    if (!league) {
      return redirectTo("/admin/login", 303);
    }

    context.locals.auth = auth;
    context.locals.league = league;
    if (auth.kind === "legacy") {
      context.locals.adminSession = { tokenHash: auth.tokenHash, expiresAt: auth.expiresAt };
    }

    const isLogout = pathname === "/admin/logout";
    if (!isLogout && pathname.startsWith("/admin") && !isLeagueAdminRole(auth.role)) {
      return redirectTo("/club", 303);
    }
    if (!isLogout && pathname.startsWith("/club") && isLeagueAdminRole(auth.role)) {
      return redirectTo("/admin", 303);
    }

    // Inactive or lapsed subscriptions keep signed-in admins on the billing page
    // so they can restore service without losing access to their data.
    const billingPath = pathname === "/admin/billing" || pathname.startsWith("/api/billing/");
    if (
      !isLogout &&
      !billingPath &&
      pathname.startsWith("/admin") &&
      !isSubscriptionActive(league)
    ) {
      return redirectTo(
        `/admin/billing?error=${encodeURIComponent("Your league subscription is not active. Update billing to continue.")}`,
        303,
      );
    }

    return next();
  }

  if (pathname === "/admin/login" || pathname === "/admin/login/") {
    if (!SAFE_METHODS.has(context.request.method)) {
      const origin = context.request.headers.get("origin");
      if (origin !== context.url.origin) {
        return new Response("Invalid request origin.", { status: 403 });
      }
    }
    // Already-authenticated visitors can go straight to their portal.
    const existing = await getAuthSession(
      env.DB,
      env.SESSION_SECRET ?? "",
      context.request.headers.get("cookie"),
    );
    if (existing) {
      return redirectTo(isLeagueAdminRole(existing.role) ? "/admin" : "/club", 302);
    }
    return next();
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/club") || pathname === "/signup") {
    if (!SAFE_METHODS.has(context.request.method)) {
      const origin = context.request.headers.get("origin");
      if (origin !== context.url.origin) {
        return new Response("Invalid request origin.", { status: 403 });
      }
    }
    return next();
  }

  // Public league sites: /l/<league-slug>/... rewrites to the normal public
  // routes while carrying the resolved league in locals.
  if (pathname.startsWith("/l/")) {
    const match = /^\/l\/([a-z0-9-]+)(\/.*)?$/.exec(pathname);
    if (!match) {
      return new Response("League not found.", { status: 404 });
    }
    const slug = match[1] ?? "";
    const rest = match[2] ?? "/";
    const blocked = PUBLIC_ONLY_SEGMENTS.some(
      (segment) => rest === `/${segment}` || rest.startsWith(`/${segment}/`),
    );
    if (blocked) {
      return new Response("Not found.", { status: 404 });
    }
    const league = await resolveLeagueBySlug(env.DB, slug);
    if (!league) {
      return new Response("League not found.", { status: 404 });
    }
    context.locals.publicLeague = {
      id: league.id,
      name: league.name,
      slug: league.slug,
      short_name: league.short_name,
    };
    context.locals.basePath = `/l/${slug}`;
    const target = `${rest}${context.url.search}`;
    return context.rewrite(target);
  }

  if (!context.locals.publicLeague) {
    const defaultLeague = await getLeagueById(env.DB, DEFAULT_LEAGUE_ID);
    const league: PublicLeague = defaultLeague
      ? {
          id: defaultLeague.id,
          name: defaultLeague.name,
          slug: defaultLeague.slug,
          short_name: defaultLeague.short_name,
        }
      : { id: DEFAULT_LEAGUE_ID, name: "Default League", slug: "default-league", short_name: null };
    context.locals.publicLeague = league;
    context.locals.basePath = "";
  }

  return next();
});
