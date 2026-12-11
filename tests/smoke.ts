/**
 * Smoke test: plain HTTP requests against a running website and Strapi, no browser (fits an 8 GB laptop).
 *
 *   npm run test:smoke                                  # http://localhost:3000 + http://localhost:1337
 *   BASE_URL=http://localhost:3100 npm run test:smoke   # a production build (`next start -p 3100`)
 *
 * Environment:
 *   BASE_URL      the website (default http://localhost:3000)
 *   STRAPI_URL    Strapi itself (default http://localhost:1337)
 *   EXPECT_DEMO   "true" if the Strapi under test runs with DEMO_MODE=true. Default: the DEMO_MODE in cms/.env
 *                 when testing localhost, otherwise false (the live server must never be in demo mode).
 *   CONCURRENCY   parallel page requests (default 3; the dev server compiles each route on first visit)
 *   SNAPSHOT_MODE "true" to test the preview build (docs/PREVIEW.md), which runs without Strapi: content facts
 *                 are read from frontend/snapshot/content.json through the site's own snapshot engine, the
 *                 Strapi admin/API/demo checks are skipped (there is no Strapi), and the preview's own rules
 *                 are checked instead (footer preview line, noindex, robots.txt, no admin link, forms switched off).
 *
 * What it checks: important routes in English and Urdu (status, <title>, no "undefined"/"NaN" in the visible
 * text), real 404s for unknown slugs, redirects (short paths, old WordPress addresses, hidden personal-data posts),
 * security headers, admin APIs refusing requests without a token, drafts and private fields staying out of
 * the public API, the demo panel only in demo mode, and the per-IP sign-in rate limit (in-process: a live test
 * would lock this machine's own admin sign-in for 15 minutes).
 *
 * Runs with Node 22's built-in TypeScript support (erasable syntax only: no enums, no parameter properties).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import rateLimitFactory from "../cms/src/middlewares/auth-rate-limit.ts";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const STRAPI = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/+$/, "");
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 3);
const TIMEOUT_MS = 180_000;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = process.env.SNAPSHOT_MODE === "true";
/** The site's own snapshot engine (it reads <cwd>/snapshot/content.json), loaded only in snapshot mode. */
const snapshotEngine = SNAPSHOT
  ? await (async () => {
      process.chdir(path.join(ROOT, "frontend"));
      return import("../frontend/src/lib/snapshot/engine.ts");
    })()
  : null;

// ---------- tiny runner ----------

interface Result {
  group: string;
  name: string;
  ok: boolean;
  detail: string;
}
const results: Result[] = [];

