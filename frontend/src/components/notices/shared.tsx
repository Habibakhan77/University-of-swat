import Image from "next/image";
import { CalendarDays, Download, ExternalLink, FileSpreadsheet, FileText, Megaphone, Newspaper } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { FacultyAccent } from "@/lib/strapi/academics-model";
import type { SiteImage } from "@/lib/strapi/site";
import { formatSize, type FileItem, type NoticeState, type PostCategory } from "@/lib/strapi/notices-model";
import { Badge } from "@/components/ui/badge";
import { ImageCredit } from "@/components/ui/image-credit";
import { HomeSectionHeader } from "@/components/home/home-section-header";

/** Colour and icon per post category (badges and category headers). */
export const CATEGORY_STYLE: Record<
  PostCategory,
  {
    accent: FacultyAccent;
    icon: LucideIcon;
    tone: "primary" | "accent" | "secondary";
  }
> = {
  news: { accent: "green", icon: Newspaper, tone: "primary" },
  announcement: { accent: "grey", icon: Megaphone, tone: "accent" },
  event: { accent: "maroon", icon: CalendarDays, tone: "secondary" },
};

/** The university crest, the same file the header and footer use. */
const CREST = { src: "/brand/uswat-logo.png", width: 256, height: 256 } as const;

/**
 * Cover for a post with no photo of its own: the university crest, centred on a soft green-grey wash. Not a
 * stand-in photo; decorative only (the card's title names the post).
 */
export function PostPlaceholder() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-forest-50 via-grey-50 to-grey-100 dark:from-forest-900 dark:via-grey-900 dark:to-grey-900"
    >
      <Image
        src={CREST.src}
        alt=""
        width={CREST.width}
        height={CREST.height}
        sizes="128px"
        className="aspect-square h-2/5 max-h-32 w-auto rounded-full object-contain opacity-90 ring-1 ring-forest-800/10 dark:opacity-80 dark:ring-white/10"
      />
    </div>
  );
}

/**
 * Fills a fixed-ratio frame with the post's real photo, or with the crest placeholder when the post has
 * none (posters and notices are shown in full on the post page instead of being cropped here).
 */
export function PostCover({
  image,
  sizes,
  priority,
  showCredit = false,
}: {
  image: SiteImage | null;
  sizes: string;
  priority?: boolean;
  showCredit?: boolean;
}) {
  if (!image) return <PostPlaceholder />;
  return (
    <>
      <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} fetchPriority={priority ? "high" : undefined} className="object-cover" />
      {showCredit && image.credit ? (
        <div className="absolute end-2 bottom-2 z-10 flex max-w-[calc(100%-1rem)] justify-end">
          <ImageCredit credit={image.credit} className="max-w-full" />
        </div>
      ) : null}
    </>
  );
}

export function CategoryBadge({ category, className }: { category: PostCategory; className?: string }) {
  const t = useTranslations("notices.category");
  return (
    <Badge tone={CATEGORY_STYLE[category].tone} size="sm" uppercase className={className}>
      {t(category)}
    </Badge>
  );
}

const statusTone: Record<NoticeState, "success" | "neutral" | "danger"> = {
  open: "success",
  closed: "neutral",
  cancelled: "danger",
};

export function StatusBadge({ status, className }: { status: NoticeState; className?: string }) {
  const t = useTranslations("notices.status");
  return (
    <Badge tone={statusTone[status]} dot pulse={status === "open"} className={className}>
      {t(status)}
    </Badge>
  );
}

