import { describe, expect, it } from "vitest";
import {
  homePathForRole,
  isLeagueAdminRole,
  isSubscriptionActive,
  leagueBasePath,
  leaguePublicHref,
  publicPathWithBase,
  roleLabel,
  subscriptionStatusLabel,
} from "./tenancy";

describe("league plans and roles", () => {
  it("treats active and unexpired trials as usable subscriptions", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    expect(isSubscriptionActive({ subscription_status: "active", trial_ends_at: null }, now)).toBe(
      true,
    );
    expect(
      isSubscriptionActive(
        { subscription_status: "trialing", trial_ends_at: "2026-06-20T12:00:00.000Z" },
        now,
      ),
    ).toBe(true);
    expect(
      isSubscriptionActive(
        { subscription_status: "trialing", trial_ends_at: "2026-06-10T12:00:00.000Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive({ subscription_status: "past_due", trial_ends_at: null }, now),
    ).toBe(false);
    expect(
      isSubscriptionActive({ subscription_status: "canceled", trial_ends_at: null }, now),
    ).toBe(false);
  });

  it("labels roles and subscription statuses for UI copy", () => {
    expect(roleLabel("owner")).toBe("Owner");
    expect(roleLabel("admin")).toBe("League admin");
    expect(roleLabel("volunteer")).toBe("Club volunteer");
    expect(subscriptionStatusLabel("trialing")).toBe("Trial");
    expect(subscriptionStatusLabel("past_due")).toBe("Past due");
    expect(isLeagueAdminRole("owner")).toBe(true);
    expect(isLeagueAdminRole("volunteer")).toBe(false);
    expect(homePathForRole("admin")).toBe("/admin");
    expect(homePathForRole("volunteer")).toBe("/club");
  });

  it("builds public league paths with the default league at the root", () => {
    expect(leagueBasePath("default-league")).toBe("");
    expect(leagueBasePath("metro-league")).toBe("/l/metro-league");
    expect(leaguePublicHref("default-league", "/table")).toBe("/table");
    expect(leaguePublicHref("metro-league", "/table")).toBe("/l/metro-league/table");
    expect(publicPathWithBase("/l/metro-league", "/api/public/standings")).toBe(
      "/l/metro-league/api/public/standings",
    );
  });
});
