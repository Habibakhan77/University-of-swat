/**
 * Import the old WordPress posts into Strapi.
 *
 *   node tools/wp-migrate/src/import.ts --phase=a          # text, dates, categories, departments, source links
 *   node tools/wp-migrate/src/import.ts --phase=a --limit=5 # try a few first
 *   node tools/wp-migrate/src/import.ts --phase=b          # PDFs + one-off featured images (downloads)
 *
 * Phase A reads the old site ONLY from the dry run's cache (offline): it makes no requests to uswat.edu.pk.
 * Re-runnable: an entry is skipped when Strapi already has its source URL (drafts included), the same title
 * on the same date, or when the state file (.cache/import-state.json) says it was imported.
 *
 * Phase B downloads from the old site (4 s apart, stops on 403/429/refused connection, exit code 2) and can
 * be stopped at any time: files already downloaded or uploaded are never fetched again.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { openAsBlob } from "node:fs";
import { BlockedError, OLD_SITE, getAll, getFile, getJson, requestCount, setOffline } from "./http.ts";
import { type Block, htmlToBlocks } from "./html-blocks.ts";
import { decideState, findDeadline, type JobType, jobTypeFromTitle } from "./rules.ts";
import { listAll, requireToken, strapi } from "./strapi.ts";
import {
  CATEGORIES_PATH, POSTS_PATH, type Target, type WpCategory, type WpMedia, type WpPost,
  categoryTarget, featuredMediaUrl, isPdf, normalizeUrl, plainText, postTarget, uploadLinks,
} from "./wp.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const STATE_FILE = join(import.meta.dirname, "..", ".cache", "import-state.json");
const TODAY = new Date().toISOString().slice(0, 10);

type StrapiType = "posts" | "tenders" | "jobs";

export interface ImportedEntry {
  wpId: number;
  type: StrapiType;
  documentId: string;
  slug: string;
  sourceUrl: string;
  /** true when Strapi already had it before the import (we did not create it) */
  existing: boolean;
  /** phase B finished for this entry (files uploaded and attached) */
  mediaDone?: boolean;
}

export interface ImportState {
  entries: Record<string, ImportedEntry>;
  /** old file URL → uploaded Strapi file (phase B) */
  media: Record<string, { id: number; url: string }>;
  /** old file URLs the old site answered with an error (e.g. 404), so they are not asked for again */
  missing?: Record<string, number>;
}

export async function loadState(): Promise<ImportState> {
  try {
    return JSON.parse(await readFile(STATE_FILE, "utf8")) as ImportState;
  } catch {
    return { entries: {}, media: {} };
  }
}

export async function saveState(state: ImportState): Promise<void> {
  await mkdir(join(STATE_FILE, ".."), { recursive: true });
  await writeFile(`${STATE_FILE}.tmp`, JSON.stringify(state));
  await rename(`${STATE_FILE}.tmp`, STATE_FILE);
}

interface ExistingEntry {
  documentId: string;
  slug: string;
  title: string;
  sourceUrl?: string | null;
  date?: string;
  publishDate?: string;
}

