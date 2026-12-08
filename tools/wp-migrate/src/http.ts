/**
 * Polite HTTP for the old WordPress site (uswat.edu.pk blocks heavy traffic):
 * - one request at a time, at least GAP_MS between the end of one and the start of the next;
 * - every JSON response is cached on disk (.cache/), so re-runs do not ask the old site again;
 * - 403, 429 or a refused/reset connection stops the whole run (BlockedError) instead of retrying.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const OLD_SITE = "https://uswat.edu.pk";
const GAP_MS = Number(process.env.WP_GAP_MS ?? 4000);
const USER_AGENT = "uswat-website-migration/1.0 (one request at a time)";
const CACHE_DIR = join(import.meta.dirname, "..", ".cache", "http");

export class BlockedError extends Error {}

export interface CachedResponse {
  url: string;
  status: number;
  total: number | null;
  totalPages: number | null;
  body: unknown;
}

let lastRequestAt = 0;
let networkRequests = 0;
let offline = false;

/** After this, getJson answers from the cache only and never contacts the old site. */
export function setOffline(value: boolean): void {
  offline = value;
}

export function requestCount(): number {
  return networkRequests;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cachePath(url: string): string {
  return join(CACHE_DIR, `${createHash("sha1").update(url).digest("hex")}.json`);
}

const BLOCKING_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET"]);

function errorCode(err: unknown): string | undefined {
  if (err instanceof Error && err.cause && typeof err.cause === "object" && "code" in err.cause) {
    const code = (err.cause as { code: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

/** GET a JSON URL on the old site, from cache when possible. 400 (page past the end) is returned, not thrown. */
export async function getJson(url: string): Promise<CachedResponse> {
  const file = cachePath(url);
  try {
    return JSON.parse(await readFile(file, "utf8")) as CachedResponse;
  } catch {
    // not cached yet
  }
  if (offline) throw new Error(`Offline mode: ${url} is not in the cache (run the dry run first)`);

  const wait = lastRequestAt + GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);

  let res: Response;
  try {
    networkRequests += 1;
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(60_000),
    });
  } catch (err) {
    lastRequestAt = Date.now();
    const code = errorCode(err) ?? (err instanceof Error ? err.name : "unknown");
    if (BLOCKING_CODES.has(code) || code === "TimeoutError") {
      throw new BlockedError(`Connection problem (${code}) on ${url}`);
    }
    throw err;
  }
  lastRequestAt = Date.now();

  if (res.status === 403 || res.status === 429) {
    throw new BlockedError(`HTTP ${res.status} on ${url}`);
  }
  // 400 = page past the end; 401 = a type that needs a login (e.g. Elementor templates): returned, not thrown.
  if (!res.ok && res.status !== 400 && res.status !== 401) {
    throw new Error(`HTTP ${res.status} on ${url}`);
  }
  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // A firewall/challenge page instead of JSON means we are being blocked.
    throw new BlockedError(`Non-JSON answer (HTTP ${res.status}) on ${url}: ${text.slice(0, 120)}`);
  }
  const header = (name: string): number | null => {
    const value = res.headers.get(name);
    return value === null ? null : Number(value);
  };
  const result: CachedResponse = {
    url,
    status: res.status,
    total: header("x-wp-total"),
    totalPages: header("x-wp-totalpages"),
    body,
  };
  if (res.ok || res.status === 401) {
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(file, JSON.stringify(result));
  }
  return result;
}

const FILES_DIR = join(import.meta.dirname, "..", ".cache", "files");

export type Download = { ok: true; file: string; bytes: number; type: string } | { ok: false; status: number };

/**
 * Download one file from the old site to .cache/files (kept, so an interrupted import never fetches it
 * twice). Same pacing and the same stop rules as getJson; a 404 is returned, not thrown.
 */
export async function getFile(url: string): Promise<Download> {
  const ext = (url.split(/[?#]/)[0]?.match(/\.[a-z0-9]{1,5}$/i)?.[0] ?? "").toLowerCase();
  const file = join(FILES_DIR, `${createHash("sha1").update(url).digest("hex")}${ext}`);
  try {
    const meta = JSON.parse(await readFile(`${file}.json`, "utf8")) as { bytes: number; type: string };
    return { ok: true, file, ...meta };
  } catch {
    // not downloaded yet
  }
  if (offline) throw new Error(`Offline mode: ${url} is not downloaded`);

  const wait = lastRequestAt + GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  let res: Response;
  try {
    networkRequests += 1;
    res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(300_000) });
  } catch (err) {
    lastRequestAt = Date.now();
    const code = errorCode(err) ?? (err instanceof Error ? err.name : "unknown");
    if (BLOCKING_CODES.has(code) || code === "TimeoutError") throw new BlockedError(`Connection problem (${code}) on ${url}`);
    throw err;
  }
  if (res.status === 403 || res.status === 429) {
    lastRequestAt = Date.now();
    throw new BlockedError(`HTTP ${res.status} on ${url}`);
  }
  if (!res.ok) {
    lastRequestAt = Date.now();
    return { ok: false, status: res.status };
  }
  const type = res.headers.get("content-type") ?? "application/octet-stream";
  const body = Buffer.from(await res.arrayBuffer());
  lastRequestAt = Date.now();
  // An HTML page where a PDF/image should be is a firewall or challenge page.
  if (type.includes("text/html")) throw new BlockedError(`HTML page instead of a file (HTTP ${res.status}) on ${url}`);
  await mkdir(FILES_DIR, { recursive: true });
  await writeFile(file, body);
  await writeFile(`${file}.json`, JSON.stringify({ bytes: body.length, type }));
  return { ok: true, file, bytes: body.length, type };
}

/** Every item of a paged WP collection (per_page=100), one page at a time. */
export async function getAll<T>(path: string, onPage?: (page: number, pages: number) => void): Promise<T[]> {
  const items: T[] = [];
  const sep = path.includes("?") ? "&" : "?";
  for (let page = 1; ; page += 1) {
    const res = await getJson(`${OLD_SITE}${path}${sep}per_page=100&page=${page}`);
    if (res.status === 400 || !Array.isArray(res.body)) break;
    items.push(...(res.body as T[]));
    const pages = res.totalPages ?? page;
    onPage?.(page, pages);
    if (page >= pages) break;
  }
  return items;
}
