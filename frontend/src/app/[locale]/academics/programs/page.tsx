import type { Metadata } from "next";
import { Suspense } from "react";
import { GraduationCap, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { academicsHref, directoryHref, getExplorerOptions, programsHref, academicIndexLoaded } from "@/lib/strapi/academics";
import { AcademicHero, HeroChip } from "@/components/academics/academic-hero";
import { ProgramExplorer, ProgramExplorerFromUrl, type LevelCard } from "@/components/academics/program-explorer";
import { getCampuses, getFacilities } from "@/lib/strapi/organisation";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "academics" });
  return pageMetadata({ locale, path: programsHref, title: t("programsTitle"), description: t("programsIntro") });
}

/**
 * All programs, filterable by level, faculty and text. The list is static HTML (every program is in
 * the prerendered page, so it works without JavaScript and is indexed); filtering happens in the browser.
 */
export default async function ProgramsPage() {
  const locale = await resolveLocale();
  const [{ index, faculties, departments }, campuses, facilities, t, tCommon] = await Promise.all([
    getExplorerOptions(locale),
    getCampuses(locale),
    getFacilities(locale),
    getTranslations({ locale, namespace: "academics" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  // Real, credited photos from Strapi: the Main Campus for undergraduate study, the Central Library hall for
  // postgraduate and doctoral study. A missing photo leaves a plain green card.
  const levelCards: LevelCard[] = [
    { band: "undergraduate", image: campuses.find((c) => c.slug === "main-campus-charbagh")?.image ?? null },
    { band: "advanced", image: facilities.find((f) => f.slug === "library")?.image ?? null },
  ];
  const props = { programs: index.programs, faculties, departments, levelCards };

  return (
    <ClientMessages namespaces={["academics"]}>
      <ContentStatusNote locale={locale} loaded={() => academicIndexLoaded(locale)} />
      <>
        <AcademicHero
          id="programs"
          accent="green"
          icon={GraduationCap}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("breadcrumb"), href: academicsHref }, { label: t("programsTitle") }]}
          eyebrow={t("breadcrumb")}
          title={t("programsTitle")}
          summary={t("programsIntro")}
          meta={index.programs.length ? <HeroChip icon={GraduationCap}>{t("programsCount", { count: index.programs.length })}</HeroChip> : null}
          actions={
            <ButtonLink
              href={directoryHref}
              variant="outline"
              leadingIcon={<Users aria-hidden />}
              className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
            >
              {t("findTeacher")}
            </ButtonLink>
          }
        />
        <Container size="wide" className="py-section-sm">
          <Suspense fallback={<ProgramExplorer {...props} />}>
            <ProgramExplorerFromUrl {...props} />
          </Suspense>
        </Container>
      </>
    </ClientMessages>
  );
}
