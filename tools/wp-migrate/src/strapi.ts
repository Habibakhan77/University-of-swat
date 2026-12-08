/**
 * Minimal Strapi v5 REST client for the import, authenticated with the API token in tools/wp-migrate/.env.
 * The token is never printed: error messages contain the status and Strapi's message only.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

function readEnv(): Record<string, string> {
  const file = join(import.meta.dirname, "..", ".env");
  const out: Record<string, string> = {};
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return out;
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m?.[1]) out[m[1]] = (m[2] ?? "").replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = readEnv();
export const STRAPI_URL = (process.env.STRAPI_URL ?? env.STRAPI_URL ?? "http://localhost:1337").replace(/\/+$/, "");
const TOKEN = process.env.STRAPI_TOKEN ?? env.STRAPI_TOKEN ?? "";

export class StrapiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function requireToken(): void {
  if (!TOKEN) throw new Error("STRAPI_TOKEN is empty: paste a Full access API token into tools/wp-migrate/.env");
}

export async function strapi<T>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${STRAPI_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  if (!res.ok) {
    let message = text.slice(0, 300);
    try {
      const json = JSON.parse(text) as { error?: { message?: string; details?: unknown } };
      message = `${json.error?.message ?? ""} ${json.error?.details ? JSON.stringify(json.error.details).slice(0, 300) : ""}`.trim();
    } catch {
      // keep the raw text
    }
    throw new StrapiError(`Strapi ${method} ${path.split("?")[0]}: HTTP ${res.status} ${message}`, res.status);
  }
  return (text ? JSON.parse(text) : null) as T;
}

interface Page<T> {
  data: T[];
  meta: { pagination: { pageCount: number } };
}

/** Every entry of a collection, drafts included (the token may read them), selected fields only. */
export async function listAll<T>(plural: string, fields: readonly string[], extra = ""): Promise<T[]> {
  const out: T[] = [];
  const f = fields.map((x, i) => `fields[${i}]=${encodeURIComponent(x)}`).join("&");
  for (let page = 1; ; page += 1) {
    const json = await strapi<Page<T>>("GET", `/api/${plural}?status=draft&${f}${extra}&pagination[pageSize]=100&pagination[page]=${page}`);
    out.push(...json.data);
    if (page >= json.meta.pagination.pageCount) break;
  }
  return out;
}
