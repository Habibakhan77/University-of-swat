import Image from "next/image";
import { cn } from "@/lib/cn";
import { displaySerif } from "@/lib/hero-font";
import { iconFor } from "@/lib/icons";
import type { StatItem } from "@/lib/strapi/home";
import type { SiteImage } from "@/lib/strapi/site";
import { Container } from "@/components/ui/container";
import { StatCounter } from "./stat-counter";

interface StatsBandProps {
  stats: StatItem[];
  eyebrow: string;
  title: string | null;
  intlLocale: string;
  /** Serif title in English only (Urdu keeps Nastaliq). */
  serifTitle: boolean;
  /** The photo on the end side (Homepage → Stats image), e.g. the main gate. */
  image: SiteImage | null;
}

/**
 * "The University at a Glance": a rounded white card on the silver page with the heading, the live counters separated
 * by thin dividers (each with a maroon icon) and, on the end side, a real photo that melts into the card
 * (no decorative wave). Below 1280px the photo sits on top. The values come from
 * GET /api/stats, which Strapi counts from the database (published campuses, faculties and programs,
 * active departments), so they are never 0 and never out of date; they count up as the banner scrolls
 * into view (CSS only, off for reduced motion).
 */
export function StatsBand({ stats, eyebrow, title, intlLocale, serifTitle, image }: StatsBandProps) {
  const serif = serifTitle ? displaySerif.className : undefined;
  if (!stats.length) return null;

  return (
    <section aria-labelledby="home-stats">
      <Container size="wide">
        <div data-chat-avoid className="relative isolate flex flex-col overflow-hidden rounded-3xl border border-line bg-surface text-fg shadow-lg xl:block">
          {image ? (
            <div aria-hidden className="relative h-44 w-full max-sm:hidden sm:h-56 lg:h-64 xl:absolute xl:inset-y-0 xl:end-0 xl:h-auto xl:w-[32%]">
              <Image src={image.src} alt="" fill sizes="(min-width: 1280px) 32vw, 100vw" className="object-cover object-[50%_40%]" />
              {/* Melts into the card: from the bottom up to 1279px, from the text side from 1280px. */}
              <span className="absolute inset-0 bg-linear-to-t from-surface via-surface/15 to-transparent xl:bg-linear-to-r xl:from-surface xl:via-surface/40 xl:via-30% xl:to-transparent xl:to-60% rtl:xl:bg-linear-to-l" />
            </div>
          ) : null}

          <div
            className={`relative grid gap-7 px-6 py-6 max-sm:gap-5 max-sm:p-4 sm:px-8 sm:py-8 xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] xl:items-center xl:gap-8 xl:py-10 xl:ps-10 ${image ? "xl:pe-[33%]" : "xl:pe-10"}`}
          >
            <div className="flex flex-col gap-3">
              <p className="inline-flex items-center gap-3 text-overline tracking-[0.18em] text-accent-text uppercase">
                <span aria-hidden className="h-0.5 w-9 rounded-full bg-[var(--logo-gold,currentColor)]" />
                {eyebrow}
              </p>
              <h2 id="home-stats" className={cn("d-sans text-heading-xl text-balance text-fg max-sm:text-display-lg xl:text-[2rem]", serif)}>
                {title ?? eyebrow}
              </h2>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-7 max-sm:gap-y-5 sm:grid-cols-4">
              {stats.map((stat) => {
                const Icon = iconFor(stat.icon);
                return (
                  <div key={stat.id} className="flex flex-col items-center gap-2 text-center sm:border-s sm:border-line sm:first:border-s-0 xl:first:border-s">
                    {/* Label first in the markup (valid <dl>, read as "Campuses: 2"); shown under the number.
                        The icon lives inside <dd>: a <dl> group may only contain <dt> and <dd>. */}
                    <dt className="order-3 text-body-sm font-medium text-fg-muted">{stat.label}</dt>
                    <dd className="order-2 flex flex-col items-center gap-2">
                      <Icon aria-hidden className="size-8 text-[var(--logo-gold,var(--color-accent-text))]" strokeWidth={1.5} />
                      <span className="text-display-lg leading-none text-primary-text">
                        <StatCounter value={stat.value} suffix={stat.suffix} intlLocale={intlLocale} />
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </Container>
    </section>
  );
}
