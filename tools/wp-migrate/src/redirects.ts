/**
 * Builds the old-URL redirect map (old uswat.edu.pk WordPress addresses → pages of the new site) and saves it
 * in Strapi as "Old Website Redirect" entries (source: import). The website answers those old addresses with a
 * permanent (301) redirect; see frontend/src/lib/legacy-redirects.ts.
 *
 *   node tools/wp-migrate/src/redirects.ts            # writes to Strapi
 *   node tools/wp-migrate/src/redirects.ts --dry-run  # only prints the counts
 *
 * Covered: every imported post (/yyyy/mm/slug/ and ?p=ID), the 219 pages (/slug/ and ?page_id=ID), the
 * categories (/category/slug/ and ?cat=ID), and every file the import copied into Strapi (/wp-content/uploads/…).
 * A post, job or tender that is not published (such as the lists hidden for personal data) redirects to the
 * News page. Pages with no counterpart on the new site point at the "This page has moved" page (/moved), so an
 * editor can find them in Strapi and set a better address. Old addresses that are not in the map at all and
 * look like WordPress addresses also land on /moved (frontend/src/proxy.ts).
 *
 * Safe to run again: entries are matched by old path; "manual" entries (made by editors) are never changed,
 * and nothing is deleted. Reads the WordPress data from the cache the dry run filled (no network).
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getAll, setOffline } from "./http.ts";
import { findAll, loadStrapi, ROOT, type StrapiApp } from "./strapi-app.ts";
import {
  CATEGORIES_PATH, PAGES_PATH, POSTS_PATH, categoryTarget, plainText,
  type WpCategory, type WpPage, type WpPost,
} from "./wp.ts";
import { legacyKey } from "../../../frontend/src/lib/legacy-key.ts";

const STATE_FILE = join(import.meta.dirname, "..", ".cache", "import-state.json");
const REPORT = join(import.meta.dirname, "..", ".cache", "redirects.json");
const UID = { posts: "api::post.post", jobs: "api::job.job", tenders: "api::tender.tender" } as const;
const ROUTE = { posts: "/news", jobs: "/jobs", tenders: "/tenders" } as const;
type EntryType = keyof typeof UID;

interface StateEntry { wpId: number; type: EntryType; documentId: string; slug: string; sourceUrl: string }
interface ImportState { entries: Record<string, StateEntry>; media: Record<string, { id: number; url: string }> }

interface Redirect { oldPath: string; newPath: string; note: string; kind: string }

/** "/moved?from=/old/path": no counterpart yet; an editor can set a better address in Strapi. */
const moved = (oldPath: string): string => `/moved?from=${encodeURIComponent(oldPath)}`;

// ---------- Old pages → new pages

/** Department pages: old slug (after "department-of-" etc.) → new department slug. */
const DEPARTMENT_ALIASES: Record<string, string> = {
  "law-sharia": "law-and-shariah",
  "management-commerce": "management-and-commerce",
  "centre-for-management-commerce": "management-and-commerce",
  pashto: "pashto-and-local-languages",
  "pharmaceutical-sciences": "pharmaceutical-and-rehabilitation-sciences",
  "cultural-heritage-tourism-and-hospitality-management": "tourism-and-hospitality",
};

/** Program pages: old slug (without -2, -3, -wc) → new program slug. */
const PROGRAM_ALIASES: Record<string, string> = {
  "bs-it": "bs-information-technology",
  "bs-journalism-and-mass-communication": "bs-media-and-communication-studies",
  "ba-llb-law-and-shariah": "ba-ll-b-law-and-shariah",
  "bachelor-of-design": "/academics/hunerkada",
  "bachelor-of-fine-arts": "/academics/hunerkada",
};

