import type { Metadata } from "next";
import { Calculator, ListChecks } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getExplorerOptions, langAttr, programHref, programsHref } from "@/lib/strapi/academics";
import { LEVEL_GROUPS } from "@/lib/strapi/academics-model";
import { admissionsLoaded, getAdmissionsPage } from "@/lib/strapi/admissions";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { MeritCalculator, type CalculatorProgram, type CalculatorRule } from "@/components/admissions/merit-calculator";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

const PATH = "/admissions/merit-calculator";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "meritCalculator" });
  return pageMetadata({ locale, path: PATH, title: t("title"), description: t("intro") });
}

/** "BS Radiography & Imaging Technology (RIT)" → "bs radiography and imaging technology": to match advertised names to program pages. */
const nameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Merit calculator: weightages and eligibility rows from the Admissions Page in Strapi, program links from
 * the program list. Computed in the browser; nothing entered is stored or sent.
 */
export default async function MeritCalculatorPage() {
  const locale = await resolveLocale();
  const [page, english, local, t, tAdmissions, tCommon] = await Promise.all([
    getAdmissionsPage(locale),
    // Advertised program names are English: match them against the English program names.
    getExplorerOptions(routing.defaultLocale),
    // Program names for the program picker, in the page's language.
    getExplorerOptions(locale),
    getTranslations({ locale, namespace: "meritCalculator" }),
    getTranslations({ locale, namespace: "admissions" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const bySlug = new Map(english.index.programs.map((p) => [nameKey(p.name.value), p.slug]));
  const rules: CalculatorRule[] = (page?.eligibilityRules.value ?? []).map((r) => ({
    requirement: r.requirement,
    programs: r.programs.map((name) => {
      const slug = bySlug.get(nameKey(name));
      return { name, href: slug ? programHref(slug) : null };
    }),
  }));
  const formula = page?.meritFormula ?? { ssc: null, hssc: null, test: null, confirmed: false, source: null };
  const departmentFormulas = page?.departmentFormulas ?? [];
  // Undergraduate programs, so an applicant can pick theirs: a department's confirmed formula then applies.
  const undergraduate: readonly string[] = LEVEL_GROUPS.undergraduate;
  const programs: CalculatorProgram[] = local.index.programs
    .filter((p) => undergraduate.includes(p.level))
    .map((p) => ({ slug: p.slug, name: p.name.value, lang: langAttr(p.name, locale), departmentSlug: p.departmentSlug }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const source = page?.eligibilitySource;

  return (
    <ClientMessages namespaces={["meritCalculator"]}>
      <ContentStatusNote locale={locale} loaded={() => admissionsLoaded(locale)} />
      <div style={accentStyle("green")}>
        <PageHero
          locale={locale}
          art={<FacultyArt id="merit" accent="green" icon={Calculator} />}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: tAdmissions("breadcrumb"), href: "/admissions" }, { label: t("title") }]}
          eyebrow={t("eyebrow")}
          title={t("title")}
          intro={t("intro")}
          actions={
            <ButtonLink
              href="/admissions/how-to-apply"
              variant="outline"
              leadingIcon={<ListChecks aria-hidden />}
              className="border-white/40 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white"
            >
              {t("guideLink")}
            </ButtonLink>
          }
        />
        <Container size="wide" className="pt-section-sm pb-6 sm:pb-8">
          <MeritCalculator
            formula={formula}
            departmentFormulas={departmentFormulas}
            programs={programs}
            rules={rules}
            rulesLang={langAttr(page?.eligibilityRules, locale)}
            rulesSource={source ? { label: source.label, href: source.href } : null}
            advancedHref={`${programsHref}?level=advanced`}
          />
        </Container>
      </div>
    </ClientMessages>
  );
}
