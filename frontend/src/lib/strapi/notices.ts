import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { routing, type Locale } from "@/i18n/routing";
import type { Block } from "./blocks";
import { loadAcademicIndex } from "./academics";
import { strapiGet, strapiMediaUrl, type QueryValue } from "./client";
import { isOfficeOnly } from "../snapshot/office-only";
import { normalizeHref } from "./site";
import {
  countMatching,
  fetchAll,
  fetchPairPage,
  fetchPairs,
  guarded,
  unwrap,
  loads,
  safely,
  pick,
  populateImage,
  selectFields,
  toImage,
  toRealImage,
  type Collection,
  type Doc,
  type Pair,
  type Loaded,
} from "./query";
import type { StrapiMedia } from "./types";
import {
  DOWNLOAD_CATEGORIES,
  DOWNLOAD_SECTIONS,
  SECTION_OF_CATEGORY,
  JOB_TYPES,
  POST_CATEGORIES,
  jobsHref,
  newsHref,
  tendersHref,
  type DownloadCategory,
  type DownloadItem,
  type FileItem,
  type JobType,
  type Notice,
  type NoticeKind,
  type NoticeSummary,
  type NoticeState,
  type Post,
  type PostCategory,
  type PostSummary,
  type RelatedUnit,
  type Seo,
} from "./notices-model";

export * from "./notices-model";

const en = routing.defaultLocale;

/* ---------- Strapi shapes ---------- */

interface StrapiFile extends StrapiMedia {
  ext: string | null;
  /** Kilobytes. */
  size: number | null;
}

interface StrapiSeo {
  metaTitle: string | null;
  metaDescription: string | null;
  noIndex: boolean | null;
  ogImage: StrapiMedia | null;
}

interface StrapiRef {
  slug: string;
  name: string;
}

interface StrapiPost extends Doc {
  title: string;
  slug: string;
  category: PostCategory;
  excerpt: string | null;
  content: Block[] | null;
  date: string | null;
  publishedAt: string;
  eventStart: string | null;
  eventEnd: string | null;
  eventLocation: string | null;
  sourceUrl: string | null;
  isFeatured: boolean | null;
  coverImage: StrapiMedia | null;
  attachments: StrapiFile[] | null;
  department: { slug: string } | null;
  seo: StrapiSeo | null;
}

interface StrapiNotice extends Doc {
  title: string;
  slug: string;
  referenceNumber: string | null;
  state: NoticeState;
  summary: string | null;
  description: Block[] | null;
  publishDate: string;
  sourceUrl: string | null;
  documents: StrapiFile[] | null;
  office: StrapiRef | null;
  department?: { slug: string } | null;
  // Tender
  closingDate?: string | null;
  openingDate?: string | null;
  // Job
  lastDate?: string | null;
  jobType?: JobType | null;
  positions?: number | null;
  applyUrl?: string | null;
}

interface StrapiDownload extends Doc {
  title: string;
  slug: string;
  category: DownloadCategory;
  section: string | null;
  description: string | null;
  publishDate: string | null;
  sourceUrl: string | null;
  file: StrapiFile | null;
}

/* ---------- Query helpers ---------- */

const fileFields = ["url", "name", "alternativeText", "caption", "width", "height", "mime", "ext", "size"] as const;

function populateFiles(field: string): Record<string, string> {
  return Object.fromEntries(fileFields.map((name, i) => [`populate[${field}][fields][${i}]`, name]));
}

const seoPopulate = {
  "populate[seo][fields][0]": "metaTitle",
  "populate[seo][fields][1]": "metaDescription",
  "populate[seo][fields][2]": "noIndex",
  "populate[seo][populate][ogImage][fields][0]": "url",
  "populate[seo][populate][ogImage][fields][1]": "name",
  "populate[seo][populate][ogImage][fields][2]": "width",
  "populate[seo][populate][ogImage][fields][3]": "height",
};

function toFile(file: StrapiFile): FileItem {
  const format = (file.ext ?? file.name.slice(file.name.lastIndexOf("."))).replace(".", "").toUpperCase();
  if (isOfficeOnly(file.url)) return { url: "", title: file.alternativeText || file.name, format, sizeKb: null, image: null, officeOnly: true };
  const isImage = file.mime?.startsWith("image/") ?? false;
  return {
    url: strapiMediaUrl(file.url),
    title: file.alternativeText || file.name,
    format,
    sizeKb: typeof file.size === "number" ? file.size : null,
    image: isImage ? toImage(file, file.alternativeText ?? "") : null,
  };
}

