import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "lower-league-manager",
    compatibilityDate: "2026-12-16",
    env: {
      // `cf deploy` provisions this database automatically if it does not exist.
      DB: bindings.d1({ name: "lower-league-manager-db" }),
    },
    observability: {
      enabled: true,
    },
  },
});
