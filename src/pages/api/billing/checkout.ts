import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { createStripeCheckoutSession } from "../../../lib/billing";
import { isLeagueAdminRole } from "../../../lib/tenancy";

export const prerender = false;

export const POST: APIRoute = async ({ locals, url }) => {
  const auth = locals.auth;
  const league = locals.league;
  if (!auth || !league || !isLeagueAdminRole(auth.role)) {
    return new Response("Unauthorized.", { status: 401 });
  }
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    return new Response(null, {
      status: 303,
      headers: {
        Location: `/admin/billing?error=${encodeURIComponent("Stripe Checkout is not configured on this deployment.")}`,
      },
    });
  }
  try {
    const session = await createStripeCheckoutSession({
      secretKey: env.STRIPE_SECRET_KEY,
      priceId: env.STRIPE_PRICE_ID,
      league,
      successUrl: `${url.origin}/admin/billing?notice=${encodeURIComponent("Subscription started.")}`,
      cancelUrl: `${url.origin}/admin/billing`,
    });
    return new Response(null, { status: 303, headers: { Location: session.url } });
  } catch (error) {
    console.error("Failed to create Stripe Checkout session", error);
    return new Response(null, {
      status: 303,
      headers: {
        Location: `/admin/billing?error=${encodeURIComponent("Could not start checkout. Please try again.")}`,
      },
    });
  }
};
