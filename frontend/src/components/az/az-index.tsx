"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { normalizeSearch } from "@/lib/search/model";
import type { AzEntry, AzType } from "@/lib/az";

interface AzIndexProps {
  entries: AzEntry[];
  /** The letters in use, in alphabet order. */
  letters: string[];
}

const letterId = (letter: string) => `az-${letter === "#" ? "0" : encodeURIComponent(letter)}`;

/**
 * The A–Z index: letter chips that jump to each letter, a filter box and a live count. Without JavaScript
 * the full list and the letter links still work; the filter needs JavaScript and narrows the list as you type.
 */
export function AzIndex({ entries, letters }: AzIndexProps) {
  const t = useTranslations("search.az");
  const typeLabel = (type: AzType) => t(`types.${type}`);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const prepared = useMemo(() => entries.map((e) => ({ entry: e, text: normalizeSearch(`${e.title} ${e.meta ?? ""}`) })), [entries]);
  const words = normalizeSearch(deferred).split(/\s+/).filter(Boolean);
  const shown = words.length ? prepared.filter((p) => words.every((w) => p.text.includes(w))).map((p) => p.entry) : entries;
  const byLetter = new Map<string, AzEntry[]>();
  for (const entry of shown) byLetter.set(entry.letter, [...(byLetter.get(entry.letter) ?? []), entry]);

  return (
    <div className="flex flex-col gap-8">
      <div className="sticky top-[calc(var(--header-h)+0.5rem)] z-10 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor="az-search" className="sr-only">
            {t("search")}
          </label>
          <div className="relative flex-1">
            <Search aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
            <input
              id="az-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("placeholder")}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-line-strong bg-surface ps-10 pe-10 text-body-sm text-fg shadow-xs placeholder:text-fg-subtle focus-visible:border-ring [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute end-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-fg-subtle hover:bg-canvas-subtle hover:text-fg"
              >
                <X aria-hidden className="size-4" />
                <span className="sr-only">{t("clear")}</span>
              </button>
            ) : null}
          </div>
          <p role="status" className="shrink-0 text-body-sm font-semibold text-fg-muted tabular">
            {t("count", { count: shown.length })}
          </p>
        </div>
        <nav aria-label={t("letters")}>
          <ul className="flex flex-wrap gap-1.5">
            {letters.map((letter) => {
              const has = byLetter.has(letter);
              return (
                <li key={letter}>
                  {has ? (
                    <a
                      href={`#${letterId(letter)}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-body-sm font-semibold text-primary-text transition-colors hover:border-primary hover:bg-primary hover:text-primary-fg"
                    >
                      {letter}
                    </a>
                  ) : (
                    <span aria-disabled="true" className="inline-flex size-9 items-center justify-center rounded-lg border border-line/60 text-body-sm font-semibold text-fg-subtle/60">
                      {letter}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {shown.length ? (
        <div className="flex flex-col gap-10">
          {letters
            .filter((letter) => byLetter.has(letter))
            .map((letter) => (
              <section key={letter} aria-labelledby={letterId(letter)} className="scroll-mt-[calc(var(--header-h)+12rem)] sm:scroll-mt-[calc(var(--header-h)+9rem)]">
                <h2 id={letterId(letter)} className="mb-4 flex items-center gap-3 text-heading-lg text-forest-900 dark:text-grey-50">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-primary-fg">{letter}</span>
                  <span aria-hidden className="h-px flex-1 bg-line" />
                </h2>
                <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                  {(byLetter.get(letter) ?? []).map((entry) => (
                    <li key={entry.id}>
                      <AzLink entry={entry} typeLabel={typeLabel(entry.type)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-line bg-surface px-6 py-10 text-center text-body text-fg-muted">{t("noMatches")}</p>
      )}
    </div>
  );
}

function AzLink({ entry, typeLabel }: { entry: AzEntry; typeLabel: string }) {
  const className = cn(
    "group/az flex min-h-11 flex-col justify-center rounded-lg px-3 py-2 transition-colors hover:bg-primary-soft",
  );
  const body = (
    <>
      <span lang={entry.lang} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fg group-hover/az:text-primary-text">
        {entry.title}
        {entry.external ? <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-fg-subtle rtl:-scale-x-100" /> : null}
      </span>
      <span className="text-caption text-fg-subtle">{typeLabel}</span>
    </>
  );
  return entry.external ? (
    <a href={entry.href} target="_blank" rel="noopener" className={className}>
      {body}
    </a>
  ) : (
    <Link href={entry.href} className={className}>
      {body}
    </Link>
  );
}
