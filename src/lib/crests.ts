export type CrestMimeType = "image/png" | "image/jpeg" | "image/webp";

export const MAX_CREST_BYTES = 1024 * 1024;

function startsWithBytes(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) {
    return false;
  }
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

export function detectCrestMimeType(bytes: Uint8Array): CrestMimeType | null {
  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWithBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

export interface CrestUpload {
  bytes: Uint8Array<ArrayBuffer>;
  mimeType: CrestMimeType;
}

export async function validateCrestUpload(
  value: FormDataEntryValue | null,
): Promise<{ upload: CrestUpload | null; error: string | null }> {
  if (!(value instanceof File) || value.size === 0) {
    return { upload: null, error: null };
  }
  if (value.size > MAX_CREST_BYTES) {
    return { upload: null, error: "Crest image must be 1 MB or smaller." };
  }
  const buffer = await value.arrayBuffer();
  const bytes = new Uint8Array(buffer) as Uint8Array<ArrayBuffer>;
  const mimeType = detectCrestMimeType(bytes);
  if (!mimeType) {
    return { upload: null, error: "Crest must be a PNG, JPEG, or WebP image." };
  }
  return { upload: { bytes, mimeType }, error: null };
}

export async function saveTeamCrest(
  db: D1Database,
  teamId: number,
  upload: CrestUpload,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO team_crests (team_id, mime_type, image, updated_at)
       VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(team_id) DO UPDATE SET
         mime_type = excluded.mime_type,
         image = excluded.image,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    )
    .bind(teamId, upload.mimeType, upload.bytes)
    .run();
}

export async function removeTeamCrest(db: D1Database, teamId: number): Promise<void> {
  await db.prepare("DELETE FROM team_crests WHERE team_id = ?").bind(teamId).run();
}

export function crestVersionUrl(
  teamId: number,
  updatedAt: string | null | undefined,
): string | null {
  return updatedAt ? `/crests/${teamId}?v=${encodeURIComponent(updatedAt)}` : null;
}
