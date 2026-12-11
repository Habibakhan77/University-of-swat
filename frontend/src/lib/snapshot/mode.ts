/**
 * Snapshot mode (docs/PREVIEW.md): the website reads its content from frontend/snapshot/content.json, written
 * by scripts/export-snapshot.ts, instead of Strapi. Used for the frontend-only preview on Vercel.
 *
 * Set SNAPSHOT_MODE=true; next.config.ts copies it to NEXT_PUBLIC_SNAPSHOT_MODE so client components (and
 * the proxy) see the same value.
 */
export const SNAPSHOT_MODE = process.env.SNAPSHOT_MODE === "true" || process.env.NEXT_PUBLIC_SNAPSHOT_MODE === "true";
