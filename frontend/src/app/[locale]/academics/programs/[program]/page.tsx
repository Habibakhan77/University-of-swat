import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CalendarDays,
  Clock,
  Columns3,
  FileDown,
  FileText,
  Info,
  Layers,
  MapPin,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { iconFor } from "@/lib/icons";
import { jsonLd, localePath, pageMetadata, SITE_URL } from "@/lib/seo";
import { blocksToText, withoutLead } from "@/lib/strapi/blocks";
import {
  OFFLINE_SLUG,
  academicsHref,
  getAcademicIndex,
  getDepartmentDetail,
  getProgramDetail,
  displayName,
  langAttr,
  levelGroupOf,
  programsHref,
  programLoaded,
  type SourceLink,
} from "@/lib/strapi/academics";
import { CMS_PORTAL_FALLBACK, getAdmissionsPage } from "@/lib/strapi/admissions";
import { AcademicHero, HeroChip } from "@/components/academics/academic-hero";
import { ProgramCard } from "@/components/academics/cards";
import { accentStyle } from "@/components/academics/faculty-art";
import { EnglishOnlyNote, SidePanel } from "@/components/academics/panels";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { ProgramScheme, isNonCredit, schemeCredits } from "@/components/academics/program-scheme";
import { OfficialNotice } from "@/components/admissions/sections";
import { SmartLink } from "@/components/layout/smart-link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { RichText } from "@/components/ui/rich-text";
import { ContentStatusNote } from "@/components/layout/content-status-note";

type Props = PageProps<"/[locale]/academics/programs/[program]">;

const intlLocale: Record<Locale, string> = { en: "en-PK", ur: "ur-PK" };

/**
 * Every slug that exists at build time is fully prerendered (generateStaticParams). A page published
 * later in Strapi renders on its first visit and is then cached, rather than streaming a generic shell.
 */
export const instant = false;

/** Every program is prerendered (program slugs are shared by both languages). */
export async function generateStaticParams() {
  const { programs } = await getAcademicIndex("en");
  return programs.length ? programs.map((p) => ({ program: p.slug })) : [{ program: OFFLINE_SLUG }];
}

async function load(params: Props["params"]) {
  const { program: slug } = await params;
  const locale = await resolveLocale();
  const [index, detail, admissions] = await Promise.all([getAcademicIndex(locale), getProgramDetail(slug, locale), getAdmissionsPage(locale)]);
  const program = index.programs.find((p) => p.slug === slug);
  if (!program || !detail) notFound();
  const department = index.departments.find((d) => d.slug === program.departmentSlug);
  const faculty = index.faculties.find((f) => f.slug === program.facultySlug);
  if (!department || !faculty) notFound();
  const siblings = index.programs.filter((p) => p.departmentSlug === department.slug && p.slug !== slug);
  return { locale, program, detail, department, faculty, siblings, admissions };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, program, detail } = await load(params);
  return pageMetadata({
    locale,
    path: program.href,
    title: detail.seo.title ?? program.name.value,
    description: detail.seo.description ?? program.summary?.value ?? blocksToText(detail.overview?.value),
    image: detail.seo.image,
    noIndex: detail.seo.noIndex,
  });
}

