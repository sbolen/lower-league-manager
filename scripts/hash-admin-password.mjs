import { pbkdf2Sync, randomBytes } from "node:crypto";

const ITERATIONS = 100_000;
const KEY_LENGTH = 32;

const password = process.argv[2];

if (!password) {
  console.error('Usage: node scripts/hash-admin-password.mjs "<admin password>"');
  console.error("Use at least 8 characters and put the output in .dev.vars or Worker secrets.");
  process.exit(1);
}

if (password.length < 8) {
  console.error("Choose an admin password with at least 8 characters.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, "sha256");
const encoded = `pbkdf2_sha256$${ITERATIONS}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
const sessionSecret = randomBytes(32).toString("base64url");

console.log(
  "# Save these lines in .dev.vars (local) or .secrets (production). Never commit either file.",
);
console.log(`ADMIN_PASSWORD_HASH="${encoded}"`);
console.log(`SESSION_SECRET="${sessionSecret}"`);
