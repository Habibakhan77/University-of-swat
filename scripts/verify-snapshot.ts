/**
 * Differential test for the snapshot query engine (frontend/src/lib/snapshot/engine.ts): sends the same REST
 * queries to a running Strapi and to the engine and requires identical answers. Run it right after
 * scripts/export-snapshot.ts, while Strapi still has the same content.
 *
 *   node scripts/verify-snapshot.ts
 *
 * Media fields (url, size, width, height, mime, ext) differ on purpose (WebP copies, original PDF addresses)
 * and are compared only for presence. Everything else must match: entries, order, fields, relations,
 * components, filters, pagination.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(path.join(ROOT, "frontend"));
const { snapshotGet } = await import("../frontend/src/lib/snapshot/engine.ts");

const STRAPI = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/+$/, "");

type Q = Record<string, string>;
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const img = (field: string): Q =>
  Object.fromEntries(["url", "alternativeText", "caption", "width", "height", "name"].map((n, i) => [`populate[${field}][fields][${i}]`, n]));
const fields = (prefix: string, names: string[]): Q => Object.fromEntries(names.map((n, i) => [`${prefix}[${i}]`, n]));

const cases: [string, Q][] = [];
const add = (p: string, q: Q) => {
  for (const locale of ["en", "ur"]) cases.push([p, { ...q, locale }]);
};

// Posts: the listing, detail, filters and sorts the website uses.
const postSort = { "sort[0]": "date:desc", "sort[1]": "publishedAt:desc", "sort[2]": "title:asc" };
const postCats = { "filters[category][$in][0]": "news", "filters[category][$in][1]": "announcement", "filters[category][$in][2]": "event" };
add("/posts", { ...postSort, ...postCats, ...fields("fields", ["title", "slug", "excerpt", "date", "category", "eventStart", "eventEnd", "publishedAt"]), ...img("coverImage"), "populate[department][fields][0]": "slug", "populate[seo][fields][0]": "noIndex", "pagination[page]": "2", "pagination[pageSize]": "12" });
add("/posts", { ...postSort, "filters[category][$eq]": "event", "filters[eventStart][$notNull]": "true", "pagination[pageSize]": "6" });
add("/posts", { ...postSort, "filters[coverImage][id][$notNull]": "true", "filters[department][id][$notNull]": "true", "pagination[pageSize]": "20", ...img("coverImage") });
add("/posts", { ...postSort, "filters[category][$ne]": "news", "filters[isFeatured][$eq]": "true" });
add("/posts", { ...postSort, "filters[$and][0][$or][0][title][$containsi]": "admission", "filters[$and][0][$or][1][excerpt][$containsi]": "admission", "pagination[pageSize]": "50" });
add("/posts", { "sort[0]": "date:asc", "sort[1]": "publishedAt:asc", "sort[2]": "title:asc", "pagination[page]": "3", "pagination[pageSize]": "25", "populate[attachments][fields][0]": "name", "populate[seo][populate][ogImage][fields][0]": "url" });
add("/posts", { "filters[department][slug][$eq]": "computer-and-software-technology", ...postSort });
add("/posts", { "fields[0]": "documentId", "pagination[pageSize]": "1", ...postCats });

// Tenders and jobs: open/closed at a fixed time.
for (const [p, deadline] of [["/tenders", "closingDate"], ["/jobs", "lastDate"]] as const) {
  add(p, { "filters[state][$eq]": "open", [`filters[$or][0][${deadline}][$null]`]: "true", [`filters[$or][1][${deadline}][$gte]`]: "2026-12-01T00:00:00.000Z", "sort[0]": "publishedAt:desc", "pagination[pageSize]": "10", "populate[documents][fields][0]": "name", "populate[office][fields][0]": "slug" });
  add(p, { "filters[$or][0][state][$ne]": "open", [`filters[$or][1][${deadline}][$lt]`]: "2026-12-01T00:00:00.000Z", "sort[0]": "publishedAt:desc", "pagination[page]": "4", "pagination[pageSize]": "10" });
}

// Academics.
const active = { "filters[$or][0][isActive][$eq]": "true", "filters[$or][1][isActive][$null]": "true" };
add("/faculties", { "populate[departments][filters][$or][0][isActive][$eq]": "true", "populate[departments][filters][$or][1][isActive][$null]": "true", "populate[departments][fields][0]": "slug", ...img("image"), "populate[contact]": "true", "populate[seo][populate][ogImage][fields][0]": "url", "pagination[pageSize]": "100", "sort[0]": "order:asc" });
add("/departments", { ...active, "populate[faculty][fields][0]": "slug", "populate[programs][count]": "true", "populate[facultyMembers][count]": "true", "populate[campus][fields][0]": "slug", "populate[campus][fields][1]": "name", ...img("logo"), "pagination[pageSize]": "100", "sort[0]": "name:asc" });
add("/departments", { "fields[0]": "slug", "fields[1]": "isActive", "pagination[pageSize]": "100" });
add("/programs", { "populate[department][fields][0]": "slug", "populate[department][fields][1]": "isActive", "populate[feeBreakdown]": "true", "populate[scheme][populate][courses]": "true", "populate[keyCourses]": "true", "populate[downloads][sort][0]": "publishDate:desc", "populate[downloads][fields][0]": "title", "populate[downloads][fields][1]": "publishDate", "populate[downloads][populate][file][fields][0]": "url", "populate[downloads][populate][file][fields][1]": "name", "pagination[pageSize]": "100", "sort[0]": "name:asc" });
add("/faculty-members", { "filters[department][slug][$eq]": "physics", "sort[0]": "order:asc", "sort[1]": "name:asc", "populate[researchInterests][fields][0]": "label", ...img("photo"), "pagination[pageSize]": "100" });
add("/faculty-members", { "populate[department][fields][0]": "slug", "populate[department][fields][1]": "isActive", "fields[0]": "slug", "pagination[page]": "2", "pagination[pageSize]": "100" });
add("/publications", { "sort[0]": "year:desc", "sort[1]": "title:asc", ...fields("fields", ["title", "authors", "year", "publicationType", "venue", "details", "doi", "url"]), "populate[facultyMember][fields][0]": "slug", "filters[department][slug][$notNull]": "true", "pagination[pageSize]": "100" });
add("/labs", { "populate[department][fields][0]": "slug", ...img("image"), "populate[gallery][fields][0]": "url" });
add("/gallery-items", { "populate[department][fields][0]": "slug", ...img("image"), "sort[0]": "takenOn:desc" });

// Single types, deep components.
add("/site-setting", { ...img("logo"), "populate[mainNavigation][populate][children]": "true", "populate[footerColumns][populate][links]": "true", "populate[utilityLinks]": "true", "populate[externalSystems]": "true", "populate[socialLinks]": "true", "populate[contact]": "true", "populate[applyCta]": "true" });
add("/homepage", { "populate[quickActions]": "true", "populate[partners][populate][logo][fields][0]": "url", "populate[partners][populate][logo][fields][1]": "width", ...img("statsImage"), "populate[pathwayPhotos][populate][image][fields][0]": "url" });
add("/admissions-page", { "populate[schedules][populate][dates]": "true", "populate[feeLinks][populate][file][fields][0]": "url", "populate[meritLists]": "true", "populate[departmentMeritFormulas][populate][department][fields][0]": "slug", "populate[departmentMeritFormulas][populate][department][fields][1]": "name", "populate[contactOffices][fields][0]": "slug", "populate[eligibilityRules]": "true", "populate[meritFormula]": "true" });
add("/about", { "populate[milestones]": "true", "populate[rankings][populate][file][fields][0]": "url", "populate[coreValues]": "true", ...img("heroImage") });
add("/research-page", { "populate[offices][fields][0]": "slug", "populate[journals]": "true", "populate[resources][populate][file][fields][0]": "url" });
add("/offices", { "populate[staff]": "true", "populate[contact]": "true", "populate[links][populate][file][fields][0]": "url", ...img("headPhoto"), "pagination[pageSize]": "100", "sort[0]": "name:asc" });
add("/contact-page", { "populate[keyOffices][fields][0]": "slug" });
add("/phone-entries", { "pagination[pageSize]": "100", "sort[0]": "name:asc" });
add("/legacy-redirects", { "filters[oldPath][$eq]": "/news/provisional-status", "fields[0]": "newPath", "pagination[pageSize]": "1" });
add("/legacy-redirects", { "fields[0]": "oldPath", "fields[1]": "newPath", "pagination[page]": "17", "pagination[pageSize]": "100", sort: "id" });
add("/vc-message", { ...img("photo"), "populate[seo]": "true" });
add("/faqs", { "sort[0]": "order:asc", "pagination[pageSize]": "100" });
add("/stats", { "sort[0]": "order:asc" });
add("/hero-slides", { ...img("image"), "sort[0]": "order:asc" });
add("/downloads", { "populate[file][fields][0]": "url", "populate[file][fields][1]": "size", "populate[department][fields][0]": "slug", "populate[office][fields][0]": "slug", "sort[0]": "publishDate:desc", "pagination[pageSize]": "100" });
add("/campuses", { "populate[departments][fields][0]": "slug", "populate[contact]": "true", ...img("image") });
add("/facilities", { "populate[links]": "true", "populate[office][fields][0]": "slug", "populate[office][fields][1]": "name", ...img("image") });
add("/research-projects", { "populate[department][fields][0]": "slug", "populate[office][fields][0]": "slug", "sort[0]": "startDate:desc" });
add("/welcome-popup", { ...img("photo") });
add("/gallery-albums", { "populate[photos][fields][0]": "url", "populate[photos][fields][1]": "alternativeText" });
add("/achievements", { "populate[department][fields][0]": "slug", ...img("image") });

const MEDIA_KEYS = ["url", "width", "height", "size", "mime", "ext", "caption"];

/** Media objects: Strapi's /uploads URL vs. the snapshot's WebP / original address. Compare everything else. */
function normalize(strapi: Json, snap: Json): void {
  if (Array.isArray(strapi) && Array.isArray(snap)) strapi.forEach((s, i) => normalize(s, snap[i] ?? null));
  else if (strapi && snap && typeof strapi === "object" && typeof snap === "object" && !Array.isArray(strapi) && !Array.isArray(snap)) {
    if (typeof strapi.url === "string" && strapi.url.startsWith("/uploads/")) {
      for (const key of MEDIA_KEYS) {
        if (key in strapi) strapi[key] = "<media>";
        if (key in snap) snap[key] = "<media>";
      }
    }
    for (const key of Object.keys(strapi)) normalize(strapi[key] ?? null, snap[key] ?? null);
  }
}