function seoOf<T extends { seo?: StrapiSeo | null }>(pair: Pair<T>): Seo {
  const seo = pair.tr?.seo ?? pair.en.seo;
  const english = pair.en.seo;
  return {
    title: seo?.metaTitle || english?.metaTitle || null,
    description: seo?.metaDescription || english?.metaDescription || null,
    image: toRealImage(english?.ogImage),
    noIndex: Boolean(english?.noIndex),
  };
}

const httpsUrl = (url: string | null | undefined) => (url ? normalizeHref(url) : null);

/** Newest first; ties by title so the order is stable. */
const byDateDesc = <T extends { date: string; title: { value: string } }>(a: T, b: T) =>
  b.date.localeCompare(a.date) || a.title.value.localeCompare(b.title.value);

/** Department name and page for a relation, from the (cached) academics index. */
async function departmentLookup(locale: Locale): Promise<(slug: string | undefined) => RelatedUnit | null> {
  const { departments } = unwrap(await loadAcademicIndex(locale));
  const bySlug = new Map(departments.map((d) => [d.slug, d]));
  return (slug) => {
    const d = slug ? bySlug.get(slug) : undefined;
    return d ? { name: d.shortName ?? d.name, href: d.href } : null;
  };
}

/* ---------- Loaders (cached, tagged) ---------- */

/*
 * Posts, tenders and jobs number in the hundreds since the old site was imported, so nothing on a page loads
 * them all with their bodies and files:
 * - lists ask Strapi for one page at a time (`load*Page`), with filters, sort and counts done by Strapi;
 * - a post's or notice's own page loads only that entry (`load*BySlug`);
 * - the search index, the sitemap and a few small sections use the *summary* lists (`loadPosts`, …): every
 *   entry, but only the fields a card needs (no body, files or SEO).
 */

const postSummaryFields = ["title", "slug", "category", "excerpt", "date", "publishedAt", "eventStart", "eventEnd", "eventLocation", "isFeatured"];

const postSummaryQuery = {
  ...selectFields("fields", postSummaryFields),
  ...populateImage("coverImage"),
  "populate[department][fields][0]": "slug",
  "populate[seo][fields][0]": "noIndex",
  // Only the three kinds of post the website shows.
  ...Object.fromEntries(POST_CATEGORIES.map((c, i) => [`filters[category][$in][${i}]`, c])),
};

const postDetailQuery = {
  ...selectFields("fields", [...postSummaryFields, "content", "sourceUrl"]),
  ...populateImage("coverImage"),
  ...populateFiles("attachments"),
  "populate[department][fields][0]": "slug",
  ...seoPopulate,
};

/** Newest first (the day, then publication), ties by title so the order is stable. */
const postSort = (order: "desc" | "asc") => ({ "sort[0]": `date:${order}`, "sort[1]": `publishedAt:${order}`, "sort[2]": "title:asc" });

function toPostSummary(p: Pair<StrapiPost>, locale: Locale, department: (slug: string | undefined) => RelatedUnit | null): PostSummary {
  return {
    id: p.en.documentId,
    slug: p.en.slug,
    href: `${newsHref}/${p.en.slug}`,
    category: p.en.category,
    title: pick(p, "title", locale) ?? { value: p.en.slug, lang: en },
    excerpt: pick(p, "excerpt", locale),
    date: p.en.date ?? p.en.publishedAt.slice(0, 10),
    image: toRealImage(p.en.coverImage, p.en.title),
    eventStart: p.en.eventStart,
    eventEnd: p.en.eventEnd,
    eventLocation: pick(p, "eventLocation", locale),
    department: department(p.en.department?.slug),
    departmentSlug: p.en.department?.slug ?? null,
    featured: p.en.isFeatured === true,
    noIndex: Boolean(p.en.seo?.noIndex),
  };
}

/** Every post, summaries only (search index, sitemap, research events). */
async function loadPosts(locale: Locale): Promise<Loaded<PostSummary[]>> {
  "use cache";
  cacheTag("posts", `posts:${locale}`);
  cacheLife("max");

  return guarded(`posts (${locale})`, async () => {
    const [pairs, department] = await Promise.all([fetchPairs<StrapiPost>("/posts", postSummaryQuery, locale), departmentLookup(locale)]);
    return pairs.map((p) => toPostSummary(p, locale, department)).sort(byDateDesc);
  });
}

