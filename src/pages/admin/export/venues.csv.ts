import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { dbAll } from "../../../lib/db";
import { csvDownloadResponse, exportFilename } from "../../../lib/export/csv";
import { venuesToCsv, type VenueExportRow } from "../../../lib/export/tables";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const leagueId = locals.league?.id ?? 1;
  const rows = await dbAll<{
    name: string;
    slug: string;
    address_line1: string | null;
    address_line2: string | null;
    city: string | null;
    region: string | null;
    postal_code: string | null;
    country: string | null;
    notes: string | null;
  }>(
    env.DB,
    `SELECT name, slug, address_line1, address_line2, city, region, postal_code, country, notes
     FROM venues
     WHERE league_id = ?
     ORDER BY name`,
    leagueId,
  );
  const exportRows: VenueExportRow[] = rows.map((row) => ({
    name: row.name,
    slug: row.slug,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    country: row.country,
    notes: row.notes,
  }));
  return csvDownloadResponse(venuesToCsv(exportRows), exportFilename("venues"));
};
