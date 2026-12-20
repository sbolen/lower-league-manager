# Volunteer admin guide

This guide is for club volunteers who keep Lower League Manager up to date. You do not need to know
how to code — everything below happens in the admin area of the website.

## Signing in and out

1. Go to `https://<your-league-site>/admin` (locally: `http://localhost:4321/admin`).
2. Enter your email and password and choose **Sign in**. Single-league installs can still use
   **Deployment admin sign-in** with the deployment admin password.
3. Use **Sign out** in the top-right corner when you finish on a shared computer.

Your sign-in lasts 14 days. After five incorrect password attempts, sign-in is paused for 15
minutes for that network. League admins can create or reset club volunteer accounts on
**Volunteers**; passwords are never shown in the admin area.

## Club volunteers: submitting matchday reports

If your account is a **Club volunteer**, signing in opens **My matchdays** (`/club`) instead of the
league admin area.

1. **My matchdays** lists fixtures for the teams assigned to your account. Open **Submit report**
   next to your club for the relevant match.
2. Enter the final home and away score, then complete your club's player box score (started,
   minutes, goals, assists, yellow/red cards, goalkeeper clean sheet and goals conceded). Leave a
   player's row blank if they did not appear.
3. Choose **Submit for league review**. Your report shows **Awaiting review** until a league admin
   approves or returns it. Submitting again replaces your previous report for that team.
4. If the league returns your report, the review note appears on the match page so you can fix it
   and resubmit. Once approved, the official result and league-wide stats update automatically.

Club volunteers only see their assigned teams' fixtures and can only submit reports for those
teams. If no teams are listed, ask your league administrator to assign your club to your account.

## Admin home

The **Dashboard** shows quick links and the current season snapshot. Work through the setup order
below when starting a new season. Only one season can be marked as current at a time; it is the
default season shown on public pages.

## 1. Create a season

Go to **Seasons** → **Add a season**.

- **Season name** and **URL slug** — for example `2026 Fall` and `2026-fall`. Leave the slug blank
  to generate it from the name.
- **Start date** / **End date** — optional.
- **Make this the current season** — tick it for the season currently being played.
- **Points** — how many points a win, draw, and loss are worth (defaults 3 / 1 / 0).
- **Standings tiebreakers** — choose up to six tiebreakers in the order they should be applied after
  points. For example: goal difference, goals scored, head-to-head points, head-to-head goal
  difference, wins. Pick **None** to stop using further tiebreakers.

Choose **Create season**. Use **Edit** on the seasons list to change dates, scoring, tiebreakers,
or the current-season flag later. Deleting a season removes all its competitions, matches, player
stats, and roster entries — use the delete button carefully.

## 2. Add competitions and divisions

Go to **Competitions** → **Add a competition**.

- Choose the **Season**.
- Choose the **Type**: league/division, cup, or friendly.
- Enter a name such as `4th Division` and optional display order/description.

After creating a competition, open it from the competitions list. In **Participating teams**, tick
every team that plays in that competition and choose **Save participating teams**. Fixtures can
only be scheduled between participating teams.

## 3. Add venues

Go to **Venues** → **Add a venue**. Enter the ground name, optional address fields (street, city,
state/region, postal code, country), and optional notes for volunteers (parking, entrances, pitch
details). Notes are for admins and do not appear on public pages.

## 4. Add teams

Go to **Teams** → **Add a team**.

- Enter your own teams and each opponent in the division.
- **Short name** (up to 12 characters, for example `RIV`) is useful in compact tables.
- Choose a **Home venue** if the team has a regular ground.
- **Club crest** — optionally upload a crest image (PNG, JPEG, or WebP, up to 1 MB and 2048 px per
  side). The crest appears on the team's public profile and as a small mark in the teams list. Tick
  **Remove current crest** to clear it, or upload a new file to replace it. Leave the file field
  blank when editing other team details so the current crest stays in place.

A team with fixtures or results cannot be deleted; remove those first if you really need to.

## 5. Add players

Go to **Players** → **Add a player**.

- Enter first and last name. **Display name** is optional and is used on public pages when set.
- Choose a **Position**: goalkeeper, defender, midfielder, or forward (optional).
- **Photo URL** is optional. Only add a photo if you have confirmed consent from the player (or a
  parent/guardian for youth players), then tick **Photo consent confirmed**. The admin area will not
  save a photo URL without that confirmation, and public pages never display a photo without it.
- **Active player** — untick this to hide a player from public lists, profiles, and rosters.

Deleting a player removes their squad entries and recorded match stats; use with care.

## 6. Build season rosters

Go to **Rosters**. Choose a **Season** and a **Team**, then **Show roster**.

- In **Add a player to this roster**, choose a player, optionally enter a shirt number (1–99), and
  choose **Add to roster**.
- Shirt numbers must be unique within the same team and season; numbers are optional.
- Use **Remove** to take a player off the roster. Removing from a roster does not delete their player
  profile or their previously recorded match stats.

## 7. Schedule fixtures and enter results

Go to **Fixtures & results**.

### Add a fixture

Open **Add a fixture** and fill in:

- **Competition** (team-selector labels show season and competition).
- **Kickoff** — enter the local date and time at the venue.
- **Home team** and **Away team** (must be different and both in the competition).
- **Venue** — optional; leave blank to use the home team's default venue.
- **Matchweek** — optional positive number.
- **Notes** — optional admin notes.

