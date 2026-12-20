import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import {
  applyStripeEvent,
  verifyStripeSignature,
  type StripeEventLike,
} from "../../../lib/billing";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return Response.json(
      { error: "Stripe webhook is not configured." },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  const valid = await verifyStripeSignature(payload, signature, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return Response.json(
      { error: "Invalid Stripe signature." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  let event: StripeEventLike;
  try {
    event = JSON.parse(payload) as StripeEventLike;
  } catch {
    return Response.json(
      { error: "Invalid webhook payload." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  if (!event || typeof event.type !== "string" || !event.data?.object) {
    return Response.json(
      { error: "Invalid webhook event." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const handled = await applyStripeEvent(env.DB, event);
  return Response.json({ received: true, handled }, { headers: { "cache-control": "no-store" } });
};
