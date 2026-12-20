import { describe, expect, it } from "vitest";
import {
  createStripeSignature,
  mapStripeSubscriptionStatus,
  parseStripeSignatureHeader,
  verifyStripeSignature,
} from "./billing";

describe("Stripe billing helpers", () => {
  it("parses signature headers and verifies valid signatures", async () => {
    const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const timestamp = 1_800_000_000;
    const signature = await createStripeSignature(payload, "whsec_test", timestamp);
    expect(parseStripeSignatureHeader(signature)).toEqual({
      timestamp,
      signatures: [signature.split("v1=")[1]],
    });
    expect(
      await verifyStripeSignature(payload, signature, "whsec_test", {
        nowSeconds: timestamp + 10,
      }),
    ).toBe(true);
    expect(
      await verifyStripeSignature(`${payload} `, signature, "whsec_test", {
        nowSeconds: timestamp + 10,
      }),
    ).toBe(false);
    expect(
      await verifyStripeSignature(payload, signature, "wrong_secret", {
        nowSeconds: timestamp + 10,
      }),
    ).toBe(false);
  });

  it("rejects stale signatures and malformed headers", async () => {
    const payload = "{}";
    const timestamp = 1_800_000_000;
    const signature = await createStripeSignature(payload, "whsec_test", timestamp);
    expect(
      await verifyStripeSignature(payload, signature, "whsec_test", {
        nowSeconds: timestamp + 301,
      }),
    ).toBe(false);
    expect(await verifyStripeSignature(payload, "nonsense", "whsec_test")).toBe(false);
    expect(await verifyStripeSignature(payload, null, "whsec_test")).toBe(false);
    expect(await verifyStripeSignature(payload, signature, "")).toBe(false);
  });

  it("maps Stripe subscription statuses onto league statuses", () => {
    expect(mapStripeSubscriptionStatus("active")).toBe("active");
    expect(mapStripeSubscriptionStatus("trialing")).toBe("trialing");
    expect(mapStripeSubscriptionStatus("past_due")).toBe("past_due");
    expect(mapStripeSubscriptionStatus("unpaid")).toBe("unpaid");
    expect(mapStripeSubscriptionStatus("incomplete")).toBe("unpaid");
    expect(mapStripeSubscriptionStatus("canceled")).toBe("canceled");
    expect(mapStripeSubscriptionStatus("paused")).toBe("past_due");
  });
});
