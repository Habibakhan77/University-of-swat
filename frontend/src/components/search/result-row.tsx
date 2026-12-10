import { SquareArrowOutUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { SEARCH_ICONS } from "@/lib/search/icons";
import type { SearchHit } from "@/lib/search/model";
import { InEnglishTag } from "@/components/ui/language-note";

/** One result in a list of search hits (the search page, and the likely matches on the "moved" page). */
export function SearchResultRow({
  hit,
  locale,
  typeLabel,
  newTab,
  inEnglish,
}: {
  hit: SearchHit;
  locale: Locale;
  typeLabel: string;
  newTab: string;
  inEnglish: string;
}) {
  const Icon = SEARCH_ICONS[hit.type];
  const className =
    "group flex items-start gap-4 px-4 py-4 transition-colors hover:bg-canvas-subtle focus-visible:bg-canvas-subtle focus-visible:outline-none sm:px-6";
  const body = (
    <>
      <span aria-hidden className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-fg">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-overline text-accent-text uppercase">{typeLabel}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            lang={hit.lang !== locale ? hit.lang : undefined}
            className="text-body font-semibold text-fg underline-offset-4 group-hover:text-primary-text group-hover:underline"
          >
            {hit.title}
          </span>
          {hit.lang !== locale ? <InEnglishTag label={inEnglish} /> : null}
        </span>
        {hit.meta ? <span className="text-body-sm text-fg-muted">{hit.meta}</span> : null}
      </span>
      {hit.external ? (
        <>
          <SquareArrowOutUpRight aria-hidden className="mt-1 size-4 shrink-0 text-fg-subtle rtl:-scale-x-100" />
          <span className="sr-only">({newTab})</span>
        </>
      ) : null}
    </>
  );
  return (
    <li>
      {hit.external ? (
        <a href={hit.href} target="_blank" rel="noopener noreferrer" className={className}>
          {body}
        </a>
      ) : (
        <Link href={hit.href} className={className}>
          {body}
        </Link>
      )}
    </li>
  );
}
