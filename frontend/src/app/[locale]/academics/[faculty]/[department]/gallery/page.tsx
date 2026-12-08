import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ClientMessages } from "@/i18n/client-messages";
import { resolveLocale } from "@/i18n/locale";
import { redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { departmentThemeClass } from "@/lib/department-themes";
import { iconFor } from "@/lib/icons";
import { pageMetadata } from "@/lib/seo";
import { OFFLINE_SLUG, academicsHref, departmentLoaded, displayName, getAcademicIndex, getDepartmentDetail, langAttr } from "@/lib/strapi/academics";
import { departmentSectionsLoaded, getDepartmentSections } from "@/lib/strapi/department";
import { GalleryGrid } from "@/components/academics/department-sections";
import { DepartmentStrip, HeroLogo } from "@/components/academics/department-logo";
import { accentStyle, FacultyArt } from "@/components/academics/faculty-art";
import { PageHero } from "@/components/layout/page-hero";
import { ContentStatusNote } from "@/components/layout/content-status-note";
import { Container } from "@/components/ui/container";

type Props = PageProps<"/[locale]/academics/[faculty]/[department]/gallery">;

/** Prerendered for every department, like the department page; a department added later renders on first visit. */
export const instant = false;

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
  const [index, detail, sections] = await Promise.all([getAcademicIndex(locale), getDepartmentDetail(slug, locale), getDepartmentSections(slug, locale)]);
  const department = index.departments.find((d) => d.slug === slug);
  if (!department || !detail) notFound();
  const href = `${department.href}/gallery`;
  if (department.facultySlug !== facultySlug) redirect({ href, locale });
  const faculty = index.faculties.find((f) => f.slug === department.facultySlug);
  if (!faculty) notFound();
  // No page for a department without photos (its page has no Gallery section either); while Strapi is
  // down the page stays, with the "temporarily unavailable" note.
  if (!sections.gallery.length && (await departmentSectionsLoaded(slug, locale))) notFound();
  return { locale, department, detail, faculty, href, photos: sections.gallery };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, department, href } = await load(params);
  const td = await getTranslations({ locale, namespace: "department" });
  return pageMetadata({
    locale,
    path: href,
    title: td("galleryPageTitle", { department: department.name.value }),
    description: td("galleryPageIntro"),
    image: department.image,
  });
}

/** Every gallery photo of a department (the department page shows the first eight), each opening the lightbox. */
export default async function DepartmentGalleryPage({ params }: Props) {
  const { locale, department, detail, faculty, href, photos } = await load(params);
  const [t, tCommon, td] = await Promise.all([
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "department" }),
  ]);
  const facultyLabel = displayName(faculty, locale);
  const departmentLabel = displayName(department, locale);
  const name = department.name.value;
  const logo = detail.logo;
  const breadcrumbs = [
    { label: tCommon("home"), href: "/" },
    { label: t("breadcrumb"), href: academicsHref },
    { label: facultyLabel.value, href: faculty.href, lang: langAttr(facultyLabel, locale) },
    { label: departmentLabel.value, href: department.href, lang: langAttr(departmentLabel, locale) },
    { label: td("gallery") },
  ];

  return (
    <div style={accentStyle(faculty.accent)} className={logo ? departmentThemeClass(department.slug) : undefined}>
      <ContentStatusNote locale={locale} loaded={() => departmentLoaded(department.slug, locale)} />
      <PageHero
        size="compact"
        width="content"
        locale={locale}
        breadcrumbs={breadcrumbs}
        image={null}
        art={<FacultyArt id={`department-gallery-${department.slug}`} accent={faculty.accent} icon={iconFor(faculty.icon)} />}
        eyebrow={<span lang={langAttr(department.name, locale)}>{name}</span>}
        title={td("gallery")}
        intro={td("galleryPageIntro")}
        corner={logo ? <HeroLogo logo={logo} /> : undefined}
      />

      <Container className="pt-8 pb-6 sm:pb-8">
        {/* The lightbox's labels. */}
        <ClientMessages namespaces={["gallery"]}>
          <GalleryGrid photos={photos} locale={locale} album={td("galleryPageTitle", { department: name })} />
        </ClientMessages>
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
            { href, label: td("gallery") },
            ...(detail.contact ? [{ href: `${department.href}#contact`, label: t("contact") }] : []),
          ]}
        />
      ) : null}
    </div>
  );
}
