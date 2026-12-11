/**
 * Decides, before a detail page renders, whether its slug exists: news posts, tenders, jobs, faculties,
 * departments, programs, offices, campus-life facilities and faculty profiles. With Cache Components the page
 * streams its shell with status 200 before the entry is loaded, so a redirect or "not found" decided inside the
 * page reaches browsers but not search engines (they see a 200). The proxy asks this module first:
 * - published → the page renders as usual;
 * - not published → the proxy answers with a real redirect (hidden entries → News) or a real 404.
 *
 * The published slugs (a few thousand short strings) are kept in memory and refreshed every few minutes, like
 * the redirect map; a slug missing from that copy is checked with Strapi once, so an entry published a minute
 * ago opens at once. If Strapi can't be reached, the page is left to decide (it shows its own messages).
 *
 * Each section applies the same rules as its page (src/lib/strapi/academics.ts): a department a Super Admin
 * hid (isActive false) has no page, and neither do its programs or the profiles of its members.
 */
import { snapshotGet } from "./snapshot/engine";
import { SNAPSHOT_MODE } from "./snapshot/mode";

const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
const REFRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;

/** A department is on the website unless a Super Admin switched it off (no value counts as active). */
interface DepartmentRef {
  slug: string;
  isActive?: boolean | null;
}
interface Row {
  slug: string;
  /** Departments only. */
  isActive?: boolean | null;
  department?: DepartmentRef | null;
}

interface Section {
  /** Strapi collection (REST path). */
  path: string;
  /** Extra query parameters (filters, populate) for this collection. */
  query: Record<string, string>;
  /** Whether a row has a page. */
  visible: (row: Row) => boolean;
}

const activeDepartment = (d: DepartmentRef | null | undefined) => Boolean(d) && d?.isActive !== false;
const WITH_DEPARTMENT = { "populate[department][fields][0]": "slug", "populate[department][fields][1]": "isActive" };

const SECTIONS = {
  /** The post categories the website shows (other posts have no page). */
  news: {
    path: "/posts",
    query: { "filters[category][$in][0]": "news", "filters[category][$in][1]": "announcement", "filters[category][$in][2]": "event" },
    visible: () => true,
  },
  jobs: { path: "/jobs", query: {}, visible: () => true },
  tenders: { path: "/tenders", query: {}, visible: () => true },
  faculties: { path: "/faculties", query: {}, visible: () => true },
  departments: {
    path: "/departments",
    query: { "fields[1]": "isActive" },
    visible: (row) => row.isActive !== false,
  },
  /** Programs of a hidden department, or with no department, are not listed (loadIndex). */
  programs: { path: "/programs", query: WITH_DEPARTMENT, visible: (row) => activeDepartment(row.department) },
  offices: { path: "/offices", query: {}, visible: () => true },
  facilities: { path: "/facilities", query: {}, visible: () => true },
  /** Members of a hidden department are hidden with it; members without a department are shown (loadMembers). */
  profiles: { path: "/faculty-members", query: WITH_DEPARTMENT, visible: (row) => !row.department || activeDepartment(row.department) },
} satisfies Record<string, Section>;

export type EntrySection = keyof typeof SECTIONS;
const SECTION_NAMES = Object.keys(SECTIONS) as EntrySection[];

/** The news, job and tender sections: their unpublished entries may have a "hidden" redirect (legacy-redirects). */
export const POST_SECTIONS: ReadonlySet<EntrySection> = new Set(["news", "jobs", "tenders"]);

/**
 * The section and slug of a detail-page address (without the /ur prefix), or null for any other page.
 * Static routes that share a pattern with a dynamic one (/academics/programs, /academics/programs/compare)
 * are never treated as slugs.
 */
export function entryOf(pathname: string): { section: EntrySection; slug: string } | null {
  const parts = pathname.split("/").filter(Boolean);
  const [first, second, third, fourth] = parts;
  const hit = (section: EntrySection, slug: string | undefined) => (slug ? { section, slug } : null);
  if (parts.length === 2 && first !== undefined && ["news", "jobs", "tenders"].includes(first)) return hit(first as EntrySection, second);
  if (parts.length === 2 && first === "administration") return hit("offices", second);
  if (parts.length === 2 && first === "campus-life") return hit("facilities", second);
  if (parts.length === 2 && first === "faculty") return hit("profiles", second);
  if (first !== "academics" || !second) return null;
  if (second === "programs") return parts.length === 3 && third !== "compare" ? hit("programs", third) : null;
  if (parts.length === 2) return hit("faculties", second);
  // /academics/<faculty>/<department>, …/gallery, …/publications. A known department under the wrong faculty
  // is redirected by its page, so only the department slug is checked here.
  if (parts.length === 3 || (parts.length === 4 && (fourth === "gallery" || fourth === "publications"))) return hit("departments", third);
  return null;
}

let published: Record<EntrySection, Set<string>> | null = null;
let loadedAt = 0;
let failedAt = 0;
let loading: Promise<void> | null = null;

interface SlugPage {
  data: Row[];
  meta: { pagination: { pageCount: number } };
}

async function fetchSlugs(section: Section, extra: Record<string, string>, page: number, pageSize = 100): Promise<SlugPage> {
  const query = new URLSearchParams({
    ...section.query,
    ...extra,
    "fields[0]": "slug",
    "pagination[page]": String(page),
    "pagination[pageSize]": String(pageSize),
  });
  if (SNAPSHOT_MODE) return snapshotGet(section.path, Object.fromEntries(query)).body as SlugPage;
  const response = await fetch(`${STRAPI_URL}/api${section.path}?${query.toString()}`, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`${section.path} slugs: HTTP ${response.status}`);
  return (await response.json()) as SlugPage;
}

async function allSlugs(section: Section): Promise<Set<string>> {
  const first = await fetchSlugs(section, {}, 1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.meta.pagination.pageCount - 1) }, (_, i) => fetchSlugs(section, {}, i + 2)));
  return new Set([first, ...rest].flatMap((p) => p.data.filter(section.visible).map((d) => d.slug)));
}

async function load(): Promise<void> {
  const sets = await Promise.all(SECTION_NAMES.map((name) => allSlugs(SECTIONS[name])));
  published = Object.fromEntries(SECTION_NAMES.map((name, i) => [name, sets[i]])) as Record<EntrySection, Set<string>>;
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
    const config: Section = SECTIONS[section];
    const found = (await fetchSlugs(config, { "filters[slug][$eq]": slug }, 1, 1)).data.some(config.visible);
    if (found) published?.[section].add(slug);
    return found ? "published" : "missing";
  } catch {
    return "unknown";
  }
}