interface Department {
  documentId: string;
  name: string;
}

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function excerptOf(post: WpPost, max: number): string {
  let text = plainText(post.excerpt.rendered).replace(/\s*(\[(…|\.\.\.)\]|…|\.\.\.)\s*$/, "").trim();
  if (!text) text = plainText(post.content.rendered);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).trim()}…`;
}

function slugFor(post: WpPost, taken: Set<string>): string {
  let base = post.slug;
  try {
    base = decodeURIComponent(base);
  } catch {
    // keep as is
  }
  if (!/^[a-z0-9-]+$/.test(base)) {
    base = plainText(post.title.rendered).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  if (!base) base = `wp-${post.id}`;
  if (base.length > 90) base = base.slice(0, 90).replace(/-[^-]*$/, "") || base.slice(0, 90);
  let slug = base;
  if (taken.has(slug)) slug = `${base}-${post.id}`;
  taken.add(slug);
  return slug;
}

/** The department named in the title; null when none or more than one is named. */
function departmentFor(title: string, departments: readonly Department[]): Department | null {
  const t = norm(title);
  const hits = departments.filter((d) => {
    const subject = norm(d.name.replace(/^Department (of|for) /, ""));
    return t.includes(norm(d.name)) || t.includes(`${subject} department`);
  });
  return hits.length === 1 ? (hits[0] ?? null) : null;
}

const TYPE_OF: Record<Target, StrapiType> = { news: "posts", announcement: "posts", event: "posts", tender: "tenders", job: "jobs" };

async function phaseA(limit: number): Promise<void> {
  requireToken();
  setOffline(true);
  const categories = await getAll<WpCategory>(CATEGORIES_PATH);
  const posts = (await getAll<WpPost>(POSTS_PATH)).sort((a, b) => a.date.localeCompare(b.date));
  const catTarget = new Map(categories.map((c) => [c.id, categoryTarget(c.name)]));

  const departments = await listAll<Department>("departments", ["name"]);
  const byUrl = new Map<string, { type: StrapiType; entry: ExistingEntry }>();
  const byTitleDate = new Map<string, { type: StrapiType; entry: ExistingEntry }>();
  const slugs: Record<StrapiType, Set<string>> = { posts: new Set(), tenders: new Set(), jobs: new Set() };
  for (const type of ["posts", "tenders", "jobs"] as const) {
    const dateField = type === "posts" ? "date" : "publishDate";
    for (const entry of await listAll<ExistingEntry>(type, ["slug", "title", "sourceUrl", dateField])) {
      slugs[type].add(entry.slug);
      if (entry.sourceUrl) byUrl.set(normalizeUrl(entry.sourceUrl), { type, entry });
      const d = (entry.date ?? entry.publishDate ?? "").slice(0, 10);
      byTitleDate.set(`${norm(entry.title)}|${d}`, { type, entry });
    }
  }

  const state = await loadState();
  const counts = {
    created: { posts: 0, tenders: 0, jobs: 0 } as Record<StrapiType, number>,
    byCategory: { news: 0, announcement: 0, event: 0, tender: 0, job: 0 } as Record<Target, number>,
    skippedState: 0, skippedExisting: 0, unmapped: 0, departmentLinked: 0,
    stateFromDate: 0, inferredClosed: 0, inferredOpen: 0, openFromDate: 0, jobTypeDefault: 0, failed: 0,
  };
  const failures: string[] = [];
  let done = 0;

  for (const post of posts) {
    if (limit && done >= limit) break;
    const target = postTarget(post.categories, catTarget);
    if (!target) {
      counts.unmapped += 1;
      continue;
    }
    if (state.entries[post.id]) {
      counts.skippedState += 1;
      continue;
    }
    const title = plainText(post.title.rendered);
    const date = post.date.slice(0, 10);
    const known = byUrl.get(normalizeUrl(post.link)) ?? byTitleDate.get(`${norm(title)}|${date}`);
    if (known) {
      state.entries[post.id] = {
        wpId: post.id, type: known.type, documentId: known.entry.documentId, slug: known.entry.slug,
        sourceUrl: post.link, existing: true,
      };
      counts.skippedExisting += 1;
      await saveState(state);
      continue;
    }

    const type = TYPE_OF[target];
    const content: Block[] = htmlToBlocks(post.content.rendered);
    const text = plainText(post.content.rendered);
    const department = type === "tenders" ? null : departmentFor(title, departments);
    const notes = [`Imported from the old website (WordPress post ${post.id}) on ${TODAY}. Original: ${post.link}`];
    const data: Record<string, unknown> = {
      title: title.slice(0, 255),
      slug: slugFor(post, slugs[type]),
      sourceUrl: post.link,
    };
    if (department) {
      data.department = { connect: [{ documentId: department.documentId }] };
      notes.push(`Department linked because the title names it: ${department.name}.`);
    }

    if (type === "posts") {
      Object.assign(data, { category: target, date, excerpt: excerptOf(post, 300), content });
    } else {
      const deadline = findDeadline(text, date);
      const decision = decideState(date, deadline, TODAY);
      notes.push(decision.note);
      if (deadline) {
        if (decision.state === "open") counts.openFromDate += 1;
        else counts.stateFromDate += 1;
      } else if (decision.state === "closed") counts.inferredClosed += 1;
      else counts.inferredOpen += 1;
      Object.assign(data, { state: decision.state, publishDate: date, summary: excerptOf(post, 300), description: content });
      if (type === "jobs") {
        let jobType: JobType | null = jobTypeFromTitle(title) ?? jobTypeFromTitle(text);
        if (!jobType) {
          jobType = "faculty";
          counts.jobTypeDefault += 1;
          notes.push("Job type not stated in the original; set to the default (faculty). Please check.");
        }
        data.jobType = jobType;
      }
    }
    data.importNote = notes.join("\n");

    try {
      const res = await strapi<{ data: { documentId: string; slug: string; publishedAt: string | null } }>(
        "POST", `/api/${type}?locale=en`, { data },
      );
      if (!res.data.publishedAt) throw new Error("created as a draft, not published");
      state.entries[post.id] = {
        wpId: post.id, type, documentId: res.data.documentId, slug: res.data.slug, sourceUrl: post.link, existing: false,
      };
      await saveState(state);
      counts.created[type] += 1;
      counts.byCategory[target] += 1;
      if (department) counts.departmentLinked += 1;
      done += 1;
      if (done % 50 === 0) console.log(`[import A] ${done} created…`);
    } catch (err) {
      counts.failed += 1;
      failures.push(`${post.id} ${post.link}: ${err instanceof Error ? err.message : String(err)}`);
      console.error(`[import A] failed ${post.id}: ${err instanceof Error ? err.message : String(err)}`);
      if (counts.failed >= 10 && done === 0) throw new Error("10 failures before any success; stopping");
    }
  }

  const md = `# Migration import, phase A (text only)

