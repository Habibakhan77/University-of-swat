import type { Metadata } from "next";
import { Suspense } from "react";
import { Lightbulb, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { directoryHref, facultyMembersLoaded, getExplorerOptions, getFacultyMembers } from "@/lib/strapi/academics";
import { researchHref } from "@/lib/strapi/organisation";
import { expertsHref } from "@/lib/strapi/organisation-model";
import { HeroChip } from "@/components/academics/academic-hero";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { ExpertFinder, ExpertFinderFromUrl } from "@/components/research/expert-finder";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "experts" });
  return pageMetadata({ locale, path: expertsHref, title: t("title"), description: t("intro") });
}

/**
 * Find an expert: the real teaching staff (placeholders left out), searchable by name, department, published
 * research interest and the subject of the highest degree, with chips for the most common areas.
 */
export default async function ExpertsPage() {
  const locale = await resolveLocale();
  const [{ faculties, departments }, all, t, tOrg, tCommon] = await Promise.all([
    getExplorerOptions(locale),
    getFacultyMembers(locale),
    getTranslations({ locale, namespace: "experts" }),
    getTranslations({ locale, namespace: "organisation" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const members = all.filter((m) => !m.isPlaceholder);
  const props = { members, faculties, departments };

  return (
    <ClientMessages namespaces={["academics", "experts"]}>
      <ContentStatusNote locale={locale} loaded={() => facultyMembersLoaded(locale)} />
      <div style={accentStyle("green")}>
        <PageHero
          locale={locale}
          art={<FacultyArt id="experts" accent="green" icon={Lightbulb} />}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: tOrg("researchTitle"), href: researchHref }, { label: t("title") }]}
          eyebrow={t("eyebrow")}
          title={t("title")}
          intro={t("intro")}
          meta={members.length ? <HeroChip icon={Users}>{t("count", { count: members.length })}</HeroChip> : null}
          actions={
            <ButtonLink
              href={directoryHref}
              variant="outline"
              leadingIcon={<Users aria-hidden />}
              className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
            >
              {t("directory")}
            </ButtonLink>
          }
        />
        <Container size="wide" className="pt-section-sm pb-6 sm:pb-8">
          <Suspense fallback={<ExpertFinder {...props} />}>
            <ExpertFinderFromUrl {...props} />
          </Suspense>
        </Container>
      </div>
    </ClientMessages>
  );
}
