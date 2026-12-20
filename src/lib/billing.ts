import { dbFirst, dbRun } from "./db";
import { timingSafeEqualBytes } from "./security";
import type { League, SubscriptionStatus } from "./tenancy";

const encoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value: string): Uint8Array | null {
  if (value.length === 0 || value.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(value)) {
    return null;
  }
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

export function parseStripeSignatureHeader(header: string): {
  timestamp: number | null;
  signatures: string[];
} {
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const separator = part.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === "t") {
      const parsed = Number(value);
      if (Number.isInteger(parsed) && parsed > 0) {
        timestamp = parsed;
      }
    } else if (key === "v1" && value) {
      signatures.push(value);
    }
  }
  return { timestamp, signatures };
}

export async function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  options: { toleranceSeconds?: number; nowSeconds?: number } = {},
): Promise<boolean> {
  if (!header || !secret) {
    return false;
  }
  const toleranceSeconds = options.toleranceSeconds ?? 300;
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const { timestamp, signatures } = parseStripeSignatureHeader(header);
  if (timestamp === null || signatures.length === 0) {
    return false;
  }
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expectedBytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${payload}`)),
  );
  return signatures.some((signature) => {
    const provided = hexToBytes(signature);
    return provided !== null && timingSafeEqualBytes(expectedBytes, provided);
  });
}

export async function createStripeSignature(
  payload: string,
  secret: string,
  timestamp: number,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${payload}`)),
  );
  return `t=${timestamp},v1=${bytesToHex(bytes)}`;
}

export function mapStripeSubscriptionStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "unpaid":
    case "incomplete":
    case "incomplete_expired":
      return "unpaid";
    case "paused":
      return "past_due";
    default:
      return "past_due";
  }
}

function unixSecondsToIso(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return new Date(value * 1000).toISOString();
}

interface StripeObject {
  [key: string]: unknown;
}

function stringField(object: StripeObject, key: string): string | null {
  const value = object[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function metadataLeagueId(object: StripeObject): number | null {
  const metadata = object.metadata;
  if (!metadata || typeof metadata !== "object") {
    return null;
  }
  const raw = (metadata as StripeObject).league_id;
  const parsed = typeof raw === "string" ? Number(raw) : typeof raw === "number" ? raw : NaN;
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export interface StripeEventLike {
  id?: string;
  type: string;
  data: { object: StripeObject };
}

export async function applyStripeEvent(
  db: D1Database,
  event: StripeEventLike,
  now = new Date(),
): Promise<boolean> {
  const object = event.data.object;
  const nowIso = now.toISOString();

  if (event.type === "checkout.session.completed") {
    const leagueId = metadataLeagueId(object);
    const customer = stringField(object, "customer");
    const subscription = stringField(object, "subscription");
    const customerDetails =
      object.customer_details && typeof object.customer_details === "object"
        ? (object.customer_details as StripeObject)
        : null;
    const email =
      stringField(object, "customer_email") ??
      (customerDetails ? stringField(customerDetails, "email") : null);
    if (leagueId === null) {
      return false;
    }
    const result = await dbRun(
      db,
      `UPDATE leagues
       SET subscription_status = 'active',
           stripe_customer_id = COALESCE(?, stripe_customer_id),
           stripe_subscription_id = COALESCE(?, stripe_subscription_id),
           billing_email = COALESCE(billing_email, ?),
           updated_at = ?
       WHERE id = ?`,
      customer,
      subscription,
      email,
      nowIso,
      leagueId,
    );
    return (result.meta.changes ?? 0) > 0;
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const subscriptionId = stringField(object, "id");
    const customerId = stringField(object, "customer");
    const leagueId = metadataLeagueId(object);
    const status =
      event.type === "customer.subscription.deleted"
        ? "canceled"
        : mapStripeSubscriptionStatus(stringField(object, "status") ?? "");
    const currentPeriodEnd = unixSecondsToIso(object.current_period_end);
    const trialEnd = unixSecondsToIso(object.trial_end);

    let league =
      leagueId !== null
        ? await dbFirst<{ id: number }>(db, "SELECT id FROM leagues WHERE id = ?", leagueId)
        : null;
    if (!league && subscriptionId) {
      league = await dbFirst<{ id: number }>(
        db,
        "SELECT id FROM leagues WHERE stripe_subscription_id = ?",
        subscriptionId,
      );
    }
    if (!league && customerId) {
      league = await dbFirst<{ id: number }>(
        db,
        "SELECT id FROM leagues WHERE stripe_customer_id = ?",
        customerId,
      );
    }
    if (!league) {
      return false;
    }
    await dbRun(
      db,
      `UPDATE leagues
       SET subscription_status = ?,
           current_period_end = COALESCE(?, current_period_end),
           trial_ends_at = COALESCE(?, trial_ends_at),
           stripe_customer_id = COALESCE(?, stripe_customer_id),
           stripe_subscription_id = COALESCE(?, stripe_subscription_id),
           updated_at = ?
       WHERE id = ?`,
      status,
      currentPeriodEnd,
      trialEnd,
      customerId,
      subscriptionId,
      nowIso,
      league.id,
    );
    return true;
  }

  if (event.type === "invoice.payment_failed") {
    const customerId = stringField(object, "customer");
    const subscriptionId = stringField(object, "subscription");
    if (!customerId && !subscriptionId) {
      return false;
    }
    const result = await dbRun(
      db,
      `UPDATE leagues
       SET subscription_status = 'past_due', updated_at = ?
       WHERE (? IS NOT NULL AND stripe_subscription_id = ?)
          OR (? IS NOT NULL AND stripe_customer_id = ?)`,
      nowIso,
      subscriptionId,
      subscriptionId,
      customerId,
      customerId,
    );
    return (result.meta.changes ?? 0) > 0;
  }

  return false;
}

async function stripeRequest<T>(
  secretKey: string,
  path: string,
  body: URLSearchParams,
): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const payload = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(payload.error?.message ?? `Stripe request failed (${response.status}).`);
  }
  return payload;
}

export async function createStripeCheckoutSession(input: {
  secretKey: string;
  priceId: string;
  league: Pick<League, "id" | "name" | "stripe_customer_id" | "billing_email">;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string }> {
  const body = new URLSearchParams();
  body.set("mode", "subscription");
  body.set("line_items[0][price]", input.priceId);
  body.set("line_items[0][quantity]", "1");
  body.set("success_url", input.successUrl);
  body.set("cancel_url", input.cancelUrl);
  body.set("client_reference_id", String(input.league.id));
  body.set("metadata[league_id]", String(input.league.id));
  body.set("subscription_data[metadata][league_id]", String(input.league.id));
  if (input.league.stripe_customer_id) {
    body.set("customer", input.league.stripe_customer_id);
  } else if (input.league.billing_email) {
    body.set("customer_email", input.league.billing_email);
  }
  return stripeRequest<{ id: string; url: string }>(input.secretKey, "checkout/sessions", body);
}

export async function createStripePortalSession(input: {
  secretKey: string;
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const body = new URLSearchParams();
  body.set("customer", input.customerId);
  body.set("return_url", input.returnUrl);
  return stripeRequest<{ url: string }>(input.secretKey, "billing_portal/sessions", body);
}
