/**
 * In snapshot mode the PDFs are not copied: a file links to its original uswat.edu.pk address. A file with no
 * known address gets this marker as its URL (scripts/export-snapshot.ts), and the website shows "Available at
 * the university office" instead of a link.
 */
export const OFFICE_ONLY_PREFIX = "office-only:";

export function isOfficeOnly(url: string | null | undefined): boolean {
  return Boolean(url?.startsWith(OFFICE_ONLY_PREFIX));
}
