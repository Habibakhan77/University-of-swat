"use client";

import { useDeferredValue, useState } from "react";
import { BookOpen, ExternalLink, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { langAttr } from "@/lib/strapi/academics-model";
import type { ListedPublication } from "@/lib/strapi/research-output-model";
import { ResultCount, SearchField, SelectField, matches } from "@/components/academics/filters";
import { EmptyState } from "@/components/academics/program-explorer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PAGE = 10;

/** Approved publications of every department, featured ones first: search, and filter by department and type. */
export function PublicationsExplorer({ publications }: { publications: ListedPublication[] }) {
  const t = useTranslations("researchOutput");
  const locale = useLocale() as Locale;
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [type, setType] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query);

  if (!publications.length) return <EmptyState title={t("empty")} hint={t("emptyHint")} />;

  const departments = [...new Map(publications.flatMap((p) => (p.department ? [[p.department.slug, p.department] as const] : []))).values()].sort((a, b) =>
    a.name.value.localeCompare(b.name.value, locale),
  );
  const types = [...new Set(publications.map((p) => p.type))];
  const results = publications.filter(
    (p) =>
      matches(q, [p.title, p.authors, p.venue, p.year, p.doi, p.department?.name.value].filter(Boolean).join(" ")) &&
      (!department || p.department?.slug === department) &&
      (!type || p.type === type),
  );
  const change = (set: (value: string) => void) => (value: string) => {
    set(value);
    setLimit(PAGE);
  };
  const reset = () => {
    setQuery("");
    setDepartment("");
    setType("");
    setLimit(PAGE);
  };

  return (
    <div className="flex flex-col gap-5">
      <div
        role="search"
        aria-label={t("search")}
        className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
        <SearchField id="publication-search" label={t("search")} placeholder={t("searchPlaceholder")} value={query} onChange={change(setQuery)} clearLabel={t("clearSearch")} />
        <SelectField id="publication-department" label={t("department")} value={department} onChange={change(setDepartment)}>
          <option value="">{t("allDepartments")}</option>
          {departments.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name.value}
            </option>
          ))}
        </SelectField>
        <SelectField id="publication-type" label={t("type")} value={type} onChange={change(setType)}>
          <option value="">{t("allTypes")}</option>
          {types.map((v) => (
            <option key={v} value={v}>
              {t(`types.${v}`)}
            </option>
          ))}
        </SelectField>
      </div>

      <ResultCount onClear={reset} clearLabel={t("clearFilters")} showClear={Boolean(query || department || type)}>
        {t("count", { count: results.length })}
      </ResultCount>

      {results.length ? (
        <ol className="grid gap-4 md:grid-cols-2">
          {results.slice(0, limit).map((p) => (
            <li key={p.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                {p.featured ? (
                  <Badge tone="accent" size="sm">
                    <Star aria-hidden className="size-3 fill-current" /> {t("featured")}
                  </Badge>
                ) : null}
                <Badge tone="primary" size="sm">
                  {t(`types.${p.type}`)}
                </Badge>
                {p.year ? <span className="tabular text-body-sm text-fg-subtle">{p.year}</span> : null}
              </div>
              <h3 dir="auto" className="text-body font-semibold text-pretty text-fg">
                {p.title}
              </h3>
              <p dir="auto" className="text-body-sm text-fg-muted">
                {p.authors}
              </p>
              {p.venue ? (
                <p dir="auto" className="inline-flex items-start gap-2 text-body-sm text-fg-muted">
                  <BookOpen aria-hidden className="mt-0.5 size-4 shrink-0 text-primary-text" />
                  <span>
                    <i>{p.venue}</i>
                    {p.details ? `, ${p.details}` : ""}
                  </span>
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3 text-body-sm">
                {p.department?.href ? (
                  <Link href={p.department.href} lang={langAttr(p.department.name, locale)} className="font-medium text-fg-muted hover:text-primary-text hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                    {p.department.name.value}
                  </Link>
                ) : null}
                {p.href ? (
                  <a href={p.href} target="_blank" rel="noopener" className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-primary-text hover:underline">
                    {p.doi ? (
                      <bdi dir="ltr" className="break-all">
                        DOI: {p.doi}
                      </bdi>
                    ) : (
                      t("view")
                    )}
                    <ExternalLink aria-hidden className="size-4 shrink-0" />
                    <span className="sr-only">: {p.title}</span>
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title={t("noMatches")} hint={t("noMatchesHint")} />
      )}
      {results.length > limit ? (
        <Button variant="outline" className="self-center" onClick={() => setLimit((n) => n + PAGE)}>
          {t("showMore")}
        </Button>
      ) : null}
    </div>
  );
}
