import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, GraduationCap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { displaySerif } from "@/lib/hero-font";
import { parseQualifications } from "@/lib/qualifications";
import { absoluteUrl, jsonLd, localePath, pageMetadata, SITE_URL } from "@/lib/seo";
import {
  OFFLINE_SLUG,
  directoryHref,
  getAcademicIndex,
  getDepartmentDetail,
  getFacultyMembers,
  langAttr,
  memberHref,
  type FacultyMember,
  facultyMembersLoaded,
} from "@/lib/strapi/academics";
import { PUBLICATION_TYPES, getMemberProfile } from "@/lib/strapi/department";
import { GandharaPattern } from "@/components/brand/motifs";
import { accentStyle } from "@/components/academics/faculty-art";
import { EnglishOnlyNote } from "@/components/academics/panels";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import {
  ProfileActions,
  type ProfileActionLink,
} from "@/components/academics/profile-actions";
import { ProfilePublications } from "@/components/academics/profile-publications";
import {
  AcademicLinks,
  AwardList,
  ExperienceTimeline,
  TagList,
  dirFor,
} from "@/components/academics/profile-sections";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { RichText } from "@/components/ui/rich-text";
import { SectionNav } from "@/components/ui/section-nav";
import { ContentStatusNote } from "@/components/layout/content-status-note";
import { Initials } from "@/components/ui/initials";

type Props = PageProps<"/[locale]/faculty/[slug]">;

/**
 * Every profile that exists at build time is fully prerendered. A member added later in Strapi renders
 * on the first visit and is then cached (the "academics" webhook tag expires it on every edit).
 */
export const instant = false;

/** Member slugs are shared by both languages. */
export async function generateStaticParams() {
  const members = await getFacultyMembers("en");
  return members.length
    ? members.map((m) => ({ slug: m.slug }))
    : [{ slug: OFFLINE_SLUG }];
}

async function load(params: Props["params"]) {
  const { slug } = await params;
  const locale = await resolveLocale();
  const [members, index, profile, t] = await Promise.all([
    getFacultyMembers(locale),
    getAcademicIndex(locale),
    getMemberProfile(slug, locale),
    getTranslations({ locale, namespace: "academics" }),
  ]);
  // Members of a hidden department are filtered out of the list, so their profiles 404 with it.
  const member = members.find((m) => m.slug === slug);
  if (!member) notFound();
  const department = member.departmentSlug
    ? (index.departments.find((d) => d.slug === member.departmentSlug) ?? null)
    : null;
  const faculty = department
    ? (index.faculties.find((f) => f.slug === department.facultySlug) ?? null)
    : null;
  const colleagues = department
    ? members.filter(
        (m) => m.departmentSlug === department.slug && m.slug !== slug,
      )
    : [];
  // English: the title as the department publishes it ("Lecturer in Finance"); Urdu: the translated designation.
  const designation =
    locale === "en" && member.designationTitle
      ? member.designationTitle
      : t(`designations.${member.designation}`);
  return {
    locale,
    member,
    department,
    faculty,
    colleagues,
    profile,
    designation,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, member, department, designation } = await load(params);
  const t = await getTranslations({ locale, namespace: "profile" });
  const who = [member.name.value, designation, department?.name.value]
    .filter(Boolean)
    .join(", ");
  return pageMetadata({
    locale,
    path: memberHref(member.slug),
    title: member.name.value,
    description: t("metaDescription", { who }),
    image: member.photo,
    // Placeholder entries are sample data, not people: keep them out of search engines.
    noIndex: member.isPlaceholder,
  });
}

/** Every card on the page: one radius, one border, one shadow. */
const card = "rounded-2xl border border-line bg-surface shadow-xs";

/** Round portrait with a thin gold ring on the green panel. The silhouette appears only when there is no photo. */
function Portrait({ member }: { member: FacultyMember }) {
  return (
    <div className="relative size-40 shrink-0 overflow-hidden rounded-full bg-forest-800 ring-2 ring-[var(--logo-gold,var(--color-accent))] ring-offset-4 ring-offset-forest-700 sm:size-48">
      {member.photo ? (
        <Image
          src={member.photo.src}
          alt={member.photo.alt || member.name.value}
          fill
          priority
          fetchPriority="high"
          sizes="(min-width: 640px) 192px, 160px"
          className="object-cover"
        />
      ) : (
        <Initials
          name={member.name.value}
          lang={member.name.lang}
          className="text-5xl text-white/80 sm:text-6xl"
        />
      )}
    </div>
  );
}

