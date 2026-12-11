import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Answers the Strapi REST queries the website makes from the snapshot (frontend/snapshot/content.json), so
 * every loader works unchanged in snapshot mode. It implements the part of Strapi v5's REST API the website
 * uses: locale, filters ($eq $eqi $ne $in $notIn $null $notNull $contains $containsi $startsWith $endsWith
 * $lt $lte $gt $gte $between, $and $or $not, through relations, media and components), sort (with dotted
 * paths), fields, populate (true, *, nested fields/populate/filters/sort, count) and pagination
 * (page/pageSize and start/limit, Strapi's defaults: 25 per page, at most 100).
 *
 * The snapshot holds published entries only; relations are stored as documentId references and joined here
 * in the same locale, like Strapi does.
 */

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Entry = { [key: string]: Json };

interface Attr {
  type: string;
  target?: string;
  relation?: string;
  multiple?: boolean;
  component?: string;
  repeatable?: boolean;
}
type Attrs = Record<string, Attr>;

interface Snapshot {
  generatedAt: string;
  schema: {
    types: Record<string, { uid: string; kind: "collectionType" | "singleType"; localized: boolean; attributes: Attrs }>;
    uids: Record<string, string>;
    components: Record<string, Attrs>;
  };
  data: Record<string, Record<string, Entry[]>>;
}

/** A parsed query string: "populate[seo][fields][0]=url" → { populate: { seo: { fields: { "0": "url" } } } }. */
type Node = string | { [key: string]: Node };
type Obj = { [key: string]: Node };

const DEFAULT_LOCALE = "en";
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

/* ---------- Loading ---------- */

const storeKey = Symbol.for("uswat.snapshot");
const store = globalThis as typeof globalThis & { [storeKey]?: { snapshot: Snapshot; index: Map<string, Map<string, Entry>> } };

function load() {
  if (!store[storeKey]) {
    // A literal path under process.cwd(), so the build's file tracing copies the snapshot with each function.
    const file = path.join(process.cwd(), "snapshot", "content.json");
    const snapshot = JSON.parse(readFileSync(file, "utf8")) as Snapshot;
    store[storeKey] = { snapshot, index: new Map() };
  }
  return store[storeKey];
}

/** When the snapshot was taken (ISO date). */
export function snapshotDate(): string {
  return load().snapshot.generatedAt;
}

function localeKey(apiPath: string, locale: string): string {
  const type = load().snapshot.schema.types[apiPath];
  return type?.localized ? locale : "*";
}

function entriesOf(apiPath: string, locale: string): Entry[] {
  return load().snapshot.data[apiPath]?.[localeKey(apiPath, locale)] ?? [];
}

function byDocumentId(apiPath: string, locale: string): Map<string, Entry> {
  const { index } = load();
  const key = `${apiPath}:${localeKey(apiPath, locale)}`;
  let map = index.get(key);
  if (!map) {
    map = new Map(entriesOf(apiPath, locale).map((e) => [String(e.documentId), e]));
    index.set(key, map);
  }
  return map;
}

/* ---------- Query string ---------- */

export function parseQuery(query: Record<string, string | number | boolean>): Obj {
  const root: Obj = {};
  for (const [rawKey, rawValue] of Object.entries(query)) {
    const parts = rawKey.match(/[^[\]]+/g) ?? [];
    let node: Obj = root;
    parts.forEach((part, i) => {
      if (i === parts.length - 1) {
        node[part] = String(rawValue);
        return;
      }
      const next = node[part];
      if (typeof next === "object") node = next;
      else {
        const created: Obj = {};
        node[part] = created;
        node = created;
      }
    });
  }
  return root;
}

const isObj = (node: Node | undefined): node is Obj => typeof node === "object" && node !== null;
/** { "0": a, "1": b } or "a,b" → [a, b]. */
function list(node: Node | undefined): Node[] {
  if (node === undefined) return [];
  if (typeof node === "string") return node.split(",").map((s) => s.trim()).filter(Boolean);
  return Object.keys(node)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => node[k] as Node);
}
const truthy = (node: Node | undefined) => node === "true" || node === "1" || isObj(node);

