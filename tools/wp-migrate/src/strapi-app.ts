/**
 * Boots Strapi inside this process (no HTTP server) from cms/dist, for one-off scripts that use Strapi's own
 * document service: no admin login and no API token needed. Nothing is compiled and no file under cms/ is
 * written, so a running `npm run develop` is not restarted. cms/dist must be current (develop keeps it so).
 */
import { createRequire } from "node:module";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..", "..", "..");
const CMS = join(ROOT, "cms");

export interface Doc {
  id: number;
  documentId: string;
  locale?: string | null;
  publishedAt?: string | null;
  [field: string]: unknown;
}
export interface DocParams {
  documentId?: string;
  locale?: string;
  status?: "draft" | "published";
  fields?: string[];
  filters?: Record<string, unknown>;
  data?: Record<string, unknown>;
  populate?: Record<string, unknown>;
  limit?: number;
  start?: number;
}
export interface Documents {
  findMany(params: DocParams): Promise<Doc[]>;
  create(params: DocParams): Promise<Doc>;
  update(params: DocParams): Promise<Doc | null>;
  unpublish(params: DocParams): Promise<unknown>;
}
interface Webhook { id: string | number }
export interface StrapiApp {
  documents(uid: string): Documents;
  get(name: "webhookStore"): { findWebhooks(): Promise<Webhook[]> };
  get(name: "webhookRunner"): { remove(webhook: Webhook): void };
  destroy(): Promise<void>;
  log: { level: string };
}
interface StrapiModule {
  createStrapi(opts: { appDir: string; distDir: string }): { load(): Promise<StrapiApp> };
}

/**
 * quietWebhooks: this process sends no webhooks (the stored webhooks are not changed), for bulk writes that
 * change no page, so the website is not asked to revalidate thousands of times.
 */
export async function loadStrapi(options: { quietWebhooks?: boolean } = {}): Promise<StrapiApp> {
  process.chdir(CMS); // Strapi reads cms/.env and its config from the working directory
  const require = createRequire(join(CMS, "package.json"));
  const { createStrapi } = require("@strapi/strapi") as StrapiModule;
  const app = await createStrapi({ appDir: CMS, distDir: join(CMS, "dist") }).load();
  app.log.level = "warn";
  if (options.quietWebhooks) {
    const runner = app.get("webhookRunner");
    for (const hook of await app.get("webhookStore").findWebhooks()) runner.remove(hook);
  }
  return app;
}

/** Every entry of a type (draft versions include unpublished ones), in pages. */
export async function findAll(app: StrapiApp, uid: string, params: DocParams): Promise<Doc[]> {
  const all: Doc[] = [];
  for (let start = 0; ; start += 500) {
    const page = await app.documents(uid).findMany({ ...params, start, limit: 500 });
    all.push(...page);
    if (page.length < 500) return all;
  }
}
