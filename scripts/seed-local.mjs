import { spawnSync } from "node:child_process";
import { LOCAL_DATABASE_ID } from "../cloudflare.config.ts";

const FORCE = process.argv.includes("--force");
const cfArgs = process.argv.slice(2).filter((argument) => argument !== "--force");

const season = {
  id: 1,
  name: "2026 Fall",
  slug: "2026-fall",
  startDate: "2026-08-15",
  endDate: "2026-11-30",
};

const competition = {
  id: 1,
  name: "4th Division",
  slug: "4th-division",
  kind: "league",
  description: "Sample fourth-division league for Lower League Manager.",
};

const tiebreakers =
  '["goal_difference","goals_scored","head_to_head_points","head_to_head_goal_difference","wins"]';

const venues = [
  { id: 1, name: "Riverside Park", slug: "riverside-park", city: "Springfield", region: "IL" },
  { id: 2, name: "Harbor Field", slug: "harbor-field", city: "Lakeview", region: "IL" },
  {
    id: 3,
    name: "Northside Grounds",
    slug: "northside-grounds",
    city: "Springfield",
    region: "IL",
  },
  {
    id: 4,
    name: "Oakwood Recreation Field",
    slug: "oakwood-recreation-field",
    city: "Oakwood",
    region: "IL",
  },
  { id: 5, name: "Summit Park", slug: "summit-park", city: "Summit", region: "IL" },
  {
    id: 6,
    name: "Valley Sports Complex",
    slug: "valley-sports-complex",
    city: "Valley",
    region: "IL",
  },
];

const teams = [
  { id: 1, name: "Riverside Athletic", slug: "riverside-athletic", shortName: "RIV", venueId: 1 },
  { id: 2, name: "Harbor City", slug: "harbor-city", shortName: "HAR", venueId: 2 },
  { id: 3, name: "Northside FC", slug: "northside-fc", shortName: "NOR", venueId: 3 },
  { id: 4, name: "Oakwood United", slug: "oakwood-united", shortName: "OAK", venueId: 4 },
  { id: 5, name: "Summit Park FC", slug: "summit-park-fc", shortName: "SUM", venueId: 5 },
  { id: 6, name: "Valley SC", slug: "valley-sc", shortName: "VAL", venueId: 6 },
];

