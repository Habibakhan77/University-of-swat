"use client";

import { useDeferredValue, useMemo, useRef, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { byNewest } from "@/lib/publications";
import type { Publication } from "@/lib/strapi/department";
import { getPaginationRange } from "@/components/ui/pagination";
import { EmptyState } from "./program-explorer";
import { PublicationCard } from "./publication-card";
import { ResultCount, SearchField, SelectField, matches, useUrlFilters } from "./filters";

export interface PublicationAuthor {
  slug: string;
  name: string;
  lang?: string;
}

interface DepartmentPublicationsProps {
  publications: Publication[];
  /** The department's teachers, in the page's order; only those with a publication are offered. */
  members: PublicationAuthor[];
}

type Filters = { q: string; year: string; member: string; page: string };

const PAGE = 20;
const EMPTY: Filters = { q: "", year: "", member: "", page: "" };

/** Reads the filters from the URL. Rendered inside <Suspense>; the fallback is the unfiltered first page. */
export function DepartmentPublicationsFromUrl(props: DepartmentPublicationsProps) {
  const params = useSearchParams();
  const year = params.get("year") ?? "";
  const member = params.get("member") ?? "";
  const initial: Filters = {
    q: params.get("q") ?? "",
    year: props.publications.some((p) => String(p.year) === year) ? year : "",
    member: props.members.some((m) => m.slug === member) ? member : "",
    page: /^\d+$/.test(params.get("page") ?? "") ? (params.get("page") ?? "") : "",
  };
  return <DepartmentPublications {...props} initial={initial} />;
}

/** Every publication of one department, newest first: search, filter by year and teacher, 20 per page. */
export function DepartmentPublications({ publications, members, initial }: DepartmentPublicationsProps & { initial?: Filters }) {
  const t = useTranslations("department");
  const tp = useTranslations("notices.pagination");
  const [filters, update] = useUrlFilters<keyof Filters>(initial ?? EMPTY);
  const q = useDeferredValue(filters.q);
  const listRef = useRef<HTMLDivElement>(null);

  const years = useMemo(() => [...new Set(publications.flatMap((p) => (p.year ? [p.year] : [])))].sort((a, b) => b - a), [publications]);
  const authors = useMemo(() => members.filter((m) => publications.some((p) => p.memberSlugs.includes(m.slug))), [members, publications]);
  const results = useMemo(
    () =>
      publications
        .filter(
          (p) =>
            matches(q, [p.title, p.authors, p.venue, p.details, p.year, p.doi].filter(Boolean).join(" ")) &&
            (!filters.year || String(p.year) === filters.year) &&
            (!filters.member || p.memberSlugs.includes(filters.member)),
        )
        .sort(byNewest),
    [publications, q, filters.year, filters.member],
  );

  const pages = Math.max(1, Math.ceil(results.length / PAGE));
  const page = Math.min(Math.max(1, Number(filters.page) || 1), pages);
  const shown = results.slice((page - 1) * PAGE, page * PAGE);
  const filtered = Boolean(filters.q || filters.year || filters.member);

  const goTo = (n: number) => {
    update({ page: n > 1 ? String(n) : "" });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // Keyboard and screen reader users continue from the top of the new page.
    listRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="flex flex-col gap-5">
      <div
        role="search"
        aria-label={t("publicationsSearch")}
        className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)_minmax(0,1fr)]"
      >
        <SearchField
          id="department-publication-search"
          label={t("publicationsSearch")}
          placeholder={t("publicationsSearchPlaceholder")}
          value={filters.q}
          onChange={(q) => update({ q, page: "" })}
          clearLabel={t("clearSearch")}
        />
        <SelectField id="department-publication-year" label={t("year")} value={filters.year} onChange={(year) => update({ year, page: "" })}>
          <option value="">{t("allYears")}</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </SelectField>
        <SelectField id="department-publication-member" label={t("facultyMember")} value={filters.member} onChange={(member) => update({ member, page: "" })}>
          <option value="">{t("allMembers")}</option>
          {authors.map((m) => (
            <option key={m.slug} value={m.slug} lang={m.lang}>
              {m.name}
            </option>
          ))}
        </SelectField>
      </div>

      <ResultCount onClear={() => update(EMPTY)} clearLabel={t("clearFilters")} showClear={filtered}>
        {pages > 1
          ? t("publicationsShowing", { from: (page - 1) * PAGE + 1, to: (page - 1) * PAGE + shown.length, count: results.length })
          : t("publicationsCount", { count: results.length })}
      </ResultCount>

      <div ref={listRef} tabIndex={-1} className="scroll-mt-[calc(var(--header-h)+1.5rem)] outline-none">
        {shown.length ? (
          <ol className="grid gap-4 md:grid-cols-2">
            {shown.map((p) => (
              <li key={p.id}>
                <PublicationCard publication={p} headingLevel="h2" />
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title={t("noMatches")} hint={t("noMatchesHint")} />
        )}
      </div>

      {pages > 1 ? (
        <nav aria-label={tp("nav")} className="flex items-center justify-center gap-1.5 pt-2">
          <PageButton label={tp("previous")} disabled={page === 1} onClick={() => goTo(page - 1)}>
            <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          </PageButton>
          <span className="px-2 text-body-sm font-semibold text-fg sm:hidden">{tp("pageOf", { page, total: pages })}</span>
          <ul className="hidden items-center gap-1.5 sm:flex">
            {getPaginationRange(page, pages).map((token) =>
              typeof token === "number" ? (
                <li key={token}>
                  <button
                    type="button"
                    onClick={() => goTo(token)}
                    aria-current={token === page ? "page" : undefined}
                    aria-label={tp("page", { page: token })}
                    className={cn(
                      "inline-flex h-10 max-sm:h-11 min-w-10 max-sm:min-w-11 items-center justify-center rounded-lg px-3 text-body-sm font-semibold tabular transition-colors",
                      token === page ? "bg-fac text-white" : "text-fg-muted hover:bg-fac-soft hover:text-fac",
                    )}
                  >
                    {token}
                  </button>
                </li>
              ) : (
                <li key={token} aria-hidden className="px-1 text-fg-subtle">
                  …
                </li>
              ),
            )}
          </ul>
          <PageButton label={tp("next")} disabled={page === pages} onClick={() => goTo(page + 1)}>
            <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
          </PageButton>
        </nav>
      ) : null}
    </div>
  );
}

function PageButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface text-fg transition-colors hover:border-fac hover:text-fac disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}
