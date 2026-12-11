import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { SiteImage } from "@/lib/strapi/site";

interface BrandProps {
  siteName: string;
  tagline?: string | null;
  logo: SiteImage | null;
  /** Accessible name of the home link, e.g. "University of Swat — home". */
  homeLabel: string;
  tone?: "surface" | "inverted";
  /**
   * The slim header lockup: a smaller crest, and once the header is stuck (data-scrolled on the header group)
   * the crest shrinks again and, from 1280px, the name folds away so the thin bar holds crest + menu + Apply.
   */
  compact?: boolean;
  className?: string;
  onNavigate?: () => void;
}

/** Built-in copy of the crest, used until (or unless) one is uploaded in Site Settings. */
const FALLBACK_LOGO = { src: "/brand/uswat-logo.png", width: 256, height: 256 } as const;

/** Logo + name lockup linking home. Uses the crest from Strapi Site Settings, else the built-in copy. */
export function Brand({ siteName, tagline, logo, homeLabel, tone = "surface", compact = false, className, onNavigate }: BrandProps) {
  const crest = logo ?? FALLBACK_LOGO;
  // The accessible name must contain the visible text (WCAG 2.5.3), so the tagline goes in too.
  const label = tagline ? homeLabel.replace(siteName, `${siteName} ${tagline}`) : homeLabel;
  return (
    <Link
      href="/"
      aria-label={label}
      onClick={onNavigate}
      className={cn("group/brand inline-flex min-w-0 items-center gap-3 rounded-lg max-sm:min-h-11", className)}
    >
      <Image
        src={crest.src}
        alt=""
        width={crest.width}
        height={crest.height}
        sizes="48px"
        quality={90}
        className={cn(
          "shrink-0 object-contain",
          compact
            ? "size-9 transition-[width,height] duration-300 ease-out-expo xl:size-10 group-data-[scrolled=true]/header:size-8"
            : "size-11 xl:size-12",
          // A thin logo-gold ring (falls back to: none in the header, a faint white ring on the dark footer).
          "rounded-full ring-1",
          tone === "inverted" ? "ring-[var(--logo-gold,rgb(255_255_255/0.25))]" : "ring-[var(--logo-gold,transparent)]",
        )}
        // In the header (compact) it is above the fold: load it at once, but at low priority and without a
        // preload (React preloads every non-lazy <img> unless fetchPriority is "low"), so on the homepage the
        // hero's first photo is the only image fetched first. In the mobile menu it waits until the menu opens.
        loading={compact ? "eager" : "lazy"}
        fetchPriority={compact ? "low" : undefined}
      />
      <span className={cn("flex min-w-0 flex-col", compact && "xl:group-data-[scrolled=true]/header:sr-only")}>
        <span
          className={cn(
            "text-body leading-tight font-bold tracking-[-0.01em] text-balance sm:truncate sm:leading-normal xl:text-[1.0625rem]",
            tone === "surface" ? "text-fg" : "text-white",
          )}
        >
          {siteName}
        </span>
        {/* Keeps the name and tagline as separate words in the computed text (no visual effect in a flex column). */}
        {tagline ? " " : null}
        {tagline ? (
          <span
            className={cn(
              // Shown in full from 1440px; below that it's hidden rather than cut off with "…".
              "hidden text-caption whitespace-nowrap min-[90rem]:block",
              tone === "surface" ? "text-fg-subtle" : "text-forest-100",
            )}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
