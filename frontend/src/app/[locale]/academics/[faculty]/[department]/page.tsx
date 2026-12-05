import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Building2, CalendarDays, CalendarRange, Cog, FlaskConical, GraduationCap, Layers, MapPin, Newspaper, Trophy, UserCheck, Users } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { Link, redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { iconFor } from "@/lib/icons";
import { departmentThemeClass } from "@/lib/department-themes";
import { byNewest } from "@/lib/publications";
import { jsonLd, localePath, pageMetadata, SITE_URL } from "@/lib/seo";
import { blocksToText, withoutLead } from "@/lib/strapi/blocks";
import {
  LEVEL_GROUPS,
  OFFLINE_SLUG,
  academicsHref,
  directoryHref,
  getAcademicIndex,
  getDepartmentDetail,
  getDepartmentMembers,
  displayName,
  langAttr,
  levelGroupOf,
  type LevelGroup,
  departmentLoaded,
} from "@/lib/strapi/academics";
import { getDepartmentSections } from "@/lib/strapi/department";
import { getPosts, newsHref } from "@/lib/strapi/notices";
import { HeroChip } from "@/components/academics/academic-hero";
import {
  AboutStatements,
  AchievementList,
  AlumniList,
  EmptyState,
  GalleryGrid,
  LabGrid,
} from "@/components/academics/department-sections";
import { DepartmentLogoHero, DepartmentStrip, LogoHeroBadge, LogoHeroChip } from "@/components/academics/department-logo-hero";
import { PublicationCard } from "@/components/academics/publication-card";
import { PostCard } from "@/components/notices/post-card";
import { PersonCard, ProgramCard } from "@/components/academics/cards";
import { accentStyle, FacultyArt } from "@/components/academics/faculty-art";
import { ContactDetails, EnglishOnlyNote, FactList, SidePanel, type Fact } from "@/components/academics/panels";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { RichText } from "@/components/ui/rich-text";
import { SectionNav } from "@/components/ui/section-nav";
import { ContentStatusNote } from "@/components/layout/content-status-note";

type Props = PageProps<"/[locale]/academics/[faculty]/[department]">;

/**
 * Every slug that exists at build time is fully prerendered (generateStaticParams). A page published
 * later in Strapi renders on its first visit and is then cached, rather than streaming a generic shell.
 */
export const instant = false;

/**
 * Every department is prerendered, in both languages. [faculty] gets its params from a page (not a
 * layout), so they are not passed down here: this returns both segments for each department.
 */
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale: Locale = hasLocale(routing.locales, params.locale) ? params.locale : routing.defaultLocale;
  const { departments } = await getAcademicIndex(locale);
  return departments.length
    ? departments.map((d) => ({ faculty: d.facultySlug, department: d.slug }))
    : [{ faculty: OFFLINE_SLUG, department: OFFLINE_SLUG }];
}

async function load(params: Props["params"]) {
  const { faculty: facultySlug, department: slug } = await params;
  const locale = await resolveLocale();
  const [index, detail, members, sections, posts] = await Promise.all([
    getAcademicIndex(locale),
    getDepartmentDetail(slug, locale),
    getDepartmentMembers(slug, locale),
    getDepartmentSections(slug, locale),
    getPosts(locale),
  ]);
  const department = index.departments.find((d) => d.slug === slug);
  if (!department || !detail) notFound();
  // The department moved to another faculty: send old links to its current address.
  if (department.facultySlug !== facultySlug) redirect({ href: department.href, locale });
  const faculty = index.faculties.find((f) => f.slug === department.facultySlug);
  if (!faculty) notFound();
  const programs = index.programs.filter((p) => p.departmentSlug === slug);
  const own = posts.filter((p) => p.department?.href === department.href);
  const news = own.filter((p) => p.category !== "event").slice(0, 6);
  const events = own.filter((p) => p.category === "event").slice(0, 6);
  return { locale, department, detail, members, faculty, programs, sections, news, events };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, department, detail } = await load(params);
  return pageMetadata({
    locale,
    path: department.href,
    title: detail.seo.title ?? department.name.value,
    description: detail.seo.description ?? department.summary?.value ?? blocksToText(detail.overview?.value),
    image: detail.seo.image ?? department.image,
    noIndex: detail.seo.noIndex,
  });
}

