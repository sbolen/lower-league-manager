import { spawnSync } from "node:child_process";
import { LOCAL_DATABASE_ID } from "../cloudflare.config.ts";

const result = spawnSync(
  "npx",
  ["cf", "d1", "migrations", "apply", LOCAL_DATABASE_ID, "--local", ...process.argv.slice(2)],
  { stdio: "inherit" },
);

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