/** Offices and other pages, by old slug. A value without "/" is an office slug (/administration/<slug>). */
const PAGE_MAP: Record<string, string> = {
  home: "/",
  "about-university": "/about",
  "vice-chancellors-message": "/about/vice-chancellor",
  "vice-chancellors-message-2": "/about/vice-chancellor",
  maincampus: "/about#campuses",
  "women-campus": "/about#campuses",
  administration: "/administration",
  "vc-office": "vc-secretariat",
  "office-of-the-pro-vice-chancellor-pro-vc": "pro-vice-chancellor",
  "registeror-office": "registrar",
  "treasurer-office": "treasurer",
  "controller-of-examination-office": "controller-of-examinations",
  examination: "controller-of-examinations",
  "pro-2": "public-relations-office",
  "provost-office": "provost",
  "university-advancement-financial-aid-office": "university-advancement-financial-aid",
  "directorate-of-administration": "directorate-of-administration",
  "directorate-of-admissions": "directorate-of-admissions",
  "directorate-of-it": "directorate-of-it",
  "directorate-of-sports": "directorate-of-sports",
  "directorate-of-works": "directorate-of-works",
  "directorate-of-planning-and-development": "directorate-of-planning-development",
  "directorate-of-advance-studies-and-research": "advanced-studies-and-research",
  "advanced-studies-and-research-board": "advanced-studies-and-research",
  "asrb-meeting": "advanced-studies-and-research",
  "minutes-of-asrb": "advanced-studies-and-research",
  "approved-uniform-format-for-synopses": "advanced-studies-and-research",
  "directorate-of-research-and-technological-development": "research-and-technological-development",
  "oric-2": "oric",
  qec: "qec",
  "quality-enhancement-cell": "qec",
  "course-teacher-evaluations-surveys": "qec",
  "proctorial-board": "proctorial-board",
  pqr: "pqr",
  alumni: "alumni-association",
  "central-library-office": "/campus-life/library",
  "digital-library": "/campus-life/library",
  facilities: "/campus-life",
  societies: "/campus-life/societies",
  "online-psychology-clinic": "/campus-life/psychology-clinic",
  "hunerkada-center-for-excellence": "/academics/hunerkada",
  faculty: "/academics/allied-health-sciences", // the old page "Faculty of Allied Health Sciences"
  "faculty-of-life-sciences": "/academics/biological-chemical-sciences",
  "dean-management-and-social-sciences": "/academics/management-art-social-sciences",
  "dean-office": "/academics",
  "dean-office-2": "/academics",
  "dean-office-3": "/academics/biological-chemical-sciences", // "Dean Office Chemical Sciences"
  "dean-office-4": "/academics",
  "office-of-the-deans": "/academics",
  curriculum: "/academics/programs",
  "curriculum-2": "/academics/programs",
  "research-group": "/research",
  "online-admissions": "/admissions/how-to-apply",
  "admission-rules": "/admissions#eligibility",
  "fee-structure": "/admissions#fees",
  "merit-list": "/admissions#merit-lists",
  "merit-list-bs-fall-2020": "/admissions#merit-lists",
  "2nd-shift-provisional-merit-list-fall-2021": "/admissions#merit-lists",
  "provisional-merit-list-main-and-women-campus": "/admissions#merit-lists",
  "provisional-merit-list-shangla": "/admissions#merit-lists",
  "etea-test": "/admissions",
  tests: "/admissions",
  "academic-calendar": "/downloads?q=academic+calendar",
  downloads: "/downloads",
  rules: "/downloads?q=rules",
  "affiliation-rules": "/downloads?q=affiliation",
  "statutes-2016": "/downloads?q=statutes",
  "university-model-act": "/downloads?q=act",
  "contact-list": "/contact",
  "job-opportunities": "/jobs",
  "situation-vacant": "/jobs",
  "latest-news": "/news?category=news",
  "campus-news": "/news?category=news",
  "press-release": "/news?category=news",
  announcements: "/news?category=announcement",
  "upcoming-events": "/news?category=event",
  activities: "/news?category=event",
  gallery: "/gallery",
  "developmental-projects": "directorate-of-planning-development",
  "kamyab-jawan-markaz": "ydc", // titled "Youth Development Centre (YDC)"
  "sangota-campus": "/about#campuses",
  "khurshid-alam-assistant-registrar-meetings-academics": "registrar",
  "lalarukh-lecturer-centre-for-management-and-commerce": "/academics/management-art-social-sciences/management-and-commerce",
  "jawad-mohammad-is-lecturer-in-economics-at-the-department-of-economics-and-development-studies-deds":
    "/academics/management-art-social-sciences/economics-and-development-studies",
  "prof-dr-muhammad-qasim-as-a-chairman-department-of-environment-and-conservation-sciences":
    "/academics/biological-chemical-sciences/environmental-sciences",
  "department-of-political-and-international-studies": "/academics",
  "department-of-climate-change-and-disaster-management": "/academics",
  "institute-of-peace-conflict-and-strategic-studies": "/academics",
};

