import { ArrowUpRight, BadgeCheck, Briefcase, Database, FileDown, FlaskConical, GraduationCap, Network, Trophy } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import type { ProfileAward, ProfileExperience, ProfileLinks } from "@/lib/strapi/department";

/** `dir` for text in another language: English CV details stay left-to-right on Urdu pages. */
export const dirFor = (lang: Locale | undefined) => (lang === "en" ? "ltr" : lang === "ur" ? "rtl" : undefined);

/* ---------- Tags: research interests, courses ---------- */

export function TagList({ items, lang, label, tone = "fac" }: { items: string[]; lang: Locale; label: string; tone?: "fac" | "accent" }) {
  return (
    <ul aria-label={label} lang={lang} dir={dirFor(lang)} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className={cn(
            "inline-flex min-h-9 max-w-full items-center rounded-full px-3.5 py-1.5 text-body-sm font-medium",
            tone === "fac" ? "bg-fac-soft text-fac" : "border border-line bg-surface text-fg shadow-xs",
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Experience timeline ---------- */

function years(e: ProfileExperience, present: string): string | null {
  if (e.startYear === null) return e.isCurrent ? present : null;
  if (e.isCurrent) return `${e.startYear} – ${present}`;
  if (e.endYear === null || e.endYear === e.startYear) return String(e.startYear);
  return `${e.startYear} – ${e.endYear}`;
}

/** Newest first, the current post in gold, as the qualifications timeline. The CV's own dates sit under each entry. */
export function ExperienceTimeline({ items, lang, present }: { items: ProfileExperience[]; lang: Locale; present: string }) {
  return (
    <ol lang={lang} dir={dirFor(lang)} className="relative flex flex-col gap-4 text-start">
      {items.length > 1 ? <span aria-hidden className="absolute top-6 bottom-6 start-[1.1875rem] w-px bg-line-strong" /> : null}
      {items.map((e, i) => {
        const span = years(e, present);
        const caption = span && e.period && e.period !== span ? e.period : null;
        return (
          <li key={`${e.position}-${e.institution ?? ""}-${i}`} className="relative ps-14">
            <span
              aria-hidden
              className={cn(
                "absolute top-4 start-0 flex size-10 items-center justify-center rounded-full ring-4 ring-canvas",
                e.isCurrent ? "bg-accent text-accent-fg shadow-sm" : "bg-fac-soft text-fac",
              )}
            >
              <Briefcase className={e.isCurrent ? "size-5" : "size-4"} />
            </span>
            <div
              className={cn(
                "rounded-2xl border bg-surface p-5 shadow-xs sm:p-6",
                e.isCurrent ? "border-accent/70 shadow-[0_12px_30px_-20px_rgb(150_110_10/0.55)] ring-1 ring-accent/25" : "border-line",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <h3 className="text-heading-sm font-bold text-fg">{e.position}</h3>
                {span ?? e.period ? (
                  <span
                    className={cn(
                      "tabular inline-flex min-h-7 shrink-0 items-center rounded-full px-3 text-caption font-semibold",
                      e.isCurrent ? "bg-accent-soft text-accent-soft-fg" : "bg-fac-soft text-fac",
                    )}
                  >
                    {span ?? e.period}
                  </span>
                ) : null}
              </div>
              {e.institution ? <p className="mt-1.5 text-body text-fg-muted">{e.institution}</p> : null}
              {caption ? <p className="mt-1 text-caption text-fg-subtle">{caption}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Awards ---------- */

export function AwardList({ items, lang, sourceLabel, newTab }: { items: ProfileAward[]; lang: Locale; sourceLabel: string; newTab: string }) {
  return (
    <ul lang={lang} dir={dirFor(lang)} className="grid gap-4 text-start sm:grid-cols-2">
      {items.map((a) => (
        <li key={`${a.title}-${a.year ?? ""}`} className="flex gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-fg">
            <Trophy className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-body font-semibold text-pretty text-fg">{a.title}</p>
            {a.awardedBy || a.year ? (
              <p className="text-body-sm text-fg-muted">
                {a.awardedBy}
                {a.awardedBy && a.year ? " · " : null}
                {a.year ? <span className="tabular">{a.year}</span> : null}
              </p>
            ) : null}
            {a.sourceUrl ? (
              <a
                href={a.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1 text-caption font-semibold text-fac underline-offset-4 hover:underline"
              >
                {sourceLabel}
                <ArrowUpRight aria-hidden className="size-3.5 rtl:-scale-x-100" />
                <span className="sr-only"> ({newTab})</span>
              </a>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Academic links ---------- */

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export interface AcademicLinkLabels {
  scholar: string;
  orcid: string;
  researchGate: string;
  dblp: string;
  linkedin: string;
  cv: string;
  cvHint: string;
  newTab: string;
}

/** Link cards to the research profiles; the CV last, as a download. Hidden by the page when none is set. */
export function AcademicLinks({ links, labels }: { links: ProfileLinks; labels: AcademicLinkLabels }) {
  const items: { href: string; label: string; hint: string; icon: Icon }[] = [];
  const host = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  };
  const add = (href: string | null, label: string, icon: Icon, hint?: string) => {
    if (href) items.push({ href, label, icon, hint: hint ?? host(href) });
  };
  add(links.scholar, labels.scholar, GraduationCap);
  add(links.orcid, labels.orcid, BadgeCheck, links.orcid?.replace(/^https:\/\/orcid\.org\//, ""));
  add(links.researchGate, labels.researchGate, FlaskConical);
  add(links.dblp, labels.dblp, Database);
  add(links.linkedin, labels.linkedin, Network);
  add(links.cv, labels.cv, FileDown, labels.cvHint);

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ href, label, hint, icon: LinkIcon }) => (
        <li key={href}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-fac hover:shadow-md"
          >
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-fac-soft text-fac">
              <LinkIcon className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body font-semibold text-fg group-hover:text-fac">{label}</span>
              <span lang="en" dir="ltr" className="truncate text-start text-caption text-fg-subtle">
                {hint}
              </span>
            </span>
            <ArrowUpRight aria-hidden className="size-4 shrink-0 text-fg-subtle group-hover:text-fac rtl:-scale-x-100" />
            <span className="sr-only"> ({labels.newTab})</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Quick stats ---------- */

/** Two figures under the name: publications on the profile and years since the first position (when known). */
export function ProfileStats({ stats, label }: { stats: { value: number; label: string }[]; label: string }) {
  if (!stats.length) return null;
  return (
    <dl aria-label={label} className="flex flex-wrap items-stretch justify-center gap-3">
      {stats.map((s) => (
        <div key={s.label} className="flex min-w-36 flex-col-reverse items-center rounded-2xl border border-line bg-canvas px-5 py-3">
          <dt className="text-caption font-medium text-fg-muted">{s.label}</dt>
          <dd className="tabular text-heading-lg font-bold text-forest-900 dark:text-grey-50">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

