"use client";

import { useId, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Publication } from "@/lib/strapi/department";

interface ProfilePublicationsProps {
  publications: Publication[];
  /** Publication type labels ("Journal article", ...), keyed by type. */
  typeLabels: Record<string, string>;
  labels: { filter: string; all: string; noYear: string; shown: string; newTab: string };
}

const NO_YEAR = "none";

/**
 * A teacher's publications, newest first, with a year filter (shown when the papers span more than one year).
 * Titles link to the DOI (else the publisher page); the DOI is also a link of its own.
 */
export function ProfilePublications({ publications, typeLabels, labels }: ProfilePublicationsProps) {
  const [year, setYear] = useState<string>("all");
  const filterId = useId();

  const sorted = [...publications].sort((a, b) => (b.year ?? -1) - (a.year ?? -1) || a.title.localeCompare(b.title));
  const years = [...new Set(sorted.map((p) => (p.year === null ? NO_YEAR : String(p.year))))];
  const shown = year === "all" ? sorted : sorted.filter((p) => (p.year === null ? NO_YEAR : String(p.year)) === year);

  return (
    <div className="flex flex-col gap-4">
      {years.length > 1 ? (
        <div role="group" aria-labelledby={filterId} className="flex flex-wrap items-center gap-2">
          <span id={filterId} className="me-2 text-body-sm font-semibold text-fg">
            {labels.filter}
          </span>
          {["all", ...years].map((y) => {
            const count = y === "all" ? sorted.length : sorted.filter((p) => (p.year === null ? NO_YEAR : String(p.year)) === y).length;
            const current = y === year;
            return (
              <button
                key={y}
                type="button"
                aria-pressed={current}
                onClick={() => setYear(y)}
                className={cn(
                  "tabular inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-body-sm font-medium transition-colors duration-150",
                  current ? "border-fac bg-fac text-white" : "border-line bg-surface text-fg-muted hover:border-fac hover:text-fac",
                )}
              >
                {y === "all" ? labels.all : y === NO_YEAR ? labels.noYear : y}
                <span className={cn("text-caption", current ? "text-white/85" : "text-fg-subtle")}>{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      <p role="status" aria-live="polite" className="sr-only">
        {labels.shown.replace("{count}", String(shown.length))}
      </p>
      <ol className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
        {shown.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-caption">
              <span className="inline-flex h-6 items-center rounded-full bg-fac-soft px-2 font-semibold text-fac">{typeLabels[p.type] ?? p.type}</span>
              {p.year ? <span className="tabular font-semibold text-fg-muted">{p.year}</span> : null}
            </div>
            <p dir="auto" className="text-body font-semibold text-pretty text-fg">
              {p.href ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="hover:text-fac hover:underline">
                  {p.title}
                  <span className="sr-only"> ({labels.newTab})</span>
                </a>
              ) : (
                p.title
              )}
            </p>
            <p dir="auto" className="text-body-sm text-fg-muted">
              {p.authors}
              {p.venue ? (
                <>
                  {" · "}
                  <i>{p.venue}</i>
                </>
              ) : null}
              {p.details ? `, ${p.details}` : ""}
            </p>
            {p.doi ? (
              <a
                href={`https://doi.org/${p.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="inline-flex w-fit items-center gap-1 text-caption font-medium text-fac underline-offset-4 hover:underline"
              >
                DOI: {p.doi}
                <ArrowUpRight aria-hidden className="size-3.5" />
                <span className="sr-only"> ({labels.newTab})</span>
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