/** Small round face linking to a colleague's profile. */
function Avatar({ member }: { member: FacultyMember }) {
  return (
    <span className="relative inline-block size-11 shrink-0 overflow-hidden rounded-full bg-fac-soft ring-2 ring-surface">
      {member.photo ? (
        <Image
          src={member.photo.src}
          alt=""
          fill
          sizes="44px"
          className="object-cover"
        />
      ) : (
        <Initials
          name={member.name.value}
          lang={member.name.lang}
          className="text-body-sm text-fac"
        />
      )}
    </span>
  );
}

const pill =
  "inline-flex min-h-7 max-sm:min-h-11 max-w-full items-center rounded-full px-3 py-0.5 text-caption font-semibold";

export default async function FacultyProfilePage({ params }: Props) {
  const {
    locale,
    member,
    department,
    faculty,
    colleagues,
    profile,
    designation,
  } = await load(params);
  const [t, ta, tCommon, td, detail] = await Promise.all([
    getTranslations({ locale, namespace: "profile" }),
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "department" }),
    department
      ? getDepartmentDetail(department.slug, locale)
      : Promise.resolve(null),
  ]);
  const href = memberHref(member.slug);
  const url = `${SITE_URL}${localePath(href, locale)}`;
  const nameLang = langAttr(member.name, locale);
  const deptLang = department ? langAttr(department.name, locale) : undefined;
  const serif =
    (nameLang ?? locale) === "en" ? displaySerif.className : undefined;

  // Role pills after "Head of department": the roles the department lists ("MS Coordinator", ...).
  const roles = (member.additionalRole?.value ?? "")
    .split(/\s*·\s*/)
    .map((r) => r.trim())
    .filter(Boolean);
  const roleLang = langAttr(member.additionalRole, locale);

  const qualificationLang = langAttr(member.qualification, locale);
  // Only English text is parsed (highest degree first); when parsing is unsafe the original text is shown as written.
  const timeline =
    member.qualification?.lang === "en"
      ? parseQualifications(member.qualification.value)
      : null;

  const interests = profile.researchInterests;
  const interestsLang = interests ? langAttr(interests, locale) : undefined;
  const headerInterests = interests?.value.slice(0, 4) ?? [];
  const moreInterests = (interests?.value.length ?? 0) - headerInterests.length;

  // Figures on the green panel: only those above zero.
  const courseCount = profile.coursesTaught?.value.length ?? 0;
  const stats = [
    {
      value: profile.publications.length,
      label: t("stats.publications", { count: profile.publications.length }),
    },
    { value: profile.yearsOfExperience ?? 0, label: t("stats.years") },
    { value: courseCount, label: t("stats.courses", { count: courseCount }) },
    {
      value: profile.phdStudents ?? 0,
      label: t("stats.phdStudents", { count: profile.phdStudents ?? 0 }),
    },
  ].filter((s) => s.value > 0);

  const links = {
    ...profile.links,
    scholar: profile.links.scholar ?? member.scholarUrl,
    orcid: profile.links.orcid ?? member.orcidUrl,
  };
  const actionLinks: ProfileActionLink[] = [
    ...(links.scholar
      ? [
          {
            kind: "scholar" as const,
            href: links.scholar,
            label: t("scholarAction"),
          },
        ]
      : []),
    ...(links.orcid
      ? [{ kind: "orcid" as const, href: links.orcid, label: t("orcid") }]
      : []),
    ...(links.cv
      ? [{ kind: "cv" as const, href: links.cv, label: t("cv") }]
      : []),
  ];
  const hasLinks = Object.values(links).some(Boolean);
  const hasQualifications = Boolean(
    timeline?.length || member.qualification || member.specialization,
  );
  const awardsAndCourses = Boolean(profile.awards || profile.coursesTaught);

  // Tabs for the sections this profile has, in page order.
  const tabs = [
    profile.bio ? { id: "biography", label: t("tabs.overview") } : null,
    hasQualifications
      ? { id: "qualifications", label: t("tabs.education") }
      : null,
    profile.experience
      ? { id: "experience", label: t("tabs.experience") }
      : null,
    profile.publications.length
      ? { id: "publications", label: t("tabs.publications") }
      : null,
    hasLinks ? { id: "research", label: t("tabs.research") } : null,
    awardsAndCourses ? { id: "awards", label: t("tabs.awardsCourses") } : null,
  ].filter((x): x is { id: string; label: string } => x !== null);

  // With no sections the main column would be empty: the sidebar cards then sit side by side at full width.
  const hasMain = tabs.length > 0 || member.isPlaceholder;
  const typeLabels = Object.fromEntries(
    PUBLICATION_TYPES.map((type) => [type, td(`publicationTypes.${type}`)]),
  );
  const faces = [...colleagues]
    .sort((a, b) => Number(Boolean(b.photo)) - Number(Boolean(a.photo)))
    .slice(0, 6);
  const muted = [
    faculty
      ? { value: faculty.name.value, lang: langAttr(faculty.name, locale) }
      : null,
    detail?.campus
      ? {
          value: detail.campus.name.value,
          lang: langAttr(detail.campus.name, locale),
        }
      : null,
  ].filter(
    (x): x is { value: string; lang: ReturnType<typeof langAttr> } =>
      x !== null,
  );

  // Structured data only for real people; placeholders are sample entries.
  const structured = member.isPlaceholder
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "Person",
        name: member.name.value,
        url,
        jobTitle: designation,
        image: absoluteUrl(member.photo?.src),
        email: member.email ?? undefined,
        telephone: member.phone ?? undefined,
        sameAs: [
          links.scholar,
          links.orcid,
          links.researchGate,
          links.dblp,
          links.linkedin,
        ].filter((u): u is string => Boolean(u)),
        knowsAbout: interests?.value.length ? interests.value : undefined,
        worksFor: {
          "@type": "CollegeOrUniversity",
          name: department?.name.value ?? "University of Swat",
          url: department
            ? `${SITE_URL}${localePath(department.href, locale)}`
            : SITE_URL,
        },
      };

  return (
    <div style={accentStyle(faculty?.accent ?? "green")}>
      <ContentStatusNote
        locale={locale}
        loaded={() => facultyMembersLoaded(locale)}
      />
      {structured ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd(structured)}
        />
      ) : null}

      <div className="mx-auto w-full max-w-[calc(69rem+2*var(--spacing-gutter))] px-gutter pt-6 pb-16">
        <Breadcrumbs
          items={[
            { label: tCommon("home"), href: "/" },
            { label: ta("directoryTitle"), href: directoryHref },
            { label: member.name.value, lang: nameLang },
          ]}
          siteUrl={SITE_URL}
          label={tCommon("breadcrumb")}
          backLabel={tCommon("backTo")}
        />

        {/* Header card: the green panel (photo and figures) beside the details; stacked on phones. */}
        <header
          className={cn(
            card,
            "mt-6 grid overflow-hidden md:grid-cols-[17.5rem_minmax(0,1fr)]",
          )}
        >
          <div className="relative isolate flex flex-col items-center gap-6 bg-forest-700 px-6 py-8 text-white">
            <GandharaPattern className="-z-10 text-white/[0.06]" />
            <Portrait member={member} />
            {stats.length ? (
              <dl
                aria-label={t("statsLabel")}
                className="grid w-full max-w-xs grid-cols-2 gap-2"
              >
                {stats.map((s, i) => (
                  <div
                    key={s.label}
                    className={cn(
                      "flex flex-col-reverse items-center gap-0.5 rounded-xl bg-white/10 px-2 py-3 text-center ring-1 ring-white/15",
                      stats.length % 2 === 1 &&
                        i === stats.length - 1 &&
                        "col-span-2",
                    )}
                  >
                    <dt className="text-caption leading-snug text-white/85">
                      {s.label}
                    </dt>
                    <dd className="tabular text-heading-lg font-bold">
                      {s.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col items-start gap-4 p-6 text-start sm:p-8">
            <ul
              aria-label={t("roles")}
              className="flex max-w-full flex-wrap gap-2"
            >
              {department ? (
                <li className="max-w-full">
                  <Link
                    href={department.href}
                    lang={deptLang}
                    className={cn(pill, "bg-fac-soft text-fac hover:underline")}
                  >
                    {department.name.value}
                  </Link>
                </li>
              ) : null}
              {member.isHead ? (
                <li>
                  <span
                    className={cn(
                      pill,
                      "bg-secondary-soft text-secondary-soft-fg",
                    )}
                  >
                    {ta("head")}
                  </span>
                </li>
              ) : null}
              {roles.map((r) => (
                <li key={r} className="max-w-full">
                  <span
                    lang={roleLang}
                    dir={dirFor(roleLang)}
                    className={cn(
                      pill,
                      "border border-line bg-surface text-fg-muted",
                    )}
                  >
                    {r}
                  </span>
                </li>
              ))}
              {member.isPlaceholder ? (
                <li>
                  <span
                    title={ta("placeholderHint")}
                    className={cn(
                      pill,
                      "bg-warning-soft text-warning-soft-fg uppercase",
                    )}
                  >
                    {ta("placeholder")}
                    <span className="sr-only">: {ta("placeholderHint")}</span>
                  </span>
                </li>
              ) : null}
            </ul>

            <div className="flex flex-col gap-1">
              <h1
                lang={nameLang}
                dir={dirFor(nameLang)}
                className={cn(
                  "text-heading-xl text-balance text-forest-900 sm:text-display-lg dark:text-grey-50",
                  serif,
                )}
              >
                {member.name.value}
              </h1>
              <p className="text-body-lg font-semibold text-secondary-text">
                {designation}
              </p>
              {muted.length ? (
                <p className="text-body-sm text-fg-muted">
                  {muted.map((m, i) => (
                    <span key={m.value}>
                      {i ? " · " : null}
                      <span lang={m.lang}>{m.value}</span>
                    </span>
                  ))}
                </p>
              ) : null}
            </div>

            {headerInterests.length ? (
              <ul
                aria-label={t("researchInterests")}
                lang={interestsLang}
                dir={dirFor(interestsLang)}
                className="flex max-w-full flex-wrap gap-2"
              >
                {headerInterests.map((item) => (
                  <li
                    key={item}
                    className="inline-flex min-h-7 max-sm:min-h-11 max-w-full items-center rounded-full bg-fac-soft px-3 py-0.5 text-caption font-semibold text-fac"
                  >
                    {item}
                  </li>
                ))}
                {moreInterests > 0 ? (
                  <li lang={locale} dir={locale === "ur" ? "rtl" : "ltr"}>
                    <a
                      href="#research-interests"
                      className="inline-flex min-h-7 items-center rounded-full px-2 text-caption font-semibold text-fac underline-offset-4 hover:underline"
                    >
                      {t("moreInterests", { count: moreInterests })}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : null}

            <div className="mt-2">
              <ProfileActions
                email={member.email}
                links={actionLinks}
                url={url}
                title={member.name.value}
                labels={{
                  email: t("emailAction"),
                  share: t("share"),
                  linkCopied: t("linkCopied"),
                  copyEmail: t("copyEmail"),
                  emailCopied: t("emailCopied"),
                  newTab: t("newTab"),
                }}
              />
            </div>
          </div>
        </header>

        <div
          className={cn(
            "mt-8 grid gap-8",
            hasMain &&
              "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start",
          )}
        >
          {/* Main column: tabs, then the sections this profile has. */}
          {hasMain ? (
            <div className="min-w-0">
              <SectionNav
                label={t("sectionsLabel")}
                items={tabs}
                variant="underline"
                contained
                className="rounded-t-2xl"
              />

              <div
                className={cn(
                  "flex flex-col gap-12",
                  tabs.length > 1 ? "mt-8" : null,
                )}
              >
                {member.isPlaceholder ? (
                  <p className="rounded-2xl border border-accent-text/20 bg-warning-soft px-6 py-4 text-body-sm text-warning-soft-fg">
                    {t("placeholderNotice")}
                  </p>
                ) : null}

                {profile.bio ? (
                  <section
                    aria-labelledby="biography"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="biography"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.biography")}
                      title={t("biography")}
                    />
                    <EnglishOnlyNote content={profile.bio} />
                    <RichText
                      blocks={profile.bio.value}
                      lang={langAttr(profile.bio, locale)}
                      className="max-w-prose text-body-lg"
                    />
                  </section>
                ) : null}

                {hasQualifications ? (
                  <section
                    aria-labelledby="qualifications"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="qualifications"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.qualifications")}
                      title={t("qualifications")}
                    />
                    {timeline?.length ? (
                      // English degrees: always a left-to-right timeline, also on Urdu pages. Highest degree first, in gold.
                      <ol
                        lang={qualificationLang}
                        dir="ltr"
                        className="relative flex flex-col gap-4 text-left"
                      >
                        {timeline.length > 1 ? (
                          <span
                            aria-hidden
                            className="absolute top-6 bottom-6 left-[1.1875rem] w-px bg-line-strong"
                          />
                        ) : null}
                        {timeline.map((q, i) => {
                          const top = i === 0;
                          return (
                            <li
                              key={`${q.degree}-${i}`}
                              className="relative pl-14"
                            >
                              <span
                                aria-hidden
                                className={cn(
                                  "absolute top-4 left-0 flex size-10 items-center justify-center rounded-full ring-4 ring-canvas",
                                  top
                                    ? "bg-accent text-accent-fg shadow-sm"
                                    : "bg-fac-soft text-fac",
                                )}
                              >
                                <GraduationCap
                                  className={top ? "size-5" : "size-4"}
                                />
                              </span>
                              <div
                                className={cn(
                                  card,
                                  "p-6",
                                  top &&
                                    "border-accent/70 ring-1 ring-accent/25",
                                )}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                                  <h3 className="text-heading-sm font-bold text-fg">
                                    {q.degree}
                                  </h3>
                                  {q.year ? (
                                    <span
                                      className={cn(
                                        "tabular inline-flex h-7 shrink-0 items-center rounded-full px-3 text-caption font-semibold",
                                        top
                                          ? "bg-accent-soft text-accent-soft-fg"
                                          : "bg-fac-soft text-fac",
                                      )}
                                    >
                                      {q.year}
                                    </span>
                                  ) : null}
                                </div>
                                {q.institution || q.country ? (
                                  <p className="mt-2 text-body text-fg-muted">
                                    {[q.institution, q.country]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </p>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : member.qualification ? (
                      <p
                        lang={qualificationLang}
                        dir={dirFor(qualificationLang)}
                        className={cn(card, "p-6 text-body text-fg")}
                      >
                        {member.qualification.value}
                      </p>
                    ) : null}
                    {member.specialization ? (
                      <p className="text-body-sm text-fg-muted">
                        <span className="font-semibold text-fg">
                          {t("specialization")}:
                        </span>{" "}
                        <span lang={langAttr(member.specialization, locale)}>
                          {member.specialization.value}
                        </span>
                      </p>
                    ) : null}
                  </section>
                ) : null}

                {profile.experience ? (
                  <section
                    aria-labelledby="experience"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="experience"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.experience")}
                      title={t("experience")}
                    />
                    <ExperienceTimeline
                      items={profile.experience.value}
                      lang={profile.experience.lang}
                      present={t("present")}
                    />
                  </section>
                ) : null}

                {profile.publications.length ? (
                  <section
                    aria-labelledby="publications"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="publications"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.publications")}
                      title={t("publications")}
                    />
                    <ProfilePublications
                      publications={profile.publications}
                      typeLabels={typeLabels}
                      labels={{
                        filter: t("yearFilter"),
                        all: t("allYears"),
                        noYear: t("noYear"),
                        shown: t.raw("publicationsShown") as string,
                        newTab: t("newTab"),
                      }}
                    />
                  </section>
                ) : null}

                {hasLinks ? (
                  <section
                    aria-labelledby="research"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="research"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.links")}
                      title={t("researchProfiles")}
                    />
                    <AcademicLinks
                      links={links}
                      labels={{
                        scholar: t("scholarAction"),
                        orcid: t("orcid"),
                        researchGate: t("researchGate"),
                        dblp: t("dblp"),
                        linkedin: t("linkedin"),
                        cv: t("downloadCv"),
                        cvHint: t("cvHint"),
                        newTab: t("newTab"),
                      }}
                    />
                  </section>
                ) : null}

                {awardsAndCourses ? (
                  <section
                    aria-labelledby="awards"
                    className="flex flex-col gap-6"
                  >
                    <HomeSectionHeader
                      id="awards"
                      locale={locale}
                      size="md"
                      eyebrow={t("eyebrows.awards")}
                      title={
                        profile.awards && profile.coursesTaught
                          ? t("awardsCourses")
                          : profile.awards
                            ? t("awards")
                            : t("coursesTaught")
                      }
                    />
                    {profile.awards ? (
                      <AwardList
                        items={profile.awards.value}
                        lang={profile.awards.lang}
                        sourceLabel={t("awardSource")}
                        newTab={t("newTab")}
                      />
                    ) : null}
                    {profile.coursesTaught ? (
                      <div className="flex flex-col gap-4">
                        {profile.awards ? (
                          <h3 className="text-heading-sm font-bold text-fg">
                            {t("coursesTaught")}
                          </h3>
                        ) : null}
                        <TagList
                          items={profile.coursesTaught.value}
                          lang={profile.coursesTaught.lang}
                          label={t("coursesTaught")}
                          tone="accent"
                        />
                      </div>
                    ) : null}
                  </section>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Sidebar: contact, research interests, colleagues. Sticky beside the sections on large screens. */}
          <aside
            aria-label={t("sidebarLabel")}
            className={cn(
              hasMain
                ? "flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]"
                : "grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3",
            )}
          >
            <section
              aria-labelledby="contact-card"
              className={cn(card, "flex flex-col gap-4 p-6")}
            >
              <h2
                id="contact-card"
                className="text-heading-sm font-bold text-fg"
              >
                {t("contactCard")}
              </h2>
              <dl className="flex flex-col gap-4 text-body-sm">
                {member.email ? (
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-caption font-semibold text-fg-subtle uppercase">
                      {t("email")}
                    </dt>
                    <dd>
                      <a
                        href={`mailto:${member.email}`}
                        lang="en"
                        dir="ltr"
                        className="break-all text-fac hover:underline"
                      >
                        {member.email}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {member.phone ? (
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-caption font-semibold text-fg-subtle uppercase">
                      {t("phone")}
                    </dt>
                    <dd>
                      <a
                        href={`tel:${member.phone.replace(/[^\d+]/g, "")}`}
                        lang="en"
                        dir="ltr"
                        className="text-fac hover:underline"
                      >
                        {member.phone}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {department ? (
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-caption font-semibold text-fg-subtle uppercase">
                      {t("department")}
                    </dt>
                    <dd>
                      <Link
                        href={department.href}
                        lang={deptLang}
                        className="text-fg hover:text-fac hover:underline"
                      >
                        {department.name.value}
                      </Link>
                    </dd>
                  </div>
                ) : null}
                <div className="flex flex-col gap-0.5">
                  <dt className="text-caption font-semibold text-fg-subtle uppercase">
                    {t("designation")}
                  </dt>
                  <dd className="text-fg">{designation}</dd>
                </div>
                {profile.office ? (
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-caption font-semibold text-fg-subtle uppercase">
                      {t("office")}
                    </dt>
                    <dd
                      lang={langAttr(profile.office, locale)}
                      className="text-fg"
                    >
                      {profile.office.value}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {interests ? (
              <section
                id="research-interests"
                aria-labelledby="research-interests-title"
                className={cn(card, "flex scroll-mt-32 flex-col gap-4 p-6")}
              >
                <h2
                  id="research-interests-title"
                  className="text-heading-sm font-bold text-fg"
                >
                  {t("researchInterests")}
                </h2>
                <TagList
                  items={interests.value}
                  lang={interests.lang}
                  label={t("researchInterests")}
                />
              </section>
            ) : null}

            {department && colleagues.length ? (
              <section
                aria-labelledby="colleagues"
                className={cn(card, "flex flex-col gap-4 p-6")}
              >
                <h2
                  id="colleagues"
                  className="text-heading-sm font-bold text-fg"
                >
                  {t("otherFaculty")}
                </h2>
                <ul className="flex flex-wrap gap-1.5">
                  {faces.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={memberHref(c.slug)}
                        title={c.name.value}
                        className="block rounded-full transition-transform duration-150 hover:scale-105"
                      >
                        <Avatar member={c} />
                        <span
                          className="sr-only"
                          lang={langAttr(c.name, locale)}
                        >
                          {c.name.value}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`${department.href}#members`}
                  className="inline-flex items-center gap-2 text-body-sm font-semibold text-fac hover:underline"
                >
                  {t("viewAllCount", { count: colleagues.length + 1 })}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
}
