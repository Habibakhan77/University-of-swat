/**
 * Export the website's PUBLISHED content from a running Strapi into frontend/snapshot/content.json, for the
 * preview build (SNAPSHOT_MODE=true) that runs without Strapi. See docs/PREVIEW.md.
 *
 *   node scripts/export-snapshot.ts                 # Strapi at http://localhost:1337
 *   STRAPI_URL=http://host:1337 node scripts/export-snapshot.ts
 *   node scripts/export-snapshot.ts --no-media      # content only, keep the existing snapshot-media folder
 *
 * What is read: only Strapi's public REST API with status=published, so drafts, unpublished entries (the posts
 * hidden because they list students' personal data), private fields (editorEmails, accountEmail, importNote…),
 * admin users, API tokens and the private collections (subscribers, contact messages, alert logs) never reach
 * it. A final check refuses to write the snapshot if any private field name or any secret value from the .env
 * files appears in it.
 *
 * Media:
 * - images referenced by published content → optimized WebP in frontend/public/snapshot-media/ (max 1920 px
 *   wide); SVGs are copied as they are;
 * - every other file (PDFs, Word, Excel) is NOT copied: its URL becomes the original uswat.edu.pk address stored
 *   during migration (the caption, or the entry's sourceUrl), the file itself when known, else the page that
 *   published it; a file without any gets the office-only
 *   marker, and the website shows "Available at the university office" instead of a link. Those files are
 *   listed in frontend/snapshot/office-only-files.json.
 *
 * Runs with Node 22's built-in TypeScript support (erasable syntax only). Uses sharp from cms/node_modules.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STRAPI = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/+$/, "");
const OUT_DIR = path.join(ROOT, "frontend", "snapshot");
const MEDIA_DIR = path.join(ROOT, "frontend", "public", "snapshot-media");
const UPLOADS_DIR = path.join(ROOT, "cms", "public", "uploads");
const WITH_MEDIA = !process.argv.includes("--no-media");
const LOCALES = ["en", "ur"] as const;
/** Same marker as frontend/src/lib/snapshot/office-only.ts. */
const OFFICE_ONLY = "office-only:";
const MAX_WIDTH = 1920;

const require = createRequire(path.join(ROOT, "cms", "package.json"));
interface SharpChain {
  rotate(): SharpChain;
  resize(options: { width: number; withoutEnlargement: boolean }): SharpChain;
  webp(options: { quality: number; effort: number }): SharpChain;
  toFile(file: string): Promise<{ width: number; height: number; size: number }>;
}
type Sharp = (input: string, options?: { animated?: boolean; limitInputPixels?: boolean }) => SharpChain;
const sharp = require("sharp") as Sharp;

/* ---------- Schema ---------- */

interface Attr {
  type: string;
  target?: string;
  relation?: string;
  multiple?: boolean;
  component?: string;
  repeatable?: boolean;
  private?: boolean;
}
export interface TypeSchema {
  uid: string;
  kind: "collectionType" | "singleType";
  /** REST path segment: plural for collections, singular for single types. */
  apiPath: string;
  localized: boolean;
  attributes: Record<string, Attr>;
}

/** Collections the website never reads (private, server-only). Their public API is closed anyway. */
const NEVER_EXPORT = new Set(["alert-logs", "contact-messages", "subscribers"]);
/** Field names that must never appear anywhere in the snapshot (private fields, admin and auth data). */
const FORBIDDEN_KEYS = new Set([
  "editorEmails", "accountEmail", "reviewNote", "importNote", "alertCategory", "staffNotes",
  "createdBy", "updatedBy", "password", "resetPasswordToken", "confirmationToken", "token", "localizations",
]);

function readSchemas(): { types: TypeSchema[]; components: Record<string, Record<string, Attr>> } {
  const api = path.join(ROOT, "cms", "src", "api");
  const types: TypeSchema[] = [];
  for (const name of readdirSync(api)) {
    const dir = path.join(api, name, "content-types");
    if (!existsSync(dir)) continue;
    for (const ct of readdirSync(dir)) {
      const schema = JSON.parse(readFileSync(path.join(dir, ct, "schema.json"), "utf8")) as {
        kind: TypeSchema["kind"];
        info: { singularName: string; pluralName: string };
        pluginOptions?: { i18n?: { localized?: boolean } };
        attributes: Record<string, Attr>;
      };
      const apiPath = schema.kind === "singleType" ? schema.info.singularName : schema.info.pluralName;
      if (NEVER_EXPORT.has(apiPath)) continue;
      types.push({
        uid: `api::${name}.${ct}`,
        kind: schema.kind,
        apiPath,
        localized: Boolean(schema.pluginOptions?.i18n?.localized),
        attributes: publicAttributes(schema.attributes),
      });
    }
  }
  const components: Record<string, Record<string, Attr>> = {};
  const compDir = path.join(ROOT, "cms", "src", "components");
  for (const group of readdirSync(compDir)) {
    for (const file of readdirSync(path.join(compDir, group))) {
      const schema = JSON.parse(readFileSync(path.join(compDir, group, file), "utf8")) as { attributes: Record<string, Attr> };
      components[`${group}.${file.replace(/\.json$/, "")}`] = publicAttributes(schema.attributes);
    }
  }
  return { types, components };
}

