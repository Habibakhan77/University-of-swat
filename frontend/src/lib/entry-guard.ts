/**
 * Decides, before a news post, tender or job page renders, whether its slug exists. With Cache Components the
 * page streams its shell with status 200 before the post is loaded, so a redirect or "not found" decided inside
 * the page reaches browsers but not search engines (they see a 200). The proxy asks this module first:
 * - published → the page renders as usual;
 * - not published → the proxy answers with a real redirect (hidden entries → News) or a real 404.
 *
 * The published slugs (a few thousand short strings) are kept in memory and refreshed every few minutes, like
 * the redirect map; a slug missing from that copy is checked with Strapi once, so an entry published a minute
 * ago opens at once. If Strapi can't be reached, the page is left to decide (it shows its own messages).
 */
const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
const REFRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;

export const ENTRY_SECTIONS = { news: "/posts", jobs: "/jobs", tenders: "/tenders" } as const;
export type EntrySection = keyof typeof ENTRY_SECTIONS;

/** The post categories the website shows (other posts have no page). */
const POST_FILTER = { "filters[category][$in][0]": "news", "filters[category][$in][1]": "announcement", "filters[category][$in][2]": "event" };

let published: Record<EntrySection, Set<string>> | null = null;
let loadedAt = 0;
let failedAt = 0;
let loading: Promise<void> | null = null;

interface SlugPage {
  data: { slug: string }[];
  meta: { pagination: { pageCount: number } };
}

async function fetchSlugs(path: string, extra: Record<string, string>, page: number, pageSize = 100): Promise<SlugPage> {
  const query = new URLSearchParams({
    ...extra,
    "fields[0]": "slug",
    "pagination[page]": String(page),
    "pagination[pageSize]": String(pageSize),
  });
  const response = await fetch(`${STRAPI_URL}/api${path}?${query.toString()}`, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`${path} slugs: HTTP ${response.status}`);
  return (await response.json()) as SlugPage;
}

async function allSlugs(path: string, extra: Record<string, string>): Promise<Set<string>> {
  const first = await fetchSlugs(path, extra, 1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.meta.pagination.pageCount - 1) }, (_, i) => fetchSlugs(path, extra, i + 2)));
  return new Set([first, ...rest].flatMap((p) => p.data.map((d) => d.slug)));
}

async function load(): Promise<void> {
  const [news, jobs, tenders] = await Promise.all([allSlugs("/posts", POST_FILTER), allSlugs("/jobs", {}), allSlugs("/tenders", {})]);
  published = { news, jobs, tenders };
  loadedAt = Date.now();
}

function refresh(): Promise<void> {
  loading ??= load()
    .catch((error: unknown) => {
      failedAt = Date.now();
      console.error("[entry-guard]", error instanceof Error ? error.message : error);
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** "published", "missing" (no published entry has this slug) or "unknown" (Strapi couldn't be asked). */
export async function entryState(section: EntrySection, slug: string): Promise<"published" | "missing" | "unknown"> {
  const recentFailure = Date.now() - failedAt < RETRY_MS;
  if (!published && !recentFailure) await refresh();
  else if (published && Date.now() - loadedAt > REFRESH_MS && !recentFailure) void refresh();
  if (published?.[section].has(slug)) return "published";
  // Not in the copy: maybe published since it was taken. One request for just this slug.
  try {
    const extra = { "filters[slug][$eq]": slug, ...(section === "news" ? POST_FILTER : {}) };
    const found = (await fetchSlugs(ENTRY_SECTIONS[section], extra, 1, 1)).data.length > 0;
    if (found) published?.[section].add(slug);
    return found ? "published" : "missing";
  } catch {
    return "unknown";
  }
}
