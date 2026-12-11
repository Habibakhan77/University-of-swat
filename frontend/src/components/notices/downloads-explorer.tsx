"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Eye } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { langAttr } from "@/lib/strapi/academics-model";
import { DOWNLOAD_CATEGORIES, DOWNLOAD_SECTIONS, formatMonth, formatSize, type DownloadCategory, type DownloadItem, type DownloadSection } from "@/lib/strapi/notices-model";
import { EmptyState } from "@/components/academics/program-explorer";
import { ChipGroup, ResultCount, SearchField, SelectField, matches, useUrlFilters } from "@/components/academics/filters";
import { Button, buttonVariants } from "@/components/ui/button";
import { OfficialLanguageNote } from "@/components/ui/language-note";
import { cn } from "@/lib/cn";
import { SourceLink } from "@/components/ui/source-link";
import { FormatIcon } from "./shared";
import { SNAPSHOT_MODE } from "@/lib/snapshot/mode";

/** An odd last card spans the row and centres at half width, so the 2-column grid never ends on an orphan. */
const CENTRE_ODD_LAST =
  "lg:[&>li:last-child:nth-child(odd):not(:first-child)]:col-span-2 lg:[&>li:last-child:nth-child(odd):not(:first-child)]:mx-auto lg:[&>li:last-child:nth-child(odd):not(:first-child)]:w-[calc(50%-0.5rem)]";

type Filters = { q: string; category: string; section: string };

const PAGE = 20;
const isCategory = (v: string): v is DownloadCategory => (DOWNLOAD_CATEGORIES as readonly string[]).includes(v);

const isSection = (v: string): v is DownloadSection => (DOWNLOAD_SECTIONS as readonly string[]).includes(v);

/** Reads ?q=, ?section= and ?category= from the URL. Rendered inside <Suspense>; the fallback is the full list. */
export function DownloadsExplorerFromUrl({ items }: { items: DownloadItem[] }) {
  const params = useSearchParams();
  const category = params.get("category") ?? "";
  const section = params.get("section") ?? "";
  return (
    <DownloadsExplorer
      items={items}
      initial={{
        q: params.get("q") ?? "",
        category: isCategory(category) ? category : "",
        section: isSection(section) ? section : "",
      }}
    />
  );
}

/**
 * Searchable list of official files. Search matches the title, description, category and file type, in
 * English as well as Urdu, so "fee" or "form" works on both versions of the page.
 */
export function DownloadsExplorer({ items, initial }: { items: DownloadItem[]; initial?: Filters }) {
  const t = useTranslations("notices");
  const locale = useLocale() as Locale;
  const [filters, update] = useUrlFilters<keyof Filters>(initial ?? { q: "", category: "", section: "" });
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(filters.q);

  const searchable = useMemo(
    () =>
      items.map((item) => ({
        item,
        text: [
          item.title.value,
          item.description?.value,
          t(`downloadCategories.${item.category}`),
          ...item.sections.map((s) => `${s} ${t(`downloadSections.${s}`)}`),
          item.category.replace(/_/g, " "),
          item.file?.format,
        ].join(" "),
      })),
    [items, t],
  );

  const found = searchable.filter((s) => matches(q, s.text)).map((s) => s.item);
  const section = isSection(filters.section) ? filters.section : "";
  const byText = section ? found.filter((i) => i.sections.includes(section)) : found;
  const results = filters.category ? byText.filter((i) => i.category === filters.category) : byText;
  const categories = DOWNLOAD_CATEGORIES.map((c) => ({
    value: c,
    count: byText.filter((i) => i.category === c).length,
  })).filter((c) => c.count > 0 || c.value === filters.category);

  const set = (patch: Partial<Filters>) => {
    setLimit(PAGE);
    update(patch);
  };
  const active = Boolean(filters.q || filters.category || filters.section);

  return (
    <div className="flex flex-col gap-6">
      <ChipGroup<DownloadSection>
        label={t("sectionLabel")}
        value={section}
        // Each tab starts with every document type, so an earlier type choice can't leave it empty.
        onChange={(value) => set({ section: value, category: "" })}
        options={[
          { value: "", label: t("sectionAll"), count: items.length },
          ...DOWNLOAD_SECTIONS.map((s) => ({ value: s, label: t(`downloadSections.${s}`), count: items.filter((i) => i.sections.includes(s)).length })),
        ]}
      />
      <div
        role="search"
        aria-label={t("searchLabel")}
        className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
      >
        <SearchField
          id="download-search"
          label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          value={filters.q}
          onChange={(value) => set({ q: value })}
          clearLabel={t("clearSearch")}
        />
        <SelectField id="download-category" label={t("categoryLabel")} value={filters.category} onChange={(value) => set({ category: value })}>
          <option value="">
            {t("allCategories")} ({byText.length})
          </option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {t(`downloadCategories.${c.value}`)} ({c.count})
            </option>
          ))}
        </SelectField>
      </div>

      <ResultCount onClear={() => set({ q: "", category: "", section: "" })} clearLabel={t("resetFilters")} showClear={active}>
        {t("resultsCount", { count: results.length })}
      </ResultCount>

      {results.length ? (
        <>
          <OfficialLanguageNote show={results.some((item) => item.title.lang !== locale)} />
          <ul className={cn("grid gap-4 lg:grid-cols-2", CENTRE_ODD_LAST)}>
            {results.slice(0, limit).map((item) => (
              <DownloadRow key={item.id} item={item} locale={locale} />
            ))}
          </ul>
          {results.length > limit ? (
            <div className="flex justify-center">
              <Button variant="outline" size="lg" onClick={() => setLimit((n) => n + PAGE)}>
                {t("showMore")}
              </Button>
            </div>
          ) : null}
        </>
      ) : section && !items.some((i) => i.sections.includes(section)) ? (
        <EmptyState title={t("sectionEmpty", { section: t(`downloadSections.${section}`) })} hint={t("sectionEmptyHint")} />
      ) : (
        <EmptyState title={t("noMatches")} hint={t("downloadsIntro")} />
      )}
    </div>
  );
}

