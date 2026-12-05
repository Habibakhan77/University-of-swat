import Image from "next/image";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { displaySerif } from "@/lib/hero-font";
import { SITE_URL } from "@/lib/seo";
import type { SiteImage } from "@/lib/strapi/site";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";

/*
 * The design for a department with its own logo (Strapi: Department → logo): a split hero with the text on one side
 * and the logo, large, on a soft glow with a faint gear and circuit-line pattern on the other; a thin gold rim
 * closes it. Colours come from the department theme tokens (globals.css, `.dept-themed`).
 */

interface DepartmentLogoHeroProps {
  locale: Locale;
  breadcrumbs: BreadcrumbItem[];
  eyebrow: { value: string; lang?: string };
  title: string;
  titleLang?: string;
  intro?: string | null;
  introLang?: string;
  logo: SiteImage;
  /** Facts as LogoHeroChip, then the newest achievement and the buttons. */
  chips?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  /** Sub-pages (e.g. all publications): a smaller logo and title, so the list starts sooner. */
  compact?: boolean;
}

export function DepartmentLogoHero({ locale, breadcrumbs, eyebrow, title, titleLang, intro, introLang, logo, chips, badge, actions, compact = false }: DepartmentLogoHeroProps) {
  const t = useTranslations("common");
  const serif = locale === "en" ? displaySerif.className : undefined;
  return (
    <div>
      <Container size="wide" className="pt-5 sm:pt-6">
        <Breadcrumbs items={breadcrumbs} siteUrl={SITE_URL} label={t("breadcrumb")} backLabel={t("backTo")} />
      </Container>
      <Container size="wide" className="mt-4 sm:mt-5">
        <header className="relative isolate overflow-hidden rounded-2xl bg-(--dept-hero-bg) text-(--dept-hero-fg) shadow-lg ring-1 ring-black/5 sm:rounded-3xl dark:ring-white/10">
          <div className="grid items-center lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            {/* The logo: first on phones (small), on the end side from 1024px (large). */}
            <div className={cn("relative grid place-items-center px-6 pt-8 lg:order-2 lg:h-full", compact ? "sm:pt-8 lg:p-6" : "sm:pt-10 lg:p-10")}>
              <span
                aria-hidden
                className="absolute inset-0 bg-[radial-gradient(closest-side,rgb(255_255_255/0.95),rgb(255_255_255/0.35)_55%,transparent)] dark:bg-[radial-gradient(closest-side,rgb(255_255_255/0.14),transparent)]"
              />
              <TechPattern className="absolute inset-0 size-full text-(--dept-silver) opacity-45 dark:opacity-30" />
              <Image
                src={logo.src}
                alt={logo.alt}
                width={logo.width}
                height={logo.height}
                priority
                fetchPriority="high"
                sizes={compact ? "(min-width: 1024px) 176px, 112px" : "(min-width: 1024px) 320px, (min-width: 640px) 176px, 144px"}
                className={cn("relative drop-shadow-[0_10px_24px_rgb(0_0_0/0.22)]", compact ? "size-28 lg:size-44" : "size-36 sm:size-44 lg:size-80")}
              />
            </div>

            <div
              className={cn(
                "flex min-w-0 flex-col items-start gap-4 px-6 pt-6 sm:px-10 lg:order-1 lg:ps-14 lg:pe-4",
                compact ? "pb-8 sm:pb-9 lg:py-10" : "pb-9 sm:pb-11 lg:py-14",
              )}
            >
              <p lang={eyebrow.lang} className="inline-flex items-center gap-3 text-overline text-(--dept-hero-muted) uppercase">
                <span aria-hidden className="h-0.5 w-10 shrink-0 rounded-full bg-(--dept-gold)" />
                {eyebrow.value}
              </p>
              <h1 lang={titleLang} className={cn(compact ? "text-heading-xl sm:text-[2.25rem] sm:leading-tight" : "text-display-lg", "text-balance", serif)}>
                {title}
              </h1>
              {intro ? (
                <p lang={introLang} className="max-w-xl text-body-lg text-pretty text-(--dept-hero-muted)">
                  {intro}
                </p>
              ) : null}
              {chips ? <ul className="mt-1 flex max-w-full flex-wrap items-center gap-2">{chips}</ul> : null}
              {badge}
              {actions ? <div className="mt-2 flex flex-wrap gap-3">{actions}</div> : null}
            </div>
          </div>
          {/* The logo's thin gold rim. */}
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-(--dept-gold)" />
        </header>
      </Container>
    </div>
  );
}