export interface PostQuery {
  category?: PostCategory | "";
  /** Every category but this one. */
  notCategory?: PostCategory;
  /** Department slug. */
  department?: string;
  /** Every word must appear in the (English) title or summary. */
  query?: string;
  sort?: "newest" | "oldest";
  /** Leave this post out (the featured card above the list). */
  exclude?: string;
  /** Only posts linked to a department. */
  withDepartment?: boolean;
  /** Only posts with a cover image. */
  withImage?: boolean;
  featured?: boolean;
}

export interface Page<T> {
  items: T[];
  total: number;
  pageCount: number;
}

function postFilters(q: PostQuery): Record<string, QueryValue> {
  const filters: Record<string, QueryValue> = {};
  if (q.category) filters["filters[category][$eq]"] = q.category;
  if (q.notCategory) filters["filters[category][$ne]"] = q.notCategory;
  if (q.department) filters["filters[department][slug][$eq]"] = q.department;
  if (q.withDepartment) filters["filters[department][id][$notNull]"] = true;
  if (q.withImage) filters["filters[coverImage][id][$notNull]"] = true;
  if (q.featured) filters["filters[isFeatured][$eq]"] = true;
  if (q.exclude) filters["filters[documentId][$ne]"] = q.exclude;
  const words = (q.query ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 8);
  words.forEach((word, i) => {
    filters[`filters[$and][${i}][$or][0][title][$containsi]`] = word;
    filters[`filters[$and][${i}][$or][1][excerpt][$containsi]`] = word;
  });
  return filters;
}

/** One page of posts, filtered and sorted by Strapi. */
async function loadPostPage(locale: Locale, q: PostQuery, page: number, pageSize: number): Promise<Loaded<Page<PostSummary>>> {
  "use cache";
  cacheTag("posts", `posts:${locale}`);
  cacheLife("max");

  return guarded(`posts page ${page} (${locale})`, async () => {
    const [result, department] = await Promise.all([
      fetchPairPage<StrapiPost>("/posts", { ...postSummaryQuery, ...postFilters(q), ...postSort(q.sort === "oldest" ? "asc" : "desc") }, locale, page, pageSize),
      departmentLookup(locale),
    ]);
    return { items: result.pairs.map((p) => toPostSummary(p, locale, department)), total: result.total, pageCount: result.pageCount };
  });
}

/** How many posts there are in each category (optionally of one department), for the filter chips. */
async function loadPostCounts(department: string): Promise<Loaded<Record<PostCategory | "all", number>>> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");

  return guarded(`post counts`, async () => {
    const base = { ...Object.fromEntries(POST_CATEGORIES.map((c, i) => [`filters[category][$in][${i}]`, c])), ...postFilters({ department }) };
    const [all, ...each] = await Promise.all([
      countMatching("/posts", base),
      ...POST_CATEGORIES.map((c) => countMatching("/posts", { ...base, ...postFilters({ category: c, department }) })),
    ]);
    return { all, ...Object.fromEntries(POST_CATEGORIES.map((c, i) => [c, each[i] ?? 0])) } as Record<PostCategory | "all", number>;
  });
}

/** Departments that have posts, with how many each (only the department of each post is fetched). */
async function loadPostDepartments(locale: Locale): Promise<Loaded<{ slug: string; name: string; count: number }[]>> {
  "use cache";
  cacheTag("posts", "academics");
  cacheLife("max");

  return guarded(`post departments (${locale})`, async () => {
    const [rows, department] = await Promise.all([
      fetchAll<{ department: { slug: string } | null }>("/posts", {
        locale: en,
        "fields[0]": "slug",
        "populate[department][fields][0]": "slug",
        ...postFilters({ withDepartment: true }),
      }),
      departmentLookup(locale),
    ]);
    const counts = new Map<string, number>();
    for (const row of rows) if (row.department) counts.set(row.department.slug, (counts.get(row.department.slug) ?? 0) + 1);
    return [...counts].flatMap(([slug, count]) => {
      const unit = department(slug);
      return unit ? [{ slug, name: unit.name.value, count }] : [];
    });
  });
}

