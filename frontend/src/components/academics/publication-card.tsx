import { BookOpen, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { shortAuthors } from "@/lib/publications";
import type { Publication } from "@/lib/strapi/department";

interface PublicationCardProps {
  publication: Publication;
  /** Department page: "First Author et al." and a clamped title and journal. The full list shows everything. */
  compact?: boolean;
  headingLevel?: "h2" | "h3" | "h4";
}

/** One publication as a card: year and type, title, authors, journal and a DOI (or publisher) link. */
export function PublicationCard({ publication: p, compact = false, headingLevel: Heading = "h3" }: PublicationCardProps) {
  const t = useTranslations("department");
  return (
    <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-fg-subtle">
        <BookOpen aria-hidden className="size-4 shrink-0 text-fac" />
        {p.year ? <span className="tabular font-semibold text-fg-muted">{p.year}</span> : null}
        {p.year ? <span aria-hidden>·</span> : null}
        <span>{t(`publicationTypes.${p.type}`)}</span>
      </p>
      {/* Titles, authors and journals keep the language they were published in (English). */}
      <Heading lang="en" dir="ltr" className={cn("text-body font-semibold text-pretty text-fg rtl:text-right", compact && "line-clamp-3")}>
        {p.title}
      </Heading>
      <p lang="en" dir="ltr" className="text-body-sm text-fg-muted rtl:text-right">
        {compact ? shortAuthors(p.authors) : p.authors}
      </p>
      {p.venue ? (
        <p lang="en" dir="ltr" className={cn("text-body-sm text-fg-muted rtl:text-right", compact && "line-clamp-2")}>
          <i>{p.venue}</i>
          {!compact && p.details ? `, ${p.details}` : ""}
        </p>
      ) : null}
      {p.href ? (
        <div className="mt-auto border-t border-line pt-3">
          <a
            href={p.href}
            target="_blank"
            rel="noopener"
            className="inline-flex max-w-full items-center gap-1.5 text-body-sm font-semibold text-primary-text hover:underline"
          >
            {p.doi ? (
              <bdi dir="ltr" className="min-w-0 truncate">
                DOI: {p.doi}
              </bdi>
            ) : (
              t("viewPaper")
            )}
            <ExternalLink aria-hidden className="size-4 shrink-0" />
            <span className="sr-only">
              {": "}
              {p.title} {t("opensInNewTab")}
            </span>
          </a>
        </div>
      ) : null}
    </article>
  );
}
