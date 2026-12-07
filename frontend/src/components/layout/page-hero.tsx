import Image from "next/image";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { SiteImage } from "@/lib/strapi/site";
import { SITE_URL } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { displaySerif } from "@/lib/hero-font";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";
import { ImageCredit } from "@/components/ui/image-credit";
import { GandharaPattern } from "@/components/brand/motifs";

interface PageHeroProps {
  locale: Locale;
  breadcrumbs: BreadcrumbItem[];
  eyebrow: ReactNode;
  title: string;
  titleLang?: string;
  intro?: string | null;
  introLang?: string;
  /** A real photo (from Strapi) on the end side, melting into the green. */
  image?: SiteImage | null;
  /**
   * Shown in the photo's place when there is none (e.g. a faculty's icon pattern). Pass null for no side
   * panel at all: the text then spans the band (long titles such as news headlines).
   */
  art?: ReactNode | null;
  /** Translucent chips under the intro (counts, dates…). */
  meta?: ReactNode;
  actions?: ReactNode;
  /**
   * "compact" for long titles such as news headlines: a smaller heading and a tighter band. "detail" for pages with
   * many sections (department microsites): 40px padding and a 28px (phone) to 40px (desktop) title.
   */
  size?: "default" | "compact" | "detail";
  /** "wide" (default) or "content" to line up with a page in the content width. */
  width?: "content" | "wide";
  /**
   * A small mark in the top end corner (top-right, top-left in Urdu), e.g. a department's logo. On phones the text
   * starts below it.
   */
  corner?: ReactNode;
}

/** Splits a title into its words and the last word (kept together on one line). */
function splitLast(title: string): [string, string] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return ["", title.trim()];
  return [`${words.slice(0, -1).join(" ")} `, words[words.length - 1]];
}

/**
 * Compact page header in the homepage's design language, shared by About, Academics, faculty profiles and
 * News: breadcrumbs on the page background, then a deep-green rounded band with the maroon eyebrow rule, a
 * serif title whose last word carries the maroon swoosh, a short intro, optional chips and actions, and a
 * photo (from Strapi) on the end side that melts into the green. Without a photo the end side shows `art`
 * or a faint Gandhara pattern.
 */
export function PageHero({ locale, breadcrumbs, eyebrow, title, titleLang, intro, introLang, image, art, meta, actions, size = "default", width = "wide", corner }: PageHeroProps) {
  const compact = size === "compact";
  const detail = size === "detail";
  const t = useTranslations("common");
  // Merriweather for English titles only; Urdu (and Urdu fallbacks) stay in Nastaliq.
  const serif = (titleLang ?? locale) === "en" ? displaySerif.className : undefined;
  const [lead, last] = splitLast(title);
  const side = Boolean(image) || art !== null;

  return (
    <div>
      <Container size={width} className="pt-5 sm:pt-6">
        <Breadcrumbs items={breadcrumbs} siteUrl={SITE_URL} label={t("breadcrumb")} backLabel={t("backTo")} />
      </Container>
      <Container size={width} className="mt-4 sm:mt-5">
        <header className={cn(
            "relative isolate flex flex-col overflow-hidden rounded-3xl bg-forest-900 text-white shadow-xl shadow-forest-950/20 dark:ring-1 dark:ring-white/10",
            side && "md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]",
            side && !detail && "md:min-h-72",
          )}>
          {image ? (
            // Not aria-hidden as a whole: the credit inside can be a link, and a hidden focusable link is a
            // WCAG failure. The photo is decorative (alt="") and the overlays are hidden one by one.
            <div className="relative h-40 sm:h-52 md:order-2 md:h-auto">
              <Image
                src={image.src}
                alt=""
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 768px) 46vw, 100vw"
                className="object-cover object-[50%_45%]"
              />
              {/* Melts into the green: from the bottom on phones, from the text side from 768px. */}
              <span aria-hidden className="absolute inset-0 bg-linear-to-t from-forest-900 via-forest-900/25 to-transparent md:bg-linear-to-r md:via-forest-900/45 md:via-35% md:to-transparent md:to-75% rtl:md:bg-linear-to-l" />
              {image.credit ? (
                <ImageCredit
                  credit={image.credit}
                  // The corner mark takes the top end corner: the credit moves to the bottom.
                  className={cn("absolute end-3", corner ? "bottom-3" : "top-3 md:top-auto md:bottom-3")}
                />
              ) : null}
            </div>
          ) : side ? (
            <div aria-hidden className="relative hidden overflow-hidden md:order-2 md:block">
              {art ?? <GandharaPattern className="text-white/[0.07]" />}
              <span className="absolute inset-0 bg-linear-to-r from-forest-900 via-forest-900/40 to-transparent rtl:bg-linear-to-l" />
            </div>
          ) : null}


          {corner ? <div className="absolute end-4 top-4 z-10 sm:end-6 sm:top-6">{corner}</div> : null}
          <div
            className={cn(
              "relative flex min-w-0 flex-col items-start justify-center gap-4 px-6 pb-8 sm:px-10 sm:pb-10 md:order-1 md:py-10 lg:px-14",
              image ? "pt-2" : "pt-8 sm:pt-10",
              // Without a photo the corner mark sits over the text on phones, so the text starts below it; with a photo
              // it sits on the photo (on top on phones, on the end side from 768px).
              corner && !image && (detail ? "pt-24 sm:pt-28 md:pt-10" : "pt-24 sm:pt-28"),
              !side && "max-w-5xl",
              compact && "pb-7 sm:pb-8 md:py-8",
              detail && "gap-3 px-5 pb-8 sm:px-8 sm:pb-10 md:py-10 lg:px-10",
            )}
          >
            <p className="inline-flex items-center gap-3 text-overline text-forest-100 uppercase">
              <span aria-hidden className="h-0.5 w-10 shrink-0 rounded-full bg-[var(--logo-gold,rgb(255_255_255/0.5))]" />
              {eyebrow}
            </p>
            <h1
              lang={titleLang}
              className={cn(
                detail
                  ? "text-[1.75rem] font-[650] not-[:lang(ur)]:leading-tight not-[:lang(ur)]:tracking-tight sm:text-[2.25rem] lg:text-[2.5rem]"
                  : compact
                    ? "text-heading-xl sm:text-[2.25rem] sm:leading-tight"
                    : "text-display-lg",
                "text-balance text-grey-50",
                serif,
              )}
            >
              {lead}
              <span className="relative inline-block whitespace-nowrap">
                {last}
              </span>
            </h1>
            {intro ? (
              <p lang={introLang} className={cn("max-w-xl text-pretty text-white/85", detail ? "text-body" : "mt-1 text-body-lg")}>
                {intro}
              </p>
            ) : null}
            {meta ? <div className="mt-1 flex max-w-full flex-wrap items-center gap-2">{meta}</div> : null}
            {actions ? <div className="mt-2 flex flex-wrap gap-3">{actions}</div> : null}
          </div>
        </header>
      </Container>
    </div>
  );
}