/** Only what the public API returns, and only what the query engine needs to know about each attribute. */
function publicAttributes(attributes: Record<string, Attr>): Record<string, Attr> {
  const out: Record<string, Attr> = {};
  for (const [name, a] of Object.entries(attributes)) {
    if (a.private || a.type === "password") continue;
    const attr: Attr = { type: a.type };
    if (a.type === "relation") {
      attr.relation = a.relation;
      attr.target = a.target;
    }
    if (a.type === "media") attr.multiple = Boolean(a.multiple);
    if (a.type === "component") {
      attr.component = a.component;
      attr.repeatable = Boolean(a.repeatable);
    }
    out[name] = attr;
  }
  return out;
}

/* ---------- Strapi REST ---------- */

const MEDIA_FIELDS = ["name", "alternativeText", "caption", "width", "height", "hash", "ext", "mime", "size", "url"];

type Tree = { [key: string]: Tree | string | true };

/** The populate tree for a set of attributes: media and components in full, relations as documentId refs. */
function populateFor(attrs: Record<string, Attr>, components: Record<string, Record<string, Attr>>, depth = 0): Tree {
  const tree: Tree = {};
  for (const [name, a] of Object.entries(attrs)) {
    if (a.type === "media") tree[name] = { fields: Object.fromEntries(MEDIA_FIELDS.map((f, i) => [String(i), f])) };
    else if (a.type === "relation") tree[name] = { fields: { "0": "documentId" } };
    else if (a.type === "component" && a.component) {
      const inner = depth < 4 ? populateFor(components[a.component] ?? {}, components, depth + 1) : {};
      tree[name] = Object.keys(inner).length ? { populate: inner } : true;
    }
  }
  return tree;
}

function flatten(tree: Tree, prefix: string, out: Record<string, string>): void {
  for (const [key, value] of Object.entries(tree)) {
    const name = `${prefix}[${key}]`;
    if (value === true) out[name] = "true";
    else if (typeof value === "string") out[name] = value;
    else flatten(value, name, out);
  }
}

async function getJson<T>(apiPath: string, query: Record<string, string>): Promise<{ status: number; body: T | null }> {
  const url = `${STRAPI}/api/${apiPath}?${new URLSearchParams(query).toString()}`;
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(120_000) });
  if (response.status === 404) return { status: 404, body: null };
  if (!response.ok) throw new Error(`GET /api/${apiPath}: HTTP ${response.status}`);
  return { status: response.status, body: (await response.json()) as T };
}

type Entry = Record<string, unknown>;

async function exportType(type: TypeSchema, components: Record<string, Record<string, Attr>>, locale: string | null): Promise<Entry[]> {
  const base: Record<string, string> = { status: "published" };
  if (locale) base.locale = locale;
  flatten(populateFor(type.attributes, components), "populate", base);
  if (type.kind === "singleType") {
    const res = await getJson<{ data: Entry | null }>(type.apiPath, base);
    return res.body?.data ? [res.body.data] : [];
  }
  const entries: Entry[] = [];
  for (let page = 1; ; page += 1) {
    const res = await getJson<{ data: Entry[]; meta: { pagination: { pageCount: number } } }>(type.apiPath, {
      ...base,
      sort: "id:asc",
      "pagination[page]": String(page),
      "pagination[pageSize]": "100",
    });
    const body = res.body;
    if (!body) return entries;
    entries.push(...body.data);
    if (page >= body.meta.pagination.pageCount || body.data.length === 0) return entries;
  }
}

/* ---------- Media ---------- */

interface Media {
  id: number;
  documentId?: string;
  name: string;
  alternativeText: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
  hash: string;
  ext: string | null;
  mime: string | null;
  size: number | null;
  url: string;
}

const isMedia = (value: unknown): value is Media =>
  typeof value === "object" && value !== null && "hash" in value && "url" in value && "mime" in value;

/** Every media object in the exported content (deduplicated by id later). */
function collectMedia(value: unknown, out: Media[]): void {
  if (Array.isArray(value)) for (const item of value) collectMedia(item, out);
  else if (isMedia(value)) out.push(value);
  else if (typeof value === "object" && value !== null) for (const child of Object.values(value)) collectMedia(child, out);
}

