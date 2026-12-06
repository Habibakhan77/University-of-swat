"use client";

import { ArrowRight, Check, Columns3, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { programsCompareHref } from "@/lib/strapi/academics-model";

export const MAX_COMPARE = 3;

/** "a,b,c" from the URL: known slugs only, no repeats, at most three. */
export function parseCompare(value: string | null | undefined, known: ReadonlySet<string>): string[] {
  return [...new Set((value ?? "").split(",").map((s) => s.trim()))].filter((s) => known.has(s)).slice(0, MAX_COMPARE);
}

/**
 * "Compare" checkbox on a program card. A real checkbox (keyboard and screen readers), drawn as a small pill
 * above the card's full-card link. When three programs are chosen the others are disabled and say why.
 */
export function CompareToggle({
  checked,
  disabled,
  onChange,
  label,
  programName,
  limitHint,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  programName: string;
  limitHint: string;
}) {
  return (
    <label
      title={disabled ? limitHint : undefined}
      className={cn(
        "relative z-20 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-caption font-semibold transition-colors select-none",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface",
        checked ? "border-fac bg-fac text-white" : "border-line-strong bg-surface text-fg-muted hover:border-fac hover:text-fac",
        disabled && "cursor-not-allowed opacity-55 hover:border-line-strong hover:text-fg-muted",
      )}
    >
      <input type="checkbox" className="sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className={cn("flex size-3.5 items-center justify-center rounded-[4px] border", checked ? "border-white bg-white text-fac" : "border-current")}>
        {checked ? <Check strokeWidth={3} className="size-3" /> : null}
      </span>
      {label}
      <span className="sr-only">: {programName}</span>
    </label>
  );
}

interface CompareBarProps {
  selected: { slug: string; name: string; lang?: string }[];
  onRemove: (slug: string) => void;
  onClear: () => void;
  labels: { title: string; compare: string; clear: string; remove: string; pickMore: string };
}

/** Sticky bar at the bottom of the screen while programs are chosen for comparison. */
export function CompareBar({ selected, onRemove, onClear, labels }: CompareBarProps) {
  if (!selected.length) return null;
  const ready = selected.length >= 2;
  return (
    <div role="region" aria-label={labels.title} className="sticky bottom-4 z-30 mt-2">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur-xl sm:flex-row sm:items-center sm:p-4">
        <p className="flex shrink-0 items-center gap-2 text-body-sm font-semibold text-fg">
          <Columns3 aria-hidden className="size-4 text-fac" />
          {labels.title}
          <span className="tabular text-fg-subtle">
            {selected.length}/{MAX_COMPARE}
          </span>
        </p>
        <ul className="flex min-w-0 flex-1 flex-wrap gap-2">
          {selected.map((p) => (
            <li key={p.slug} className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full bg-fac-soft ps-3 pe-1 text-caption font-semibold text-fac">
              <span lang={p.lang} className="truncate">
                {p.name}
              </span>
              <button
                type="button"
                onClick={() => onRemove(p.slug)}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-fac hover:text-white"
              >
                <X aria-hidden className="size-3.5" />
                <span className="sr-only">
                  {labels.remove}: {p.name}
                </span>
              </button>
            </li>
          ))}
          {!ready ? <li className="self-center text-caption text-fg-muted">{labels.pickMore}</li> : null}
        </ul>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onClear} className="h-10 rounded-full px-3 text-body-sm font-medium text-fg-muted hover:text-fg">
            {labels.clear}
          </button>
          {ready ? (
            <Link
              href={{ pathname: programsCompareHref, query: { programs: selected.map((p) => p.slug).join(",") } }}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-forest-700 px-5 text-body-sm font-semibold text-white shadow-sm hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-700"
            >
              {labels.compare}
              <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
