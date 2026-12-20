# League platform

Lower League Manager can run as a multi-league platform where leagues subscribe, invite their
clubs, and collect matchday reports from club volunteers into one central ledger.

## Tenancy model

- **Leagues** are the tenant boundary (`leagues` table). Each league has its own name, unique slug,
  public site under `/l/<league-slug>/`, plan, and subscription state.
- Root league entities carry `league_id`: `seasons`, `venues`, `teams`, and `players`.
  Competitions inherit the league through their season, and fixtures/stats inherit it through
  competitions and matches.
- Existing single-deployment data is assigned to the seeded **Default League** (`id = 1`,
  slug `default-league`), which keeps the legacy root public pages (`/table`, `/fixtures`, ...)
  and the deployment admin password working. New leagues created at `/signup` get a 14-day trial
  and serve their public pages under `/l/<league-slug>/...`.
- Slugs are still globally unique in the database for backward compatibility. When a new season,
  venue, team, or player slug is already used by another league, the admin forms automatically
  disambiguate it with the league id (for example `riverside-athletic-2`) so common club names can
  exist in different leagues.

## Accounts and roles

| Role               | Where they sign in | What they can do                                                                                                      |
| ------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **Owner**          | `/admin/login`     | Everything a league admin can do, including billing and managing league accounts; created at `/signup`                |
| **League admin**   | `/admin/login`     | Manage seasons, competitions, venues, teams, players, rosters, fixtures, exports, volunteers, and review club reports |
| **Club volunteer** | `/admin/login`     | Use the `/club` portal for their assigned teams only: submit matchday scores and their club's box score               |

League accounts are managed at `/admin/volunteers`. A volunteer is assigned to one or more teams in
their league. Accounts are email + password; passwords are hashed with PBKDF2-SHA256 and sessions are
signed, HttpOnly cookies backed by D1 (`user_sessions`). Sign-in is rate-limited per client network.

Legacy deployments can still sign in with `ADMIN_PASSWORD_HASH` (the "Deployment admin sign-in"
section on `/admin/login`); that session acts as the owner of the Default League.

## Club matchday workflow

1. The league admin publishes the season, competitions, teams, rosters, and fixtures as before.
2. A club volunteer signs in and opens **My matchdays** at `/club`. They see only fixtures involving
   their assigned teams.
3. On the match page, the volunteer enters the final home/away score and their club's player box
   score (minutes, goals, assists, cards, goalkeeper clean sheet/goals conceded). They can submit
   when the match is still scheduled, in progress, or after an official result exists.
4. Submitting writes a `match_submissions` row (unique per match and team) plus
   `match_submission_player_stats`. It does **not** change official results, standings, or stats.
5. The league admin reviews pending reports at `/admin/submissions`, sees the proposed score and box
   score, and chooses **Approve & publish** or **Return for changes** (with an optional note).
6. Approving a report marks the match `completed` with the reported score, replaces that team's
   `player_match_stats` rows for the match with the submitted box score, and marks the report
   approved. Both changes run in one D1 batch. Standings, team stats, and league-wide player stats
   update automatically because they are derived. Approval is blocked while a live match session is
   active.
7. If both clubs submit reports for the same fixture, the review page shows the other pending report
   so the admin can compare scores before approving or returning either one. Re-submitting from the
   club portal replaces that club's previous report and puts it back in the review queue.

## League-wide statistics

`/league-stats` (and `/api/public/league-player-stats` / `.csv`) aggregates player totals across
**every competition in the selected season** for the active league. It uses the same stats engine as
the per-competition page, combining all approved box scores from all teams and competitions.
Per-competition `/player-stats` and `/team-stats` remain available.

## Paid subscriptions

Each league has `plan`, `subscription_status` (`trialing`, `active`, `past_due`, `unpaid`,
`canceled`), `trial_ends_at`, `current_period_end`, `billing_email`, and optional Stripe customer and
subscription ids.

- New leagues start on a 14-day `trialing` subscription. The Default League is seeded `active`.
- While a subscription is neither active nor within its trial, league admins are redirected to
  `/admin/billing` for every admin page except billing and sign-out. Public pages, club volunteers,
  and exports keep working for the data already recorded.
- `/admin/billing` shows the current state and, when Stripe is configured, starts Checkout or opens
  the Stripe billing portal.
- Configure these Worker secrets (also listed in `.dev.vars.example`) to enable online payments:
  - `STRIPE_SECRET_KEY` — Stripe secret API key.
  - `STRIPE_PRICE_ID` — recurring price for the league subscription.
  - `STRIPE_WEBHOOK_SECRET` — signing secret for the webhook endpoint
    `POST /api/billing/webhook`.
- The webhook verifies the `Stripe-Signature` header (HMAC-SHA256 with a five-minute timestamp
  tolerance) and handles `checkout.session.completed`, `customer.subscription.*`, and
  `invoice.payment_failed` to keep the league's status and billing ids in sync.
- Without Stripe secrets, the trial and gating behavior work locally and no fabricated prices or
  payment links are shown.

## Relevant routes

| Route                                                                  | Purpose                                                              |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `/signup`                                                              | Create a league and owner account (starts trial)                     |
| `/admin/login`                                                         | League account sign-in plus optional legacy deployment admin sign-in |
| `/club`                                                                | Club volunteer dashboard for assigned fixtures and report status     |
| `/club/matches/[id]`                                                   | Submit/update a score and box score for one assigned team            |
| `/admin/submissions`                                                   | League review queue for club match reports                           |
| `/admin/submissions/[id]`                                              | Review, approve, or return a report                                  |
| `/admin/volunteers`                                                    | Create and edit league admin and club volunteer accounts             |
| `/admin/billing`                                                       | Subscription state and Stripe Checkout/portal actions                |
| `/api/billing/checkout`, `/api/billing/portal`, `/api/billing/webhook` | Billing endpoints                                                    |
| `/l/[league-slug]/...`                                                 | Public site for a league (rewritten to the normal public routes)     |
| `/league-stats`                                                        | League-wide player totals across all competitions in a season        |

## Limitations and open decisions

- One active league membership is chosen per sign-in session (the highest-ranked membership first);
  a league switcher for people who belong to multiple leagues is not built yet.
- Pricing, plan tiers, and annual billing are intentionally not hard-coded; configure the plan
  price in Stripe.
- Online payment setup and production webhook registration are operator tasks; see
  [deployment.md](./deployment.md).
