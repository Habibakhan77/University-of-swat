import type { Metadata } from "next";
import { Suspense } from "react";
import { Building2, GraduationCap, Lightbulb, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { academicsHref, directoryHref, getExplorerOptions, getFacultyMembers, programsHref, facultyMembersLoaded } from "@/lib/strapi/academics";
import { HeroChip } from "@/components/academics/academic-hero";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { PageHero } from "@/components/layout/page-hero";
import { DirectoryExplorer, DirectoryExplorerFromUrl } from "@/components/academics/directory-explorer";
import { ButtonLink } from "@/components/ui/button";
import { expertsHref } from "@/lib/strapi/organisation-model";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "academics" });
  return pageMetadata({ locale, path: directoryHref, title: t("directoryTitle"), description: t("directoryIntro") });
}

/** Searchable, filterable faculty directory (by faculty, department and designation; ?department=… deep links). */
export default async function FacultyDirectoryPage() {
  const locale = await resolveLocale();
  const [{ index, faculties, departments }, members, t, tCommon, tExperts] = await Promise.all([
    getExplorerOptions(locale),
    getFacultyMembers(locale),
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "experts" }),
  ]);
  const props = { members, faculties, departments };
  const withMembers = new Set(members.map((m) => m.departmentSlug)).size;

  return (
    <ClientMessages namespaces={["academics"]}>
      <ContentStatusNote locale={locale} loaded={() => facultyMembersLoaded(locale)} />
      <div style={accentStyle("green")}>
        <PageHero
          locale={locale}
          art={<FacultyArt id="directory" accent="green" icon={Users} />}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("breadcrumb"), href: academicsHref }, { label: t("directoryTitle") }]}
          eyebrow={t("directoryEyebrow")}
          title={t("directoryTitle")}
          intro={t("directoryIntro")}
          meta={
            members.length ? (
              <>
                <HeroChip icon={Users}>{t("membersCount", { count: members.length })}</HeroChip>
                <HeroChip icon={Building2}>{t("departmentsCount", { count: withMembers })}</HeroChip>
              </>
            ) : null
          }
          actions={
            <>
              <ButtonLink
                href={expertsHref}
                variant="outline"
                leadingIcon={<Lightbulb aria-hidden />}
                className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
              >
                {tExperts("cta")}
              </ButtonLink>
              {index.programs.length ? (
                <ButtonLink
                  href={programsHref}
                  variant="outline"
                  leadingIcon={<GraduationCap aria-hidden />}
                  className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
                >
                  {t("browsePrograms")}
                </ButtonLink>
              ) : null}
            </>
          }
        />
        {/* Small bottom padding: with the footer's apply card above it, about one section gap. */}
        <Container as="section" size="wide" aria-labelledby="find" className="flex flex-col gap-8 pt-section-sm pb-6 sm:pb-8">
          <HomeSectionHeader id="find" locale={locale} eyebrow={t("directoryFind")} title={t("directorySearchTitle")} />
          <Suspense fallback={<DirectoryExplorer {...props} />}>
            <DirectoryExplorerFromUrl {...props} />
          </Suspense>
        </Container>
      </div>
    </ClientMessages>
  );
}
