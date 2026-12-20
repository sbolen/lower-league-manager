import { bindings, defineConfig } from "cf/config";

/**
 * Fixed identifier for the local-only D1 database. Development and test modes
 * bind to this ID so `cf d1` local commands (`db:migrate:local`) and the dev
 * server read and write the same local SQLite state.
 */
export const LOCAL_DATABASE_ID = "00000000-0000-4000-8000-000000000001";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "lower-league-manager",
    compatibilityDate: "2026-12-16",
    env: {
      DB: bindings.d1(
        mode === "development" || mode === "test"
          ? { id: LOCAL_DATABASE_ID, name: "lower-league-manager-db" }
          : // In production, omit the id so `cf deploy` can provision the
            // database automatically if it does not exist yet.
            { name: "lower-league-manager-db" },
      ),
      // Set locally in .dev.vars (see .dev.vars.example) and as Worker
      // secrets in production. Generate the password hash with
      // `node scripts/hash-admin-password.mjs "<password>"`.
      ADMIN_PASSWORD_HASH: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
      // Optional Stripe billing secrets. Checkout and the webhook stay hidden
      // or inert until these are configured.
      STRIPE_SECRET_KEY: bindings.secret(),
      STRIPE_PRICE_ID: bindings.secret(),
      STRIPE_WEBHOOK_SECRET: bindings.secret(),
    },
    observability: {
      enabled: true,
    },
  },
}));