Choose **Create fixture**. You are taken to the match page to review or edit it.

### Enter or update a result

On a match page, use the **Result** section:

- Set **Status** to **Completed**.
- Enter both **Home score** and **Away score** (whole numbers, zero or more).
- For scheduled, postponed, or canceled matches, leave the scores blank — completing the form will
  clear scores that do not apply.
- Choose **Save match**.

League tables, form, team stats, and player stats are recalculated automatically from saved results.
No separate table maintenance is needed.

### Enter a player box score

After a match is marked **Completed**, choose **Enter box score** (or **Edit box score** from the
match page).

- The page lists players from both teams' season rosters. If a roster is empty, use the roster link
  on the page to add players first.
- For each player who appeared, tick **Started** if they started, enter **Min** (minutes played),
  **G** (goals), **A** (assists), **YC** (yellow cards), **RC** (red cards), and for goalkeepers
  tick **CS** (clean sheet) and enter **GA** (goals conceded).
- Leave a player's row blank if they did not appear. A player counts as having appeared if they
  started or played any minutes.
- Choose **Save box score**. Saving replaces the recorded rows for the players shown on the page.

If you change a completed match's teams or change its status away from completed while it has a
recorded box score, the match form will ask you to remove the box score first (clear the players'
rows and save the box score).

## Running a match live

For a scheduled match, open the match page and choose **Start live match** (or **Open live console**).
The live console is designed for a phone or tablet at the touchline.

1. Choose **Start live match** at kickoff. The live score starts at 0–0, and supporters can follow
   the match at `/live/<match>` and from the **Fixtures** page.
2. For each event, use the **Add Match Event** panel for the relevant team:
   - **Event** — Goal, Penalty scored, Penalty saved, Yellow card, or Red card.
   - **Minute** — defaults to the current elapsed match minute; change it if needed.
   - **Stoppage (optional)** — enter added time for events such as `90+3'` by setting Minute to 90 and
     Stoppage to 3.
   - **Player** — pick the player from that team's season roster, or leave **Team event (no player)**
     if the player isn't in your rosters (useful for opponent goals/cards). For a penalty saved,
     choose the saving team and optionally the goalkeeper.
   - **Assist (regular goals only)** — optional; pick a different player from the same team.
   - Choose **Add event**. Goals update the live score immediately; player events update the
     scorer/assister/card stats automatically.
3. The **Event timeline** shows every recorded event. If you make a mistake, choose **Undo** on that
   event — this removes it, reverses the score/stat change, and cleans up any empty stat rows.
4. When the match ends, choose **Finish match**. This copies the live score into the match, marks it
   completed, and takes you to the box score page to fill in starts, minutes, clean sheets, and
   goals conceded for the players who appeared.
5. If the live session should not count, choose **Cancel live session**. This removes the live
   score, events, and live-recorded player stats and leaves the match scheduled again.

Standings and season stats do not include the match while it is live — they update when you finish
it. The public live page refreshes automatically about every 12 seconds, and the fixtures list shows
a live score and link while the match is in progress. The match form cannot change teams or status
while a live session is running; finish or cancel the live session first.

## Fixing mistakes

- **Edit any record** by opening it from its list page. Changes update public pages immediately.
- **Duplicate name or slug error** — another record in the same scope uses that name or URL slug.
  Change the name or slug.
- **"Team is not entered in this competition"** — go to the competition's edit page and tick the
  team under **Participating teams** before scheduling its fixtures.
- **Shirt number already used** — choose a different number (or leave it blank) for that team and
  season.
- **Photo consent error** — tick the photo consent checkbox before saving a photo URL, or clear the
  photo URL.
- **Wrong match status or scores** — edit the match. If the match has recorded player stats, remove
  or clear those stats first when changing teams or un-completing it.

## What supporters see

The public site updates from your saved records:

- **League table** — standings from completed results with the season's points and tiebreakers;
  visitors can sort columns and choose which columns are shown.
- **Fixtures** — every match in the season, filterable by team and opponent, with a calendar
  subscription link.
- **Teams** — club profiles, home venues, season squads, and fixtures/results.
- **Players** — season rosters and player profiles for active players; photos appear only with
  confirmed consent.
- **Player stats** and **Team stats** — season totals and match results derived from box scores and
  results.

Kickoff times are entered and shown as local season times. The calendar feed (`.ics`) uses those
local times as floating calendar times.

## Exporting data to CSV

- On the public **League table**, **Fixtures**, **Player stats**, and **Team stats** pages, use
  **Export CSV** to download the data shown for the selected season/competition and filters.
- In the admin area, open **Export** to download:
  - League table, fixtures & results, player stats, team stats, and rosters for the selected season.
  - Players, teams, and venues reference data.
- CSV files open in Excel, Google Sheets, Numbers, and LibreOffice. They are UTF-8 with a BOM so
  accented names display correctly in Excel. A multi-sheet Excel workbook (`.xlsx`) is planned for
  later.
- Admin exports can include notes, inactive players, and photo consent flags — keep those files
  private.

See [export.md](./export.md) for the full list of datasets and format details.

## Matchday checklist

1. Before the season: create the season, competition, teams, venues, players, and rosters.
2. Before each round: add fixtures with kickoff times and venues.
3. After the final whistle: open the match, mark it **Completed**, enter both scores, and save.
4. Record the player box score for both teams.
5. Check the public **Table** and **Fixtures** pages to confirm the result appears correctly.