/** One post in full, or null when there is no published post with this slug. */
async function loadPostBySlug(locale: Locale, slug: string): Promise<Loaded<Post | null>> {
  "use cache";
  cacheTag("posts", `posts:${locale}`);
  cacheLife("max");

  return guarded(`post ${slug} (${locale})`, async () => {
    const [result, department] = await Promise.all([
      fetchPairPage<StrapiPost>("/posts", { ...postDetailQuery, "filters[slug][$eq]": slug }, locale, 1, 1),
      departmentLookup(locale),
    ]);
    const p = result.pairs[0];
    if (!p || !(POST_CATEGORIES as readonly string[]).includes(p.en.category)) return null;
    return {
      ...toPostSummary(p, locale, department),
      content: pick(p, "content", locale),
      attachments: (p.en.attachments ?? []).map(toFile),
      sourceUrl: httpsUrl(p.en.sourceUrl),
      seo: seoOf(p),
    };
  });
}

/** Slugs of the newest entries, for the pages prerendered at build time (the rest render on first visit). */
async function loadLatestSlugs(path: "/posts" | "/tenders" | "/jobs", limit: number): Promise<Loaded<string[]>> {
  "use cache";
  cacheTag(path.slice(1));
  cacheLife("max");

  return guarded(`latest ${path}`, async () => {
    const sort = path === "/posts" ? postSort("desc") : { "sort[0]": "publishDate:desc", "sort[1]": "title:asc" };
    const filters = path === "/posts" ? Object.fromEntries(POST_CATEGORIES.map((c, i) => [`filters[category][$in][${i}]`, c])) : {};
    const res = await strapiGet<Collection<{ slug: string }>>(path, {
      locale: en,
      "fields[0]": "slug",
      ...sort,
      ...filters,
      "pagination[pageSize]": limit,
    });
    return res.data.map((d) => d.slug);
  });
}

/* Tenders and jobs */

const noticeSummaryFields = ["title", "slug", "referenceNumber", "state", "summary", "publishDate"];
const kindExtras = {
  tender: { path: "/tenders", deadline: "closingDate", fields: ["closingDate", "openingDate"] },
  job: { path: "/jobs", deadline: "lastDate", fields: ["lastDate", "jobType", "positions"] },
} as const;

function noticeQuery(kind: NoticeKind, detail: boolean): Record<string, QueryValue> {
  const extras = kindExtras[kind];
  return {
    ...selectFields("fields", [
      ...noticeSummaryFields,
      ...extras.fields,
      ...(detail ? ["description", "sourceUrl", ...(kind === "job" ? ["applyUrl"] : [])] : []),
    ]),
    // A list only counts the documents: their names are enough.
    ...(detail ? populateFiles("documents") : { "populate[documents][fields][0]": "name" }),
    "populate[office][fields][0]": "slug",
    "populate[office][fields][1]": "name",
    ...(kind === "job" ? { "populate[department][fields][0]": "slug" } : {}),
  };
}

const noticeSort = (order: "desc" | "asc") => ({ "sort[0]": `publishDate:${order}`, "sort[1]": "title:asc" });

function toNoticeSummary(kind: NoticeKind, p: Pair<StrapiNotice>, locale: Locale, department: (slug: string | undefined) => RelatedUnit | null): NoticeSummary {
  const office = p.en.office;
  const officeName = p.tr?.office?.name;
  return {
    kind,
    id: p.en.documentId,
    slug: p.en.slug,
    href: `${kind === "tender" ? tendersHref : jobsHref}/${p.en.slug}`,
    title: pick(p, "title", locale) ?? { value: p.en.slug, lang: en },
    summary: pick(p, "summary", locale),
    referenceNumber: p.en.referenceNumber,
    state: p.en.state,
    publishDate: p.en.publishDate,
    deadline: (kind === "tender" ? p.en.closingDate : p.en.lastDate) ?? null,
    openingDate: p.en.openingDate ?? null,
    jobType: p.en.jobType && (JOB_TYPES as readonly string[]).includes(p.en.jobType) ? p.en.jobType : null,
    positions: p.en.positions ?? null,
    office: office ? { name: officeName ? { value: officeName, lang: locale } : { value: office.name, lang: en }, href: null } : null,
    department: department(p.en.department?.slug ?? undefined),
    documentCount: p.en.documents?.length ?? 0,
  };
}

