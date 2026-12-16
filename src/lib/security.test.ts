import { describe, expect, it } from "vitest";
import {
  createSignedSessionToken,
  generateSessionToken,
  hashPassword,
  PASSWORD_HASH_ALGORITHM,
  PASSWORD_HASH_ITERATIONS,
  sha256Base64Url,
  verifyPassword,
  verifySignedSessionToken,
} from "./security";

describe("password hashing", () => {
  it("hashes with PBKDF2-SHA256 and verifies the correct password", async () => {
    const hash = await hashPassword("matchday-secret");
    expect(hash.startsWith(`${PASSWORD_HASH_ALGORITHM}$${PASSWORD_HASH_ITERATIONS}$`)).toBe(true);
    await expect(verifyPassword("matchday-secret", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("uses a unique salt for each hash", async () => {
    const options = { iterations: 1_000 };
    const first = await hashPassword("same-password", options);
    const second = await hashPassword("same-password", options);
    expect(first).not.toBe(second);
    await expect(verifyPassword("same-password", first)).resolves.toBe(true);
    await expect(verifyPassword("same-password", second)).resolves.toBe(true);
  });

  it("rejects malformed or unsupported hashes", async () => {
    await expect(verifyPassword("anything", "")).resolves.toBe(false);
    await expect(verifyPassword("anything", "not-a-hash")).resolves.toBe(false);
    await expect(verifyPassword("anything", "sha1$10$c2FsdA$aGFzaA")).resolves.toBe(false);
    await expect(verifyPassword("anything", "pbkdf2_sha256$10$c2FsdA$aGFzaA")).resolves.toBe(false);
  });
});

describe("session token signing", () => {
  it("round-trips a signed session token", async () => {
    const token = generateSessionToken();
    const signed = await createSignedSessionToken(token, "session-secret");
    await expect(verifySignedSessionToken(signed, "session-secret")).resolves.toBe(token);
  });

  it("rejects tampered, malformed, or wrongly signed tokens", async () => {
    const token = generateSessionToken();
    const signed = await createSignedSessionToken(token, "session-secret");
    const tampered = `${token}.${signed.split(".")[1]?.slice(0, -1)}x`;
    await expect(verifySignedSessionToken(tampered, "session-secret")).resolves.toBeNull();
    await expect(verifySignedSessionToken(signed, "other-secret")).resolves.toBeNull();
    await expect(verifySignedSessionToken(signed, "")).resolves.toBeNull();
    await expect(verifySignedSessionToken("no-dot", "session-secret")).resolves.toBeNull();
    await expect(verifySignedSessionToken("a.b.c", "session-secret")).resolves.toBeNull();
  });

  it("hashes values with SHA-256 base64url", async () => {
    const digest = await sha256Base64Url("hello");
    expect(digest).toBe("LPJNul-wow4m6DsqxbninhsWHlwfp0JecwQzYpOLmCQ");
  });
});