const chipClass =
  "inline-flex max-w-full items-center gap-1.5 rounded-full bg-(--dept-chip-bg) px-3 py-1 text-body-sm font-medium ring-1 ring-[color-mix(in_oklab,var(--dept-hero-fg)_16%,transparent)]";

/** A fact in the logo hero ("7 programs"). */
export function LogoHeroChip({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className={chipClass}>
      <Icon aria-hidden className="size-4 shrink-0 opacity-75" />
      {children}
    </li>
  );
}

/** The newest achievement, linking to the Achievements section. */
export function LogoHeroBadge({ icon: Icon, label, title, titleLang, href }: { icon: LucideIcon; label: string; title: string; titleLang?: string; href: string }) {
  return (
    <a
      href={href}
      className={cn(
        chipClass,
        "gap-2 py-1.5 text-(--dept-accent) ring-(--dept-gold) transition-colors hover:bg-[color-mix(in_oklab,var(--dept-gold)_18%,transparent)]",
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="shrink-0 font-semibold">{label}:</span>
      <span lang={titleLang} title={title} className="min-w-0 truncate text-(--dept-hero-fg)">
        {title}
      </span>
    </a>
  );
}

/** Points of a gear outline: `teeth` teeth between radius r (root) and R (tip). */
function gear(cx: number, cy: number, r: number, R: number, teeth: number): string {
  const step = (Math.PI * 2) / teeth;
  const points: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [angle, radius] of [
      [a, r],
      [a + step * 0.18, R],
      [a + step * 0.5, R],
      [a + step * 0.68, r],
    ] as const) {
      points.push(`${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`);
    }
  }
  return points.join(" ");
}

const CIRCUITS = [
  "M8 300 H70 L98 272 H150",
  "M8 330 H120 L140 350 H210",
  "M392 70 H330 L302 98 H258",
  "M392 44 H290 L270 24 H200",
  "M300 392 V340 L320 320 V286",
  "M96 8 V52 L76 72 V120",
];
const PADS: [number, number][] = [
  [150, 272],
  [210, 350],
  [258, 98],
  [200, 24],
  [320, 286],
  [76, 120],
];

/** Faint silver gears and circuit traces behind the logo (decorative, in currentColor). */
function TechPattern({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" className={className}>
      <polygon points={gear(200, 200, 168, 186, 28)} strokeWidth="1.5" />
      <circle cx="200" cy="200" r="150" strokeWidth="1" strokeDasharray="2 6" />
      <polygon points={gear(352, 352, 34, 44, 12)} strokeWidth="1.25" />
      <circle cx="352" cy="352" r="14" strokeWidth="1.25" />
      <polygon points={gear(46, 58, 22, 30, 10)} strokeWidth="1.25" />
      <circle cx="46" cy="58" r="9" strokeWidth="1.25" />
      {CIRCUITS.map((d) => (
        <path key={d} d={d} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {PADS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4" strokeWidth="1.25" />
      ))}
    </svg>
  );
}

interface DepartmentStripProps {
  logo: SiteImage;
  name: string;
  nameLang?: string;
  facultyName: string;
  facultyLang?: string;
  /** Section links of the department page, e.g. "Programs" → `${href}#programs`. */
  links: { href: string; label: string }[];
}

/** A small band with the department's logo just above the site footer, on the department's pages. */
export function DepartmentStrip({ logo, name, nameLang, facultyName, facultyLang, links }: DepartmentStripProps) {
  const t = useTranslations("department");
  return (
    <Container size="wide" className="pt-4 pb-8 sm:pb-10">
      <div className="flex flex-col gap-4 rounded-2xl border-b-[3px] border-(--dept-gold) bg-(--dept-hero-bg) px-5 py-4 text-(--dept-hero-fg) shadow-xs ring-1 ring-black/5 sm:flex-row sm:items-center sm:px-6 dark:ring-white/10">
        <div className="flex min-w-0 items-center gap-4">
          <Image src={logo.src} alt="" width={logo.width} height={logo.height} sizes="56px" className="size-14 shrink-0" />
          <div className="min-w-0">
            <p lang={nameLang} className="text-body font-semibold text-pretty">
              {name}
            </p>
            <p lang={facultyLang} className="text-body-sm text-(--dept-hero-muted)">
              {facultyName}
            </p>
          </div>
        </div>
        <nav aria-label={t("stripLabel")} className="sm:ms-auto">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-body-sm font-semibold">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="underline-offset-4 hover:text-(--dept-accent) hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Container>
  );
}
