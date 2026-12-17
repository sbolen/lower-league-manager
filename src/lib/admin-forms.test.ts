import { describe, expect, it } from "vitest";
import {
  parseCompetitionForm,
  parseMatchForm,
  parsePlayerForm,
  parseSeasonForm,
  parseTeamForm,
  parseVenueForm,
} from "./admin-forms";

function formWith(entries: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    form.set(key, value);
  }
  return form;
}

describe("season form parsing", () => {
  it("accepts valid values and generates a slug from the name", () => {
    const { values, errors } = parseSeasonForm(
      formWith({
        name: "2026 Fall",
        slug: "",
        start_date: "2026-08-01",
        end_date: "2026-12-01",
        is_current: "on",
        points_win: "3",
        points_draw: "1",
        points_loss: "0",
        tiebreaker_1: "goal_difference",
        tiebreaker_2: "wins",
      }),
    );
    expect(errors).toEqual([]);
    expect(values.slug).toBe("2026-fall");
    expect(values.is_current).toBe(true);
    expect(values.tiebreakers).toEqual(["goal_difference", "wins"]);
  });

  it("reports invalid dates, points, and duplicate tiebreakers", () => {
    const { errors } = parseSeasonForm(
      formWith({
        name: "",
        slug: "Invalid Slug!",
        start_date: "2026-12-01",
        end_date: "2026-08-01",
        points_win: "-1",
        points_draw: "x",
        points_loss: "1.5",
        tiebreaker_1: "wins",
        tiebreaker_2: "wins",
      }),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        "Enter a season name.",
        "End date cannot be before the start date.",
        "Points for a win must be a whole number of 0 or more.",
        "Points for a draw must be a whole number of 0 or more.",
        "Points for a loss must be a whole number of 0 or more.",
        "Each tiebreaker can only be chosen once (Wins).",
      ]),
    );
  });
});

describe("competition, venue, and team form parsing", () => {
  it("parses a competition with defaults", () => {
    const { values, errors } = parseCompetitionForm(
      formWith({ season_id: "1", name: "4th Division", slug: "", kind: "", display_order: "" }),
    );
    expect(errors).toEqual([]);
    expect(values).toMatchObject({
      slug: "4th-division",
      kind: "league",
      display_order: "0",
    });
  });

  it("rejects missing season and invalid competition kind", () => {
    const { errors } = parseCompetitionForm(
      formWith({ season_id: "", name: "", kind: "tournament", display_order: "-2" }),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        "Choose a season.",
        "Enter a competition name.",
        "Choose a valid competition type.",
        "Display order must be a whole number of 0 or more.",
      ]),
    );
  });

  it("parses a venue and a team", () => {
    const venue = parseVenueForm(formWith({ name: "Riverside Park", city: "Springfield" }));
    expect(venue.errors).toEqual([]);
    expect(venue.values.slug).toBe("riverside-park");

    const team = parseTeamForm(
      formWith({ name: "Harbor City", short_name: "HAR", home_venue_id: "1" }),
    );
    expect(team.errors).toEqual([]);
    expect(team.values.slug).toBe("harbor-city");
  });

  it("rejects overlong team short names and invalid venue ids", () => {
    const { errors } = parseTeamForm(
      formWith({ name: "Long Team", short_name: "ABCDEFGHIJKLM", home_venue_id: "abc" }),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        "Short name must be 12 characters or fewer.",
        "Choose a valid home venue or leave it blank.",
      ]),
    );
  });
});

describe("player form parsing", () => {
  it("parses a player and generates a slug from the name", () => {
    const { values, errors } = parsePlayerForm(
      formWith({
        first_name: "Sam",
        last_name: "Rivera",
        position: "MF",
        is_active: "on",
      }),
    );
    expect(errors).toEqual([]);
    expect(values.slug).toBe("sam-rivera");
    expect(values.is_active).toBe(true);
    expect(values.photo_consent).toBe(false);
    expect(values.nationality).toBe("");
  });

  it("accepts valid nationalities and rejects unknown country codes", () => {
    const valid = parsePlayerForm(
      formWith({ first_name: "Sam", last_name: "Rivera", nationality: "gb-eng" }),
    );
    expect(valid.errors).toEqual([]);
    expect(valid.values.nationality).toBe("GB-ENG");

    const byName = parsePlayerForm(
      formWith({ first_name: "Sam", last_name: "Rivera", nationality: "united states" }),
    );
    expect(byName.errors).toEqual([]);
    expect(byName.values.nationality).toBe("US");

    const invalid = parsePlayerForm(
      formWith({ first_name: "Sam", last_name: "Rivera", nationality: "ZZ" }),
    );
    expect(invalid.errors).toContain("Choose a valid nationality.");
  });

  it("requires consent for photos and rejects unsafe URLs", () => {
    const missingConsent = parsePlayerForm(
      formWith({
        first_name: "Sam",
        last_name: "Rivera",
        photo_url: "/photos/sam.jpg",
      }),
    );
    expect(missingConsent.errors).toContain("Confirm photo consent before adding a photo URL.");

    const unsafeUrl = parsePlayerForm(
      formWith({
        first_name: "Sam",
        last_name: "Rivera",
        photo_url: "javascript:alert(1)",
        photo_consent: "on",
      }),
    );
    expect(unsafeUrl.errors).toContain("Photo URL must be a site-relative path or an http(s) URL.");
  });
});

describe("match form parsing", () => {
  const base = {
    competition_id: "1",
    matchweek: "1",
    home_team_id: "1",
    away_team_id: "2",
    venue_id: "1",
    kickoff_at: "2026-09-12T18:00",
    status: "completed",
    home_score: "2",
    away_score: "0",
    notes: "",
  };

  it("accepts a completed result and normalizes kickoff for the input", () => {
    const { values, errors } = parseMatchForm(formWith(base));
    expect(errors).toEqual([]);
    expect(values.kickoff_at).toBe("2026-09-12T18:00");
    expect(values.status).toBe("completed");
  });

  it("requires both scores when completed", () => {
    const { errors } = parseMatchForm(formWith({ ...base, home_score: "", away_score: "-1" }));
    expect(errors).toEqual(
      expect.arrayContaining([
        "Enter a home score of 0 or more for a completed match.",
        "Enter an away score of 0 or more for a completed match.",
      ]),
    );
  });

  it("rejects same home and away teams, bad kickoff, and missing teams", () => {
    const { errors } = parseMatchForm(
      formWith({
        ...base,
        home_team_id: "1",
        away_team_id: "1",
        kickoff_at: "not-a-date",
      }),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        "Home and away teams must be different.",
        "Enter a valid kickoff date and time.",
      ]),
    );
  });
});