function check(group: string, name: string, ok: boolean, detail = ""): void {
  results.push({ group, name, ok, detail });
  if (!ok) console.log(`  ✗ [${group}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function pool<T>(items: T[], limit: number, run: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  const workers = Array.from({ length: Math.max(1, limit) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await run(item);
  });
  await Promise.all(workers);
}

interface Fetched {
  status: number;
  location: string | null;
  headers: Headers;
  body: string;
}

async function get(url: string, init: RequestInit = {}): Promise<Fetched> {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), ...init });
  const body = await response.text();
  return { status: response.status, location: response.headers.get("location"), headers: response.headers, body };
}

/** A location header as a path (+ query), whatever host the server put in it. */
function pathOf(location: string | null): string {
  if (!location) return "";
  try {
    const url = new URL(location, BASE);
    return url.pathname + url.search;
  } catch {
    return location;
  }
}

async function strapiJson<T>(apiPath: string): Promise<T> {
  if (snapshotEngine) {
    const [route = "", search = ""] = apiPath.split("?");
    const answer = snapshotEngine.snapshotGet(route, Object.fromEntries(new URLSearchParams(search)));
    if (answer.status !== 200) throw new Error(`${apiPath}: snapshot ${answer.status}`);
    return answer.body as T;
  }
  const response = await fetch(`${STRAPI}/api${apiPath}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${apiPath}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

interface SlugList {
  data: { slug?: string; oldPath?: string; newPath?: string; department?: { slug: string } | null; faculty?: { slug: string } | null }[];
}

async function firstSlug(collection: string, extra = ""): Promise<string | null> {
  const list = await strapiJson<SlugList>(`/${collection}?fields[0]=slug&pagination[pageSize]=1${extra}`);
  return list.data[0]?.slug ?? null;
}

// ---------- page checks ----------

/** The text a visitor sees: no scripts (React's payload legitimately contains "$undefined"), styles or tags. */
function visibleText(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<template\b[\s\S]*?<\/template>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ");
}

/** Attribute values too (alt="undefined", href="/news/undefined" are bugs as well), outside scripts. */
function markup(html: string): string {
  return html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ");
}

function titleOf(html: string): string {
  return (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").trim();
}

async function checkPage(route: string): Promise<void> {
  const group = "page";
  let page: Fetched;
  try {
    page = await get(BASE + route);
  } catch (error) {
    check(group, `${route} responds`, false, error instanceof Error ? error.message : String(error));
    return;
  }
  check(group, `${route} → 200`, page.status === 200, `got ${page.status}${page.location ? ` → ${page.location}` : ""}`);
  if (page.status !== 200) return;
  const title = titleOf(page.body);
  check(group, `${route} has a <title>`, title.length > 0 && !/undefined|NaN/.test(title), `title "${title}"`);
  const bad = /\b(undefined|NaN)\b/.exec(visibleText(page.body)) ?? /="[^"]*\b(undefined|NaN)\b[^"]*"/.exec(markup(page.body));
  const at = bad ? markup(page.body).indexOf(bad[0]) : -1;
  check(group, `${route} shows no undefined/NaN`, !bad, bad ? `found "${bad[0]}" near …${markup(page.body).slice(Math.max(0, at - 60), at + 40).replace(/\s+/g, " ")}…` : "");
  if (SNAPSHOT) {
    check("preview", `${route} has the preview line in the footer`, /<footer[\s\S]*(Student project preview — not the official University of Swat website|طلبہ کا پروجیکٹ \(پریویو\) — یونیورسٹی آف سوات کی سرکاری ویب سائٹ نہیں)[\s\S]*<\/footer>/.test(page.body));
    check("preview", `${route} has <meta robots noindex, nofollow>`, /<meta name="robots" content="noindex, nofollow"\/?>/.test(page.body));
    check("preview", `${route} sends X-Robots-Tag noindex`, /noindex/.test(page.headers.get("x-robots-tag") ?? ""));
    check("preview", `${route} has no admin link`, !/href="\/admin"/.test(page.body));
  }
  if (route === "/" || route === "/ur") checkStats(route, page.body);
  if (route.startsWith("/ur")) check(group, `${route} is Urdu, right-to-left`, /<html[^>]*lang="ur"[^>]*dir="rtl"|<html[^>]*dir="rtl"[^>]*lang="ur"/.test(page.body));
}

/**
 * Homepage "at a glance" numbers: rendered as text in the server HTML (no count-up that a browser could
 * leave at 0), so every one must be there and above 0, in every mode, the snapshot preview included.
 */
function checkStats(route: string, html: string): void {
  const band = /id="home-stats"[\s\S]*?<\/dl>/.exec(html)?.[0] ?? "";
  const numbers = [...band.matchAll(/<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => {
    const text = m[1].replace(/<[^>]+>/g, "").replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
    const digits = text.replace(/\D/g, "");
    return digits ? Number(digits) : NaN;
  });
  check("page", `${route} shows the "at a glance" stats`, numbers.length >= 4, `${numbers.length} found`);
  check("page", `${route} stats are never 0`, numbers.length > 0 && numbers.every((n) => n > 0), `values ${numbers.join(", ")}`);
}

async function expectStatus(group: string, route: string, status: number | number[], target?: string): Promise<void> {
  const allowed = Array.isArray(status) ? status : [status];
  try {
    const res = await get(BASE + route);
    const where = pathOf(res.location);
    const okStatus = allowed.includes(res.status);
    const okTarget = target === undefined || where === target || where.startsWith(`${target}?`);
    check(group, `${route} → ${allowed.join("/")}${target ? ` ${target}` : ""}`, okStatus && okTarget, `got ${res.status}${where ? ` → ${where}` : ""}`);
  } catch (error) {
    check(group, `${route} responds`, false, error instanceof Error ? error.message : String(error));
  }
}

// ---------- main ----------

function expectDemoMode(): boolean {
  if (process.env.EXPECT_DEMO) return process.env.EXPECT_DEMO === "true";
  if (!/localhost|127\.0\.0\.1/.test(STRAPI)) return false;
  try {
    // Only the DEMO_MODE line is read; nothing else from the file is used or printed.
    const line = readFileSync(path.join(ROOT, "cms/.env"), "utf8").split(/\r?\n/).find((l) => /^\s*DEMO_MODE\s*=/.test(l));
    return line?.split("=")[1]?.trim() === "true";
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const started = Date.now();
  console.log(SNAPSHOT ? `Smoke test (snapshot mode, no Strapi): site ${BASE}` : `Smoke test: site ${BASE}, Strapi ${STRAPI}`);

  // Real slugs from Strapi (or the snapshot), so the test follows the content.
  const [faculty, office, facility, post, job, tender] = await Promise.all([
    firstSlug("faculties"),
    firstSlug("offices"),
    firstSlug("facilities"),
    firstSlug("posts", "&filters[category][$eq]=news&sort[0]=date:desc"),
    firstSlug("jobs"),
    firstSlug("tenders"),
  ]);
  const deptList = await strapiJson<SlugList>("/departments?fields[0]=slug&populate[faculty][fields][0]=slug&filters[$or][0][isActive][$eq]=true&filters[$or][1][isActive][$null]=true&pagination[pageSize]=1");
  const dept = deptList.data[0];
  const programList = await strapiJson<SlugList>("/programs?fields[0]=slug&populate[department][fields][0]=slug&pagination[pageSize]=1");
  const program = programList.data[0]?.slug ?? null;
  const member = await firstSlug("faculty-members", "&filters[isPlaceholder][$eq]=false&filters[department][slug][$eq]=" + encodeURIComponent(dept?.slug ?? ""));

  // 1. Pages, English and Urdu.
  const routes = [
    "/",
    "/about",
    "/about/vice-chancellor",
    "/academics",
    "/academics/programs",
    "/academics/programs/compare",
    "/faculty-directory",
    "/admissions",
    "/admissions/how-to-apply",
    "/admissions/merit-calculator",
    "/research",
    "/research/experts",
    "/news",
    "/news?category=event",
    "/jobs",
    "/tenders",
    "/downloads",
    "/administration",
    "/campus-life",
    "/contact",
    "/gallery",
    "/search",
    "/sitemap",
    "/a-z",
    "/alerts",
    faculty && `/academics/${faculty}`,
    dept?.faculty && `/academics/${dept.faculty.slug}/${dept.slug}`,
    program && `/academics/programs/${program}`,
    office && `/administration/${office}`,
    facility && `/campus-life/${facility}`,
    member && `/faculty/${member}`,
    post && `/news/${post}`,
    job && `/jobs/${job}`,
    tender && `/tenders/${tender}`,
  ].filter((r): r is string => Boolean(r));
  console.log(`Pages: ${routes.length} routes × 2 languages…`);
  await pool(
    routes.flatMap((r) => [r, r === "/" ? "/ur" : `/ur${r}`]),
    CONCURRENCY,
    checkPage,
  );

  // 2. Real 404s for unknown addresses (decided by the proxy, src/lib/entry-guard.ts, or the catch-all).
  console.log("404s…");
  const missing = [
    "/this-page-does-not-exist",
    "/news/no-such-post-smoke",
    "/jobs/no-such-job-smoke",
    "/tenders/no-such-tender-smoke",
    "/academics/no-such-faculty-smoke",
    faculty && `/academics/${faculty}/no-such-department-smoke`,
    faculty && `/academics/${faculty}/no-such-department-smoke/gallery`,
    "/academics/programs/no-such-program-smoke",
    "/administration/no-such-office-smoke",
    "/campus-life/no-such-facility-smoke",
    "/faculty/no-such-person-smoke",
  ].filter((r): r is string => Boolean(r));
  await pool(missing.flatMap((r) => [r, `/ur${r}`]), CONCURRENCY, (r) => expectStatus("404", r, 404));

  // 3. Redirects.
  console.log("Redirects…");
  await expectStatus("redirect", "/admission", [301, 308], "/admissions");
  await expectStatus("redirect", "/ur/admission", [301, 308], "/ur/admissions");
  await expectStatus("redirect", "/programs", 308, "/academics/programs");
  await expectStatus("redirect", "/ur/programs", 308, "/ur/academics/programs");
  {
    const res = await get(`${BASE}/programs?level=bs`);
    check("redirect", "/programs?level=bs keeps its query", res.status === 308 && pathOf(res.location) === "/academics/programs?level=bs", `got ${res.status} → ${pathOf(res.location)}`);
  }
  const legacy = async (filter: string) =>
    (await strapiJson<SlugList>(`/legacy-redirects?fields[0]=oldPath&fields[1]=newPath&pagination[pageSize]=1&${filter}`)).data[0];
  const wpPost = await legacy("filters[oldPath][$startsWith]=/20&filters[newPath][$startsWith]=/news/");
  if (wpPost?.oldPath && wpPost.newPath) await expectStatus("redirect", wpPost.oldPath, 301, wpPost.newPath);
  const wpId = await legacy("filters[oldPath][$startsWith]=/%3Fp%3D&filters[newPath][$startsWith]=/news/");
  if (wpId?.oldPath && wpId.newPath) await expectStatus("redirect", wpId.oldPath, 301, wpId.newPath);
  const wpFile = await legacy("filters[oldPath][$startsWith]=/wp-content/");
  if (wpFile?.oldPath && wpFile.newPath) await expectStatus("redirect", wpFile.oldPath, 301, wpFile.newPath);
  // Next.js first drops a trailing slash (308), then the proxy sends an unknown old address to /moved (302).
  await expectStatus("redirect", "/2015/01/no-such-old-post-smoke/", 308, "/2015/01/no-such-old-post-smoke");
  await expectStatus("redirect", "/2015/01/no-such-old-post-smoke", 302, "/moved");
  check("redirect", "old WordPress samples found in Strapi", Boolean(wpPost && wpId && wpFile));

  // 4. Hidden personal-data entries: unpublished, their addresses redirect to News, nothing public lists them.
  console.log("Hidden entries…");
  const hidden = (
    await strapiJson<SlugList>("/legacy-redirects?fields[0]=oldPath&fields[1]=newPath&filters[newPath][$eq]=/news&filters[$or][0][oldPath][$startsWith]=/news/&filters[$or][1][oldPath][$startsWith]=/jobs/&pagination[pageSize]=100")
  ).data
    .map((d) => d.oldPath ?? "")
    .filter((p) => /^\/(news|jobs)\/[^/]+$/.test(p));
  check("hidden", "hidden entries are listed in the redirect map", hidden.length > 0, `${hidden.length} found`);
  const sample = hidden.slice(0, 12);
  await pool(sample, CONCURRENCY, (p) => expectStatus("hidden", p, 307, "/news"));
  if (sample[0]) await expectStatus("hidden", `/ur${sample[0]}`, 307, "/ur/news");
  for (const p of sample.slice(0, 6)) {
    const [, section, slug] = p.split("/");
    const collection = section === "jobs" ? "jobs" : "posts";
    for (const status of ["", "&status=draft"]) {
      const list = await strapiJson<{ data: unknown[] }>(`/${collection}?filters[slug][$eq]=${encodeURIComponent(slug ?? "")}${status}`);
      check("hidden", `public API hides ${p}${status ? " (?status=draft)" : ""}`, list.data.length === 0, `${list.data.length} returned`);
    }
  }
  {
    const [searchEn, sitemap] = await Promise.all([get(`${BASE}/api/search/en`), get(`${BASE}/sitemap.xml`)]);
    const leaked = (body: string) => sample.filter((p) => body.includes(`${p}"`) || body.includes(`${p}<`));
    check("hidden", "search index lists no hidden entry", searchEn.status === 200 && leaked(searchEn.body).length === 0, `status ${searchEn.status}, leaked ${leaked(searchEn.body).join(", ")}`);
    check("hidden", "sitemap.xml lists no hidden entry", sitemap.status === 200 && leaked(sitemap.body).length === 0, `status ${sitemap.status}, leaked ${leaked(sitemap.body).join(", ")}`);
  }

  // 5. SEO files and security headers.
  console.log("Headers and SEO files…");
  for (const file of ["/robots.txt", "/sitemap.xml", "/manifest.webmanifest"]) await expectStatus("seo", file, 200);
  const production = !/localhost:3000$/.test(BASE) && process.env.NODE_ENV !== "development";
  for (const route of ["/", "/news", "/ur/about"]) {
    const res = await get(BASE + route);
    const h = (name: string) => res.headers.get(name) ?? "";
    check("headers", `${route} X-Frame-Options DENY`, h("x-frame-options") === "DENY", h("x-frame-options"));
    check("headers", `${route} X-Content-Type-Options nosniff`, h("x-content-type-options") === "nosniff");
    check("headers", `${route} Referrer-Policy`, h("referrer-policy") === "strict-origin-when-cross-origin", h("referrer-policy"));
    check("headers", `${route} Permissions-Policy`, /camera=\(\)/.test(h("permissions-policy")) && /microphone=\(self\)/.test(h("permissions-policy")) && /geolocation=\(\)/.test(h("permissions-policy")), h("permissions-policy"));
    const csp = h("content-security-policy-report-only");
    check("headers", `${route} CSP (report-only) allows Strapi media`, /default-src 'self'/.test(csp) && /img-src[^;]*https?:\/\//.test(csp) && h("content-security-policy") === "", csp.slice(0, 80));
    if (production) check("headers", `${route} HSTS in production`, /max-age=\d+/.test(h("strict-transport-security")));
    else check("headers", `${route} no HSTS outside production`, h("strict-transport-security") === "");
  }
  {
    const ok = await get(`${BASE}/api/csp-report`, { method: "POST", headers: { "Content-Type": "application/csp-report" }, body: JSON.stringify({ "csp-report": { "effective-directive": "img-src", "blocked-uri": "https://example.invalid/smoke.png", "document-uri": `${BASE}/smoke-test` } }) });
    check("headers", "CSP report endpoint accepts a report", ok.status === 204, `got ${ok.status}`);
    const big = await get(`${BASE}/api/csp-report`, { method: "POST", headers: { "Content-Type": "application/csp-report" }, body: "x".repeat(20_000) });
    check("headers", "CSP report endpoint refuses oversized bodies", big.status === 413, `got ${big.status}`);
  }

  // Preview (snapshot mode): nothing to crawl, no admin panel, forms switched off.
  if (SNAPSHOT) {
    console.log("Preview rules…");
    const robots = await get(`${BASE}/robots.txt`);
    check("preview", "robots.txt disallows everything", /Disallow: \/\s*$/m.test(robots.body) && !/Allow: \/(?!api\/og)/.test(robots.body), robots.body.trim());
    check("preview", "robots.txt offers no sitemap", !/Sitemap:/i.test(robots.body));
    const sitemap = await get(`${BASE}/sitemap.xml`);
    check("preview", "sitemap.xml lists no page", !/<loc>/.test(sitemap.body), `${(sitemap.body.match(/<loc>/g) ?? []).length} <loc>`);
    for (const p of ["/admin", "/admin/auth/login", "/content-manager/collection-types/api::post.post"]) await expectStatus("preview", p, 404);
    for (const p of ["/contact", "/ur/contact", "/alerts"]) {
      const res = await get(BASE + p);
      check("preview", `${p}: forms switched off`, /Forms are disabled in the preview|پریویو میں فارم بند ہیں/.test(res.body) && !/<form[^>]*>[\s\S]*?name="message"/.test(res.body));
    }
    const knowledge = await get(`${BASE}/api/assistant/en`);
    check("preview", "assistant answers from the snapshot (FAQ knowledge, no API key)", knowledge.status === 200 && knowledge.body.length > 1000, `status ${knowledge.status}`);
    const search = await get(`${BASE}/api/search/en`);
    check("preview", "search index is served", search.status === 200 && search.body.length > 1000, `status ${search.status}`);
  }

  // 6. Admin and private APIs refuse requests without a token (Strapi directly, and through the site's /admin proxy).
  // Not in snapshot mode: there is no Strapi and no admin panel (checked above).
  if (!SNAPSHOT) {
  console.log("Admin APIs…");
  const adminPaths: [string, string][] = [
    ["GET", "/admin/users/me"],
    ["GET", "/admin/users"],
    ["GET", "/admin/roles"],
    ["GET", "/admin/api-tokens"],
    ["GET", "/admin/webhooks"],
    ["GET", "/content-manager/collection-types/api::post.post"],
    ["GET", "/content-manager/collection-types/api::faculty-member.faculty-member"],
    ["GET", "/upload/files"],
    ["GET", "/uswat/dashboard"],
    ["GET", "/uswat/reports/departments"],
    ["GET", "/uswat/content-health"],
    ["GET", "/uswat/faculty-logins"],
    ["GET", "/uswat/alerts"],
    ["POST", "/uswat/department-admins"],
  ];
  for (const [method, p] of adminPaths) {
    const res = await get(STRAPI + p, { method, headers: { "Content-Type": "application/json" }, body: method === "POST" ? "{}" : undefined });
    check("admin", `${method} ${p} without a token → 401/403`, res.status === 401 || res.status === 403, `got ${res.status}`);
  }
  for (const p of ["/admin/users/me", "/content-manager/collection-types/api::post.post", "/uswat/dashboard"]) {
    const res = await get(BASE + p);
    check("admin", `site proxy ${p} without a token → 401/403`, res.status === 401 || res.status === 403, `got ${res.status}`);
  }
  const publicLocked = ["/api/users", "/api/users/me", "/api/upload/files", "/api/contact-messages", "/api/users-permissions/roles", "/api/subscribers", "/api/alert-logs"];
  for (const p of publicLocked) {
    const res = await get(STRAPI + p);
    check("admin", `GET ${p} anonymously → 401/403/404`, [401, 403, 404].includes(res.status), `got ${res.status}`);
  }
  {
    const res = await get(`${BASE}/api/revalidate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    check("admin", "POST /api/revalidate without the secret → 401", res.status === 401, `got ${res.status}`);
  }
  }

  // 7. Public API: no password field anywhere, no private email field. In snapshot mode the same checks run on
  // the snapshot itself, which is what the preview publishes.
  console.log(SNAPSHOT ? "Snapshot fields…" : "Public API fields…");
  const collections = ["faculties", "departments", "programs", "faculty-members", "posts", "tenders", "jobs", "downloads", "offices", "campuses", "facilities", "publications", "phone-entries"];
  const singles = ["homepage", "about", "vc-message", "site-setting", "admissions-page", "research-page", "contact-page", "welcome-popup"];
  /** Published contact addresses the website shows (official, per office, department or person). */
  const CONTACT_EMAIL_KEYS = new Set(["email", "headEmail"]);
  for (const name of [...collections, ...singles]) {
    const url = `/${name}?populate=*${collections.includes(name) ? "&pagination[pageSize]=50" : ""}`;
    let body: unknown;
    try {
      body = await strapiJson<unknown>(url);
    } catch (error) {
      check("fields", `${name} readable`, false, error instanceof Error ? error.message : String(error));
      continue;
    }
    const bad = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) return value.forEach(walk);
      if (!value || typeof value !== "object") return;
      for (const [key, child] of Object.entries(value)) {
        if (/password|token|secret/i.test(key)) bad.add(key);
        if (/email/i.test(key) && !CONTACT_EMAIL_KEYS.has(key)) bad.add(key);
        walk(child);
      }
    };
    walk(body);
    check("fields", `${name}: no password/token/private email fields`, bad.size === 0, [...bad].join(", "));
  }
  // Student data in published text: no CNIC numbers (13 digits, outside link URLs, where image file names have
  // the same shape), in any post, job, tender, department or download, English and Urdu, every page.
  {
    const CNIC = /\b\d{5}-?\d{7}-?\d\b/g;
    for (const name of ["posts", "jobs", "tenders", "departments", "downloads", "faculty-members"]) {
      let cnic = 0;
      const where = new Set<string>();
      for (const locale of ["en", "ur"]) {
        for (let page = 1; page < 100; page++) {
          const list = await strapiJson<{ data: Record<string, unknown>[]; meta: { pagination: { pageCount: number } } }>(
            `/${name}?populate=*&locale=${locale}&pagination[pageSize]=100&pagination[page]=${page}`,
          );
          for (const row of list.data) {
            const text = JSON.stringify(row).replace(/"(?:url|href)":"[^"]*"/g, '""').replace(/https?:\/\/[^\s"]+/g, "");
            const hits = text.match(CNIC)?.length ?? 0;
            cnic += hits;
            if (hits) where.add(String(row.slug ?? row.documentId));
          }
          if (page >= list.meta.pagination.pageCount) break;
        }
      }
      check("fields", `${name}: no CNIC numbers in published text`, cnic === 0, `${cnic} in ${[...where].slice(0, 5).join(", ")}`);
    }
  }
  if (!SNAPSHOT) {
    const res = await get(`${STRAPI}/api/faculty-members?fields[0]=accountEmail`);
    check("fields", "faculty-members accountEmail is private", res.status === 400, `got ${res.status}`);
  }

  // 8. Demo panel: only in demo mode. Without it the route doesn't exist, so the sign-in page adds nothing.
  // Not in snapshot mode: no Strapi (the preview has no admin panel at all, checked above).
  if (!SNAPSHOT) {
    const demo = expectDemoMode();
    const res = await get(`${STRAPI}/uswat/demo-accounts`, { headers: { Accept: "application/json" } });
    let accounts = -1;
    if ((res.headers.get("content-type") ?? "").includes("json")) {
      try {
        const parsed = JSON.parse(res.body) as { accounts?: unknown[] };
        accounts = Array.isArray(parsed.accounts) ? parsed.accounts.length : -1;
      } catch {
        accounts = -1;
      }
    }
    if (demo) check("demo", "DEMO_MODE=true: demo accounts are served (local presentations only)", accounts > 0, `status ${res.status}`);
    else check("demo", "DEMO_MODE off: no demo accounts are served", accounts <= 0, `status ${res.status}, ${accounts} accounts`);
    if (demo) console.log("  note: this Strapi runs with DEMO_MODE=true (cms/.env). It must be false on the live server.");
  }

  // 9. Sign-in rate limit, in-process (cms/src/middlewares/auth-rate-limit.ts).
  {
    const warnings: string[] = [];
    const fakeStrapi = { log: { warn: (m: string) => warnings.push(m) } } as unknown as Parameters<typeof rateLimitFactory>[1]["strapi"];
    const limiter = rateLimitFactory({ max: 3, windowMs: 60_000 }, { strapi: fakeStrapi });
    const call = async (method: string, p: string, ip: string) => {
      const ctx = { method, path: p, ip, status: 404, body: null as unknown, headers: {} as Record<string, string>, set(k: string, v: string) { this.headers[k] = v; } };
      let reached = false;
      await limiter(ctx, async () => {
        reached = true;
        ctx.status = 200;
      });
      return { reached, status: ctx.status, retry: ctx.headers["Retry-After"] };
    };
    const first = await Promise.all([1, 2, 3].map((i) => call("POST", "/admin/login", "10.0.0.1").then((r) => ({ i, ...r }))));
    check("ratelimit", "attempts up to the limit pass", first.every((r) => r.reached));
    const blocked = await call("POST", "/api/auth/local", "10.0.0.1");
    check("ratelimit", "next attempt from the same IP (any auth path) → 429 + Retry-After", !blocked.reached && blocked.status === 429 && Number(blocked.retry) > 0, JSON.stringify(blocked));
    check("ratelimit", "another IP still passes", (await call("POST", "/admin/login", "10.0.0.2")).reached);
    check("ratelimit", "other paths are not limited", (await call("POST", "/api/contact-messages", "10.0.0.1")).reached);
    check("ratelimit", "GET is not limited", (await call("GET", "/admin/login", "10.0.0.1")).reached);
    check("ratelimit", "case and trailing slash don't bypass it", !(await call("POST", "/Admin/Login/", "10.0.0.1")).reached);
    check("ratelimit", "the block is logged once", warnings.length === 1, `${warnings.length} warnings`);
  }

  // ---------- summary ----------
  const failed = results.filter((r) => !r.ok);
  const groups = [...new Set(results.map((r) => r.group))];
  console.log("");
  for (const g of groups) {
    const all = results.filter((r) => r.group === g);
    console.log(`  ${g.padEnd(10)} ${all.filter((r) => r.ok).length}/${all.length}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} checks passed in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  if (failed.length) {
    console.log(`${failed.length} failed:`);
    for (const f of failed) console.log(`  ✗ [${f.group}] ${f.name}${f.detail ? ` — ${f.detail}` : ""}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