/** JSON with object keys sorted (Strapi's key order is not part of the answer). */
const canonical = (value: Json): string =>
  JSON.stringify(value, (_key, v: Json) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v,
  );

function firstDifference(a: Json, b: Json, where = "$"): string | null {
  if (canonical(a) === canonical(b)) return null;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${where}: length ${a.length} vs ${b.length}`;
    for (let i = 0; i < a.length; i += 1) {
      const d = firstDifference(a[i] ?? null, b[i] ?? null, `${where}[${i}]`);
      if (d) return d;
    }
  }
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (!(key in a)) return `${where}.${key}: only in snapshot`;
      if (!(key in b)) return `${where}.${key}: missing in snapshot`;
      const d = firstDifference(a[key] ?? null, b[key] ?? null, `${where}.${key}`);
      if (d) return d;
    }
  }
  return `${where}: ${JSON.stringify(a)?.slice(0, 120)} vs ${JSON.stringify(b)?.slice(0, 120)}`;
}

let failed = 0;
for (const [apiPath, query] of cases) {
  const url = `${STRAPI}/api${apiPath}?${new URLSearchParams(query).toString()}`;
  const response = await fetch(url);
  const strapi = (response.status === 404 ? null : ((await response.json()) as Json)) as Json;
  if (response.status !== 200 && response.status !== 404) {
    console.log(`✗ ${apiPath} ${query.locale}: Strapi answered HTTP ${response.status} (bad test query?) ${JSON.stringify(strapi).slice(0, 200)}`);
    failed += 1;
    continue;
  }
  const snap = snapshotGet(apiPath, query);
  if ((response.status === 404) !== (snap.status === 404)) {
    console.log(`✗ ${apiPath} ${query.locale}: status ${response.status} vs ${snap.status}`);
    failed += 1;
    continue;
  }
  if (response.status === 404) continue;
  const body = snap.body as Json;
  normalize(strapi, body);
  const diff = firstDifference(strapi, body);
  if (diff) {
    failed += 1;
    console.log(`✗ ${apiPath} ${query.locale}: ${diff}`);
  }
}
console.log(`\n${cases.length - failed}/${cases.length} queries answered identically by the snapshot`);
process.exit(failed ? 1 : 0);
