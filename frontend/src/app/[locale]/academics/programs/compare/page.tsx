import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowRight, Columns3, X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { blocksToText } from "@/lib/strapi/blocks";
import {
  academicsHref,
  getAcademicIndex,
  getProgramDetail,
  langAttr,
  programsCompareHref,
  programsHref,
  type ProgramDetail,
  type ProgramSummary,
} from "@/lib/strapi/academics";
import { AcademicHero } from "@/components/academics/academic-hero";
import { creditValue } from "@/components/academics/program-scheme";
import { EmptyState } from "@/components/academics/program-explorer";
import { Container } from "@/components/ui/container";

const MAX = 3;
const intlLocale: Record<Locale, string> = { en: "en-PK", ur: "ur-PK" };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "academics" });
  // A tool page whose content depends on the query string: kept out of search results.
  return pageMetadata({ locale, path: programsCompareHref, title: t("compare.title"), description: t("compare.intro"), noIndex: true });
}

/** Programs side by side (?programs=a,b,c), from the same Strapi data as the program pages. */
export default async function ComparePage({ searchParams }: PageProps<"/[locale]/academics/programs/compare">) {
  const locale = await resolveLocale();
  const [t, tCommon] = await Promise.all([getTranslations({ locale, namespace: "academics" }), getTranslations({ locale, namespace: "common" })]);
  return (
    <>
      <AcademicHero
        compact
        id="compare"
        accent="green"
        icon={Columns3}
        breadcrumbs={[
          { label: tCommon("home"), href: "/" },
          { label: t("breadcrumb"), href: academicsHref },
          { label: t("programsTitle"), href: programsHref },
          { label: t("compare.title") },
        ]}
        eyebrow={t("programsTitle")}
        title={t("compare.title")}
        summary={t("compare.intro")}
      />
      <Container size="wide" className="py-section-sm">
        <Suspense fallback={<p className="text-body-sm text-fg-muted">{t("compare.loading")}</p>}>
          <Comparison searchParams={searchParams} locale={locale} />
        </Suspense>
      </Container>
    </>
  );
}