export default async function DepartmentPage({ params }: Props) {
  const { locale, department, detail, members, faculty, programs, sections, news, events } = await load(params);
  const [t, tCommon, td] = await Promise.all([
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "department" }),
  ]);
  const name = department.name.value;
  const facultyLabel = displayName(faculty, locale);
  const departmentLabel = displayName(department, locale);
  const groups = (Object.keys(LEVEL_GROUPS) as LevelGroup[])
    .map((group) => ({ group, items: programs.filter((p) => levelGroupOf(p.level) === group) }))
    .filter((g) => g.items.length);
  const hasPlaceholders = members.some((m) => m.isPlaceholder);
  const latestAchievement = sections.achievements[0];
  // The head of department first (featured, full width), then everyone in the department's own order.
  const people = [...members].sort((a, b) => Number(b.isHead) - Number(a.isHead));
  // PhD holders: the qualification says so, or the name carries the "Dr." title (most profiles list no degree yet).
  const phdCount = members.filter((m) => /\bph\.?\s?d\b/i.test(m.qualification?.value ?? "") || /^dr\.?\s/i.test(m.name.value)).length;
  const publications = [...sections.publications].sort(byNewest);
  const recentPublications = publications.slice(0, 6);
  const publicationsHref = `${department.href}/publications`;
  // A department with its own logo gets the logo design (split hero, underlined tabs, gear marks, footer strip).
  const logo = detail.logo;
  const marker = logo ? <Cog aria-hidden className="size-3.5 text-(--dept-silver)" /> : undefined;

  // The hero already shows the summary: never open the overview with the same sentence.
  const overview = detail.overview ? withoutLead(detail.overview.value, department.summary?.value) : null;
  // Every section is always there (with an empty state when the department has published nothing),
  // so visitors and editors see the same structure on every department page.
  // The same order as the sections below.
  const nav = [
    { id: "overview", label: td("about") },
    { id: "programs", label: t("programs") },
    { id: "achievements", label: td("achievements") },
    { id: "members", label: t("members") },
    { id: "news", label: td("news") },
    { id: "events", label: td("events") },
    { id: "labs", label: td("labs") },
    { id: "publications", label: td("publications") },
    { id: "gallery", label: td("gallery") },
    { id: "alumni", label: td("alumni") },
    ...(detail.contact ? [{ id: "contact", label: t("contact") }] : []),
  ];

  const facts: Fact[] = [
    {
      icon: Layers,
      label: t("faculty"),
      value: (
        <Link href={faculty.href} className="text-primary-text hover:underline">
          {facultyLabel.value}
        </Link>
      ),
      lang: langAttr(facultyLabel, locale),
    },
    ...(detail.campus ? [{ icon: MapPin, label: t("campus"), value: detail.campus.name.value, lang: langAttr(detail.campus.name, locale) }] : []),
    ...(detail.establishedYear ? [{ icon: CalendarDays, label: t("established"), value: <span className="tabular">{detail.establishedYear}</span> }] : []),
    { icon: GraduationCap, label: t("programs"), value: t("programsCount", { count: programs.length }) },
    { icon: Users, label: t("members"), value: t("membersCount", { count: members.length }) },
    ...(publications.length ? [{ icon: BookOpen, label: td("publications"), value: td("publicationsCount", { count: publications.length }) }] : []),
    ...(sections.labs.length ? [{ icon: FlaskConical, label: td("labs"), value: <span className="tabular">{sections.labs.length}</span> }] : []),
  ];

  const structured = {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    name,
    url: `${SITE_URL}${localePath(department.href, locale)}`,
    description: department.summary?.value,
    parentOrganization: { "@type": "CollegeOrUniversity", name: faculty.name.value, url: `${SITE_URL}${localePath(faculty.href, locale)}` },
    email: detail.contact?.email ?? undefined,
    telephone: detail.contact?.phone ?? undefined,
    address: detail.contact?.address
      ? { "@type": "PostalAddress", streetAddress: detail.contact.address.value, addressRegion: "Khyber Pakhtunkhwa", addressCountry: "PK" }
      : undefined,
  };

  const breadcrumbs = [
    { label: tCommon("home"), href: "/" },
    { label: t("breadcrumb"), href: academicsHref },
    { label: facultyLabel.value, href: faculty.href, lang: langAttr(facultyLabel, locale) },
    { label: departmentLabel.value, lang: langAttr(departmentLabel, locale) },
  ];
  const achievementTitle = latestAchievement ? { value: latestAchievement.title.value, lang: langAttr(latestAchievement.title, locale) } : null;
  // Postgraduate and doctoral programmes share one row (two columns) from 768px.
  const advanced = groups.filter((g) => g.group === "postgraduate" || g.group === "doctoral");
  const programRows = [
    ...groups.filter((g) => g.group === "undergraduate").map((g) => [g]),
    ...(advanced.length ? [advanced] : []),
    ...groups.filter((g) => g.group === "short").map((g) => [g]),
  ];

  return (
    <div style={accentStyle(faculty.accent)} className={logo ? departmentThemeClass(department.slug) : undefined}>
      <ContentStatusNote locale={locale} loaded={() => departmentLoaded(department.slug, locale)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      {logo ? (
        <DepartmentLogoHero
          locale={locale}
          breadcrumbs={breadcrumbs}
          eyebrow={{ value: faculty.name.value, lang: langAttr(faculty.name, locale) }}
          title={name}
          titleLang={langAttr(department.name, locale)}
          intro={department.summary?.value}
          introLang={langAttr(department.summary, locale)}
          logo={logo}
          chips={
            <>
              <LogoHeroChip icon={GraduationCap}>{t("programsCount", { count: programs.length })}</LogoHeroChip>
              <LogoHeroChip icon={Users}>{t("membersCount", { count: members.length })}</LogoHeroChip>
              {phdCount ? <LogoHeroChip icon={UserCheck}>{td("phdCount", { count: phdCount })}</LogoHeroChip> : null}
              {publications.length ? <LogoHeroChip icon={BookOpen}>{td("publicationsCount", { count: publications.length })}</LogoHeroChip> : null}
            </>
          }
          badge={
            achievementTitle ? (
              <LogoHeroBadge icon={Trophy} label={td("latestAchievement")} title={achievementTitle.value} titleLang={achievementTitle.lang} href="#achievements" />
            ) : null
          }
          actions={
            <>
              <a href="#programs" className={buttonVariants({ variant: "primary" })}>
                {td("explorePrograms")}
                <ArrowRight aria-hidden className="rtl:-scale-x-100" />
              </a>
              <a href="#members" className={buttonVariants({ variant: "outline" })}>
                {td("meetFaculty")}
              </a>
            </>
          }
        />
      ) : (
        <PageHero
          locale={locale}
          image={department.image}
          art={<FacultyArt id={`department-${department.slug}`} accent={faculty.accent} icon={iconFor(faculty.icon)} />}
          breadcrumbs={breadcrumbs}
          eyebrow={<span lang={langAttr(facultyLabel, locale)}>{facultyLabel.value}</span>}
          title={name}
          titleLang={langAttr(department.name, locale)}
          intro={department.summary?.value}
          introLang={langAttr(department.summary, locale)}
          meta={
            <>
              <HeroChip icon={GraduationCap}>{t("programsCount", { count: programs.length })}</HeroChip>
              <HeroChip icon={Users}>{t("membersCount", { count: members.length })}</HeroChip>
              {detail.establishedYear ? (
                <HeroChip icon={CalendarDays}>
                  {t("established")} <span className="tabular">{detail.establishedYear}</span>
                </HeroChip>
              ) : null}
              {/* The department's newest achievement (the list is newest first), linking to the Achievements section. */}
              {achievementTitle ? (
                <HeroChip icon={Trophy} href="#achievements">
                  <span className="sr-only">{td("latestAchievement")}: </span>
                  <span lang={achievementTitle.lang} title={achievementTitle.value} className="min-w-0 truncate">
                    {achievementTitle.value}
                  </span>
                </HeroChip>
              ) : null}
            </>
          }
        />
      )}

      {/* Sticky tab bar under the header; it marks the section being read. */}
      <SectionNav label={td("sectionsLabel")} items={nav} variant={logo ? "underline" : "pill"} className="mt-6" />

      {/* One even gap between sections; small bottom padding because the footer's apply card adds its own space. */}
      <Container size="wide" className="grid gap-10 pt-section-sm pb-6 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14">
        <div className="flex min-w-0 flex-col gap-section">
          <section aria-labelledby="overview" className="flex flex-col gap-6">
            <HomeSectionHeader id="overview" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.overview")} title={td("about")} />
            {detail.overview && overview ? (
              <div>
                <EnglishOnlyNote content={detail.overview} />
                <RichText blocks={overview} lang={langAttr(detail.overview, locale)} className="max-w-prose text-body-lg" />
              </div>
            ) : null}
            <AboutStatements detail={detail} departmentName={name} locale={locale} />
            {!overview && !detail.vision && !detail.mission && !detail.headMessage ? (
              <EmptyState locale={locale}>{td("empty.about")}</EmptyState>
            ) : null}
          </section>

          <section aria-labelledby="programs" className="flex flex-col gap-6">
            <HomeSectionHeader id="programs" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.programs")} title={t("programs")} />
            {programRows.length ? (
              <div className="flex flex-col gap-8">
                {programRows.map((row) =>
                  row.length === 1 ? (
                    <div key={row[0].group}>
                      <h3 className="mb-3 text-heading-sm text-fg-muted">{t(`levelGroups.${row[0].group}`)}</h3>
                      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {row[0].items.map((p) => (
                          <li key={p.id}>
                            <ProgramCard program={p} headingLevel="h4" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    // Two columns, each with its heading; the cards stretch to the same height.
                    <div key="advanced" className="grid gap-x-4 gap-y-8 md:grid-cols-2">
                      {row.map(({ group, items }) => (
                        <div key={group} className="flex flex-col">
                          <h3 className="mb-3 text-heading-sm text-fg-muted">{t(`levelGroups.${group}`)}</h3>
                          <ul className="grid flex-1 auto-rows-fr gap-4">
                            {items.map((p) => (
                              <li key={p.id}>
                                <ProgramCard program={p} headingLevel="h4" />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ),
                )}
              </div>
            ) : (
              <p className="text-body text-fg-muted">{t("noPrograms")}</p>
            )}
          </section>

          <section aria-labelledby="achievements" className="flex flex-col gap-6">
            <HomeSectionHeader id="achievements" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.achievements")} title={td("achievements")} />
            <AchievementList achievements={sections.achievements} locale={locale} />
          </section>

          <section aria-labelledby="members" className="flex flex-col gap-6">
            <HomeSectionHeader
              id="members"
              locale={locale}
              size="md"
              marker={marker}
              eyebrow={td("eyebrows.members")}
              title={t("members")}
              action={
                members.length ? (
                  <Link
                    href={{ pathname: directoryHref, query: { department: department.slug } }}
                    className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac hover:underline"
                  >
                    {t("directoryLink")}
                    <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                  </Link>
                ) : null
              }
            />
            {hasPlaceholders ? (
              <p className="rounded-lg border border-accent-text/20 bg-warning-soft px-4 py-3 text-body-sm text-warning-soft-fg">
                {t("placeholderNotice")}
              </p>
            ) : null}
            {people.length ? (
              <ul className="grid gap-4 md:grid-cols-2">
                {people.map((m) => (
                  <li key={m.id} className={m.isHead ? "md:col-span-2" : undefined}>
                    <PersonCard member={m} featured={m.isHead} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-fg-muted">{t("noMembers")}</p>
            )}
          </section>

          <section aria-labelledby="news" className="flex flex-col gap-6">
            <HomeSectionHeader
              id="news"
              locale={locale}
              size="md"
              marker={marker}
              eyebrow={td("eyebrows.news")}
              title={td("news")}
              action={
                <Link href={newsHref} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac hover:underline">
                  {td("allNews")}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              }
            />
            {news.length ? (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {news.map((p) => (
                  <li key={p.id}>
                    <PostCard post={p} headingLevel="h3" />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Newspaper} locale={locale}>
                {td("empty.news")}
              </EmptyState>
            )}
          </section>

          <section aria-labelledby="events" className="flex flex-col gap-6">
            <HomeSectionHeader id="events" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.events")} title={td("events")} />
            {events.length ? (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((p) => (
                  <li key={p.id}>
                    <PostCard post={p} headingLevel="h3" />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={CalendarRange} locale={locale}>
                {td("empty.events")}
              </EmptyState>
            )}
          </section>

          <section aria-labelledby="labs" className="flex flex-col gap-6">
            <HomeSectionHeader id="labs" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.labs")} title={td("labs")} />
            <LabGrid labs={sections.labs} locale={locale} />
          </section>

          <section aria-labelledby="publications" className="flex flex-col gap-6">
            <HomeSectionHeader id="publications" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.publications")} title={td("publications")} />
            {recentPublications.length ? (
              <>
                <ul className="grid gap-4 md:grid-cols-2">
                  {recentPublications.map((p) => (
                    <li key={p.id}>
                      <PublicationCard publication={p} compact />
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href={publicationsHref}
                  variant="outline"
                  className="self-start"
                  trailingIcon={<ArrowRight aria-hidden className="rtl:-scale-x-100" />}
                >
                  {td("viewAllPublications", { count: publications.length })}
                </ButtonLink>
              </>
            ) : (
              <EmptyState icon={BookOpen} locale={locale}>
                {td("empty.publications")}
              </EmptyState>
            )}
          </section>

          <section aria-labelledby="gallery" className="flex flex-col gap-6">
            <HomeSectionHeader id="gallery" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.gallery")} title={td("gallery")} />
            <GalleryGrid photos={sections.gallery} locale={locale} />
          </section>

          <section aria-labelledby="alumni" className="flex flex-col gap-6">
            <HomeSectionHeader id="alumni" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.alumni")} title={td("alumni")} />
            <AlumniList alumni={sections.alumni} locale={locale} />
          </section>

          {detail.contact ? (
            <section aria-labelledby="contact" className="flex flex-col gap-6">
              <HomeSectionHeader id="contact" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.contact")} title={t("contact")} />
              <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <ContactDetails contact={detail.contact} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+var(--subnav-h)+1.5rem)] lg:self-start">
          <SidePanel title={t("atAGlance")} id="glance">
            {logo ? (
              <div className="mb-5 flex items-center gap-3 border-b border-line pb-5">
                <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} sizes="64px" className="size-16 shrink-0" />
                <p lang={langAttr(departmentLabel, locale)} className="text-body-sm font-semibold text-pretty text-fg">
                  {departmentLabel.value}
                </p>
              </div>
            ) : null}
            <FactList facts={facts} />
          </SidePanel>
          <div className="rounded-2xl bg-fac-gradient p-5 text-white sm:p-6">
            <Building2 aria-hidden className="mb-3 size-6 text-forest-100" />
            <p className="text-heading-sm">{t("admissionsInfo")}</p>
            <p className="mt-1.5 mb-4 text-body-sm text-white/85">{t("admissionsText")}</p>
            <ButtonLink href="/admissions" variant="accent" size="sm" trailingIcon={<ArrowRight aria-hidden className="rtl:-scale-x-100" />}>
              {t("admissionsInfo")}
            </ButtonLink>
          </div>
        </aside>
      </Container>

      {logo ? (
        <DepartmentStrip
          logo={logo}
          name={name}
          nameLang={langAttr(department.name, locale)}
          facultyName={faculty.name.value}
          facultyLang={langAttr(faculty.name, locale)}
          links={[
            { href: `${department.href}#programs`, label: t("programs") },
            { href: `${department.href}#members`, label: t("members") },
            { href: publicationsHref, label: td("publications") },
            ...(detail.contact ? [{ href: `${department.href}#contact`, label: t("contact") }] : []),
          ]}
        />
      ) : null}
    </div>
  );
}
