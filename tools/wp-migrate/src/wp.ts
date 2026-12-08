/** Shapes of the old site's WordPress REST API responses (only the fields we ask for with _fields). */

export interface WpRendered {
  rendered: string;
}

export interface WpPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  link: string;
  title: WpRendered;
  excerpt: WpRendered;
  content: WpRendered;
  categories: number[];
  featured_media: number;
}

export interface WpPage {
  id: number;
  date: string;
  slug: string;
  link: string;
  parent: number;
  title: WpRendered;
  content: WpRendered;
}

export interface WpCategory {
  id: number;
  name: string;
  slug: string;
  parent: number;
  count: number;
}

export interface WpType {
  slug: string;
  name: string;
  rest_base: string;
}

export interface WpMedia {
  id: number;
  source_url: string;
  mime_type: string;
  media_details?: { filesize?: number };
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…",
};

/** Decode HTML entities; whitespace is left as it is. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m);
}

/** WordPress titles arrive as HTML: strip tags, decode entities, collapse whitespace. */
export function plainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
}

/** Comparable form of an old-site URL: https, no www, lower case, no trailing slash. */
export function normalizeUrl(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^http:\/\//, "https://")
    .replace("://www.", "://")
    .replace(/\/+$/, "");
}

/** Links to files on the old site inside post HTML (href or src). */
export function uploadLinks(html: string): string[] {
  const found = new Set<string>();
  for (const m of html.matchAll(/(?:href|src)=["']([^"']*\/wp-content\/uploads\/[^"']+)["']/gi)) {
    const url = m[1];
    if (url) found.add(url.replace(/^\/\//, "https://"));
  }
  return [...found];
}

export function isPdf(url: string): boolean {
  return /\.pdf(?:$|[?#])/i.test(url);
}

/** Our content types a WordPress post can become. */
export type Target = "news" | "announcement" | "event" | "tender" | "job";

/**
 * Proposed WP category → target, by the category's name. Checked in this order, so a post filed under
 * both "Tenders" and "News" becomes a tender. Categories that match nothing are reported, not guessed.
 */
export const CATEGORY_RULES: ReadonlyArray<{ target: Target; pattern: RegExp }> = [
  { target: "tender", pattern: /tender|procurement|quotation|bid/i },
  { target: "job", pattern: /\bjobs?\b|career|recruit|vacanc|employment/i },
  { target: "event", pattern: /\bevents?\b|conference|seminar|workshop|symposium/i },
  { target: "announcement", pattern: /notice|notification|announce|admission|exam|merit|result|date ?sheet|scholarship/i },
  { target: "news", pattern: /\bnews\b|press|media/i },
];

export function categoryTarget(name: string): Target | null {
  for (const rule of CATEGORY_RULES) if (rule.pattern.test(name)) return rule.target;
  return null;
}

const TARGET_ORDER: readonly Target[] = ["tender", "job", "event", "announcement", "news"];

export function postTarget(categoryIds: readonly number[], targets: ReadonlyMap<number, Target | null>): Target | null {
  const mine = new Set(categoryIds.map((id) => targets.get(id)).filter((t): t is Target => Boolean(t)));
  return TARGET_ORDER.find((t) => mine.has(t)) ?? null;
}

/** WP REST paths, shared by the dry run and the import so both hit the same cache entries. */
export const CATEGORIES_PATH = "/wp-json/wp/v2/categories?_fields=id,name,slug,parent,count";
export const POSTS_PATH = "/wp-json/wp/v2/posts?_fields=id,date,modified,slug,link,title,excerpt,content,categories,featured_media";
export const PAGES_PATH = "/wp-json/wp/v2/pages?_fields=id,date,slug,link,parent,title,content";
export const PDF_MEDIA_PATH = "/wp-json/wp/v2/media?mime_type=application/pdf&_fields=id,source_url,mime_type,media_details";
export const featuredMediaUrl = (ids: readonly number[]): string =>
  `/wp-json/wp/v2/media?include=${ids.join(",")}&per_page=100&_fields=id,source_url,mime_type,media_details`;