/* ---------- Relations, media, components ---------- */

interface Ctx {
  locale: string;
}

function attrsOfType(apiPath: string): Attrs {
  return load().snapshot.schema.types[apiPath]?.attributes ?? {};
}

function targetPath(attr: Attr): string | null {
  return attr.target ? (load().snapshot.schema.uids[attr.target] ?? null) : null;
}

const isToMany = (attr: Attr) => attr.relation === "oneToMany" || attr.relation === "manyToMany";

/** The related entries (published, same locale), in Strapi's order. */
function related(entry: Entry, name: string, attr: Attr, ctx: Ctx): { entries: Entry[]; attrs: Attrs; apiPath: string } {
  const apiPath = targetPath(attr);
  if (!apiPath) return { entries: [], attrs: {}, apiPath: "" };
  const refs = entry[name];
  const ids = (Array.isArray(refs) ? refs : refs ? [refs] : []).flatMap((r) => (isEntry(r) && r.documentId ? [String(r.documentId)] : []));
  const index = byDocumentId(apiPath, ctx.locale);
  const entries = ids.map((id) => index.get(id)).filter((e): e is Entry => e !== undefined);
  return { entries, attrs: attrsOfType(apiPath), apiPath };
}

const isEntry = (value: Json | undefined): value is Entry => typeof value === "object" && value !== null && !Array.isArray(value);

/** Nested values of a non-scalar attribute, with the attributes that describe them. */
function children(entry: Entry, name: string, attr: Attr, ctx: Ctx): { values: Entry[]; attrs: Attrs } {
  if (attr.type === "relation") {
    const r = related(entry, name, attr, ctx);
    return { values: r.entries, attrs: r.attrs };
  }
  const value = entry[name];
  const values = (Array.isArray(value) ? value : value ? [value] : []).filter(isEntry);
  if (attr.type === "component") return { values, attrs: load().snapshot.schema.components[attr.component ?? ""] ?? {} };
  return { values, attrs: {} }; // media: plain fields
}

const NESTED = new Set(["relation", "media", "component", "dynamiczone"]);

/* ---------- Filters ---------- */

function coerce(expected: string, actual: Json | undefined): Json {
  if (typeof actual === "boolean") return expected === "true" || expected === "1";
  if (typeof actual === "number" && expected.trim() !== "" && !Number.isNaN(Number(expected))) return Number(expected);
  return expected;
}

function compare(a: Json, b: Json): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

function operator(op: string, actual: Json | undefined, expected: Node): boolean {
  const value = actual ?? null;
  const one = typeof expected === "string" ? coerce(expected, value) : null;
  const many = () => list(expected).map((e) => (typeof e === "string" ? coerce(e, value) : null));
  const text = (s: Json) => (s === null ? null : String(s));
  switch (op) {
    case "$eq":
      return value !== null && value === one;
    case "$eqi":
      return value !== null && String(value).toLowerCase() === String(one).toLowerCase();
    case "$ne":
      return value !== null && value !== one;
    case "$in":
      return value !== null && many().includes(value);
    case "$notIn":
      return value !== null && !many().includes(value);
    case "$null":
      return truthy(expected) ? value === null : value !== null;
    case "$notNull":
      return truthy(expected) ? value !== null : value === null;
    case "$contains":
      return value !== null && String(text(value)).includes(String(one));
    case "$notContains":
      return value !== null && !String(text(value)).includes(String(one));
    case "$containsi":
      return value !== null && String(text(value)).toLowerCase().includes(String(one).toLowerCase());
    case "$notContainsi":
      return value !== null && !String(text(value)).toLowerCase().includes(String(one).toLowerCase());
    case "$startsWith":
      return value !== null && String(value).startsWith(String(one));
    case "$endsWith":
      return value !== null && String(value).endsWith(String(one));
    case "$lt":
      return value !== null && one !== null && compare(value, one) < 0;
    case "$lte":
      return value !== null && one !== null && compare(value, one) <= 0;
    case "$gt":
      return value !== null && one !== null && compare(value, one) > 0;
    case "$gte":
      return value !== null && one !== null && compare(value, one) >= 0;
    case "$between": {
      const [low, high] = many();
      return value !== null && low != null && high != null && compare(value, low) >= 0 && compare(value, high) <= 0;
    }
    default:
      throw new Error(`[snapshot] unsupported filter operator ${op}`);
  }
}

