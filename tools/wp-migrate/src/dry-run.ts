/**
 * DRY RUN: reads the old WordPress site and our Strapi (public API), writes NOTHING to Strapi.
 * Output: docs/migration/DRY_RUN.md
 *
 *   node tools/wp-migrate/src/dry-run.ts
 *
 * Stops at the first 403/429/refused connection (see http.ts).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BlockedError, OLD_SITE, getAll, getJson, requestCount } from "./http.ts";
import {
  type Target, type WpCategory, type WpMedia, type WpPage, type WpPost, type WpType,
  categoryTarget, isPdf, normalizeUrl, plainText, postTarget, uploadLinks,
} from "./wp.ts";

const STRAPI = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/+$/, "");
const ROOT = join(import.meta.dirname, "..", "..", "..");
const BUILTIN_TYPES = new Set(["post", "page", "attachment", "nav_menu_item", "wp_block", "wp_template",
  "wp_template_part", "wp_navigation", "wp_global_styles", "wp_font_family", "wp_font_face"]);

interface StrapiItem { title?: string; sourceUrl?: string | null; date?: string; publishDate?: string; name?: string; shortName?: string }

async function strapiAll(type: string, fields: string[]): Promise<StrapiItem[]> {
  const out: StrapiItem[] = [];
  const f = fields.map((x, i) => `fields[${i}]=${x}`).join("&");
  for (let page = 1; ; page += 1) {
    const res = await fetch(`${STRAPI}/api/${type}?${f}&pagination[pageSize]=100&pagination[page]=${page}`);
    if (!res.ok) throw new Error(`Strapi ${type}: HTTP ${res.status}`);
    const json = (await res.json()) as { data: StrapiItem[]; meta: { pagination: { pageCount: number } } };
    out.push(...json.data);
    if (page >= json.meta.pagination.pageCount) break;
  }
  return out;
}

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const log = (msg: string): void => console.log(`[dry-run] ${msg}`);

async function main(): Promise<void> {
  // ---- Old site
  const types = (await getJson(`${OLD_SITE}/wp-json/wp/v2/types`)).body as Record<string, WpType>;
  const customTypes: Array<{ slug: string; name: string; total: number | string | null }> = [];
  for (const t of Object.values(types)) {
    if (BUILTIN_TYPES.has(t.slug) || !t.rest_base) continue;
    const r = await getJson(`${OLD_SITE}/wp-json/wp/v2/${t.rest_base}?per_page=1&_fields=id`);
    customTypes.push({ slug: t.slug, name: t.name, total: r.status === 401 ? "login required, not public" : r.total });
  }
  log(`custom types: ${customTypes.length}`);

  const categories = await getAll<WpCategory>("/wp-json/wp/v2/categories?_fields=id,name,slug,parent,count");
  log(`categories: ${categories.length}`);
  const posts = await getAll<WpPost>(
    "/wp-json/wp/v2/posts?_fields=id,date,modified,slug,link,title,excerpt,content,categories,featured_media",
    (p, n) => log(`posts page ${p}/${n}`),
  );
  const pages = await getAll<WpPage>("/wp-json/wp/v2/pages?_fields=id,date,slug,link,parent,title,content",
    (p, n) => log(`pages page ${p}/${n}`));
  const pdfMedia = await getAll<WpMedia>("/wp-json/wp/v2/media?mime_type=application/pdf&_fields=id,source_url,mime_type,media_details",
    (p, n) => log(`pdf media page ${p}/${n}`));

  const featuredIds = [...new Set(posts.map((p) => p.featured_media).filter((id) => id > 0))];
  const featured: WpMedia[] = [];
  for (let i = 0; i < featuredIds.length; i += 100) {
    const ids = featuredIds.slice(i, i + 100).join(",");
    const r = await getJson(`${OLD_SITE}/wp-json/wp/v2/media?include=${ids}&per_page=100&_fields=id,source_url,mime_type,media_details`);
    if (Array.isArray(r.body)) featured.push(...(r.body as WpMedia[]));
    log(`featured media ${Math.min(i + 100, featuredIds.length)}/${featuredIds.length}`);
  }

  // ---- Strapi (read only)
  const existing = new Map<string, number>();
  const titleDate = new Set<string>();
  for (const [type, dateField] of [["posts", "date"], ["tenders", "publishDate"], ["jobs", "publishDate"], ["downloads", "publishDate"]] as const) {
    const items = await strapiAll(type, ["title", "sourceUrl", dateField]);
    existing.set(type, items.length);
    for (const it of items) {
      if (it.sourceUrl) titleDate.add(`url:${normalizeUrl(it.sourceUrl)}`);
      const d = (type === "posts" ? it.date : it.publishDate) ?? "";
      if (it.title) titleDate.add(`td:${norm(it.title)}|${d.slice(0, 10)}`);
    }
  }
  const departments = await strapiAll("departments", ["name", "shortName"]);

  // ---- Analysis
  const catTarget = new Map<number, Target | null>(categories.map((c) => [c.id, categoryTarget(c.name)]));
  const byTarget = new Map<string, number>();
  const byYear = new Map<string, number>();
  let already = 0;
  let deptClear = 0;
  let deptMentionOnly = 0;
  const pdfLinks = new Set<string>();
  const otherLinks = new Set<string>();
  const deptByName = departments.map((d) => ({ full: norm(d.name ?? ""), subject: norm((d.name ?? "").replace(/^Department (of|for) /, "")) }));

  for (const p of posts) {
    const target = postTarget(p.categories, catTarget) ?? "unmapped";
    byTarget.set(target, (byTarget.get(target) ?? 0) + 1);
    byYear.set(p.date.slice(0, 4), (byYear.get(p.date.slice(0, 4)) ?? 0) + 1);
    const title = plainText(p.title.rendered);
    if (titleDate.has(`url:${normalizeUrl(p.link)}`) || titleDate.has(`td:${norm(title)}|${p.date.slice(0, 10)}`)) already += 1;
    const t = norm(title);
    const body = norm(plainText(p.content.rendered));
    // "Clearly says so": the title names the department ("Department of Physics", "Physics Department").
    if (deptByName.some((d) => t.includes(d.full) || t.includes(`${d.subject} department`))) deptClear += 1;
    else if (deptByName.some((d) => body.includes(d.full))) deptMentionOnly += 1;
    for (const url of uploadLinks(p.content.rendered)) (isPdf(url) ? pdfLinks : otherLinks).add(url);
  }

  const pdfSize = new Map(pdfMedia.map((m) => [normalizeUrl(m.source_url), m.media_details?.filesize ?? 0]));
  let pdfBytes = 0;
  let pdfUnknown = 0;
  for (const url of pdfLinks) {
    const size = pdfSize.get(normalizeUrl(url));
    if (size) pdfBytes += size; else pdfUnknown += 1;
  }
  const featuredBytes = featured.reduce((sum, m) => sum + (m.media_details?.filesize ?? 0), 0);
  const mb = (b: number): string => `${(b / 1048576).toFixed(1)} MB`;

  const rows = (pairs: Array<[string, string | number]>): string => pairs.map(([a, b]) => `| ${a} | ${b} |`).join("\n");
  const md = `# Migration dry run: uswat.edu.pk → Strapi

Run on ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. **Nothing was written to Strapi.**
Requests to the old site in this run: ${requestCount()} (others came from the local cache), at least 4 s apart.

## Old site

${rows([["Posts", posts.length], ["Pages", pages.length], ["Categories", categories.length],
  ["Custom post types", customTypes.length ? customTypes.map((c) => `${c.name} (${c.total ?? "?"})`).join(", ") : "none"],
  ["PDFs in the media library", pdfMedia.length]])}

Posts per year: ${[...byYear].sort().map(([y, n]) => `${y}: ${n}`).join(" · ")}

## Proposed mapping of WP categories (please check)

| WP category | Posts | Becomes |
|---|---|---|
${categories.sort((a, b) => b.count - a.count).map((c) => `| ${plainText(c.name)} | ${c.count} | ${catTarget.get(c.id) ?? "**unmapped**"} |`).join("\n")}

Posts by target (a post in several categories takes the first of tender > job > event > announcement > news):

${rows([...byTarget].sort((a, b) => b[1] - a[1]))}

## Departments

${rows([["Title names a department clearly (will be linked)", deptClear],
  ["Department only mentioned in the text (will NOT be linked)", deptMentionOnly]])}

## Media (your choice: only PDFs + featured images are downloaded)

${rows([["Posts with a featured image", `${posts.filter((p) => p.featured_media > 0).length} of ${posts.length}`],
  ["Featured images", `${featured.length} of ${featuredIds.length} referenced (${featuredBytes ? mb(featuredBytes) : "WordPress gives no file size for these"})`],
  ["PDFs linked from posts", `${pdfLinks.size} (${mb(pdfBytes)} known; ${pdfUnknown} without a size)`],
  ["Other linked files (kept as links to the old site)", otherLinks.size]])}

## Already in our Strapi (published, by source URL or title + date)

${rows([["Old posts we already have", already], ["To import", posts.length - already],
  ...[...existing].map(([k, v]): [string, number] => [`Strapi ${k} now`, v])])}

## Old pages (for the redirect map in part 2)

${pages.length} pages. Slugs: ${pages.map((p) => `\`${p.slug}\``).sort().join(", ")}
`;
  await mkdir(join(ROOT, "docs", "migration"), { recursive: true });
  await writeFile(join(ROOT, "docs", "migration", "DRY_RUN.md"), md);
  log("wrote docs/migration/DRY_RUN.md");
}

main().catch((err: unknown) => {
  if (err instanceof BlockedError) {
    console.error(`[dry-run] STOPPED, the old site is refusing us: ${err.message}`);
    console.error("[dry-run] Switch network (e.g. phone hotspot) and run again; cached pages are not re-fetched.");
    process.exit(2);
  }
  console.error("[dry-run] Failed:", err);
  process.exit(1);
});
