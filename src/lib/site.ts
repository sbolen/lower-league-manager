export const SITE = {
  name: "Lower League Manager",
  description:
    "An open-source toolkit for amateur football clubs and leagues to publish and maintain their own data.",
} as const;

/**
 * Build a document title for a public page. Pages without a title fall back to
 * the site name alone.
 */
export function pageTitle(title?: string): string {
  const trimmedTitle = title?.trim();
  return trimmedTitle ? `${trimmedTitle} | ${SITE.name}` : SITE.name;
}