function pageTarget(slug: string, departments: Map<string, string>, programs: Set<string>): string | null {
  const mapped = PAGE_MAP[slug];
  if (mapped !== undefined) return mapped.startsWith("/") ? mapped : `/administration/${mapped}`;

  // Old merit lists (lists of students): the admissions page's merit-list section.
  if (slug.startsWith("provisional-merit-list")) return "/admissions#merit-lists";
  // Staff profile pages of the Department of Economics and Development Studies ("... DEDS UOS").
  if (/-deds(-uos)?$/.test(slug)) return "/academics/management-art-social-sciences/economics-and-development-studies";

  const base = slug.replace(/_/g, "-").replace(/-(\d|wc)$/, "").replace(/-\d$/, "");
  // Departments, institutes and the Shangla campus's departments.
  const dept = base.match(/^(?:shangl[ae]-)?(?:department|institute|centre)-(?:of|for)-(.+)$/)?.[1];
  if (dept) {
    const key = DEPARTMENT_ALIASES[dept] ?? dept.replace(/-\d$/, "");
    const faculty = departments.get(key);
    return faculty ? `/academics/${faculty}/${key}` : null;
  }
  // Programs.
  if (/^(bs|ba|bba|b-ed|bachelor)-/.test(base)) {
    const alias = PROGRAM_ALIASES[base];
    if (alias?.startsWith("/")) return alias;
    const program = alias ?? base;
    return programs.has(program) ? `/academics/programs/${program}` : "/academics/programs";
  }
  return null;
}

// ---------- Build

function oldPathOf(url: string): string {
  const u = new URL(url);
  return legacyKey(u.pathname, u.searchParams);
}