/** Link chips that filter a server-rendered list (crawlable, no JavaScript needed). */
export function FilterLinks({
  label,
  options,
}: {
  label: string;
  options: {
    key: string;
    label: string;
    href: string;
    active: boolean;
    count?: number;
    /** Jump to the top after navigating (default: stay in place). */
    scroll?: boolean;
  }[];
}) {
  return (
    <nav aria-label={label} className="-mx-gutter overflow-x-auto px-gutter">
      <ul className="flex w-max gap-2">
        {options.map((o) => (
          <li key={o.key}>
            <Link
              href={o.href}
              scroll={o.scroll ?? false}
              aria-current={o.active ? "page" : undefined}
              className={cn(
                "inline-flex h-10 max-sm:h-11 items-center gap-2 rounded-full border px-4 text-body-sm font-medium whitespace-nowrap transition-colors",
                o.active
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-line-strong bg-surface text-fg-muted hover:border-primary-text/50 hover:text-fg",
              )}
            >
              {o.label}
              {typeof o.count === "number" ? (
                <span className={cn("tabular text-caption", o.active ? "text-primary-fg" : "text-fg-subtle")}>{o.count}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A spreadsheet icon for XLS/XLSX/CSV, a document icon for everything else. */
export function FormatIcon({ format, className }: { format: string; className?: string }) {
  return ["XLS", "XLSX", "CSV"].includes(format) ? <FileSpreadsheet className={className} /> : <FileText className={className} />;
}

/** A download row for one file: format, size and a link that opens it in a new tab. */
export function FileRow({ file, lang, meta, as: Tag = "li" }: { file: FileItem; lang?: string; meta?: ReactNode; as?: "li" | "div" }) {
  const t = useTranslations("notices");
  const tCommon = useTranslations("common");
  const size = formatSize(file.sizeKb);
  if (file.officeOnly) {
    // Preview only: no copy and no known original address, so no link.
    return (
      <Tag className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-fg">
          <FormatIcon format={file.format} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p lang={lang} className="line-clamp-2 text-body font-semibold text-fg rtl:text-right">
            {file.title}
          </p>
          <p className="mt-0.5 text-body-sm text-fg-subtle">{tCommon("officeOnlyFile")}</p>
        </div>
      </Tag>
    );
  }
  return (
    <Tag className="group/file relative flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] hover:border-primary-text/40 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-fg">
        <FormatIcon format={file.format} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <a
          href={file.url}
          target="_blank"
          rel="noopener"
          lang={lang}
          className="line-clamp-2 text-body font-semibold text-fg outline-none group-hover/file:text-primary-text rtl:text-right after:absolute after:inset-0 after:rounded-2xl after:content-['']"
        >
          {file.title}
          <span className="sr-only"> {tCommon("opensInNewTab")}</span>
        </a>
        <p className="mt-0.5 flex items-center gap-2 text-body-sm text-fg-subtle">
          {meta ?? (
            <>
              <span lang="en" dir="ltr">
                {file.format}
              </span>
              {size ? (
                <>
                  <span aria-hidden>·</span>
                  <span lang="en" dir="ltr" className="tabular">
                    {size}
                  </span>
                </>
              ) : null}
            </>
          )}
        </p>
      </div>
      <span aria-hidden className="hidden items-center gap-1.5 text-body-sm font-semibold text-primary-text sm:inline-flex">
        <Download className="size-4" />
        {t("download")}
      </span>
    </Tag>
  );
}

/** Documents: images (posters, advertisements) in full, then the other files as download rows. */
export function Documents({ files, headingId, lang }: { files: FileItem[]; headingId: string; lang?: string }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("notices");
  const tCommon = useTranslations("common");
  if (!files.length) return null;
  const images = files.filter((f) => f.image);
  const others = files.filter((f) => !f.image);
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
      <HomeSectionHeader
        id={headingId}
        locale={locale}
        size="md"
        eyebrow={t("eyebrows.documents")}
        title={images.length && !others.length ? t("officialNotice") : t("documents")}
      />
      {images.length ? (
        <div className="flex flex-col gap-6">
          {images.map((f) =>
            f.image ? (
              <figure key={f.url} className="flex flex-col gap-2">
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener"
                  className="block overflow-hidden rounded-xl border border-line bg-surface-sunken shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Image
                    src={f.image.src}
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    sizes="(min-width: 1024px) 760px, 100vw"
                    className="h-auto w-full"
                  />
                  <span className="sr-only">
                    {t("openFull")} {tCommon("opensInNewTab")}
                  </span>
                </a>
                <figcaption className="flex items-center justify-between gap-3 text-caption text-fg-subtle">
                  <span lang={lang}>{f.title}</span>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener"
                    aria-hidden
                    tabIndex={-1}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-primary-text hover:underline"
                  >
                    <ExternalLink className="size-3.5" />
                    {t("openFull")}
                  </a>
                </figcaption>
              </figure>
            ) : null,
          )}
        </div>
      ) : null}
      {others.length ? (
        <ul className="grid gap-3">
          {others.map((f) => (
            <FileRow key={f.url || f.title} file={f} lang={lang} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** "Originally published on uswat.edu.pk" with a link to the post or file it came from. */
export function SourceNote({ url, kind = "post" }: { url: string | null; kind?: "post" | "page" }) {
  const t = useTranslations("notices");
  const tCommon = useTranslations("common");
  if (!url) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-canvas-subtle px-4 py-3 text-body-sm text-fg-muted">
      <span>{kind === "page" ? t("sourcePageText") : t("sourceText")}</span>
      <a href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold text-primary-text hover:underline">
        {kind === "page" ? t("viewOfficialPage") : t("viewOriginal")}
        <ExternalLink aria-hidden className="size-3.5" />
        <span className="sr-only">{tCommon("opensInNewTab")}</span>
      </a>
    </p>
  );
}