Run on ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC from the dry run's cache: **no requests to uswat.edu.pk**.
No files were downloaded: photos and PDFs in the text still link to the old site (phase B uploads the PDFs).

| | Count |
|---|---|
| Created: posts (news/announcements/events) | ${counts.created.posts} (news ${counts.byCategory.news}, announcements ${counts.byCategory.announcement}, events ${counts.byCategory.event}) |
| Created: tenders | ${counts.created.tenders} |
| Created: jobs | ${counts.created.jobs} |
| Linked to a department (title names it) | ${counts.departmentLinked} |
| Skipped: already in Strapi (source URL or title + date) | ${counts.skippedExisting} |
| Skipped: imported by an earlier run | ${counts.skippedState} |
| Skipped: no mapped category | ${counts.unmapped} |
| Failed | ${counts.failed} |

Tender and job status:

| | Count |
|---|---|
| Closed, from a closing date in the text | ${counts.stateFromDate} |
| Open, from a future closing date in the text | ${counts.openFromDate} |
| **Status inferred: closed** (over 90 days old, no closing date) | ${counts.inferredClosed} |
| **Status inferred: open** (under 90 days old, no closing date) | ${counts.inferredOpen} |
| Job type not stated (default "faculty", noted) | ${counts.jobTypeDefault} |