async function Comparison({ searchParams, locale }: Pick<PageProps<"/[locale]/academics/programs/compare">, "searchParams"> & { locale: Locale }) {
  const raw = (await searchParams).programs;
  const requested = [...new Set((Array.isArray(raw) ? raw.join(",") : (raw ?? "")).split(",").map((s) => s.trim()).filter(Boolean))];
  const [t, index] = await Promise.all([getTranslations({ locale, namespace: "academics" }), getAcademicIndex(locale)]);
  const summaries = requested.flatMap((slug) => index.programs.find((p) => p.slug === slug) ?? []).slice(0, MAX);
  const details = await Promise.all(summaries.map((p) => getProgramDetail(p.slug, locale)));
  const programs = summaries.flatMap((summary, i): { summary: ProgramSummary; detail: ProgramDetail }[] => {
    const detail = details[i];
    return detail ? [{ summary, detail }] : [];
  });

  if (programs.length < 2) {
    return (
      <div className="flex flex-col items-center gap-6">
        <EmptyState title={t("compare.emptyTitle")} hint={t("compare.emptyHint", { max: MAX })} />
        <Link
          href={{ pathname: programsHref, query: programs.length ? { compare: programs[0].summary.slug } : {} }}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-forest-700 px-5 text-body-sm font-semibold text-white hover:bg-forest-800 dark:bg-forest-600"
        >
          {t("compare.choose")}
          <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      </div>
    );
  }

  const money = new Intl.NumberFormat(intlLocale[locale], { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
  const deptOf = (p: ProgramSummary) => index.departments.find((d) => d.slug === p.departmentSlug);
  const slugs = programs.map((p) => p.summary.slug);
  const without = (slug: string) => slugs.filter((s) => s !== slug).join(",");
  const dash = <span className="text-fg-subtle">—</span>;

  const credits = ({ summary, detail }: { summary: ProgramSummary; detail: ProgramDetail }) => {
    if (summary.creditHours) return summary.creditHours;
    const values = detail.scheme.flatMap((s) => s.courses.map((c) => creditValue(c.creditHours)));
    return values.length && values.every((v): v is number => v !== null) ? values.reduce((a, b) => a + b, 0) : null;
  };

  const rows: { key: string; label: string; cell: (p: { summary: ProgramSummary; detail: ProgramDetail }) => React.ReactNode }[] = [
    { key: "level", label: t("levelLabel"), cell: ({ summary }) => t(`levels.${summary.level}`) },
    {
      key: "department",
      label: t("department"),
      cell: ({ summary }) => {
        const d = deptOf(summary);
        return d ? (
          <Link href={d.href} lang={langAttr(d.name, locale)} className="hover:text-fac hover:underline">
            {d.name.value}
          </Link>
        ) : (
          dash
        );
      },
    },
    {
      key: "duration",
      label: t("durationLabel"),
      cell: ({ summary }) =>
        summary.durationYears ? (
          <>
            {t("duration", { years: summary.durationYears })}
            {summary.semesters ? <span className="block text-caption text-fg-muted">{t("semesters", { count: summary.semesters })}</span> : null}
          </>
        ) : (
          dash
        ),
    },
    { key: "credits", label: t("totalCreditHours"), cell: (p) => (credits(p) ? <span className="tabular">{credits(p)}</span> : dash) },
    {
      key: "fee",
      label: t("compare.fee"),
      cell: ({ detail }) =>
        detail.feeBreakdown.length ? (
          <div className="flex flex-col gap-1">
            <span>
              <span className="text-caption text-fg-muted">{t("compare.firstSemester")}: </span>
              <span className="tabular font-semibold">{money.format(detail.feeBreakdown[0].amount)}</span>
            </span>
            {detail.feeBreakdown.length > 1 ? (
              <span>
                <span className="text-caption text-fg-muted">{t("feeTotal", { count: detail.feeBreakdown.length })}: </span>
                <span className="tabular">{money.format(detail.feeBreakdown.reduce((a, f) => a + f.amount, 0))}</span>
              </span>
            ) : null}
            {detail.feeSource ? <SourceLink href={detail.feeSource.href} label={detail.feeSource.title ?? t("feeSourceTitle")} newTab={t("compare.newTab")} /> : null}
          </div>
        ) : (
          <span className="text-body-sm text-fg-muted">{t("compare.notListed")}</span>
        ),
    },
    {
      key: "eligibility",
      label: t("eligibility"),
      cell: ({ detail }) =>
        detail.eligibility ? (
          <div className="flex flex-col gap-1">
            <p lang={langAttr(detail.eligibility, locale)}>{blocksToText(detail.eligibility.value)}</p>
            {detail.eligibilitySource ? (
              <SourceLink href={detail.eligibilitySource.href} label={t("eligibilitySourceTitle")} newTab={t("compare.newTab")} />
            ) : null}
          </div>
        ) : (
          <span className="text-body-sm text-fg-muted">{t("compare.notListed")}</span>
        ),
    },
    {
      key: "courses",
      label: t("compare.keyCourses"),
      cell: ({ detail }) =>
        detail.keyCourses?.value.length ? (
          <ul lang={langAttr(detail.keyCourses, locale)} className="flex flex-wrap gap-1.5">
            {detail.keyCourses.value.map((c) => (
              <li key={c} className="rounded-full bg-fac-soft px-2.5 py-0.5 text-caption font-medium text-fac">
                {c}
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-body-sm text-fg-muted">{t("compare.notListed")}</span>
        ),
    },
    {
      key: "campus",
      label: t("campus"),
      cell: ({ detail }) => (detail.campus ? <span lang={langAttr(detail.campus.name, locale)}>{detail.campus.name.value}</span> : dash),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-fg-muted">{t("compare.comparing", { count: programs.length })}</p>
        <Link href={{ pathname: programsHref, query: { compare: slugs.join(",") } }} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac hover:underline">
          {t("compare.change")}
          <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      </div>
      <div className="relative overflow-x-auto rounded-2xl border border-line bg-surface shadow-xs" tabIndex={0} role="region" aria-label={t("compare.title")}>
        <table className="w-full min-w-[44rem] table-fixed border-collapse text-body-sm">
          <caption className="sr-only">{t("compare.caption")}</caption>
          <colgroup>
            <col className="w-40" />
          </colgroup>
          <thead>
            <tr className="border-b border-line">
              <td className="sticky start-0 z-10 bg-surface" />
              {programs.map(({ summary }) => (
                <th key={summary.slug} scope="col" className="px-4 py-4 text-start align-top sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={summary.href} lang={langAttr(summary.name, locale)} className="text-heading-sm font-bold text-fg hover:text-fac hover:underline">
                      {summary.name.value}
                    </Link>
                    {programs.length > 2 ? (
                      <Link
                        href={{ pathname: programsCompareHref, query: { programs: without(summary.slug) } }}
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-fg-subtle hover:bg-fac-soft hover:text-fac"
                      >
                        <X aria-hidden className="size-4" />
                        <span className="sr-only">
                          {t("compare.remove")}: {summary.name.value}
                        </span>
                      </Link>
                    ) : null}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.key} className="align-top">
                <th scope="row" className="sticky start-0 z-10 bg-surface-sunken px-4 py-4 text-start text-caption font-semibold text-fg-muted sm:px-6">
                  {row.label}
                </th>
                {programs.map((p) => (
                  <td key={p.summary.slug} className="px-4 py-4 text-fg sm:px-6">
                    {row.cell(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-caption text-fg-muted">{t("feesMayChange")}</p>
    </div>
  );
}

function SourceLink({ href, label, newTab }: { href: string; label: string; newTab: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-caption font-semibold text-fac underline-offset-4 hover:underline">
      {label}
      {/\.pdf($|\?)/i.test(href) ? " (PDF)" : null}
      <span className="sr-only"> ({newTab})</span>
    </a>
  );
}