const players = [
  // Riverside Athletic
  {
    id: 1,
    teamId: 1,
    first: "Alex",
    last: "Kim",
    slug: "alex-kim",
    position: "GK",
    number: 1,
    bio: "Goalkeeper and squad captain.",
  },
  {
    id: 2,
    teamId: 1,
    first: "Casey",
    last: "Morgan",
    slug: "casey-morgan",
    position: "DF",
    number: 4,
    bio: null,
  },
  {
    id: 3,
    teamId: 1,
    first: "Sam",
    last: "Rivera",
    slug: "sam-rivera",
    position: "MF",
    number: 8,
    bio: "Homegrown midfielder and set-piece taker.",
  },
  {
    id: 4,
    teamId: 1,
    first: "Jordan",
    last: "Lee",
    slug: "jordan-lee",
    position: "FW",
    number: 9,
    bio: null,
  },
  // Harbor City
  {
    id: 5,
    teamId: 2,
    first: "Diego",
    last: "Santos",
    slug: "diego-santos",
    position: "GK",
    number: 1,
    bio: null,
  },
  {
    id: 6,
    teamId: 2,
    first: "Marcus",
    last: "Bell",
    slug: "marcus-bell",
    position: "DF",
    number: 5,
    bio: null,
  },
  {
    id: 7,
    teamId: 2,
    first: "Owen",
    last: "Patel",
    slug: "owen-patel",
    position: "MF",
    number: 10,
    bio: "Creative midfielder for Harbor City.",
  },
  {
    id: 8,
    teamId: 2,
    first: "Leo",
    last: "Nguyen",
    slug: "leo-nguyen",
    position: "FW",
    number: 11,
    bio: null,
  },
  // Northside FC
  {
    id: 9,
    teamId: 3,
    first: "Noah",
    last: "Williams",
    slug: "noah-williams",
    position: "GK",
    number: 1,
    bio: null,
  },
  {
    id: 10,
    teamId: 3,
    first: "Ethan",
    last: "Brooks",
    slug: "ethan-brooks",
    position: "DF",
    number: 3,
    bio: null,
  },
  {
    id: 11,
    teamId: 3,
    first: "Mateo",
    last: "Silva",
    slug: "mateo-silva",
    position: "MF",
    number: 6,
    bio: null,
  },
  {
    id: 12,
    teamId: 3,
    first: "Cole",
    last: "Bennett",
    slug: "cole-bennett",
    position: "FW",
    number: 7,
    bio: null,
  },
  // Oakwood United
  {
    id: 13,
    teamId: 4,
    first: "Liam",
    last: "Carter",
    slug: "liam-carter",
    position: "GK",
    number: 1,
    bio: null,
  },
  {
    id: 14,
    teamId: 4,
    first: "Isaac",
    last: "Turner",
    slug: "isaac-turner",
    position: "DF",
    number: 2,
    bio: null,
  },
  {
    id: 15,
    teamId: 4,
    first: "Adrian",
    last: "Flores",
    slug: "adrian-flores",
    position: "MF",
    number: 8,
    bio: null,
  },
  {
    id: 16,
    teamId: 4,
    first: "Theo",
    last: "Morgan",
    slug: "theo-morgan",
    position: "FW",
    number: 14,
    bio: null,
  },
  // Summit Park FC
  {
    id: 17,
    teamId: 5,
    first: "Ryan",
    last: "Foster",
    slug: "ryan-foster",
    position: "GK",
    number: 1,
    bio: null,
  },
  {
    id: 18,
    teamId: 5,
    first: "Jonah",
    last: "Price",
    slug: "jonah-price",
    position: "DF",
    number: 4,
    bio: null,
  },
  {
    id: 19,
    teamId: 5,
    first: "Eli",
    last: "Thompson",
    slug: "eli-thompson",
    position: "MF",
    number: 8,
    bio: null,
  },
  {
    id: 20,
    teamId: 5,
    first: "Nico",
    last: "Alvarez",
    slug: "nico-alvarez",
    position: "FW",
    number: 19,
    bio: null,
  },
  // Valley SC
  {
    id: 21,
    teamId: 6,
    first: "Caleb",
    last: "Hughes",
    slug: "caleb-hughes",
    position: "GK",
    number: 1,
    bio: null,
  },
  {
    id: 22,
    teamId: 6,
    first: "Miles",
    last: "Reed",
    slug: "miles-reed",
    position: "DF",
    number: 5,
    bio: null,
  },
  {
    id: 23,
    teamId: 6,
    first: "Ezra",
    last: "Collins",
    slug: "ezra-collins",
    position: "MF",
    number: 12,
    bio: null,
  },
  {
    id: 24,
    teamId: 6,
    first: "Finn",
    last: "Okafor",
    slug: "finn-okafor",
    position: "FW",
    number: 20,
    bio: null,
  },
];