/** Jobs name a department; tenders don't, so they skip the academics index. */
type DepartmentOf = (slug: string | undefined) => RelatedUnit | null;
const departmentsFor = (kind: NoticeKind, locale: Locale): Promise<DepartmentOf> =>
  kind === "job" ? departmentLookup(locale) : Promise.resolve(() => null);

async function loadNotices(kind: NoticeKind, locale: Locale): Promise<Loaded<NoticeSummary[]>> {
  "use cache";
  cacheTag(kind === "tender" ? "tenders" : "jobs", `${kind === "tender" ? "tenders" : "jobs"}:${locale}`);
  cacheLife("max");

  return guarded(`${kind}s (${locale})`, async () => {
    const [pairs, department] = await Promise.all([
      fetchPairs<StrapiNotice>(kindExtras[kind].path, noticeQuery(kind, false), locale),
      departmentsFor(kind, locale),
    ]);
    return pairs.map((p) => toNoticeSummary(kind, p, locale, department)).sort(sortNotices);
  });
}

/** Every tender (summaries: search index, sitemap). */
const loadTenders = (locale: Locale) => loadNotices("tender", locale);
/** Every job (summaries: search index, sitemap). */
const loadJobs = (locale: Locale) => loadNotices("job", locale);

/**
 * Open: marked open and the deadline (if any) not passed at `now`; closed: everything else. `now` is an ISO
 * time, rounded by the caller so cached pages are reused for a while.
 */
function statusFilters(kind: NoticeKind, status: "open" | "closed" | "", now: string): Record<string, QueryValue> {
  const deadline = kindExtras[kind].deadline;
  if (status === "open") {
    return {
      "filters[state][$eq]": "open",
      [`filters[$or][0][${deadline}][$null]`]: true,
      [`filters[$or][1][${deadline}][$gte]`]: now,
    };
  }
  if (status === "closed") {
    return { "filters[$or][0][state][$ne]": "open", [`filters[$or][1][${deadline}][$lt]`]: now };
  }
  return {};
}

/** One page of tenders or jobs, newest first, optionally only open or closed ones at `now`. */
async function loadNoticePage(
  kind: NoticeKind,
  locale: Locale,
  status: "open" | "closed" | "",
  now: string,
  page: number,
  pageSize: number,
): Promise<Loaded<Page<NoticeSummary>>> {
  "use cache";
  cacheTag(kind === "tender" ? "tenders" : "jobs", `${kind === "tender" ? "tenders" : "jobs"}:${locale}`);
  // A filtered page depends on the time: kept for minutes, not for good.
  if (status) cacheLife("minutes");
  else cacheLife("max");

  return guarded(`${kind}s page ${page} (${locale})`, async () => {
    const [result, department] = await Promise.all([
      fetchPairPage<StrapiNotice>(kindExtras[kind].path, { ...noticeQuery(kind, false), ...statusFilters(kind, status, now), ...noticeSort("desc") }, locale, page, pageSize),
      departmentsFor(kind, locale),
    ]);
    return { items: result.pairs.map((p) => toNoticeSummary(kind, p, locale, department)), total: result.total, pageCount: result.pageCount };
  });
}

/** How many tenders or jobs are open and closed at `now`. */
async function loadNoticeCounts(kind: NoticeKind, now: string): Promise<Loaded<{ open: number; closed: number }>> {
  "use cache";
  cacheTag(kind === "tender" ? "tenders" : "jobs");
  cacheLife("minutes");

  return guarded(`${kind} counts`, async () => {
    const path = kindExtras[kind].path;
    const [open, closed] = await Promise.all([countMatching(path, statusFilters(kind, "open", now)), countMatching(path, statusFilters(kind, "closed", now))]);
    return { open, closed };
  });
}

/** One tender or job in full, or null when none with this slug is published. */
async function loadNoticeBySlug(kind: NoticeKind, locale: Locale, slug: string): Promise<Loaded<Notice | null>> {
  "use cache";
  cacheTag(kind === "tender" ? "tenders" : "jobs", `${kind === "tender" ? "tenders" : "jobs"}:${locale}`);
  cacheLife("max");

  return guarded(`${kind} ${slug} (${locale})`, async () => {
    const [result, department] = await Promise.all([
      fetchPairPage<StrapiNotice>(kindExtras[kind].path, { ...noticeQuery(kind, true), "filters[slug][$eq]": slug }, locale, 1, 1),
      departmentsFor(kind, locale),
    ]);
    const p = result.pairs[0];
    if (!p) return null;
    return {
      ...toNoticeSummary(kind, p, locale, department),
      description: pick(p, "description", locale),
      documents: (p.en.documents ?? []).map(toFile),
      applyUrl: httpsUrl(p.en.applyUrl),
      sourceUrl: httpsUrl(p.en.sourceUrl),
    };
  });
}