function matches(entry: Entry, filter: Node, attrs: Attrs, ctx: Ctx): boolean {
  if (!isObj(filter)) return true;
  return Object.entries(filter).every(([key, node]) => {
    if (key === "$and") return list(node).every((f) => matches(entry, f, attrs, ctx));
    if (key === "$or") return list(node).some((f) => matches(entry, f, attrs, ctx));
    if (key === "$not") return !matches(entry, node, attrs, ctx);
    const attr = attrs[key];
    if (attr && NESTED.has(attr.type)) {
      const { values, attrs: inner } = children(entry, key, attr, ctx);
      // Like SQL's left join: no related row is one row of nulls (so $null matches it).
      return (values.length ? values : [{}]).some((v) => matches(v, node, inner, ctx));
    }
    if (typeof node === "string") return operator("$eq", entry[key], node);
    return Object.entries(node).every(([op, expected]) => {
      if (op === "$not") return !matches(entry, { [key]: expected }, attrs, ctx);
      return operator(op, entry[key], expected);
    });
  });
}

/* ---------- Sort ---------- */

function sortSpec(node: Node | undefined): [string, 1 | -1][] {
  if (node === undefined) return [];
  if (isObj(node) && Object.keys(node).some((k) => !/^\d+$/.test(k))) {
    return Object.entries(node).map(([field, dir]) => [field, String(dir).toLowerCase() === "desc" ? -1 : 1]);
  }
  return list(node).flatMap((item) => {
    if (typeof item !== "string") return [];
    const [field = "", dir = "asc"] = item.split(":");
    return [[field, dir.toLowerCase() === "desc" ? -1 : 1] as [string, 1 | -1]];
  });
}

function valueAt(entry: Entry, dotted: string, attrs: Attrs, ctx: Ctx): Json {
  const [head = "", ...rest] = dotted.split(".");
  const attr = attrs[head];
  if (rest.length && attr && NESTED.has(attr.type)) {
    const { values, attrs: inner } = children(entry, head, attr, ctx);
    return values[0] ? valueAt(values[0], rest.join("."), inner, ctx) : null;
  }
  return entry[head] ?? null;
}

/** PostgreSQL here sorts text by code point (the database uses the C collation): "A Novel" before "A conditional". */
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function sortEntries(entries: Entry[], node: Node | undefined, attrs: Attrs, ctx: Ctx): Entry[] {
  const spec = sortSpec(node);
  if (!spec.length) return entries;
  return [...entries].sort((a, b) => {
    for (const [field, dir] of spec) {
      const x = valueAt(a, field, attrs, ctx);
      const y = valueAt(b, field, attrs, ctx);
      if (x === y) continue;
      // PostgreSQL: NULLS LAST ascending, NULLS FIRST descending.
      if (x === null) return dir;
      if (y === null) return -dir;
      const c = typeof x === "string" && typeof y === "string" ? byCodePoint(x, y) : compare(x, y);
      if (c !== 0) return c * dir;
    }
    return 0;
  });
}

/* ---------- Projection (fields + populate) ---------- */

const ALWAYS = ["id", "documentId"];

function populateMap(node: Node | undefined, attrs: Attrs): Map<string, Node> {
  const map = new Map<string, Node>();
  if (node === undefined) return map;
  const nested = Object.entries(attrs).filter(([, a]) => NESTED.has(a.type));
  if (node === "*" || node === "true") {
    for (const [name] of nested) map.set(name, "true");
    return map;
  }
  if (typeof node === "string" || Object.keys(node).every((k) => /^\d+$/.test(k))) {
    for (const item of list(node)) if (typeof item === "string") map.set(item, "true");
    return map;
  }
  for (const [name, spec] of Object.entries(node)) if (truthy(spec) || spec === "*") map.set(name, spec);
  return map;
}

