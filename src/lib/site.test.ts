import { describe, expect, it } from "vitest";
import { pageTitle, SITE } from "./site";

describe("pageTitle", () => {
  it("returns the site name when no page title is provided", () => {
    expect(pageTitle()).toBe(SITE.name);
  });

  it("appends the site name to a page title", () => {
    expect(pageTitle("League Table")).toBe("League Table | Lower League Manager");
  });

  it("ignores blank page titles", () => {
    expect(pageTitle("   ")).toBe(SITE.name);
  });
});
