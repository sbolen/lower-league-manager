const encoder = new TextEncoder();

export const PASSWORD_HASH_ALGORITHM = "pbkdf2_sha256";
export const PASSWORD_HASH_ITERATIONS = 100_000;
export const PASSWORD_SALT_BYTES = 16;
export const PASSWORD_HASH_BYTES = 32;
const SESSION_TOKEN_BYTES = 32;

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function timingSafeEqualBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
}

async function derivePasswordBytes(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  lengthBytes: number,
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    keyMaterial,
    lengthBytes * 8,
  );
  return new Uint8Array(bits);
}

export interface HashPasswordOptions {
  iterations?: number;
  salt?: Uint8Array<ArrayBuffer>;
}

export async function hashPassword(
  password: string,
  options: HashPasswordOptions = {},
): Promise<string> {
  const iterations = options.iterations ?? PASSWORD_HASH_ITERATIONS;
  const salt =
    options.salt ??
    (crypto.getRandomValues(new Uint8Array(PASSWORD_SALT_BYTES)) as Uint8Array<ArrayBuffer>);
  const hash = await derivePasswordBytes(password, salt, iterations, PASSWORD_HASH_BYTES);
  return `${PASSWORD_HASH_ALGORITHM}$${iterations}$${base64UrlEncode(salt)}$${base64UrlEncode(hash)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4) {
    return false;
  }
  const [algorithm, iterationsRaw, saltRaw, expectedRaw] = parts;
  if (!algorithm || !iterationsRaw || !saltRaw || !expectedRaw) {
    return false;
  }
  if (algorithm !== PASSWORD_HASH_ALGORITHM) {
    return false;
  }
  const iterations = Number(iterationsRaw);
  if (!Number.isInteger(iterations) || iterations < 1_000 || iterations > 10_000_000) {
    return false;
  }

  try {
    const salt = base64UrlDecode(saltRaw);
    const expected = base64UrlDecode(expectedRaw);
    if (salt.length === 0 || expected.length === 0) {
      return false;
    }
    const actual = await derivePasswordBytes(password, salt, iterations, expected.length);
    return timingSafeEqualBytes(actual, expected);
  } catch {
    return false;
  }
}

export function generateSessionToken(): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(SESSION_TOKEN_BYTES)));
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return base64UrlEncode(new Uint8Array(digest));
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

export async function signSessionToken(token: string, secret: string): Promise<string> {
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(token));
  return base64UrlEncode(new Uint8Array(signature));
}

export async function createSignedSessionToken(token: string, secret: string): Promise<string> {
  const signature = await signSessionToken(token, secret);
  return `${token}.${signature}`;
}

export async function verifySignedSessionToken(
  cookieValue: string,
  secret: string,
): Promise<string | null> {
  if (!secret) {
    return null;
  }
  const separator = cookieValue.lastIndexOf(".");
  if (separator <= 0 || separator === cookieValue.length - 1) {
    return null;
  }
  const token = cookieValue.slice(0, separator);
  const signature = cookieValue.slice(separator + 1);
  if (token.includes(".") || signature.includes(".")) {
    return null;
  }
  try {
    const expected = await signSessionToken(token, secret);
    const matches = timingSafeEqualBytes(encoder.encode(expected), encoder.encode(signature));
    return matches ? token : null;
  } catch {
    return null;
  }
}
