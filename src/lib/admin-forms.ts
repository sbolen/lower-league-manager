import { isValidCountryCode, resolveCountryCode } from "./countries";
import {
  checkboxValue,
  DEFAULT_TIEBREAKERS,
  isAllowedPhotoUrl,
  isValidIsoDate,
  isValidSlug,
  normalizeLocalDateTime,
  optionalText,
  parseNonNegativeInteger,
  parsePositiveInteger,
  parseTiebreakers,
  slugify,
  textValue,
  toDateTimeInputValue,
} from "./validation";

export interface SeasonFormValues {
  name: string;
  slug: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  points_win: string;
  points_draw: string;
  points_loss: string;
  tiebreakers: string[];
}

export function emptySeasonFormValues(): SeasonFormValues {
  return {
    name: "",
    slug: "",
    start_date: "",
    end_date: "",
    is_current: false,
    points_win: "3",
    points_draw: "1",
    points_loss: "0",
    tiebreakers: [...DEFAULT_TIEBREAKERS],
  };
}

export function parseSeasonForm(form: FormData): {
  values: SeasonFormValues;
  errors: string[];
} {
  const errors: string[] = [];
  const name = textValue(form.get("name"));
  const rawSlug = textValue(form.get("slug"));
  const slug = slugify(rawSlug || name);
  const start_date = textValue(form.get("start_date"));
  const end_date = textValue(form.get("end_date"));
  const points_win = textValue(form.get("points_win"));
  const points_draw = textValue(form.get("points_draw"));
  const points_loss = textValue(form.get("points_loss"));
  const parsedTiebreakers = parseTiebreakers(form);

  if (!name) {
    errors.push("Enter a season name.");
  } else if (name.length > 120) {
    errors.push("Season name must be 120 characters or fewer.");
  }
  if (!isValidSlug(slug)) {
    errors.push("Enter a URL slug using lowercase letters, numbers, and hyphens.");
  }
  if (start_date && !isValidIsoDate(start_date)) {
    errors.push("Start date must be a valid date.");
  }
  if (end_date && !isValidIsoDate(end_date)) {
    errors.push("End date must be a valid date.");
  }
  if (start_date && end_date && start_date > end_date) {
    errors.push("End date cannot be before the start date.");
  }
  if (parseNonNegativeInteger(points_win) === null) {
    errors.push("Points for a win must be a whole number of 0 or more.");
  }
  if (parseNonNegativeInteger(points_draw) === null) {
    errors.push("Points for a draw must be a whole number of 0 or more.");
  }
  if (parseNonNegativeInteger(points_loss) === null) {
    errors.push("Points for a loss must be a whole number of 0 or more.");
  }
  if (parsedTiebreakers.error) {
    errors.push(parsedTiebreakers.error);
  }

  return {
    values: {
      name,
      slug,
      start_date,
      end_date,
      is_current: checkboxValue(form.get("is_current")),
      points_win,
      points_draw,
      points_loss,
      tiebreakers: parsedTiebreakers.tiebreakers,
    },
    errors,
  };
}

export interface CompetitionFormValues {
  season_id: string;
  name: string;
  slug: string;
  kind: string;
  description: string;
  display_order: string;
}

export function parseCompetitionForm(form: FormData): {
  values: CompetitionFormValues;
  errors: string[];
} {
  const errors: string[] = [];
  const season_id = textValue(form.get("season_id"));
  const name = textValue(form.get("name"));
  const slug = slugify(textValue(form.get("slug")) || name);
  const kind = textValue(form.get("kind")) || "league";
  const description = textValue(form.get("description"));
  const display_order = textValue(form.get("display_order")) || "0";

  if (parsePositiveInteger(season_id) === null) {
    errors.push("Choose a season.");
  }
  if (!name) {
    errors.push("Enter a competition name.");
  } else if (name.length > 120) {
    errors.push("Competition name must be 120 characters or fewer.");
  }
  if (!isValidSlug(slug)) {
    errors.push("Enter a URL slug using lowercase letters, numbers, and hyphens.");
  }
  if (!["league", "cup", "friendly"].includes(kind)) {
    errors.push("Choose a valid competition type.");
  }
  if (parseNonNegativeInteger(display_order) === null) {
    errors.push("Display order must be a whole number of 0 or more.");
  }

  return {
    values: { season_id, name, slug, kind, description, display_order },
    errors,
  };
}

export interface VenueFormValues {
  name: string;
  slug: string;
  address_line1: string;
  address_line2: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
  notes: string;
}

export function parseVenueForm(form: FormData): { values: VenueFormValues; errors: string[] } {
  const errors: string[] = [];
  const values: VenueFormValues = {
    name: textValue(form.get("name")),
    slug: slugify(textValue(form.get("slug")) || textValue(form.get("name"))),
    address_line1: textValue(form.get("address_line1")),
    address_line2: textValue(form.get("address_line2")),
    city: textValue(form.get("city")),
    region: textValue(form.get("region")),
    postal_code: textValue(form.get("postal_code")),
    country: textValue(form.get("country")),
    notes: textValue(form.get("notes")),
  };

  if (!values.name) {
    errors.push("Enter a venue name.");
  } else if (values.name.length > 120) {
    errors.push("Venue name must be 120 characters or fewer.");
  }
  if (!isValidSlug(values.slug)) {
    errors.push("Enter a URL slug using lowercase letters, numbers, and hyphens.");
  }
  if (values.address_line1.length > 160 || values.address_line2.length > 160) {
    errors.push("Address lines must be 160 characters or fewer.");
  }

  return { values, errors };
}

export interface TeamFormValues {
  name: string;
  slug: string;
  short_name: string;
  home_venue_id: string;
  notes: string;
}