const FILE_URL = /\.(pdf|docx?|xlsx?|pptx?|zip|rar)$/i;
const https = (url: string) => url.replace(/^http:\/\//, "https://");

/**
 * The URL the migration or the seed stored in the caption: "Imported from <url>" (WordPress migration) or
 * "Source: University of Swat | <url>" (seed). Always https.
 */
function captionUrlOf(media: Media): string | null {
  const caption = media.caption?.trim() ?? "";
  const imported = /^Imported from (https?:\/\/\S+)$/.exec(caption)?.[1];
  const credited = /\|\s*(https?:\/\/\S+)$/.exec(caption)?.[1];
  const url = imported ?? credited;
  return url ? https(url) : null;
}

/**
 * Where a file lives on the current website, most direct first: the file itself (from its caption, or the
 * sourceUrl of the entry it belongs to, e.g. a Download), else the uswat.edu.pk page it was published on.
 */
function sourceOf(media: Media, entrySources: Set<string>): { url: string; direct: boolean } | null {
  const caption = captionUrlOf(media);
  if (caption && FILE_URL.test(new URL(caption).pathname)) return { url: caption, direct: true };
  const files = [...entrySources].filter((u) => FILE_URL.test(new URL(u).pathname));
  if (files.length === 1 && files[0]) return { url: files[0], direct: true };
  if (caption && /^https:\/\/(www\.)?uswat\.edu\.pk\//.test(caption)) return { url: caption, direct: false };
  return null;
}

/** sourceUrl of every entry each media file belongs to. */
function entrySourcesByMedia(data: Record<string, Record<string, Entry[]>>): Map<number, Set<string>> {
  const map = new Map<number, Set<string>>();
  for (const byLocale of Object.values(data)) {
    for (const entries of Object.values(byLocale)) {
      for (const entry of entries) {
        const source = typeof entry.sourceUrl === "string" && /^https?:\/\//.test(entry.sourceUrl) ? https(entry.sourceUrl) : null;
        if (!source) continue;
        const media: Media[] = [];
        collectMedia(entry, media);
        for (const m of media) {
          const set = map.get(m.id) ?? new Set<string>();
          set.add(source);
          map.set(m.id, set);
        }
      }
    }
  }
  return map;
}

interface Rewritten {
  url: string;
  width: number | null;
  height: number | null;
  size: number | null;
  mime: string | null;
  ext: string | null;
}

async function convertImage(media: Media): Promise<Rewritten | null> {
  const local = path.join(UPLOADS_DIR, path.basename(media.url));
  if (!media.url.startsWith("/uploads/") || !existsSync(local)) return null;
  if (media.mime === "image/svg+xml" || media.ext === ".svg") {
    const file = `${media.hash}.svg`;
    if (WITH_MEDIA) copyFileSync(local, path.join(MEDIA_DIR, file));
    return { url: `/snapshot-media/${file}`, width: media.width, height: media.height, size: media.size, mime: media.mime, ext: ".svg" };
  }
  const file = `${media.hash}.webp`;
  const target = path.join(MEDIA_DIR, file);
  let info: { width: number; height: number; size: number };
  if (WITH_MEDIA) {
    info = await sharp(local, { limitInputPixels: false }).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toFile(target);
  } else if (existsSync(target)) {
    const width = Math.min(media.width ?? MAX_WIDTH, MAX_WIDTH);
    const height = media.width && media.height ? Math.round((media.height * width) / media.width) : media.height ?? 0;
    info = { width, height, size: statSync(target).size };
  } else return null;
  return { url: `/snapshot-media/${file}`, width: info.width, height: info.height, size: Math.round((info.size / 1024) * 100) / 100, mime: "image/webp", ext: ".webp" };
}

/* ---------- Safety ---------- */

/** Secret values from the .env files (tokens, keys, salts, passwords), to prove none reached the snapshot. */
function secretValues(): string[] {
  const files = [path.join(ROOT, "cms", ".env"), path.join(ROOT, "frontend", ".env.local"), path.join(ROOT, ".env")];
  const values: string[] = [];
  for (const file of files) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*"?([^"#\r\n]*)"?/.exec(line);
      if (!match?.[1] || !match[2]) continue;
      if (!/SECRET|TOKEN|KEY|SALT|PASSWORD|JWT|PASS/.test(match[1])) continue;
      for (const part of match[2].split(",")) if (part.trim().length >= 8) values.push(part.trim());
    }
  }
  return values;
}

function forbiddenKeysIn(value: unknown, where: string, found: string[]): void {
  if (Array.isArray(value)) value.forEach((item, i) => forbiddenKeysIn(item, `${where}[${i}]`, found));
  else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) found.push(`${where}.${key}`);
      forbiddenKeysIn(child, `${where}.${key}`, found);
    }
  }
}

