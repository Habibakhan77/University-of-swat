import { legacyKey, looksLikeOldAddress } from "./legacy-key";
import { snapshotGet } from "./snapshot/engine";
import { SNAPSHOT_MODE } from "./snapshot/mode";

/**
 * Old-website redirects, read from Strapi's "Old Website Redirect" entries (filled by
 * tools/wp-migrate/src/redirects.ts; editors can add or change entries in the admin panel).
 *
 * The proxy runs before every page, so the whole map (a few thousand short rows) is kept in memory and
 * refreshed in the background every few minutes: a lookup costs one Map.get. If Strapi can't be reached,
 * the last good map is kept; until a first load succeeds, old-looking addresses go to the "moved" page.
 */
const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
const REFRESH_MS = 5 * 60_000;
const PAGE_SIZE = 100; // Strapi's maxLimit

interface Row {
  oldPath: string;
  newPath: string;
}
interface Page {
  data: Row[];
  meta: { pagination: { pageCount: number } };
}

let map: Map<string, string> | null = null;
let loadedAt = 0;
let failedAt = 0;
let loading: Promise<void> | null = null;

async function fetchPage(page: number): Promise<Page> {
  const query = new URLSearchParams({
    "fields[0]": "oldPath",
    "fields[1]": "newPath",
    "pagination[page]": String(page),
    "pagination[pageSize]": String(PAGE_SIZE),
    sort: "id",
  });
  // Preview build: the map comes from the snapshot (frontend/snapshot/content.json).
  if (SNAPSHOT_MODE) return snapshotGet("/legacy-redirects", Object.fromEntries(query)).body as Page;
  const response = await fetch(`${STRAPI_URL}/api/legacy-redirects?${query.toString()}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`legacy-redirects page ${page}: HTTP ${response.status}`);
  return (await response.json()) as Page;
}

async function load(): Promise<void> {
  const first = await fetchPage(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.pagination.pageCount - 1) }, (_, i) => fetchPage(i + 2)),
  );
  const next = new Map<string, string>();
  for (const row of [first, ...rest].flatMap((p) => p.data)) {
    // Editors may type an old path in any form (full URL, trailing slash, capitals): compare it normalized.
    const url = new URL(row.oldPath, "https://uswat.edu.pk");
    next.set(legacyKey(url.pathname, url.searchParams), row.newPath);
  }
  map = next;
  loadedAt = Date.now();
}

function refresh(): Promise<void> {
  loading ??= load()
    .catch((error: unknown) => {
      failedAt = Date.now();
      console.error("[legacy-redirects]", error instanceof Error ? error.message : error);
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

const NEW_SITE_ENTRY = /^\/(news|jobs|tenders)\//;

export type LegacyMatch = { kind: "redirect"; location: string } | { kind: "moved"; from: string };

/**
 * Where an old-website address should go: a redirect from the map, or (for an address only WordPress had,
 * with no entry) the "This page has moved" page. null for every other address, which is handled as usual.
 */
export async function matchLegacy(pathname: string, search: URLSearchParams): Promise<LegacyMatch | null> {
  const key = legacyKey(pathname, search);
  if (key === "/") return null;
  // New-site addresses of entries that are not published (/news/<slug> → /news) are in the map too, but they
  // apply only while nothing is published there: the proxy checks that first (hiddenEntryRedirect).
  if (NEW_SITE_ENTRY.test(key)) return null;
  await ensureMap();
  const location = map?.get(key);
  if (location) return { kind: "redirect", location };
  return looksLikeOldAddress(key) ? { kind: "moved", from: key } : null;
}

/** Where the new-site address of an unpublished entry goes (/news/provisional-status → /news), if anywhere. */
export async function hiddenEntryRedirect(path: string): Promise<string | null> {
  await ensureMap();
  return map?.get(legacyKey(path, new URLSearchParams())) ?? null;
}

async function ensureMap(): Promise<void> {
  if (!map) {
    // Once per server start, since old page addresses (/about-university/) look like any other path.
    // While Strapi is down, pages don't wait: retried in the background, at most every 30 s.
    if (Date.now() - failedAt > 30_000) await refresh();
  } else if (Date.now() - loadedAt > REFRESH_MS && Date.now() - failedAt > 30_000) {
    void refresh(); // stale-while-revalidate
  }
}
