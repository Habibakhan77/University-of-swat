import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Building2, CalendarDays, Cog, FlaskConical, GraduationCap, Layers, MapPin, Trophy, Users } from "lucide-react";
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
import { getPostPage, newsHref } from "@/lib/strapi/notices";
import { HeroChip } from "@/components/academics/academic-hero";
import {
  AboutStatements,
  AchievementList,
  AlumniList,
  GalleryGrid,
  LabGrid,
} from "@/components/academics/department-sections";
import { DepartmentStrip, HeroLogo } from "@/components/academics/department-logo";
import { PublicationCard } from "@/components/academics/publication-card";
import { PostCard } from "@/components/notices/post-card";
import { BalancedGrid } from "@/components/ui/balanced-grid";
import { ClientMessages } from "@/i18n/client-messages";
import { PersonCard, ProgramCard } from "@/components/academics/cards";
import { accentStyle, FacultyArt } from "@/components/academics/faculty-art";
import { ContactDetails, EnglishOnlyNote, FactList, SidePanel, type Fact } from "@/components/academics/panels";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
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
  const [index, detail, members, sections, newsPage, eventsPage] = await Promise.all([
    getAcademicIndex(locale),
    getDepartmentDetail(slug, locale),
    getDepartmentMembers(slug, locale),
    getDepartmentSections(slug, locale),
    // Only this department's six newest of each, asked from Strapi.
    getPostPage(locale, { department: slug, notCategory: "event" }, 1, 6),
    getPostPage(locale, { department: slug, category: "event" }, 1, 6),
  ]);
  const department = index.departments.find((d) => d.slug === slug);
  if (!department || !detail) notFound();
  // The department moved to another faculty: send old links to its current address.
  if (department.facultySlug !== facultySlug) redirect({ href: department.href, locale });
  const faculty = index.faculties.find((f) => f.slug === department.facultySlug);
  if (!faculty) notFound();
  const programs = index.programs.filter((p) => p.departmentSlug === slug);
  const news = newsPage.items;
  const events = eventsPage.items;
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
  // Counted and shown as people: real profiles. A department with only sample (placeholder) profiles shows a
  // one-line note instead of sample cards; mixed lists keep their badged samples so editors still see them.
  const realMembers = members.filter((m) => !m.isPlaceholder);
  const onlyPlaceholders = realMembers.length === 0;
  const latestAchievement = sections.achievements[0];
  // The head of department first (featured, full width), then everyone in the department's own order.
  const people = onlyPlaceholders ? [] : [...members].sort((a, b) => Number(b.isHead) - Number(a.isHead));
  const publications = [...sections.publications].sort(byNewest);
  const recentPublications = publications.slice(0, 6);
  const publicationsHref = `${department.href}/publications`;
  // A department with its own logo shows it in the hero corner, and gets underlined tabs, gear marks and a footer strip.
  const logo = detail.logo;
  const marker = logo ? <Cog aria-hidden className="size-3.5 text-(--dept-silver)" /> : undefined;

  // Postgraduate and doctoral programmes share one row (two columns) from 768px.
  const advanced = groups.filter((g) => g.group === "postgraduate" || g.group === "doctoral");
  /** Header-to-content spacing inside a section. */
  const sectionClass = "flex flex-col gap-5";
  const programRows = [
    ...groups.filter((g) => g.group === "undergraduate").map((g) => [g]),
    ...(advanced.length ? [advanced] : []),
    ...groups.filter((g) => g.group === "short").map((g) => [g]),
  ];
  // The hero already shows the summary: never open the overview with the same sentence.
  const overview = detail.overview ? withoutLead(detail.overview.value, department.summary?.value) : null;
  // A section (and its tab) appears only once the department has published something for it, so no page is
  // a column of "nothing yet" boxes. Editors add entries in Strapi and the section appears on publish.
  const has = {
    overview: Boolean(overview) || Boolean(detail.vision || detail.mission || detail.objectives || detail.headMessage),
    programs: programRows.length > 0,
    achievements: sections.achievements.length > 0,
    members: members.length > 0,
    news: news.length > 0,
    events: events.length > 0,
    labs: sections.labs.length > 0,
    publications: publications.length > 0,
    gallery: sections.gallery.length > 0,
    alumni: sections.alumni.length > 0,
    contact: Boolean(detail.contact),
  };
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
    { id: "contact", label: t("contact") },
  ].filter((item) => has[item.id as keyof typeof has]);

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
    ...(programs.length ? [{ icon: GraduationCap, label: t("programs"), value: t("programsCount", { count: programs.length }) }] : []),
    ...(realMembers.length ? [{ icon: Users, label: t("members"), value: t("membersCount", { count: realMembers.length }) }] : []),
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

  return (
    <div style={accentStyle(faculty.accent)} className={logo ? departmentThemeClass(department.slug) : undefined}>
      <ContentStatusNote locale={locale} loaded={() => departmentLoaded(department.slug, locale)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <PageHero
        size="detail"
        width="content"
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
            {programs.length ? <HeroChip icon={GraduationCap}>{t("programsCount", { count: programs.length })}</HeroChip> : null}
            {realMembers.length ? <HeroChip icon={Users}>{t("membersCount", { count: realMembers.length })}</HeroChip> : null}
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
        corner={logo ? <HeroLogo logo={logo} /> : undefined}
      />

      {/* Sticky tab bar under the header; it marks the section being read. */}
      <SectionNav label={td("sectionsLabel")} items={nav} variant={logo ? "underline" : "pill"} width="content" className="mt-6" />

      {/* Sections 56px apart (40px on phones); small bottom padding because the footer's apply card adds its own space. */}
      <Container className="flex flex-col gap-10 pt-8 pb-6 sm:pb-8 lg:gap-14">
        {/* About and Programs with "At a glance" beside them; the sidebar stays in view only while they are. */}
        <div className="grid gap-10 lg:grid-cols-3 lg:gap-8">
          <div className="flex min-w-0 flex-col gap-10 lg:col-span-2 lg:gap-14">
            {has.overview ? (
              <section aria-labelledby="overview" className={sectionClass}>
                <HomeSectionHeader id="overview" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.overview")} title={td("about")} />
                {detail.overview && overview ? (
                  <div>
                    <EnglishOnlyNote content={detail.overview} />
                    <RichText blocks={overview} lang={langAttr(detail.overview, locale)} className="text-body-lg" />
                  </div>
                ) : null}
                <AboutStatements detail={detail} departmentName={name} locale={locale} />
              </section>
            ) : null}

            {has.programs ? (
              <section aria-labelledby="programs" className={sectionClass}>
                <HomeSectionHeader id="programs" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.programs")} title={t("programs")} />
                <div className="flex flex-col gap-6">
                  {programRows.map((row) =>
                    row.length === 1 ? (
                      <div key={row[0].group}>
                        <h3 className="mb-3 text-heading-sm text-fg-muted">{t(`levelGroups.${row[0].group}`)}</h3>
                        <ul className="grid gap-4 sm:grid-cols-2">
                          {row[0].items.map((p) => (
                            <li key={p.id}>
                              <ProgramCard program={p} headingLevel="h4" />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      // Two columns, each with its heading; the cards stretch to the same height.
                      <div key="advanced" className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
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
              </section>
            ) : null}
          </div>

          <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+var(--subnav-h)+1.5rem)] lg:self-start">
            <SidePanel title={t("atAGlance")} id="glance">
              {logo ? (
                <div className="mb-4 flex items-center gap-3 border-b border-line pb-4">
                  <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} sizes="56px" className="size-14 shrink-0" />
                  <p lang={langAttr(departmentLabel, locale)} className="text-body-sm font-semibold text-pretty text-fg">
                    {departmentLabel.value}
                  </p>
                </div>
              ) : null}
              <FactList facts={facts} />
            </SidePanel>
            <div className="rounded-2xl bg-fac-gradient p-5 text-white">
              <Building2 aria-hidden className="mb-3 size-6 text-forest-100" />
              <p className="text-heading-sm">{t("admissionsInfo")}</p>
              <p className="mt-1.5 mb-4 text-body-sm text-white/85">{t("admissionsText")}</p>
              <ButtonLink href="/admissions" variant="accent" size="sm" trailingIcon={<ArrowRight aria-hidden className="rtl:-scale-x-100" />}>
                {t("admissionsInfo")}
              </ButtonLink>
            </div>
          </aside>
        </div>

        {has.achievements ? (
          <section aria-labelledby="achievements" className={sectionClass}>
            <HomeSectionHeader id="achievements" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.achievements")} title={td("achievements")} />
            <AchievementList achievements={sections.achievements} locale={locale} />
          </section>
        ) : null}

        {has.members ? (
          <section aria-labelledby="members" className={sectionClass}>
            <HomeSectionHeader
              id="members"
              locale={locale}
              size="md"
              marker={marker}
              eyebrow={td("eyebrows.members")}
              title={t("members")}
              action={
                onlyPlaceholders ? null : (
                  <Link
                    href={{ pathname: directoryHref, query: { department: department.slug } }}
                    className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-fac hover:underline"
                  >
                    {t("directoryLink")}
                    <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                  </Link>
                )
              }
            />
            {onlyPlaceholders ? (
              <p className="text-body text-fg-muted">{t("noMembers")}</p>
            ) : hasPlaceholders ? (
              <p className="rounded-lg border border-accent-text/20 bg-warning-soft px-4 py-3 text-body-sm text-warning-soft-fg">
                {t("placeholderNotice")}
              </p>
            ) : null}
            {people.length ? (
              // The head of department as one wide card, then everyone else three to a row.
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {people.map((m) => (
                  <li key={m.id} className={m.isHead ? "sm:col-span-2 lg:col-span-3" : undefined}>
                    <PersonCard member={m} featured={m.isHead} brief />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {has.news ? (
          <section aria-labelledby="news" className={sectionClass}>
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
            <BalancedGrid items={news} getKey={(p) => p.id} render={(p, horizontal) => <PostCard post={p} headingLevel="h3" compact horizontal={horizontal} />} />
          </section>
        ) : null}

        {has.events ? (
          <section aria-labelledby="events" className={sectionClass}>
            <HomeSectionHeader id="events" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.events")} title={td("events")} />
            <BalancedGrid items={events} getKey={(p) => p.id} render={(p, horizontal) => <PostCard post={p} headingLevel="h3" compact horizontal={horizontal} />} />
          </section>
        ) : null}

        {has.labs ? (
          <section aria-labelledby="labs" className={sectionClass}>
            <HomeSectionHeader id="labs" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.labs")} title={td("labs")} />
            <LabGrid labs={sections.labs} locale={locale} compact />
          </section>
        ) : null}

        {has.publications ? (
          <section aria-labelledby="publications" className={sectionClass}>
            <HomeSectionHeader id="publications" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.publications")} title={td("publications")} />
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
          </section>
        ) : null}

        {has.gallery ? (
          <section aria-labelledby="gallery" className={sectionClass}>
            <HomeSectionHeader id="gallery" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.gallery")} title={td("gallery")} />
            {/* The lightbox's labels. */}
            <ClientMessages namespaces={["gallery"]}>
              <GalleryGrid photos={sections.gallery} locale={locale} album={td("galleryPageTitle", { department: name })} limit={8} allHref={`${department.href}/gallery`} />
            </ClientMessages>
          </section>
        ) : null}

        {has.alumni ? (
          <section aria-labelledby="alumni" className={sectionClass}>
            <HomeSectionHeader id="alumni" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.alumni")} title={td("alumni")} />
            <AlumniList alumni={sections.alumni} locale={locale} />
          </section>
        ) : null}

        {detail.contact ? (
          <section aria-labelledby="contact" className={sectionClass}>
            <HomeSectionHeader id="contact" locale={locale} size="md" marker={marker} eyebrow={td("eyebrows.contact")} title={t("contact")} />
            <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <ContactDetails contact={detail.contact} />
            </div>
          </section>
        ) : null}
      </Container>

      {logo ? (
        <DepartmentStrip
          logo={logo}
          name={name}
          nameLang={langAttr(department.name, locale)}
          facultyName={faculty.name.value}
          facultyLang={langAttr(faculty.name, locale)}
          links={[
            ...(has.programs ? [{ href: `${department.href}#programs`, label: t("programs") }] : []),
            ...(has.members ? [{ href: `${department.href}#members`, label: t("members") }] : []),
            ...(has.publications ? [{ href: publicationsHref, label: td("publications") }] : []),
            ...(detail.contact ? [{ href: `${department.href}#contact`, label: t("contact") }] : []),
          ]}
        />
      ) : null}
    </div>
  );
}