/** "Source: Fee Structure 2025 (PDF) ↗", linking to the official document. */
function SourceNote({ source, label, fallbackTitle, newTab }: { source: SourceLink; label: string; fallbackTitle: string; newTab: string }) {
  const pdf = /\.pdf($|\?)/i.test(source.href);
  return (
    <p className="text-caption text-fg-muted">
      {label}:{" "}
      <a href={source.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-fac underline-offset-4 hover:underline">
        <span lang={source.title ? "en" : undefined}>{source.title ?? fallbackTitle}</span>
        {pdf ? " (PDF)" : null}
        <ArrowUpRight aria-hidden className="size-3.5" />
        <span className="sr-only"> ({newTab})</span>
      </a>
    </p>
  );
}

/** A key fact tile. */
function FactTile({ icon: Icon, label, children, lang, className }: { icon: LucideIcon; label: string; children: React.ReactNode; lang?: string; className?: string }) {
  return (
    <div className={cn("flex h-full min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface p-4 shadow-xs [&:lang(ur)]:gap-3", className)}>
      <dt className="flex items-center gap-1.5 text-caption font-medium text-fg-muted">
        <Icon aria-hidden className="size-4 shrink-0 text-fac" />
        {label}
      </dt>
      <dd lang={lang} className="text-body-lg font-semibold text-pretty text-fg not-[:lang(ur)]:leading-snug">
        {children}
      </dd>
    </div>
  );
}

export default async function ProgramPage({ params }: Props) {
  const { locale, program, detail, department, faculty, siblings, admissions } = await load(params);
  const [t, tCommon, tAdm, departmentDetail] = await Promise.all([
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "admissions" }),
    getDepartmentDetail(department.slug, locale),
  ]);
  // No official figures in Strapi: point to the advertisement and the portal, never a guess.
  const noticeProps = {
    notice: admissions?.notice ?? null,
    advertisement: admissions?.advertisement ?? null,
    fallback: {
      title: tAdm("notice.title"),
      text: tAdm("notice.text"),
      portal: tAdm("notice.portal"),
      portalHref: admissions?.apply?.action?.href ?? CMS_PORTAL_FALLBACK,
    },
  };
  const money = new Intl.NumberFormat(intlLocale[locale], { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
  const levelLabel = t(`levels.${program.level}`);
  // The hero already shows the summary: never open the overview with the same sentence.
  const overview = detail.overview ? withoutLead(detail.overview.value, program.summary?.value) : null;
  const campus = detail.campus ?? departmentDetail?.campus ?? null;
  const newTab = tCommon("opensInNewTab");

  // Total credit hours: the program's own figure, else the scheme's sum when every course has a figure.
  const creditHours = program.creditHours ?? schemeCredits(detail.scheme);
  // Theory-lab figures ("3-1") or non-credit courses: explain how the scheme counts.
  const schemeNeedsNote = detail.scheme.some((s) => s.courses.some((c) => isNonCredit(c) || /^\s*\d+\s*-\s*\d+\s*$/.test(c.creditHours ?? "")));
  // Key facts in one row: duration, credit hours (when known), department, campus.
  const factCount = [program.durationYears, creditHours, true, campus].filter(Boolean).length;

  const feeTotal = detail.feeBreakdown.reduce((sum, f) => sum + f.amount, 0);
  const departmentLabel = displayName(department, locale);
  const facultyLabel = displayName(faculty, locale);

  // Apply: the program's own link while admissions are open, else the university's online application.
  const applyAction =
    program.isAdmissionOpen && detail.apply
      ? { href: detail.apply.href, external: detail.apply.external, label: t("applyNow") }
      : admissions?.apply?.action
        ? { href: admissions.apply.action.href, external: admissions.apply.action.external, label: t("applyOnline") }
        : { href: CMS_PORTAL_FALLBACK, external: true, label: t("applyOnline") };
  // The official scheme file (PDF or spreadsheet) goes in Downloads too.
  const schemeFileType = detail.schemeSource?.href.match(/\.(pdf|xlsx?|docx?)($|\?)/i)?.[1].toUpperCase() ?? null;
  const schemeFile = schemeFileType ? detail.schemeSource : null;

  const structured = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: program.name.value,
    description: program.summary?.value,
    url: `${SITE_URL}${localePath(program.href, locale)}`,
    educationalCredentialAwarded: levelLabel,
    numberOfCredits: creditHours ?? undefined,
    timeToComplete: program.durationYears ? `P${program.durationYears}Y` : undefined,
    provider: { "@type": "CollegeOrUniversity", name: department.name.value, url: `${SITE_URL}${localePath(department.href, locale)}` },
  };

  return (
    <div style={accentStyle(faculty.accent)}>
      <ContentStatusNote locale={locale} loaded={() => programLoaded(program.slug, locale)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <AcademicHero
        detail
        id={`program-${program.slug}`}
        accent={faculty.accent}
        icon={iconFor(faculty.icon)}
        breadcrumbs={[
          { label: tCommon("home"), href: "/" },
          { label: t("breadcrumb"), href: academicsHref },
          { label: facultyLabel.value, href: faculty.href, lang: langAttr(facultyLabel, locale) },
          { label: departmentLabel.value, href: department.href, lang: langAttr(departmentLabel, locale) },
          { label: program.name.value, lang: langAttr(program.name, locale) },
        ]}
        eyebrow={`${t(`levelGroups.${levelGroupOf(program.level)}`)} · ${levelLabel}`}
        title={program.name.value}
        titleLang={langAttr(program.name, locale)}
        summary={program.summary?.value}
        summaryLang={langAttr(program.summary, locale)}
        meta={
          <>
            {program.isAdmissionOpen ? (
              <Badge tone="success" dot pulse>
                {t("admissionsOpen")}
              </Badge>
            ) : null}
            {program.shift ? <HeroChip icon={Sun}>{t(`shifts.${program.shift}`)}</HeroChip> : null}
            {program.studyMode ? <HeroChip icon={CalendarDays}>{t(`studyModes.${program.studyMode}`)}</HeroChip> : null}
          </>
        }
        actions={
          <ButtonLink
            href={{ pathname: programsHref, query: { compare: program.slug, faculty: faculty.slug } }}
            variant="outline"
            leadingIcon={<Columns3 aria-hidden />}
            className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
          >
            {t("compare.withOthers")}
          </ButtonLink>
        }
      />

      <Container className="grid gap-10 pt-8 pb-section lg:grid-cols-3 lg:gap-8">
        <div className="flex min-w-0 flex-col gap-section-sm lg:col-span-2">
          {/* Key facts: only what is known. */}
          <section aria-labelledby="key-facts">
            <h2 id="key-facts" className="sr-only">
              {t("keyFacts")}
            </h2>
            <dl className={cn("grid grid-cols-2 gap-3", factCount === 4 ? "md:grid-cols-[0.9fr_0.9fr_1.2fr_1fr]" : factCount === 3 ? "md:grid-cols-3" : null)}>
              {program.durationYears ? (
                <FactTile icon={Clock} label={t("durationLabel")}>
                  {t("duration", { years: program.durationYears })}
                  {program.semesters ? <span className="block text-body-sm font-normal text-fg-muted">{t("semesters", { count: program.semesters })}</span> : null}
                </FactTile>
              ) : null}
              {creditHours ? (
                <FactTile icon={BookOpenCheck} label={t("totalCreditHours")}>
                  <span className="tabular">{creditHours}</span>
                </FactTile>
              ) : null}
              <FactTile icon={Layers} label={t("department")} lang={langAttr(department.name, locale)} className="max-md:col-span-2">
                {/* Short name so the tile stays at one or two lines; the full name is the tooltip. */}
                <Link href={department.href} title={department.name.value} className="hover:text-fac hover:underline">
                  {shortDepartmentName(department.name.value)}
                </Link>
              </FactTile>
              {campus ? (
                <FactTile icon={MapPin} label={t("campus")} lang={langAttr(campus.name, locale)} className="max-md:col-span-2">
                  {campus.name.value}
                </FactTile>
              ) : null}
            </dl>
          </section>

          {detail.overview && overview ? (
            <section aria-labelledby="overview">
              <ProgramSectionHeader id="overview" locale={locale} eyebrow={t("eyebrows.program")} title={t("overview")} />
              <EnglishOnlyNote content={detail.overview} />
              <RichText blocks={overview} lang={langAttr(detail.overview, locale)} className="text-body-lg" />
            </section>
          ) : null}

          <section aria-labelledby="eligibility">
            <ProgramSectionHeader id="eligibility" locale={locale} eyebrow={t("eyebrows.eligibility")} title={t("eligibility")} />
            {detail.eligibility ? (
              <div className="flex flex-col gap-3">
                <EnglishOnlyNote content={detail.eligibility} />
                <div className="rounded-2xl border-s-4 border-fac bg-fac-soft p-5 sm:p-6">
                  <RichText blocks={detail.eligibility.value} lang={langAttr(detail.eligibility, locale)} className="text-fg" />
                </div>
                {detail.eligibilitySource ? (
                  <SourceNote source={detail.eligibilitySource} label={t("source")} fallbackTitle={t("eligibilitySourceTitle")} newTab={newTab} />
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <OfficialNotice {...noticeProps} />
                <Link href="/admissions#eligibility" className="inline-flex items-center gap-1.5 self-start text-body-sm font-semibold text-primary-text hover:underline">
                  {t("eligibilityAdvertised")}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </div>
            )}
          </section>

          <section aria-labelledby="fees">
            <ProgramSectionHeader id="fees" locale={locale} eyebrow={t("eyebrows.fees")} title={t("feeStructure")} />
            {detail.feeBreakdown.length ? (
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
                  <table className="w-full text-body-sm">
                    <caption className="sr-only">{t("feeCaption", { program: program.name.value })}</caption>
                    <thead className="bg-surface-sunken text-fg-muted">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-start font-semibold sm:px-6">
                          {t("feeItem")}
                        </th>
                        <th scope="col" className="px-4 py-3 text-end font-semibold sm:px-6">
                          {t("amount")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {detail.feeBreakdown.map((item, i) => (
                        <tr key={i}>
                          <th scope="row" className="px-4 py-3 text-start font-medium text-fg sm:px-6" lang={langAttr(item.label, locale)}>
                            {item.label.value}
                            {item.note ? <span className="block text-caption font-normal text-fg-subtle">{item.note}</span> : null}
                          </th>
                          <td className="tabular px-4 py-3 text-end text-fg sm:px-6">{money.format(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                    {detail.feeBreakdown.length > 1 ? (
                      <tfoot className="border-t-2 border-line-strong bg-fac-soft/50">
                        <tr>
                          <th scope="row" className="px-4 py-3 text-start font-semibold text-fg sm:px-6">
                            {t("feeTotal", { count: detail.feeBreakdown.length })}
                          </th>
                          <td className="tabular px-4 py-3 text-end font-bold text-fg sm:px-6">{money.format(feeTotal)}</td>
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                </div>
                {detail.feeSource ? <SourceNote source={detail.feeSource} label={t("source")} fallbackTitle={t("feeSourceTitle")} newTab={newTab} /> : null}
                <p className="flex items-start gap-2 text-caption text-fg-muted">
                  <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-fac" />
                  {t("feesMayChange")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-body-sm text-fg-muted">{t("feesNotListed")}</p>
                <Link href="/admissions#fees" className="inline-flex items-center gap-1.5 self-start text-body-sm font-semibold text-primary-text hover:underline">
                  {t("feesPending")}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </div>
            )}
          </section>

          {detail.scheme.length ? (
            <section aria-labelledby="scheme" className="flex flex-col">
              <ProgramSectionHeader id="scheme" locale={locale} eyebrow={t("eyebrows.scheme")} title={t("schemeOfStudies")} />
              <ProgramScheme
                semesters={detail.scheme}
                labelLang={locale}
                labels={{
                  semester: (n) => t("semesterN", { n }),
                  courses: (count) => t("courseCount", { count }),
                  credits: (count) => t("creditHours", { count }),
                  code: t("courseCode"),
                  title: t("courseTitle"),
                  creditHours: t("creditHoursShort"),
                  nonCredit: t("nonCredit"),
                }}
              />
              {schemeNeedsNote ? (
                <p className="mt-3 flex items-start gap-2 text-caption text-fg-muted">
                  <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-fac" />
                  {t("schemeCreditNote")}
                </p>
              ) : null}
              {detail.schemeSource ? (
                <div className="mt-3">
                  <SourceNote source={detail.schemeSource} label={t("source")} fallbackTitle={t("schemeSourceTitle")} newTab={newTab} />
                </div>
              ) : null}
            </section>
          ) : null}

          {siblings.length ? (
            <section aria-labelledby="related">
              <ProgramSectionHeader id="related" locale={locale} eyebrow={t("eyebrows.related")} title={t("relatedPrograms")} />
              <ul className="grid gap-4 sm:grid-cols-2">
                {siblings.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <ProgramCard program={p} />
                  </li>
                ))}
              </ul>
              <Link
                href={{ pathname: programsHref, query: { department: department.slug } }}
                className="mt-4 inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac hover:underline"
              >
                {t("browseDepartmentPrograms", { count: siblings.length + 1 })}
                <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
              </Link>
            </section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section aria-labelledby="ready-to-apply" className="relative isolate overflow-hidden rounded-2xl bg-forest-700 p-5 text-white shadow-sm">
            <h2 id="ready-to-apply" className="text-heading-sm font-bold">
              {t("readyToApply")}
            </h2>
            <p className="mt-2 text-body-sm text-white/85">{program.isAdmissionOpen ? t("readyToApplyOpen") : t("readyToApplyText")}</p>
            <div className="mt-4 flex flex-col gap-2">
              {applyAction.external ? (
                <SmartLink
                  href={applyAction.href}
                  external
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-body-sm font-semibold text-forest-800 shadow-sm transition-colors hover:bg-grey-50"
                >
                  {applyAction.label}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </SmartLink>
              ) : (
                <Link
                  href={applyAction.href}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-body-sm font-semibold text-forest-800 shadow-sm transition-colors hover:bg-grey-50"
                >
                  {applyAction.label}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              )}
              <Link
                href="/admissions#dates"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/40 px-5 text-body-sm font-semibold text-white hover:border-white hover:bg-white/10"
              >
                <CalendarDays aria-hidden className="size-4" />
                {t("admissionDates")}
              </Link>
            </div>
          </section>

          {schemeFile || detail.downloads.length ? (
            <SidePanel title={t("downloadsTitle")} id="program-downloads">
              <ul className="flex flex-col gap-2">
                {schemeFile ? (
                  <li>
                    <DownloadRow href={schemeFile.href} title={schemeFile.title ?? t("schemeSourceTitle")} meta={schemeFileType ?? "PDF"} newTab={newTab} titleLang={schemeFile.title ? "en" : undefined} />
                  </li>
                ) : null}
                {detail.downloads
                  .filter((d) => d.href !== schemeFile?.href)
                  .map((d) => (
                    <li key={d.id}>
                      {d.officeOnly ? (
                        <OfficeOnlyRow title={d.title.value} titleLang={langAttr(d.title, locale)} note={tCommon("officeOnlyFile")} />
                      ) : (
                      <DownloadRow
                        href={d.href}
                        title={d.title.value}
                        titleLang={langAttr(d.title, locale)}
                        meta={`PDF${d.sizeKb ? ` · ${d.sizeKb} KB` : ""}`}
                        newTab={newTab}
                        sample={d.isPlaceholder ? t("sampleFile") : undefined}
                      />
                      )}
                    </li>
                  ))}
              </ul>
            </SidePanel>
          ) : null}

          <SidePanel title={t("offeredBy")} id="offered-by">
            <Link href={department.href} className="group flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fac-soft text-fac">
                <Layers aria-hidden className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span lang={langAttr(department.name, locale)} className="text-body-sm font-semibold text-fg group-hover:text-fac group-hover:underline">
                  {department.name.value}
                </span>
                <span lang={langAttr(faculty.name, locale)} className="text-caption text-fg-subtle">
                  {faculty.name.value}
                </span>
              </span>
            </Link>
          </SidePanel>
        </aside>
      </Container>
    </div>
  );
}

function DownloadRow({ href, title, titleLang, meta, newTab, sample }: { href: string; title: string; titleLang?: string; meta: string; newTab: string; sample?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("group flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-fac hover:bg-fac-soft")}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fac-soft text-fac">
        {sample ? <FileText aria-hidden className="size-5" /> : <FileDown aria-hidden className="size-5" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span lang={titleLang} className="text-body-sm font-semibold text-fg group-hover:text-fac">
          {title}
        </span>
        <span dir="ltr" className="flex flex-wrap items-center gap-2 self-start text-caption text-fg-subtle">
          {meta}
          {sample ? (
            <Badge tone="warning" size="sm" uppercase>
              {sample}
            </Badge>
          ) : null}
        </span>
      </span>
      <span className="sr-only">{newTab}</span>
    </a>
  );
}

/** Preview only: a file with no copy and no known original address, so no link. */
function OfficeOnlyRow({ title, titleLang, note }: { title: string; titleLang?: string; note: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fac-soft text-fac">
        <FileText aria-hidden className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span lang={titleLang} className="text-body-sm font-semibold text-fg">
          {title}
        </span>
        <span className="text-caption text-fg-subtle">{note}</span>
      </span>
    </div>
  );
}

/** Section header as on the department pages (gold rule, eyebrow, 32px title), with room before the content. */
function ProgramSectionHeader(props: { id: string; locale: Locale; eyebrow: string; title: string }) {
  return (
    <div className="mb-6">
      <HomeSectionHeader size="md" {...props} />
    </div>
  );
}

/**
 * "Department of Computer and Software Technology" → "Computer & Software Technology" (Urdu: drops "شعبہ"),
 * so the key-facts tile stays short. Names that do not start that way are kept as they are.
 */
function shortDepartmentName(name: string): string {
  const stripped = name
    .replace(/^(the\s+)?department\s+(of|for)\s+/i, "")
    .replace(/^شعبہ\s+/, "")
    .replace(/\s+and\s+/gi, " & ");
  return stripped || name;
}