/**
 * The copy on our own address (the website serves /uploads/… too), because browsers only honour the
 * `download` attribute for files of the same site.
 */
const ownPath = (url: string) => {
  // The preview has no copies: its files are the originals on uswat.edu.pk (/wp-content/uploads/…), kept whole.
  if (SNAPSHOT_MODE) return url;
  const at = url.indexOf("/uploads/");
  return at === -1 ? url : url.slice(at);
};

/**
 * A document card: title and description, then category, date, format and size, with a View button (PDFs
 * and images, which browsers can show) and a Download button. A file only on uswat.edu.pk gets View only.
 */
function DownloadRow({ item, locale }: { item: DownloadItem; locale: Locale }) {
  const t = useTranslations("notices");
  const tCommon = useTranslations("common");
  // Preview only: a file with no copy and no known address keeps its card, with a note instead of buttons.
  const officeOnly = Boolean(item.file?.officeOnly);
  const file = officeOnly ? null : item.file;
  const viewUrl = file ? (file.format === "PDF" || file.image ? file.url : null) : officeOnly ? null : item.sourceUrl;
  if (!item.file && !viewUrl) return null;
  const size = formatSize(item.file?.sizeKb ?? null);

  return (
    <li className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-fg">
        <FormatIcon format={item.file?.format ?? ""} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 self-stretch">
        <p lang={langAttr(item.title, locale)} className="text-body font-semibold text-pretty text-fg rtl:text-right">
          {item.title.value}
        </p>
        {item.description ? (
          <p lang={langAttr(item.description, locale)} className="line-clamp-2 text-body-sm text-fg-muted rtl:text-right">
            {item.description.value}
          </p>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-fg-subtle">
          <span className="font-semibold text-fg-muted">{t(`downloadCategories.${item.category}`)}</span>
          {item.date ? (
            <>
              <span aria-hidden>·</span>
              <time dateTime={item.date.slice(0, 7)}>{formatMonth(item.date, locale)}</time>
            </>
          ) : null}
          {item.file ? (
            <>
              <span aria-hidden>·</span>
              <span lang="en" dir="ltr" className="tabular">
                {item.file.format}
                {size ? ` · ${size}` : ""}
              </span>
            </>
          ) : null}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          {viewUrl ? (
            <a href={viewUrl} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Eye aria-hidden />
              {t("view")}
              <span className="sr-only">
                : {item.title.value} {tCommon("opensInNewTab")}
              </span>
            </a>
          ) : null}
          {officeOnly ? <p className="text-body-sm font-semibold text-fg-muted">{tCommon("officeOnlyFile")}</p> : null}
          {file ? (
            <a
              href={ownPath(file.url)}
              download={`${item.title.value.replace(/[\\/:*?"<>|]+/g, "-")}.${file.format.toLowerCase()}`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <Download aria-hidden />
              {t("download")}
              <span className="sr-only">: {item.title.value}</span>
            </a>
          ) : null}
          {file && item.sourceUrl ? <SourceLink href={item.sourceUrl} name={item.title.value} className="self-center" /> : null}
        </div>
      </div>
    </li>
  );
}
