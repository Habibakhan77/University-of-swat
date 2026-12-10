import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowRight, BookOpen, GraduationCap, Landmark, Newspaper, Phone, Search, Signpost } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSearchIndex } from "@/lib/search";
import { prepareIndex, searchHref, searchIndex } from "@/lib/search/model";
import { localePath, pageMetadata } from "@/lib/seo";
import { AcademicHero } from "@/components/academics/academic-hero";
import { SearchResultRow } from "@/components/search/result-row";
import { Container } from "@/components/ui/container";

const MATCHES = 5;

const SECTIONS = [
  { key: "admissions", href: "/admissions", icon: GraduationCap },
  { key: "academics", href: "/academics", icon: BookOpen },
  { key: "news", href: "/news", icon: Newspaper },
  { key: "administration", href: "/administration", icon: Landmark },
  { key: "contact", href: "/contact", icon: Phone },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "moved" });
  // A stand-in page for old addresses: never in search engines, but its links are followed.
  return pageMetadata({ locale, path: "/moved", title: t("title"), description: t("intro"), noIndex: true });
}

/**
 * "This page has moved" (/moved?from=/old/path): where an address of the old WordPress site lands when it has no
 * redirect of its own (see lib/legacy-redirects.ts). Shows the old address, the pages that best match its words
 * (the same search as Ctrl+K), a search form and the main sections. Works without JavaScript.
 */
export default async function MovedPage({ searchParams }: PageProps<"/[locale]/moved">) {
  const locale = await resolveLocale();
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "moved" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

  return (
    <>
      <AcademicHero
        compact
        id="moved"
        accent="green"
        icon={Signpost}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        eyebrow={t("eyebrow")}
        title={t("title")}
        summary={t("intro")}
      />
      <Container size="content" className="flex flex-col gap-10 pt-6 pb-section sm:pt-8">
        <Suspense fallback={<Matches locale={locale} from="" />}>
          <MatchesFromUrl locale={locale} searchParams={searchParams} />
        </Suspense>
        <nav aria-labelledby="moved-sections" className="flex flex-col gap-4">
          <h2 id="moved-sections" className="text-heading-sm text-fg">
            {t("sections")}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map(({ key, href, icon: Icon }) => (
              <li key={key}>
                <Link
                  href={href}
                  className="group/s flex h-full items-center gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-primary-text/40 hover:bg-primary-soft/40"
                >
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-body-sm font-semibold text-fg group-hover/s:text-primary-text">{t(`links.${key}`)}</span>
                  <ArrowRight aria-hidden className="ms-auto size-4 text-fg-subtle rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function MatchesFromUrl({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <Matches locale={locale} from={one(params.from).slice(0, 300)} />;
}

/**
 * Search words from an old address: "/2019/09/fee-structure-2019/" → "fee structure 2019",
 * "/wp-content/uploads/2021/03/Admission-Form.pdf" → "admission form". Query ids (?p=83) give none.
 */
function wordsFrom(from: string): string {
  const path = from.split("?")[0] ?? "";
  const last = path.split("/").filter(Boolean).pop() ?? "";
  if (/^(wp-content|uploads|category|tag|feed|index\.php|\d+)$/i.test(last)) return "";
  return last
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/-\d+x\d+$/, "") // WordPress image sizes (photo-300x200.jpg)
    .replace(/[-_+.]+/g, " ")
    .trim()
    .slice(0, 100);
}

async function Matches({ locale, from }: { locale: Locale; from: string }) {
  const [t, tSearch, tCommon, index] = await Promise.all([
    getTranslations({ locale, namespace: "moved" }),
    getTranslations({ locale, namespace: "search" }),
    getTranslations({ locale, namespace: "common" }),
    getSearchIndex(locale).catch(() => null),
  ]);
  const query = wordsFrom(from);
  const prepared = query && index ? prepareIndex(index.docs) : [];
  // Every word must match, so a year or number from the old slug ("fee-structure-2018") often rules out the
  // page that replaced it: without hits, try again with the words alone.
  const words = query.replace(/\b\d+\b/g, " ").replace(/\s+/g, " ").trim();
  let hits = query ? searchIndex(prepared, query) : [];
  if (!hits.length && words && words !== query) hits = searchIndex(prepared, words);
  hits = hits.slice(0, MATCHES);

  return (
    <div className="flex flex-col gap-8">
      {from ? (
        <p className="text-body-sm text-fg-muted">
          {t("oldAddress")}{" "}
          <code dir="ltr" className="rounded-md border border-line bg-canvas-subtle px-1.5 py-0.5 font-mono text-caption break-all text-fg">
            uswat.edu.pk{from}
          </code>
        </p>
      ) : null}

      {hits.length ? (
        <section aria-labelledby="moved-matches" className="flex flex-col gap-4">
          <h2 id="moved-matches" className="text-heading-sm text-fg">
            {t("matches")}
          </h2>
          <ol className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {hits.map((hit) => (
              <SearchResultRow
                key={hit.id}
                hit={hit}
                locale={locale}
                typeLabel={tSearch(`types.${hit.type}`)}
                newTab={tSearch("opensInNewTab")}
                inEnglish={tCommon("inEnglish")}
              />
            ))}
          </ol>
        </section>
      ) : null}

      <form role="search" action={localePath(searchHref, locale)} method="get" className="flex flex-col gap-3">
        <label htmlFor="moved-q" className="text-heading-sm text-fg">
          {t("searchLabel")}
        </label>
        <div className="flex gap-2 sm:gap-3">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-subtle" />
            <input
              id="moved-q"
              type="search"
              name="q"
              defaultValue={query}
              placeholder={tSearch("placeholder")}
              autoComplete="off"
              enterKeyHint="search"
              className="h-12 w-full rounded-xl border border-field-line bg-field ps-12 pe-4 text-body text-fg shadow-xs outline-none placeholder:text-fg-subtle hover:border-fg-subtle focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-primary px-5 text-body-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {tSearch("submit")}
          </button>
        </div>
      </form>
    </div>
  );
}
