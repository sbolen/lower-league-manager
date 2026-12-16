import { describe, expect, it } from "vitest";
import { formatEventMinute, getLiveEventLabel } from "./live";

describe("live match formatting helpers", () => {
  it("formats regular and stoppage-time event minutes", () => {
    expect(formatEventMinute(67)).toBe("67'");
    expect(formatEventMinute(67, 0)).toBe("67'");
    expect(formatEventMinute(90, 3)).toBe("90+3'");
    expect(formatEventMinute(45, 2)).toBe("45+2'");
  });

  it("labels event types for the timeline", () => {
    expect(getLiveEventLabel({ eventType: "goal" })).toBe("Goal");
    expect(getLiveEventLabel({ eventType: "yellow_card" })).toBe("Yellow card");
    expect(getLiveEventLabel({ eventType: "red_card" })).toBe("Red card");
  });
});