export function parseTeamForm(form: FormData): { values: TeamFormValues; errors: string[] } {
  const errors: string[] = [];
  const name = textValue(form.get("name"));
  const rawVenue = textValue(form.get("home_venue_id"));
  const values: TeamFormValues = {
    name,
    slug: slugify(textValue(form.get("slug")) || name),
    short_name: textValue(form.get("short_name")),
    home_venue_id: rawVenue,
    notes: textValue(form.get("notes")),
  };

  if (!values.name) {
    errors.push("Enter a team name.");
  } else if (values.name.length > 120) {
    errors.push("Team name must be 120 characters or fewer.");
  }
  if (!isValidSlug(values.slug)) {
    errors.push("Enter a URL slug using lowercase letters, numbers, and hyphens.");
  }
  if (values.short_name.length > 12) {
    errors.push("Short name must be 12 characters or fewer.");
  }
  if (rawVenue && parsePositiveInteger(rawVenue) === null) {
    errors.push("Choose a valid home venue or leave it blank.");
  }

  return { values, errors };
}

export interface PlayerFormValues {
  first_name: string;
  last_name: string;
  display_name: string;
  slug: string;
  position: string;
  nationality: string;
  photo_url: string;
  photo_consent: boolean;
  bio: string;
  is_active: boolean;
}

export function parsePlayerForm(form: FormData): { values: PlayerFormValues; errors: string[] } {
  const errors: string[] = [];
  const first_name = textValue(form.get("first_name"));
  const last_name = textValue(form.get("last_name"));
  const photo_url = textValue(form.get("photo_url"));
  const photo_consent = checkboxValue(form.get("photo_consent"));
  const position = textValue(form.get("position"));
  const nationality = resolveCountryCode(textValue(form.get("nationality")));
  const values: PlayerFormValues = {
    first_name,
    last_name,
    display_name: textValue(form.get("display_name")),
    slug: slugify(textValue(form.get("slug")) || `${first_name} ${last_name}`),
    position,
    nationality,
    photo_url,
    photo_consent,
    bio: textValue(form.get("bio")),
    is_active: checkboxValue(form.get("is_active")),
  };

  if (!values.first_name) {
    errors.push("Enter a first name.");
  } else if (values.first_name.length > 80) {
    errors.push("First name must be 80 characters or fewer.");
  }
  if (!values.last_name) {
    errors.push("Enter a last name.");
  } else if (values.last_name.length > 80) {
    errors.push("Last name must be 80 characters or fewer.");
  }
  if (!isValidSlug(values.slug)) {
    errors.push("Enter a URL slug using lowercase letters, numbers, and hyphens.");
  }
  if (!["", "GK", "DF", "MF", "FW"].includes(values.position)) {
    errors.push("Choose a valid position.");
  }
  if (values.nationality && !isValidCountryCode(values.nationality)) {
    errors.push("Choose a valid nationality.");
  }
  if (values.photo_url && !isAllowedPhotoUrl(values.photo_url)) {
    errors.push("Photo URL must be a site-relative path or an http(s) URL.");
  }
  if (values.photo_url && !values.photo_consent) {
    errors.push("Confirm photo consent before adding a photo URL.");
  }

  return { values, errors };
}

export interface MatchFormValues {
  competition_id: string;
  matchweek: string;
  home_team_id: string;
  away_team_id: string;
  venue_id: string;
  kickoff_at: string;
  status: string;
  home_score: string;
  away_score: string;
  notes: string;
}

export function parseMatchForm(form: FormData): { values: MatchFormValues; errors: string[] } {
  const errors: string[] = [];
  const rawKickoff = textValue(form.get("kickoff_at"));
  const normalizedKickoff = normalizeLocalDateTime(rawKickoff);
  const status = textValue(form.get("status")) || "scheduled";
  const home_score = textValue(form.get("home_score"));
  const away_score = textValue(form.get("away_score"));
  const values: MatchFormValues = {
    competition_id: textValue(form.get("competition_id")),
    matchweek: textValue(form.get("matchweek")),
    home_team_id: textValue(form.get("home_team_id")),
    away_team_id: textValue(form.get("away_team_id")),
    venue_id: textValue(form.get("venue_id")),
    kickoff_at: normalizedKickoff ? toDateTimeInputValue(normalizedKickoff) : rawKickoff,
    status,
    home_score,
    away_score,
    notes: textValue(form.get("notes")),
  };

  if (parsePositiveInteger(values.competition_id) === null) {
    errors.push("Choose a competition.");
  }
  if (values.matchweek && parsePositiveInteger(values.matchweek) === null) {
    errors.push("Matchweek must be a whole number of 1 or more.");
  }
  if (parsePositiveInteger(values.home_team_id) === null) {
    errors.push("Choose a home team.");
  }
  if (parsePositiveInteger(values.away_team_id) === null) {
    errors.push("Choose an away team.");
  }
  if (
    parsePositiveInteger(values.home_team_id) !== null &&
    values.home_team_id === values.away_team_id
  ) {
    errors.push("Home and away teams must be different.");
  }
  if (values.venue_id && parsePositiveInteger(values.venue_id) === null) {
    errors.push("Choose a valid venue or leave it blank.");
  }
  if (!normalizedKickoff) {
    errors.push("Enter a valid kickoff date and time.");
  }
  if (!["scheduled", "completed", "postponed", "cancelled"].includes(status)) {
    errors.push("Choose a valid match status.");
  }
  if (status === "completed") {
    if (parseNonNegativeInteger(home_score) === null) {
      errors.push("Enter a home score of 0 or more for a completed match.");
    }
    if (parseNonNegativeInteger(away_score) === null) {
      errors.push("Enter an away score of 0 or more for a completed match.");
    }
  }

  return { values, errors };
}

export { optionalText };