const matches = [
  {
    id: 1,
    matchweek: 1,
    home: 1,
    away: 6,
    venueId: 1,
    kickoff: "2026-08-22T18:00:00",
    status: "completed",
    homeScore: 3,
    awayScore: 1,
  },
  {
    id: 2,
    matchweek: 1,
    home: 2,
    away: 5,
    venueId: 2,
    kickoff: "2026-08-22T18:00:00",
    status: "completed",
    homeScore: 2,
    awayScore: 2,
  },
  {
    id: 3,
    matchweek: 1,
    home: 3,
    away: 4,
    venueId: 3,
    kickoff: "2026-08-22T18:00:00",
    status: "completed",
    homeScore: 2,
    awayScore: 0,
  },
  {
    id: 4,
    matchweek: 2,
    home: 6,
    away: 4,
    venueId: 6,
    kickoff: "2026-08-29T18:00:00",
    status: "completed",
    homeScore: 0,
    awayScore: 1,
  },
  {
    id: 5,
    matchweek: 2,
    home: 5,
    away: 3,
    venueId: 5,
    kickoff: "2026-08-29T18:00:00",
    status: "completed",
    homeScore: 1,
    awayScore: 1,
  },
  {
    id: 6,
    matchweek: 2,
    home: 1,
    away: 2,
    venueId: 1,
    kickoff: "2026-08-29T18:00:00",
    status: "completed",
    homeScore: 2,
    awayScore: 0,
  },
  {
    id: 7,
    matchweek: 3,
    home: 2,
    away: 6,
    venueId: 2,
    kickoff: "2026-09-05T18:00:00",
    status: "completed",
    homeScore: 2,
    awayScore: 1,
  },
  {
    id: 8,
    matchweek: 3,
    home: 3,
    away: 1,
    venueId: 3,
    kickoff: "2026-09-05T18:00:00",
    status: "completed",
    homeScore: 0,
    awayScore: 1,
  },
  {
    id: 9,
    matchweek: 3,
    home: 4,
    away: 5,
    venueId: 4,
    kickoff: "2026-09-05T18:00:00",
    status: "completed",
    homeScore: 1,
    awayScore: 2,
  },
  {
    id: 10,
    matchweek: 4,
    home: 6,
    away: 5,
    venueId: 6,
    kickoff: "2026-09-26T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
  {
    id: 11,
    matchweek: 4,
    home: 1,
    away: 4,
    venueId: 1,
    kickoff: "2026-09-26T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
  {
    id: 12,
    matchweek: 4,
    home: 2,
    away: 3,
    venueId: 2,
    kickoff: "2026-09-26T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
  {
    id: 13,
    matchweek: 5,
    home: 3,
    away: 6,
    venueId: 3,
    kickoff: "2026-10-03T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
  {
    id: 14,
    matchweek: 5,
    home: 4,
    away: 2,
    venueId: 4,
    kickoff: "2026-10-03T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
  {
    id: 15,
    matchweek: 5,
    home: 5,
    away: 1,
    venueId: 5,
    kickoff: "2026-10-03T18:00:00",
    status: "scheduled",
    homeScore: null,
    awayScore: null,
  },
];

const playersByTeam = new Map();
for (const player of players) {
  const list = playersByTeam.get(player.teamId) ?? [];
  list.push(player);
  playersByTeam.set(player.teamId, list);
}

function playerStats() {
  const rows = [];
  for (const match of matches) {
    if (match.status !== "completed" || match.homeScore === null || match.awayScore === null) {
      continue;
    }
    const sides = [
      { teamId: match.home, goals: match.homeScore, conceded: match.awayScore },
      { teamId: match.away, goals: match.awayScore, conceded: match.homeScore },
    ];
    for (const side of sides) {
      const squad = playersByTeam.get(side.teamId) ?? [];
      const goalkeeper = squad.find((player) => player.position === "GK");
      const defender = squad.find((player) => player.position === "DF");
      const midfielder = squad.find((player) => player.position === "MF");
      const forward = squad.find((player) => player.position === "FW");
      const goalsToForward = Math.ceil(side.goals / 2);
      const goalsToMidfielder = side.goals - goalsToForward;
      const assists = side.goals > 0 ? side.goals - 1 : 0;
      const assistsToMidfielder = Math.ceil(assists / 2);
      const assistsToForward = assists - assistsToMidfielder;

      for (const player of squad) {
        const isGoalkeeper = player.id === goalkeeper?.id;
        const isDefender = player.id === defender?.id;
        const isMidfielder = player.id === midfielder?.id;
        const isForward = player.id === forward?.id;
        rows.push({
          matchId: match.id,
          playerId: player.id,
          teamId: side.teamId,
          goals: isForward ? goalsToForward : isMidfielder ? goalsToMidfielder : 0,
          assists: isForward ? assistsToForward : isMidfielder ? assistsToMidfielder : 0,
          yellowCards:
            (isDefender && (match.id + side.teamId) % 3 === 0) ||
            (isMidfielder && (match.id + side.teamId) % 4 === 0)
              ? 1
              : 0,
          redCards: match.id === 7 && side.teamId === 2 && isDefender ? 1 : 0,
          cleanSheet: isGoalkeeper && side.conceded === 0 ? 1 : 0,
          goalsConceded: isGoalkeeper ? side.conceded : 0,
        });
      }
    }
  }
  return rows;
}

function sqlString(value) {
  if (value === null || value === undefined) {
    return "NULL";
  }
  return `'${String(value).replaceAll("'", "''")}'`;
}

function buildSeedSql() {
  const statements = [];
  statements.push(
    `INSERT INTO seasons (id, name, slug, start_date, end_date, is_current, points_win, points_draw, points_loss, tiebreakers) VALUES (${season.id}, ${sqlString(season.name)}, ${sqlString(season.slug)}, ${sqlString(season.startDate)}, ${sqlString(season.endDate)}, 1, 3, 1, 0, ${sqlString(tiebreakers)});`,
  );
  statements.push(
    `INSERT INTO competitions (id, season_id, name, slug, kind, description, display_order) VALUES (${competition.id}, ${season.id}, ${sqlString(competition.name)}, ${sqlString(competition.slug)}, ${sqlString(competition.kind)}, ${sqlString(competition.description)}, 1);`,
  );
  for (const venue of venues) {
    statements.push(
      `INSERT INTO venues (id, name, slug, city, region) VALUES (${venue.id}, ${sqlString(venue.name)}, ${sqlString(venue.slug)}, ${sqlString(venue.city)}, ${sqlString(venue.region)});`,
    );
  }
  for (const team of teams) {
    statements.push(
      `INSERT INTO teams (id, name, slug, short_name, home_venue_id) VALUES (${team.id}, ${sqlString(team.name)}, ${sqlString(team.slug)}, ${sqlString(team.shortName)}, ${team.venueId});`,
    );
    statements.push(
      `INSERT INTO competition_teams (competition_id, team_id) VALUES (${competition.id}, ${team.id});`,
    );
  }
  for (const player of players) {
    statements.push(
      `INSERT INTO players (id, first_name, last_name, display_name, slug, position, photo_url, photo_consent, bio, is_active) VALUES (${player.id}, ${sqlString(player.first)}, ${sqlString(player.last)}, NULL, ${sqlString(player.slug)}, ${sqlString(player.position)}, NULL, 0, ${sqlString(player.bio)}, 1);`,
    );
    statements.push(
      `INSERT INTO squad_members (season_id, team_id, player_id, shirt_number) VALUES (${season.id}, ${player.teamId}, ${player.id}, ${player.number});`,
    );
  }
  for (const match of matches) {
    statements.push(
      `INSERT INTO matches (id, competition_id, matchweek, home_team_id, away_team_id, venue_id, kickoff_at, status, home_score, away_score) VALUES (${match.id}, ${competition.id}, ${match.matchweek}, ${match.home}, ${match.away}, ${match.venueId}, ${sqlString(match.kickoff)}, ${sqlString(match.status)}, ${match.homeScore === null ? "NULL" : match.homeScore}, ${match.awayScore === null ? "NULL" : match.awayScore});`,
    );
  }
  for (const row of playerStats()) {
    statements.push(
      `INSERT INTO player_match_stats (match_id, player_id, team_id, started, minutes_played, goals, assists, yellow_cards, red_cards, clean_sheet, goals_conceded) VALUES (${row.matchId}, ${row.playerId}, ${row.teamId}, 1, 90, ${row.goals}, ${row.assists}, ${row.yellowCards}, ${row.redCards}, ${row.cleanSheet}, ${row.goalsConceded});`,
    );
  }
  return statements.join("\n");
}

function runRawSql(sql, { quiet = false } = {}) {
  const result = spawnSync(
    "npx",
    ["cf", "d1", "raw", LOCAL_DATABASE_ID, "--local", "--sql", sql, ...cfArgs],
    { encoding: "utf8" },
  );
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    if (!quiet) {
      process.stderr.write(result.stderr || result.stdout || "Unknown cf d1 raw error.\n");
    }
    return { ok: false, stdout: result.stdout || "", stderr: result.stderr || "" };
  }
  return { ok: true, stdout: result.stdout || "", stderr: result.stderr || "" };
}

function parseRawJson(stdout) {
  try {
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}

const countSql = "SELECT COUNT(*) AS count FROM seasons;";
const check = runRawSql(countSql, { quiet: true });
if (!check.ok) {
  console.error("Could not read the local database. Have you run `npm run db:migrate:local`?");
  if (check.stderr) {
    console.error(check.stderr.trim());
  }
  process.exit(1);
}

const checkJson = parseRawJson(check.stdout);
const seasonCount = Number(checkJson?.[0]?.results?.rows?.[0]?.[0] ?? 0);
if (seasonCount > 0 && !FORCE) {
  console.log(
    `Local database already contains ${seasonCount} season(s); leaving existing data untouched.`,
  );
  console.log(
    "Run `npm run db:seed:local -- --force` to replace local league data with the sample set.",
  );
  process.exit(0);
}

const resetSql = [
  "DELETE FROM seasons;",
  "DELETE FROM teams;",
  "DELETE FROM venues;",
  "DELETE FROM players;",
].join("\n");

const seedSql = buildSeedSql();
const sql = FORCE ? `${resetSql}\n${seedSql}` : seedSql;
const applied = runRawSql(sql);
if (!applied.ok) {
  console.error("Failed to seed the local database.");
  if (applied.stderr) {
    console.error(applied.stderr.trim());
  }
  process.exit(1);
}

const statsRows = playerStats().length;
const completedMatches = matches.filter((match) => match.status === "completed").length;
console.log("Seeded local sample league data:");
console.log(`  Season: ${season.name} (${season.slug})`);
console.log(`  Competition: ${competition.name} (${competition.slug})`);
console.log(`  ${teams.length} teams, ${venues.length} venues, ${players.length} players`);
console.log(
  `  ${matches.length} matches (${completedMatches} completed, ${matches.length - completedMatches} scheduled)`,
);
console.log(`  ${statsRows} player match stat rows`);
console.log("Run `npm run dev` and open http://localhost:4321/ to browse the sample league.");