async function build(app: StrapiApp): Promise<{ redirects: Redirect[]; unmatchedPages: string[] }> {
  setOffline(true);
  const [posts, pages, categories] = await Promise.all([
    getAll<WpPost>(POSTS_PATH), getAll<WpPage>(PAGES_PATH), getAll<WpCategory>(CATEGORIES_PATH),
  ]);
  const state = JSON.parse(await readFile(STATE_FILE, "utf8")) as ImportState;
  const byWpId = new Map(posts.map((p) => [p.id, p]));

  // New-site slugs, and which entries are published (English is the base locale of every entry).
  const live = new Map<string, string>(); // documentId → slug, published entries only
  const draftSlug = new Map<string, string>(); // documentId → slug, every entry (drafts included)
  for (const uid of Object.values(UID)) {
    for (const d of await findAll(app, uid, { status: "published", locale: "en", fields: ["slug"] })) {
      if (typeof d.slug === "string") live.set(d.documentId, d.slug);
    }
    for (const d of await findAll(app, uid, { status: "draft", locale: "en", fields: ["slug"] })) {
      if (typeof d.slug === "string") draftSlug.set(d.documentId, d.slug);
    }
  }
  const departments = new Map<string, string>(); // department slug → faculty slug
  for (const d of await findAll(app, "api::department.department", {
    status: "published", locale: "en", fields: ["slug"], populate: { faculty: { fields: ["slug"] } },
  })) {
    const faculty = (d.faculty as { slug?: string } | null)?.slug;
    if (typeof d.slug === "string" && faculty) departments.set(d.slug, faculty);
  }
  const programs = new Set(
    (await findAll(app, "api::program.program", { status: "published", locale: "en", fields: ["slug"] }))
      .map((d) => d.slug).filter((s): s is string => typeof s === "string"),
  );

  const out = new Map<string, Redirect>();
  const add = (r: Redirect): void => {
    if (r.oldPath === r.newPath || out.has(r.oldPath)) return; // first rule wins; never redirect to itself
    out.set(r.oldPath, r);
  };

  // Posts, jobs and tenders the import made: /yyyy/mm/slug/ and ?p=ID.
  for (const e of Object.values(state.entries)) {
    const title = plainText(byWpId.get(e.wpId)?.title.rendered ?? e.slug);
    const slug = live.get(e.documentId);
    const newPath = slug ? `${ROUTE[e.type]}/${slug}` : "/news";
    const note = slug ? `Old post ${e.wpId}: ${title}` : `Old post ${e.wpId}: ${title} (not published on the new site, so it goes to News)`;
    const kind = slug ? e.type : "hidden";
    add({ oldPath: oldPathOf(e.sourceUrl), newPath, note, kind });
    add({ oldPath: `/?p=${e.wpId}`, newPath, note, kind: `${kind} ?p=` });
    // Its address on the new site too: the page there redirects to News while the entry stays unpublished
    // (frontend/src/lib/strapi/hidden.ts). Once published again, the page shows and this entry is ignored.
    const hiddenSlug = draftSlug.get(e.documentId);
    if (!slug && hiddenSlug) {
      add({
        oldPath: `${ROUTE[e.type]}/${hiddenSlug}`,
        newPath: "/news",
        note: `New-site address of old post ${e.wpId}: ${title} (used only while it is not published)`,
        kind: "hidden, new-site address",
      });
    }
  }

  // Pages: /slug/ and ?page_id=ID.
  const unmatchedPages: string[] = [];
  for (const p of pages) {
    const title = plainText(p.title.rendered);
    const oldPath = oldPathOf(p.link);
    const target = pageTarget(p.slug, departments, programs);
    if (!target) unmatchedPages.push(`${oldPath}  (${title})`);
    const newPath = target ?? moved(oldPath);
    const note = target ? `Old page: ${title}` : `Old page: ${title} (no page like it on the new site yet: set a better address)`;
    add({ oldPath, newPath, note, kind: target ? "page" : "page → moved" });
    add({ oldPath: `/?page_id=${p.id}`, newPath, note, kind: target ? "page ?page_id=" : "page → moved" });
  }

  // Categories: /category/slug/ and ?cat=ID.
  for (const c of categories) {
    const target = categoryTarget(c.name);
    const newPath = target === "tender" ? "/tenders" : target === "job" ? "/jobs" : target ? `/news?category=${target}` : "/news";
    for (const oldPath of [`/category/${c.slug}`, `/?cat=${c.id}`]) {
      add({ oldPath, newPath, note: `Old category: ${plainText(c.name)}`, kind: "category" });
    }
  }

  // Files the import copied into Strapi (PDFs and images).
  for (const [url, file] of Object.entries(state.media)) {
    if (!/\/wp-content\/uploads\//i.test(url)) continue;
    add({ oldPath: oldPathOf(url), newPath: file.url, note: "Old file, now in the Media Library", kind: /\.pdf$/i.test(url) ? "pdf" : "file" });
  }

  return { redirects: [...out.values()], unmatchedPages };
}

async function save(app: StrapiApp, redirects: Redirect[]): Promise<{ created: number; updated: number; same: number; manual: number }> {
  const uid = "api::legacy-redirect.legacy-redirect";
  const existing = new Map(
    (await findAll(app, uid, { fields: ["oldPath", "newPath", "note", "source"] })).map((d) => [String(d.oldPath), d]),
  );
  const counts = { created: 0, updated: 0, same: 0, manual: 0 };
  for (const r of redirects) {
    const have = existing.get(r.oldPath);
    if (!have) {
      await app.documents(uid).create({ data: { oldPath: r.oldPath, newPath: r.newPath, note: r.note, source: "import" } });
      counts.created += 1;
    } else if (have.source !== "import") {
      counts.manual += 1; // an editor's entry wins
    } else if (have.newPath !== r.newPath || have.note !== r.note) {
      await app.documents(uid).update({ documentId: have.documentId, data: { newPath: r.newPath, note: r.note } });
      counts.updated += 1;
    } else {
      counts.same += 1;
    }
  }
  return counts;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const app = await loadStrapi({ quietWebhooks: true }); // redirects change no page
  try {
    const { redirects, unmatchedPages } = await build(app);
    const byKind = redirects.reduce<Record<string, number>>((acc, r) => ((acc[r.kind] = (acc[r.kind] ?? 0) + 1), acc), {});
    await writeFile(REPORT, JSON.stringify({ byKind, unmatchedPages, redirects }, null, 2));
    console.log(`redirects: ${redirects.length}`, byKind);
    console.log(`pages with no counterpart (→ /moved): ${unmatchedPages.length}`);
    if (!dryRun) console.log("saved:", await save(app, redirects));
  } finally {
    await app.destroy();
  }
  console.log(`report: ${REPORT.replace(ROOT, ".")}`);
  process.exit(0);
}

main().catch((err: unknown) => {
  console.error("[redirects] Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
