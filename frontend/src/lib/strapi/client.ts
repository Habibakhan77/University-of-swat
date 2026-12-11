import "server-only";
import { snapshotGet } from "../snapshot/engine";
import { SNAPSHOT_MODE } from "../snapshot/mode";

/** Server-side base URL (inside Docker this is the internal service name). */
const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
/** Optional read-only API token. Website content is public, so this is only needed if Public is locked down. */
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN;

export class StrapiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StrapiError";
  }
}

export type QueryValue = string | number | boolean;

/**
 * How long one request may take. Generous on purpose: a slow answer is still an answer (Strapi in
 * development on a small laptop can take several seconds), and only a real failure may empty a page.
 */
const TIMEOUT_MS = 20_000;

/** GET a Strapi REST endpoint. `query` keys are used verbatim, e.g. { "populate[logo]": true }. */
export async function strapiGet<T>(path: string, query: Record<string, QueryValue> = {}): Promise<T> {
  if (SNAPSHOT_MODE) {
    // Preview build: the same query, answered from frontend/snapshot/content.json (docs/PREVIEW.md).
    const answer = snapshotGet(path, query);
    if (answer.status !== 200) throw new StrapiError(`Snapshot ${answer.status} for ${path}`, answer.status);
    return answer.body as T;
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) search.set(key, String(value));
  const url = `${STRAPI_URL}/api${path}${search.size ? `?${search.toString()}` : ""}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/json",
        ...(STRAPI_TOKEN ? { Authorization: `Bearer ${STRAPI_TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // Unreachable or slower than the timeout. Status 0 tells callers this is an outage, not a 404.
    const reason = errorMessage(error);
    console.error(`[strapi] GET ${path} failed: ${reason}`);
    throw new StrapiError(`Strapi unreachable for ${path}: ${reason}`, 0);
  }
  if (!response.ok) {
    // 404 is an expected answer (an unpublished single type, an unknown slug); callers handle it.
    if (response.status !== 404) console.error(`[strapi] GET ${path} failed: HTTP ${response.status}`);
    throw new StrapiError(`Strapi ${response.status} for ${path}`, response.status);
  }
  try {
    return (await response.json()) as T;
  } catch (error) {
    // A body cut off mid-transfer (Strapi restarting or overloaded) is an outage too, not a page crash.
    const reason = errorMessage(error);
    console.error(`[strapi] GET ${path} returned an unreadable body: ${reason}`);
    throw new StrapiError(`Strapi sent an unreadable body for ${path}: ${reason}`, 0);
  }
}

/** "fetch failed" hides the reason in `cause` (ECONNREFUSED arrives as an AggregateError with no message). */
function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause: unknown = error.cause;
  if (cause instanceof Error) {
    const code = (cause as Error & { code?: unknown }).code;
    return cause.message || (typeof code === "string" ? code : cause.name);
  }
  return error.message || error.name;
}

/** True while `next build` prerenders pages. CI builds run without a Strapi server. */
export const isBuildTime = process.env.NEXT_PHASE === "phase-production-build";

/* ---------- Availability (404 page only) ---------- */

/**
 * Whether Strapi answers its health check right now, so the 404 page can tell "this page doesn't
 * exist" from "this page couldn't be loaded". Only call it from request-time code (after
 * `connection()`). It never throws and waits at most 2.5 seconds. Only a healthy answer is
 * remembered (15 seconds, process-wide): a failure is checked again on the next request.
 */
const HEALTH_TTL_MS = 15_000;
const healthKey = Symbol.for("uswat.strapiHealthyAt");
const store = globalThis as typeof globalThis & { [healthKey]?: number };

export async function isStrapiAvailable(): Promise<boolean> {
  if (SNAPSHOT_MODE) return true;
  if (Date.now() - (store[healthKey] ?? 0) < HEALTH_TTL_MS) return true;
  try {
    const response = await fetch(`${STRAPI_URL}/_health`, { cache: "no-store", signal: AbortSignal.timeout(2_500) });
    if (response.ok) store[healthKey] = Date.now();
    else console.error(`[strapi] health check failed: HTTP ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error(`[strapi] health check failed: ${errorMessage(error)}`);
    return false;
  }
}

/**
 * URL for a Strapi media file. Strapi's own uploads come back as "/uploads/…" and stay relative: the
 * website serves that path itself (Nginx in production, the next.config.ts rewrite in development), so
 * PDFs, photos and next/image work on any domain without a Strapi host baked into the page. Files on an
 * external provider (a CDN or S3 bucket) keep their absolute URL.
 */
export function strapiMediaUrl(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return url.startsWith("/") ? url : `/${url}`;
}

/**
 * POST JSON to a Strapi REST endpoint (the contact and alerts forms write to Strapi). Returns the status,
 * so the caller can tell validation errors (400) from an outage, and the answer. Never cached.
 */
export async function strapiPostJson(path: string, body: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: unknown }> {
  // The preview has no Strapi to write to: forms are switched off there, and a direct call is refused.
  if (SNAPSHOT_MODE) return { status: 503, data: null };
  const response = await fetch(`${STRAPI_URL}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data: unknown = await response.json().catch(() => null);
  return { status: response.status, data };
}

/** Like `strapiPostJson`, for callers that only need the status. */
export async function strapiPost(path: string, body: unknown, headers: Record<string, string> = {}): Promise<number> {
  return (await strapiPostJson(path, body, headers)).status;
}
