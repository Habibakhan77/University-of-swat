import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { displaySerif } from "@/lib/hero-font";
import { iconFor } from "@/lib/icons";
import { langAttr } from "@/lib/strapi/academics-model";
import type { Office } from "@/lib/strapi/organisation-model";
import { StatCounter } from "@/components/home/stat-counter";
import { Initials } from "@/components/ui/initials";

/** Merriweather for English text only; Urdu stays in Nastaliq. */
function useSerif(lang?: string) {
  const locale = useLocale();
  return (lang ?? locale) === "en" ? displaySerif.className : undefined;
}

interface Milestone {
  year: number;
  title: string;
  description: string | null;
}

/**
 * Pull-quote highlight of the founding year: the year large in maroon, then what the published milestones
 * of that year say (verbatim from Strapi), so the fact and its wording stay the editors'.
 */
export function FoundingFact({ year, milestones, label, lang }: { year: number; milestones: Milestone[]; label: string; lang?: string }) {
  const serif = useSerif(lang);
  const yearSerif = displaySerif.className;
  const text = milestones.map((m) => m.description ?? m.title);
  return (
    <figure className="relative isolate overflow-hidden rounded-3xl border-s-4 border-accent bg-maroon-50 px-6 py-6 sm:px-8 sm:py-7 dark:bg-forest-950 dark:ring-1 dark:ring-accent/25">
      <span aria-hidden className={cn("pointer-events-none absolute top-3 end-5 -z-10 h-20 text-[7rem] leading-[0.9] text-accent/35 select-none", yearSerif)}>
        &ldquo;
      </span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
        <p className="flex shrink-0 flex-col">
          <span className="text-overline text-maroon-700 uppercase dark:text-forest-100">{label}</span>
          <span className={cn("tabular text-[3.25rem] leading-none font-bold text-forest-800 sm:text-[4rem] dark:text-forest-100", yearSerif)}>{year}</span>
        </p>
        <blockquote lang={lang} className={cn("flex flex-col gap-2 text-body-lg text-pretty text-forest-900 dark:text-grey-50", serif)}>
          {text.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </blockquote>
      </div>
    </figure>
  );
}

/** The milestones timeline: a maroon rule with maroon dots and the year in a green pill. */
/*
 * Desktop (1024px+): the outer cell takes no height of its own (h-0) but stretches to the row, so the
 * history column alone sets the section's height. The card sticks under the header and tab bar, is never
 * taller than that column or the viewport, and scrolls its list inside, fading out at the bottom (extra
 * bottom padding lets the last milestone scroll clear of the fade). Phones and tablets: the full list.
 */
const STICKY_TOP = "lg:top-[calc(var(--header-h)+var(--subnav-h)+1rem)]";
const STICKY_MAX_H = "lg:max-h-[min(100%,calc(100dvh-var(--header-h)-var(--subnav-h)-2rem))]";

export function MilestoneTimeline({ title, milestones, lang }: { title: string; milestones: Milestone[]; lang?: string }) {
  return (
    <div className="lg:h-0 lg:min-h-full">
      <div className={cn("flex flex-col rounded-3xl border border-line bg-surface shadow-sm lg:sticky", STICKY_TOP, STICKY_MAX_H)}>
        <h3 className="inline-flex items-center gap-3 px-6 pt-6 pb-6 text-overline text-forest-900 uppercase sm:px-7 sm:pt-7 dark:text-grey-100">
          <span aria-hidden className="h-0.5 w-8 rounded-full bg-[var(--logo-gold,var(--color-accent))]" />
          {title}
        </h3>
        {/* Focusable, so the list can be scrolled from the keyboard where it scrolls. */}
        <div
          role="region"
          aria-label={title}
          tabIndex={0}
          className="rounded-b-3xl px-6 pb-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-7 sm:pb-7 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pt-1 lg:pb-14 lg:[mask-image:linear-gradient(to_bottom,#000_calc(100%-3.5rem),transparent)] lg:[scrollbar-width:thin]"
        >
          <ol className="relative flex flex-col gap-6 border-s-2 border-forest-100 ps-6 dark:border-accent/35">
            {milestones.map((m) => (
              <li key={`${m.year}-${m.title}`} className="relative flex flex-col items-start gap-1.5">
                <span aria-hidden className="absolute -start-[2.05rem] top-1 size-4 rounded-full border-[3px] border-surface bg-accent ring-2 ring-accent/40" />
                <span className="tabular rounded-full bg-forest-800 px-2.5 py-0.5 text-body-sm leading-6 font-bold text-forest-100 dark:bg-forest-700">{m.year}</span>
                <p className="text-body font-semibold text-fg" lang={lang}>
                  {m.title}
                </p>
                {m.description ? (
                  <p className="text-body-sm text-fg-muted" lang={lang}>
                    {m.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export interface GlanceItem {
  key: string;
  label: string;
  icon: string | null;
  /** A year is shown as written (no grouping, no count-up); counts use the homepage counter. */
  year?: number;
  value?: number;
  suffix?: string | null;
}

/** "At a glance": compact deep-green stat cards in the homepage stats style (maroon icon, white number). */
export function AtAGlance({ title, items, intlLocale }: { title: string; items: GlanceItem[]; intlLocale: string }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-5">
      <h3 className="inline-flex items-center gap-3 text-overline text-forest-900 uppercase dark:text-grey-100">
        <span aria-hidden className="h-0.5 w-8 rounded-full bg-[var(--logo-gold,var(--color-accent))]" />
        {title}
      </h3>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {items.map((item) => {
          const Icon = iconFor(item.icon);
          return (
            <div
              key={item.key}
              className="relative isolate flex flex-col items-center gap-2 overflow-hidden rounded-2xl bg-forest-900 px-3 py-5 text-center shadow-lg shadow-forest-950/15 dark:ring-1 dark:ring-white/10"
            >
              {/* Label first in the markup (read as "Campuses: 2"), shown under the number. */}
              <dt className="order-3 text-body-sm font-medium text-forest-50">{item.label}</dt>
              <dd className="order-2 flex flex-col items-center gap-2">
                <Icon aria-hidden className="size-7 text-white" strokeWidth={1.5} />
                <span className="text-heading-xl leading-none font-bold text-white sm:text-[2rem]">
                  {item.year !== undefined ? (
                    <span className="tabular">{item.year}</span>
                  ) : item.value !== undefined ? (
                    <StatCounter value={item.value} suffix={item.suffix} intlLocale={intlLocale} />
                  ) : null}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/**
 * Vision (deep green, cream text) or mission (cream, green text): an icon, the label and the statement,
 * with a large serif quote mark behind.
 */
export function StatementCard({ tone, label, text, lang, icon }: { tone: "green" | "cream"; label: string; text: string; lang?: string; icon: ReactNode }) {
  const serif = useSerif(lang);
  const green = tone === "green";
  return (
    <div
      className={cn(
        "relative isolate flex h-full flex-col gap-5 overflow-hidden rounded-3xl p-7 sm:p-9",
        green
          ? "bg-forest-900 text-grey-50 shadow-xl shadow-forest-950/20 dark:ring-1 dark:ring-white/10"
          : "bg-grey-100 text-forest-900 ring-1 ring-accent/40 dark:bg-maroon-950 dark:text-grey-50 dark:ring-accent/35",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-4 end-6 -z-10 h-24 text-[8rem] leading-[0.9] select-none sm:end-8",
          green ? "text-accent/25" : "text-accent/45",
          displaySerif.className,
        )}
      >
        &ldquo;
      </span>
      <p className="flex items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-12 items-center justify-center rounded-2xl [&>svg]:size-6",
            green ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-forest-800 text-forest-100",
          )}
        >
          {icon}
        </span>
        <span className={cn("text-overline uppercase", green ? "text-forest-100" : "text-forest-800 dark:text-forest-100")}>{label}</span>
      </p>
      <p className={cn("text-heading-md leading-relaxed font-normal text-pretty", serif)} lang={lang}>
        {text}
      </p>
    </div>
  );
}

/** Core values: an even grid of cards, each with a large icon in a light-green tile. */
export function CoreValues({ title, values, lang }: { title: string; values: { title: string; description: string | null; icon: string | null }[]; lang?: string }) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="inline-flex items-center gap-3 text-overline text-forest-900 uppercase dark:text-grey-100">
        <span aria-hidden className="h-0.5 w-8 rounded-full bg-[var(--logo-gold,var(--color-accent))]" />
        {title}
      </h3>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {values.map((v) => {
          const Icon = iconFor(v.icon);
          return (
            <li key={v.title} className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-5 shadow-xs">
              <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 dark:bg-forest-900 dark:text-forest-200">
                <Icon className="size-8" strokeWidth={1.6} />
              </span>
              <div className="min-w-0" lang={lang}>
                <p className="text-heading-sm text-fg">{v.title}</p>
                {v.description ? <p className="mt-1 text-body-sm text-fg-muted">{v.description}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The motto, centred in a maroon-bordered pill. */
export function Motto({ label, motto, lang }: { label: string; motto: string; lang?: string }) {
  const serif = useSerif(lang);
  return (
    <p className="mx-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border-2 border-accent bg-surface px-6 py-3 text-center shadow-sm sm:px-8">
      <span className="text-overline text-maroon-700 uppercase dark:text-forest-100">{label}</span>
      <span aria-hidden className="hidden h-4 w-px bg-accent sm:block" />
      <span lang={lang} className={cn("text-heading-sm text-forest-900 dark:text-grey-50", serif)}>
        {motto}
      </span>
    </p>
  );
}

/** A principal officer: round portrait with a thin maroon ring, the office, the head and a link. */
export function OfficerCard({ office }: { office: Office }) {
  const locale = useLocale();
  const t = useTranslations("organisation");
  return (
    <article className="group/officer relative flex h-full flex-col items-center gap-3 rounded-3xl border border-line bg-surface p-6 text-center shadow-xs transition-[border-color,box-shadow] hover:border-accent/70 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-full bg-forest-50 ring-2 ring-accent ring-offset-4 ring-offset-surface dark:bg-forest-900">
        {office.headPhoto ? (
          <Image src={office.headPhoto.src} alt={office.headPhoto.alt || (office.headName?.value ?? "")} fill sizes="96px" className="object-cover object-top" />
        ) : office.headName ? (
          <Initials name={office.headName.value} lang={office.headName.lang} className="text-2xl text-forest-700 dark:text-forest-200" />
        ) : (
          <UserRound aria-hidden strokeWidth={1.25} className="absolute inset-x-0 bottom-0 mx-auto size-[80%] text-forest-700 opacity-40 dark:text-forest-200" />
        )}
      </div>
      <h3 className="mt-2 text-heading-sm text-pretty text-fg" lang={langAttr(office.name, locale)}>
        <Link href={office.href} className="outline-none after:absolute after:inset-0 after:rounded-3xl">
          {office.name.value}
        </Link>
      </h3>
      {office.headName ? (
        <p className="flex flex-col text-body-sm text-fg-muted">
          <span className="font-semibold text-fg" lang={langAttr(office.headName, locale)}>
            {office.headName.value}
          </span>
          {office.headDesignation ? <span lang={langAttr(office.headDesignation, locale)}>{office.headDesignation.value}</span> : null}
        </p>
      ) : (
        <p className="text-body-sm text-fg-subtle">{t("headNotPublished")}</p>
      )}
      <span aria-hidden className="mt-auto inline-flex items-center gap-1 pt-1 text-body-sm font-semibold text-primary-text">
        {t("viewOffice")}
        <ArrowRight className="size-4 transition-transform group-hover/officer:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/officer:-translate-x-0.5" />
      </span>
    </article>
  );
}
