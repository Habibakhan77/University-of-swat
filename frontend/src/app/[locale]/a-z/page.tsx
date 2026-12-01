import type { Metadata } from "next";
import { ListOrdered } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { azHref, azLetters, getAzIndex, type AzEntry } from "@/lib/az";
import { pageMetadata } from "@/lib/seo";
import { AcademicHero, HeroChip } from "@/components/academics/academic-hero";
import { EmptyState } from "@/components/academics/program-explorer";
import { AzIndex } from "@/components/az/az-index";
import { Container } from "@/components/ui/container";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "search.az" });
  return pageMetadata({ locale, path: azHref, title: t("title"), description: t("intro") });
}

/**
 * A–Z index (/a-z, /ur/a-z): every page and service in the menu, the external systems, and every faculty,
 * department, program and office in Strapi, filed by letter. Built from the cached search index, so it
 * updates when editors publish. Linked from the footer and the search dialog.
 */
export default async function AzPage() {
  const locale = await resolveLocale();
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "search.az" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  let entries: AzEntry[] = [];
  try {
    entries = await getAzIndex(locale);
  } catch {
    // Strapi unreachable: the page still renders, with a "try again" note.
  }
  const letters = azLetters(entries, locale);

  return (
    <>
      <AcademicHero
        compact
        id="a-z"
        accent="green"
        icon={ListOrdered}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        eyebrow={t("eyebrow")}
        title={t("title")}
        summary={t("intro")}
        meta={entries.length ? <HeroChip icon={ListOrdered}>{t("count", { count: entries.length })}</HeroChip> : null}
      />
      <Container size="wide" className="pt-section-sm pb-6 sm:pb-8">
        {entries.length ? <AzIndex entries={entries} letters={letters} /> : <EmptyState title={t("noMatches")} hint="" />}
      </Container>
    </>
  );
}