/* ---------- Main ---------- */

async function main(): Promise<void> {
  const started = Date.now();
  const health = await fetch(`${STRAPI}/_health`).catch(() => null);
  if (!health?.ok) throw new Error(`Strapi is not reachable at ${STRAPI}`);

  const { types, components } = readSchemas();
  const data: Record<string, Record<string, Entry[]>> = {};
  for (const type of types) {
    const byLocale: Record<string, Entry[]> = {};
    if (type.localized) for (const locale of LOCALES) byLocale[locale] = await exportType(type, components, locale);
    else byLocale["*"] = await exportType(type, components, null);
    data[type.apiPath] = byLocale;
    console.log(`  ${type.apiPath.padEnd(20)} ${Object.entries(byLocale).map(([l, e]) => `${l}:${e.length}`).join("  ")}`);
  }

  // Media: one conversion per file, then every reference to it is rewritten in place.
  const all: Media[] = [];
  collectMedia(data, all);
  const unique = new Map<number, Media>();
  for (const media of all) unique.set(media.id, media);
  if (WITH_MEDIA) {
    rmSync(MEDIA_DIR, { recursive: true, force: true });
    mkdirSync(MEDIA_DIR, { recursive: true });
  }
  const rewritten = new Map<number, Rewritten>();
  const officeOnly: { name: string; mime: string | null; sizeKb: number | null }[] = [];
  const missingImages: string[] = [];
  let images = 0;
  let linkedDirect = 0;
  let linkedPage = 0;
  const entrySources = entrySourcesByMedia(data);
  const queue = [...unique.values()];
  const worker = async () => {
    for (let media = queue.shift(); media; media = queue.shift()) {
      if (media.mime?.startsWith("image/")) {
        const out = await convertImage(media).catch((error: unknown) => {
          console.warn(`  ! ${media.name}: ${error instanceof Error ? error.message : String(error)}`);
          return null;
        });
        if (out) {
          rewritten.set(media.id, out);
          images += 1;
          continue;
        }
        missingImages.push(media.name);
      }
      const source = sourceOf(media, entrySources.get(media.id) ?? new Set());
      if (source?.direct) linkedDirect += 1;
      else if (source) linkedPage += 1;
      else officeOnly.push({ name: media.name, mime: media.mime, sizeKb: media.size });
      rewritten.set(media.id, { url: source?.url ?? `${OFFICE_ONLY}${media.name}`, width: media.width, height: media.height, size: media.size, mime: media.mime, ext: media.ext });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  for (const media of all) {
    const out = rewritten.get(media.id);
    if (!out) continue;
    Object.assign(media, out);
    // Strapi's file hash is an internal storage name; the website never reads it.
    delete (media as Partial<Media>).hash;
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    locales: LOCALES,
    schema: {
      types: Object.fromEntries(types.map((t) => [t.apiPath, { uid: t.uid, kind: t.kind, localized: t.localized, attributes: t.attributes }])),
      uids: Object.fromEntries(types.map((t) => [t.uid, t.apiPath])),
      components,
    },
    data,
  };

  // Safety: no private field, no secret.
  const found: string[] = [];
  forbiddenKeysIn(snapshot.data, "data", found);
  const json = JSON.stringify(snapshot);
  const leaked = secretValues().filter((secret) => json.includes(secret));
  if (found.length || leaked.length) {
    throw new Error(`Refusing to write the snapshot: private fields ${found.slice(0, 5).join(", ")} / ${leaked.length} secret value(s) found`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(path.join(OUT_DIR, "content.json"), json);
  writeFileSync(path.join(OUT_DIR, "office-only-files.json"), `${JSON.stringify(officeOnly.sort((a, b) => a.name.localeCompare(b.name)), null, 2)}\n`);

  const mediaBytes = existsSync(MEDIA_DIR) ? readdirSync(MEDIA_DIR).reduce((sum, f) => sum + statSync(path.join(MEDIA_DIR, f)).size, 0) : 0;
  const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  console.log(`\nSnapshot written in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  console.log(`  content.json            ${mb(Buffer.byteLength(json))}`);
  console.log(`  images → WebP/SVG       ${images} files, ${mb(mediaBytes)} (frontend/public/snapshot-media)`);
  console.log(`  files → original file   ${linkedDirect} (uswat.edu.pk/wp-content/…)`);
  console.log(`  files → original page   ${linkedPage} (the uswat.edu.pk page that published them)`);
  console.log(`  office-only files       ${officeOnly.length} (frontend/snapshot/office-only-files.json)`);
  if (missingImages.length) console.log(`  images missing on disk  ${missingImages.length}: ${missingImages.slice(0, 10).join(", ")}`);
  console.log(`  safety check            no private fields, no secrets`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
