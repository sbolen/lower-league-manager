# Deployment

Lower League Manager deploys to Cloudflare Workers with static assets and a D1 (SQLite)
database. The [`cf` CLI](https://developers.cloudflare.com/cf/) is installed as a project dev
dependency, so every command below uses the pinned version via `npx cf` / `npm run`.

Local development does not require a Cloudflare account. You need one for the steps in this guide.

## 1. Before you deploy

1. **Choose your names.** In [`cloudflare.config.ts`](../cloudflare.config.ts), set:
   - `worker.name` — your Worker name (default `lower-league-manager`)
   - the D1 database `name` (default `lower-league-manager-db`)
2. **Sign in to Cloudflare:**

   ```sh
   npx cf auth login
   npx cf auth whoami
   ```

3. **Decide on a D1 database.** Choose one of these paths:

   **Recommended — create the database and pin its ID.** This avoids auto-provisioning surprises
   and lets you apply migrations before the first public request:

   ```sh
   npx cf d1 create --name lower-league-manager-db
   ```

   Copy the database ID from the output and use it in the production branch of
   `cloudflare.config.ts`:

   ```ts
   DB: bindings.d1({ id: "<YOUR_DATABASE_ID>", name: "lower-league-manager-db" }),
   ```

   **Alternative — auto-provision on deploy.** Leave `id` out of the production binding as it is in
   the repository. `cf deploy` provisions the database on first deploy. Then find its ID with
   `npx cf d1 list`, apply migrations, and consider pinning the ID in `cloudflare.config.ts` for
   future deploys. Until migrations are applied, public pages that query league tables will error.

4. **Optional custom domain.** To serve the site on a domain managed by the same Cloudflare account,
   add it to the Worker config, for example `domains: ["league.example.org"]`. Otherwise the Worker
   uses its `*.workers.dev` URL.

## 2. Create production secrets

League accounts sign in with email/password and need one secret:

- `SESSION_SECRET` — random secret used to sign session cookies

Legacy single-deployment admin sign-in also needs:

- `ADMIN_PASSWORD_HASH` — PBKDF2 hash of the deployment admin password (signs in as owner of the
  seeded Default League)

It also acts as the seed for `SESSION_SECRET`. Generate both and save them to a local `.secrets`
file (ignored by git):

```sh
node scripts/hash-admin-password.mjs "choose-a-long-production-password" > .secrets
```

Check that `.secrets` contains the two variable lines and never commit it. Use a different,
stronger password than your local development password. If you change `ADMIN_PASSWORD_HASH`
later, redeploy with the new `.secrets`. Changing `SESSION_SECRET` signs out all existing sessions.

Optional Stripe billing secrets (for paid league subscriptions; the app still runs trials without
them):

- `STRIPE_SECRET_KEY` — Stripe secret API key
- `STRIPE_PRICE_ID` — recurring price for the league plan
- `STRIPE_WEBHOOK_SECRET` — signing secret for `https://<your-domain>/api/billing/webhook`

Point the Stripe webhook at `https://<your-domain>/api/billing/webhook` and subscribe it to
`checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
`customer.subscription.deleted`, and `invoice.payment_failed`. See
[league-platform.md](./league-platform.md) for subscription states and gating.

`cf deploy --secrets-file` accepts dotenv format; comment lines are ignored. If your password or
secret contains a `$`, escape it as `\$` in the dotenv file or use a JSON secrets file instead.

## 3. Apply migrations

Apply the D1 migrations to the remote database before sending traffic to the public pages. Find the
database ID with:

```sh
npx cf d1 list
```

Then apply all migrations in `migrations/` (without `--local`, this targets the remote database):

```sh
npx cf d1 migrations apply <DATABASE_ID>
```

Apply new migration files the same way whenever you update the app. Migrations only run the SQL
files that have not been applied yet.

## 4. Deploy

Validate the build without uploading first (no credentials required):

```sh
npx cf deploy --dry-run
```

Then build, upload the Worker and assets, and attach the secrets:

```sh
npx cf deploy --secrets-file .secrets
```

This builds the Astro project for Cloudflare, uploads the Worker and static assets, deploys the new
version, and attaches `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`. The command prints the deployed
URL (or use your custom domain).

For subsequent releases after code changes:

```sh
npm run check
npx cf deploy --secrets-file .secrets
```

If you added a migration, run `npx cf d1 migrations apply <DATABASE_ID>` after the deploy (or
before, if the new code is backwards-compatible with the old schema).

The npm shortcut also works:

```sh
npm run deploy -- --secrets-file .secrets
```

## 5. Verify the deployment

1. Open `https://<your-worker-or-domain>/api/health` — it should return
   `{"status":"ok","database":"ok"}`.
2. Open the home page — it should show the current-season snapshot or the empty state if no data has
   been entered yet.
3. Open `/admin` and sign in with the production password. If the login page says admin sign-in is
   not configured, the secrets were not attached; redeploy with `--secrets-file .secrets`.
4. Enter a season/division, team, and fixture (or use the admin area) and check that the public
   pages update. The local sample seed script only targets the local database; enter production data
   through `/admin`.

## Updating data, secrets, and code

- **Data and results:** entered through the deployed `/admin` area; no redeploy is needed for normal
  league updates. Public pages and tables recalculate from D1 automatically.
- **Admin password:** generate a new hash (`node scripts/hash-admin-password.mjs "new-password"`),
  update `.secrets`, and redeploy with `--secrets-file .secrets`.
- **Code/config changes:** run `npm run check`, then `npx cf deploy --secrets-file .secrets`.
- **Schema changes:** add a numbered migration locally, test with `npm run db:migrate:local`, then
  after deploying run `npx cf d1 migrations apply <DATABASE_ID>`.
- **CI:** GitHub Actions in `.github/workflows/ci.yml` runs typecheck, formatting, tests, and a
  build on pushes/PRs. It does not deploy automatically. Deploy from a trusted machine with the
  commands above, or add your own deployment workflow using Cloudflare API token/account secrets.

## Backups and recovery

D1 databases include Cloudflare's point-in-time recovery (Time Travel) and can be backed up from
the Cloudflare dashboard or with `cf` D1 commands. Before large data changes or import work, take a
backup or note the current time for restoration. Local `.cloudflare/state/` data is not uploaded by
deployments.

## Troubleshooting

| Symptom                                         | Likely cause and fix                                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public pages return an error after first deploy | Remote migrations have not been applied. Run `npx cf d1 migrations apply <DATABASE_ID>`.                                                                                  |
| Admin sign-in says it is not configured         | `ADMIN_PASSWORD_HASH` and/or `SESSION_SECRET` were not attached. Redeploy with `--secrets-file .secrets` and check the file has both keys.                                |
| 403 `Invalid request origin.` on admin forms    | The browser origin does not match the Worker URL (for example a proxy rewriting the host). Access the site through its canonical HTTPS URL.                               |
| `Too many failed sign-in attempts`              | Five failed admin logins pause sign-in for that IP for 15 minutes. Wait for the window to pass.                                                                           |
| `cf deploy` asks for login or account           | Run `npx cf auth login` and check `npx cf auth whoami`; if your token can access multiple accounts, set `CLOUDFLARE_ACCOUNT_ID` or `accountId` in `cloudflare.config.ts`. |
| Cookie does not stick after login               | Ensure you are using the HTTPS URL in production; session cookies are marked `Secure` on HTTPS.                                                                           |
| Unexpected Worker name or URL                   | Update `worker.name` (and optionally `domains`) in `cloudflare.config.ts` and redeploy.                                                                                   |

For local development setup, see [local-setup.md](./local-setup.md). For day-to-day admin tasks, see
[volunteer-guide.md](./volunteer-guide.md).