const sortNotices = (a: NoticeSummary, b: NoticeSummary) => b.publishDate.localeCompare(a.publishDate) || a.title.value.localeCompare(b.title.value);

async function loadDownloads(locale: Locale): Promise<Loaded<DownloadItem[]>> {
  "use cache";
  cacheTag("downloads", `downloads:${locale}`);
  cacheLife("max");

  return guarded(`downloads (${locale})`, async () => {
    const pairs = await fetchPairs<StrapiDownload>(
      "/downloads",
      {
        ...selectFields("fields", ["title", "slug", "category", "section", "description", "publishDate", "sourceUrl", "createdAt"]),
        ...populateFiles("file"),
        "sort[0]": "publishDate:desc",
        "sort[1]": "createdAt:desc",
      },
      locale,
    );
    return pairs.map((p): DownloadItem => ({
      id: p.en.documentId,
      title: pick(p, "title", locale) ?? { value: p.en.slug, lang: en },
      description: pick(p, "description", locale),
      category: (DOWNLOAD_CATEGORIES as readonly string[]).includes(p.en.category) ? p.en.category : "other",
      sections: DOWNLOAD_SECTIONS.filter((s) => s === p.en.section || s === SECTION_OF_CATEGORY[p.en.category]),
      date: p.en.publishDate,
      file: p.en.file ? toFile(p.en.file) : null,
      sourceUrl: httpsUrl(p.en.sourceUrl),
    }));
  });
}

/* ---------- Public API ---------- */

/* Getters return empty data when Strapi fails; the *Loaded checks drive the unavailable note. */
const emptyPage = { items: [], total: 0, pageCount: 1 };
export const getPosts = (locale: Locale) => safely(`posts (${locale})`, [], () => loadPosts(locale));
export const getPostPage = (locale: Locale, q: PostQuery, page: number, pageSize: number) =>
  safely<Page<PostSummary>>(`posts page (${locale})`, emptyPage, () => loadPostPage(locale, q, page, pageSize));
export const getPostCounts = (department = "") =>
  safely(`post counts`, { all: 0, news: 0, announcement: 0, event: 0 }, () => loadPostCounts(department));
export const getPostDepartments = (locale: Locale) => safely(`post departments (${locale})`, [], () => loadPostDepartments(locale));
export const getPostBySlug = (locale: Locale, slug: string) => safely(`post ${slug} (${locale})`, null, () => loadPostBySlug(locale, slug));
export const getLatestSlugs = (path: "/posts" | "/tenders" | "/jobs", limit: number) => safely(`latest ${path}`, [], () => loadLatestSlugs(path, limit));
export const getNoticePage = (kind: NoticeKind, locale: Locale, status: "open" | "closed" | "", now: string, page: number, pageSize: number) =>
  safely<Page<NoticeSummary>>(`${kind}s page (${locale})`, emptyPage, () => loadNoticePage(kind, locale, status, now, page, pageSize));
export const getNoticeCounts = (kind: NoticeKind, now: string) => safely(`${kind} counts`, null, () => loadNoticeCounts(kind, now));
export const getNoticeBySlug = (kind: NoticeKind, locale: Locale, slug: string) =>
  safely(`${kind} ${slug} (${locale})`, null, () => loadNoticeBySlug(kind, locale, slug));
export const getDownloads = (locale: Locale) => safely(`downloads (${locale})`, [], () => loadDownloads(locale));

/* For the "content is temporarily unavailable" note: one small request each. */
export const postsLoaded = (locale: Locale) => loads(() => loadPostPage(locale, {}, 1, 1));
export const tendersLoaded = (locale: Locale) => loads(() => loadNoticePage("tender", locale, "", "", 1, 1));
export const jobsLoaded = (locale: Locale) => loads(() => loadNoticePage("job", locale, "", "", 1, 1));
export const downloadsLoaded = (locale: Locale) => loads(() => loadDownloads(locale));

export { loadPosts, loadTenders, loadJobs, loadDownloads };