Each imported entry has an editor-only **importNote** (never shown on the website) with the WordPress ID, the
original link and how its status was decided.
${failures.length ? `\n## Failures\n\n${failures.map((f) => `- ${f}`).join("\n")}\n` : ""}`;
  await mkdir(join(ROOT, "docs", "migration"), { recursive: true });
  await writeFile(join(ROOT, "docs", "migration", "IMPORT_A.md"), md);
  console.log(md);
}

interface UploadedFile {
  id: number;
  url: string;
}

function isOldSiteFile(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === new URL(OLD_SITE).hostname;
  } catch {
    return false;
  }
}

function fileNameOf(url: string): string {
  const last = url.split(/[?#]/)[0]?.split("/").pop() ?? "file";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/**
 * Phase B: for every entry phase A created, upload the PDFs its text links to (attachments / documents) and,
 * for posts, the featured image when no other post uses the same one (covers shared by many posts are the
 * old site's logo placeholders). Text links keep pointing to the old URLs; the redirect map sends those
 * to the uploaded copies once the new site runs at uswat.edu.pk.
 */
async function phaseB(limit: number): Promise<void> {
  requireToken();
  const posts = await getAll<WpPost>(POSTS_PATH); // from the dry run's cache
  const byId = new Map(posts.map((p) => [p.id, p]));
  const usage = new Map<number, number>();
  for (const p of posts) if (p.featured_media > 0) usage.set(p.featured_media, (usage.get(p.featured_media) ?? 0) + 1);
  // Same id order and chunks as the dry run, so these come from its cache.
  const featuredIds = [...new Set(posts.map((p) => p.featured_media).filter((id) => id > 0))];
  const featured = new Map<number, WpMedia>();
  for (let i = 0; i < featuredIds.length; i += 100) {
    const res = await getJson(OLD_SITE + featuredMediaUrl(featuredIds.slice(i, i + 100)));
    if (Array.isArray(res.body)) for (const m of res.body as WpMedia[]) featured.set(m.id, m);
  }

  const state = await loadState();
  state.missing ??= {};
  const todo = Object.values(state.entries)
    .filter((e) => !e.existing && !e.mediaDone)
    .sort((a, b) => (byId.get(b.wpId)?.date ?? "").localeCompare(byId.get(a.wpId)?.date ?? ""));
  const counts = { entries: 0, pdfs: 0, covers: 0, reused: 0, missing: 0, failedUploads: 0, bytes: 0 };
  const failures: string[] = [];
  console.log(`[import B] ${todo.length} entries to check for files`);

  const upload = async (url: string, alt: string | null): Promise<UploadedFile | null> => {
    const known = state.media[url];
    if (known) {
      counts.reused += 1;
      return known;
    }
    if (state.missing?.[url]) return null;
    const caption = `Imported from ${url}`;
    const found = await strapi<UploadedFile[]>("GET", `/api/upload/files?filters[caption][$eq]=${encodeURIComponent(caption)}`);
    if (found[0]) {
      state.media[url] = { id: found[0].id, url: found[0].url };
      counts.reused += 1;
      return state.media[url] ?? null;
    }
    const dl = await getFile(url);
    if (!dl.ok) {
      state.missing = { ...state.missing, [url]: dl.status };
      counts.missing += 1;
      failures.push(`${url}: the old site answered HTTP ${dl.status}`);
      return null;
    }
    const form = new FormData();
    form.append("files", await openAsBlob(dl.file, { type: dl.type }), fileNameOf(url));
    form.append("fileInfo", JSON.stringify({ caption, alternativeText: alt ?? undefined }));
    try {
      const [file] = await strapi<UploadedFile[]>("POST", "/api/upload", form);
      if (!file) throw new Error("no file in the upload response");
      state.media[url] = { id: file.id, url: file.url };
      counts.bytes += dl.bytes;
      return file;
    } catch (err) {
      counts.failedUploads += 1;
      failures.push(`${url}: upload failed: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  };

  let done = 0;
  for (const entry of todo) {
    if (limit && done >= limit) break;
    const post = byId.get(entry.wpId);
    if (!post) continue;
    const pdfUrls = uploadLinks(post.content.rendered).filter((u) => isPdf(u) && isOldSiteFile(u));
    const media = featured.get(post.featured_media);
    const coverUrl = entry.type === "posts" && usage.get(post.featured_media) === 1 && media?.mime_type.startsWith("image/")
      ? media.source_url : null;

    const files: UploadedFile[] = [];
    for (const url of pdfUrls) {
      const f = await upload(url, null);
      if (f && !files.some((x) => x.id === f.id)) {
        files.push(f);
        counts.pdfs += 1;
      }
    }
    const cover = coverUrl ? await upload(coverUrl, plainText(post.title.rendered).slice(0, 250)) : null;
    if (cover) counts.covers += 1;

    if (files.length || cover) {
      const ids = files.map((f) => f.id);
      const data = entry.type === "posts"
        ? { attachments: ids, ...(cover ? { coverImage: cover.id } : {}) }
        : { documents: ids };
      await strapi("PUT", `/api/${entry.type}/${entry.documentId}?locale=en`, { data });
    }
    entry.mediaDone = true;
    await saveState(state);
    counts.entries += 1;
    done += 1;
    console.log(`[import B] ${done}/${todo.length} ${entry.type}/${entry.slug}: ${files.length} PDF${cover ? " + cover" : ""} (old-site requests so far: ${requestCount()})`);
  }

  const remaining = Object.values(state.entries).filter((e) => !e.existing && !e.mediaDone).length;
  const md = `# Migration import, phase B (files)

Last run ended ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Requests to uswat.edu.pk in this run: ${requestCount()}, at least 4 s apart.

| | Count |
|---|---|
| Entries finished in this run | ${counts.entries} |
| Entries still to do | ${remaining} |
| PDFs attached | ${counts.pdfs} |
| Featured images used as covers (only images no other post uses) | ${counts.covers} |
| Files already uploaded earlier (reused, not downloaded again) | ${counts.reused} |
| Downloaded and uploaded in this run | ${(counts.bytes / 1048576).toFixed(1)} MB |
| Files the old site no longer has (e.g. 404) | ${counts.missing} |
| Uploads that failed | ${counts.failedUploads} |

Other photos in the old posts are not downloaded: the text links to them on the old site.
${failures.length ? `\n## Problems\n\n${failures.map((f) => `- ${f}`).join("\n")}\n` : ""}`;
  await writeFile(join(ROOT, "docs", "migration", "IMPORT_B.md"), md);
  console.log(md);
}

const phase = process.argv.find((a) => a.startsWith("--phase="))?.split("=")[1];
const limit = Number(process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 0);

(phase === "a" ? phaseA(limit) : phase === "b" ? phaseB(limit) : Promise.reject(new Error("Use --phase=a or --phase=b")))
  .catch((err: unknown) => {
    if (err instanceof BlockedError) {
      console.error(`[import] STOPPED, the old site is refusing us: ${err.message}`);
      console.error("[import] Change network and run the same command again; it continues where it stopped.");
      process.exit(2);
    }
      console.error("[import] Failed:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
