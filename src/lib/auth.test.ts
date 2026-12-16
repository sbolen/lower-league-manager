import { describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  getSessionCookieValue,
  parseCookies,
  serializeClearSessionCookie,
  serializeSessionCookie,
} from "./auth";

describe("admin session cookies", () => {
  it("parses cookie headers and extracts the session cookie", () => {
    const header = `theme=dark; ${ADMIN_SESSION_COOKIE}=token.signature; other=a%20b`;
    expect(parseCookies(header)).toEqual({
      theme: "dark",
      [ADMIN_SESSION_COOKIE]: "token.signature",
      other: "a b",
    });
    expect(getSessionCookieValue(header)).toBe("token.signature");
    expect(getSessionCookieValue(null)).toBeNull();
    expect(getSessionCookieValue("theme=dark")).toBeNull();
  });

  it("serializes an HttpOnly, SameSite=Lax session cookie", () => {
    const cookie = serializeSessionCookie("token.signature");
    expect(cookie).toContain(`${ADMIN_SESSION_COOKIE}=token.signature`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain(`Max-Age=${ADMIN_SESSION_TTL_SECONDS}`);
    expect(cookie).not.toContain("Secure");
    expect(serializeSessionCookie("token.signature", { secure: true })).toContain("; Secure");
  });

  it("serializes a cookie-clearing header", () => {
    const cookie = serializeClearSessionCookie(true);
    expect(cookie).toContain(`${ADMIN_SESSION_COOKIE}=;`);
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("; Secure");
  });
});
