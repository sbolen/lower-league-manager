import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { createStripePortalSession } from "../../../lib/billing";
import { isLeagueAdminRole } from "../../../lib/tenancy";

export const prerender = false;

export const POST: APIRoute = async ({ locals, url }) => {
  const auth = locals.auth;
  const league = locals.league;
  if (!auth || !league || !isLeagueAdminRole(auth.role)) {
    return new Response("Unauthorized.", { status: 401 });
  }
  if (!env.STRIPE_SECRET_KEY || !league.stripe_customer_id) {
    return new Response(null, {
      status: 303,
      headers: {
        Location: `/admin/billing?error=${encodeURIComponent("No billing account is available to manage yet.")}`,
      },
    });
  }
  try {
    const session = await createStripePortalSession({
      secretKey: env.STRIPE_SECRET_KEY,
      customerId: league.stripe_customer_id,
      returnUrl: `${url.origin}/admin/billing`,
    });
    return new Response(null, { status: 303, headers: { Location: session.url } });
  } catch (error) {
    console.error("Failed to create Stripe billing portal session", error);
    return new Response(null, {
      status: 303,
      headers: {
        Location: `/admin/billing?error=${encodeURIComponent("Could not open the billing portal. Please try again.")}`,
      },
    });
  }
};
