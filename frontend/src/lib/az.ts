import "server-only";
import type { Locale } from "@/i18n/routing";
import { getSearchIndex } from "@/lib/search/index";
import type { SearchType } from "@/lib/search/model";

export { azHref } from "@/lib/sitemap-model";

/** What the A–Z lists: the site's pages and services, faculties, departments, programs and offices. */
const AZ_TYPES = ["page", "faculty", "department", "program", "office"] as const satisfies readonly SearchType[];
export type AzType = (typeof AZ_TYPES)[number];
const isAzType = (type: SearchType): type is AzType => (AZ_TYPES as readonly SearchType[]).includes(type);

export interface AzEntry {
  id: string;
  title: string;
  /** Set when the title is in another language than the page (an English name on the Urdu site). */
  lang?: Locale;
  href: string;
  external: boolean;
  type: AzType;
  meta?: string;
  /** The letter it is filed under. */
  letter: string;
}

/**
 * Words a name starts with that say what kind of place it is ("Department of Physics", "شعبہ طبیعیات").
 * Entries are filed under the first letter after them, so Physics is under P, as in any printed A–Z.
 */
const LEADING: Record<Locale, RegExp> = {
  en: /^(?:the\s+|department\s+of\s+|faculty\s+of\s+|office\s+of\s+(?:the\s+)?|directorate\s+of\s+)+/i,
  ur: /^(?:شعبہ\s+|دفتر\s+|ڈائریکٹوریٹ\s+آف\s+|فیکلٹی\s+(?:آف\s+)?)+/,
};

/** Urdu letters written in several ways, filed under one (آ under ا). */
const FOLD: Record<string, string> = { "آ": "ا", "أ": "ا", "إ": "ا", "ي": "ی", "ى": "ی", "ك": "ک", "ه": "ہ", "ة": "ہ" };

export function filingKey(title: string, locale: Locale): string {
  const stripped = title.trim().replace(LEADING[locale], "").replace(LEADING.en, "");
  return stripped || title.trim();
}

function letterOf(key: string): string {
  const first = Array.from(key.replace(/^[^\p{L}\p{N}]+/u, ""))[0] ?? "#";
  if (/\p{N}/u.test(first)) return "#";
  return FOLD[first] ?? first.toLocaleUpperCase("en");
}

/**
 * The A–Z index, built from the same cached search index as the search dialog, so it lists exactly what
 * the site has in Strapi (and updates when editors publish). One entry per address.
 */
export async function getAzIndex(locale: Locale): Promise<AzEntry[]> {
  const { docs } = await getSearchIndex(locale);
  const collator = new Intl.Collator(locale === "ur" ? "ur" : "en", { sensitivity: "base", numeric: true });
  const seen = new Set<string>();
  const entries: (AzEntry & { key: string })[] = [];
  for (const doc of docs) {
    if (!isAzType(doc.type) || seen.has(doc.href)) continue;
    seen.add(doc.href);
    const key = filingKey(doc.title, locale);
    entries.push({
      id: doc.id,
      title: doc.title,
      lang: doc.lang !== locale ? doc.lang : undefined,
      href: doc.href,
      external: Boolean(doc.external),
      type: doc.type,
      meta: doc.meta,
      letter: letterOf(key),
      key,
    });
  }
  entries.sort((a, b) => collator.compare(a.key, b.key) || collator.compare(a.title, b.title));
  return entries.map((e) => ({ id: e.id, title: e.title, lang: e.lang, href: e.href, external: e.external, type: e.type, meta: e.meta, letter: e.letter }));
}

/**
 * The letters in use, in alphabet order: on the Urdu site Urdu letters first, then Latin letters (English
 * names), then "#" for names starting with a digit.
 */
export function azLetters(entries: AzEntry[], locale: Locale): string[] {
  const collator = new Intl.Collator(locale === "ur" ? "ur" : "en");
  const rank = (l: string) => (l === "#" ? 2 : /[A-Z]/.test(l) ? (locale === "ur" ? 1 : 0) : locale === "ur" ? 0 : 1);
  return [...new Set(entries.map((e) => e.letter))].sort((a, b) => rank(a) - rank(b) || collator.compare(a, b));
}