function project(entry: Entry, attrs: Attrs, spec: Obj, ctx: Ctx): Entry {
  const out: Entry = {};
  const fields = spec.fields === undefined ? null : new Set(list(spec.fields).map(String));
  for (const [key, value] of Object.entries(entry)) {
    const attr = attrs[key];
    if (attr && NESTED.has(attr.type)) continue;
    if (fields && !fields.has(key) && !ALWAYS.includes(key)) continue;
    out[key] = value;
  }
  for (const [name, sub] of populateMap(spec.populate, attrs)) {
    const attr = attrs[name];
    if (!attr) continue;
    const subSpec: Obj = isObj(sub) ? sub : {};
    const { values, attrs: inner } = children(entry, name, attr, ctx);
    let items = values;
    if (attr.type === "relation") {
      if (subSpec.filters) items = items.filter((v) => matches(v, subSpec.filters as Node, inner, ctx));
      items = sortEntries(items, subSpec.sort, inner, ctx);
      if (truthy(subSpec.count)) {
        out[name] = { count: items.length };
        continue;
      }
    }
    const projected = items.map((v) => project(v, inner, subSpec, ctx));
    const many = attr.type === "relation" ? isToMany(attr) : attr.type === "media" ? Boolean(attr.multiple) : attr.type === "component" ? Boolean(attr.repeatable) : true;
    out[name] = many ? projected : (projected[0] ?? null);
  }
  return out;
}

/* ---------- Entry point ---------- */

export interface SnapshotResponse {
  status: number;
  body: unknown;
}

/** GET /api<apiPath>?<query>, answered from the snapshot. */
export function snapshotGet(apiPath: string, query: Record<string, string | number | boolean>): SnapshotResponse {
  const [, typePath = "", documentId] = apiPath.split("/");
  const type = load().snapshot.schema.types[typePath];
  const notFound = { status: 404, body: { data: null, error: { status: 404, name: "NotFoundError", message: "Not Found" } } };
  if (!type) return notFound;

  const q = parseQuery(query);
  // A type without translations joins its relations in the default locale, whatever locale was asked (Strapi).
  const asked = typeof q.locale === "string" ? q.locale : DEFAULT_LOCALE;
  const ctx: Ctx = { locale: type.localized ? asked : DEFAULT_LOCALE };
  const attrs = type.attributes;
  const all = entriesOf(typePath, ctx.locale);

  if (type.kind === "singleType" || documentId) {
    const entry = documentId ? all.find((e) => e.documentId === documentId) : all[0];
    return entry ? { status: 200, body: { data: project(entry, attrs, q, ctx), meta: {} } } : notFound;
  }

  const filtered = q.filters ? all.filter((e) => matches(e, q.filters as Node, attrs, ctx)) : all;
  const sorted = sortEntries(filtered, q.sort, attrs, ctx);
  const p = isObj(q.pagination) ? q.pagination : {};
  const total = sorted.length;
  if (p.start !== undefined || p.limit !== undefined) {
    const start = Math.max(0, Number(p.start ?? 0));
    const limit = Math.min(Number(p.limit ?? DEFAULT_LIMIT), MAX_LIMIT);
    const data = sorted.slice(start, start + limit).map((e) => project(e, attrs, q, ctx));
    return { status: 200, body: { data, meta: { pagination: { start, limit, total } } } };
  }
  const pageSize = Math.max(1, Math.min(Number(p.pageSize ?? DEFAULT_LIMIT), MAX_LIMIT));
  const page = Math.max(1, Number(p.page ?? 1));
  const data = sorted.slice((page - 1) * pageSize, page * pageSize).map((e) => project(e, attrs, q, ctx));
  return { status: 200, body: { data, meta: { pagination: { page, pageSize, pageCount: Math.ceil(total / pageSize), total } } } };
}
