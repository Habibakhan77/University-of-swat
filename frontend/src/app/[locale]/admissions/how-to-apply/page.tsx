import type { Metadata } from "next";
import { Calculator, ExternalLink, GraduationCap, ListChecks, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/seo";
import { langAttr, programsHref } from "@/lib/strapi/academics";
import { CMS_PORTAL_FALLBACK, admissionsLoaded, getAdmissionsPage } from "@/lib/strapi/admissions";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { AdmissionGuide, DocumentsChecklist, type GuideStep } from "@/components/admissions/admission-guide";
import { AdmissionDates } from "@/components/admissions/dates-timeline";
import { ApplySteps, EligibilityGroups, SourceTag } from "@/components/admissions/sections";
import { PageHero } from "@/components/layout/page-hero";
import { SmartLink } from "@/components/layout/smart-link";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

const PATH = "/admissions/how-to-apply";
const CALCULATOR_PATH = "/admissions/merit-calculator";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "admissionGuide" });
  return pageMetadata({ locale, path: PATH, title: t("title"), description: t("intro") });
}

/**
 * The admission guide, in five steps: eligibility, merit, documents, dates, apply on the CMS Portal.
 * Every fact comes from the Admissions Page in Strapi; where the Directorate has not entered something
 * yet, the step points to the official advertisement instead. Applications are made on the CMS Portal
 * only: this site collects nothing.
 */
export default async function AdmissionGuidePage() {
  const locale = await resolveLocale();
  const [page, t, tAdmissions, tCommon] = await Promise.all([
    getAdmissionsPage(locale),
    getTranslations({ locale, namespace: "admissionGuide" }),
    getTranslations({ locale, namespace: "admissions" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const portal = page?.applyUrl ?? page?.apply?.action?.href ?? CMS_PORTAL_FALLBACK;
  const advert = page?.advertisement ?? null;
  const missing = (text: string) => (
    <p className="rounded-xl bg-canvas-subtle px-4 py-3 text-body-sm text-fg-muted">
      {text}{" "}
      {advert ? (
        <SmartLink href={advert.href} external className="font-semibold text-primary-text underline underline-offset-3">
          {advert.label}
        </SmartLink>
      ) : null}
    </p>
  );

  const steps: GuideStep[] = [
    {
      id: "eligibility",
      title: t("steps.eligibility"),
      panel: (
        <div className="flex flex-col gap-5">
          <p className="max-w-prose text-body text-fg-muted">{t("eligibilityIntro")}</p>
          {page?.eligibilitySource ? <SourceTag link={page.eligibilitySource} locale={locale} /> : null}
          {page?.eligibilityRules.value.length ? (
            <EligibilityGroups rules={page.eligibilityRules.value} lang={langAttr(page.eligibilityRules, locale)} />
          ) : (
            missing(t("missingEligibility"))
          )}
          <ButtonLink href={programsHref} variant="outline" size="md" leadingIcon={<GraduationCap aria-hidden />} className="self-start">
            {t("browsePrograms")}
          </ButtonLink>
        </div>
      ),
    },
    {
      id: "merit",
      title: t("steps.merit"),
      panel: (
        <div className="flex flex-col gap-4">
          <p className="max-w-prose text-body text-fg-muted">{t("meritIntro")}</p>
          <ButtonLink href={CALCULATOR_PATH} size="lg" leadingIcon={<Calculator aria-hidden />} className="self-start">
            {t("openCalculator")}
          </ButtonLink>
          {page?.meritLists.value.length ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-body-sm" lang={langAttr(page.meritLists, locale)}>
              {page.meritLists.value.map((l) => (
                <li key={l.href}>
                  <SmartLink href={l.href} external={l.external} className="font-semibold text-primary-text hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                    {l.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ),
    },
    {
      id: "documents",
      title: t("steps.documents"),
      panel: (
        <div className="flex flex-col gap-4">
          <p className="max-w-prose text-body text-fg-muted">{t("documentsIntro")}</p>
          {page?.documents.value.length ? (
            <DocumentsChecklist items={page.documents.value} lang={langAttr(page.documents, locale)} />
          ) : (
            missing(t("missingDocuments"))
          )}
        </div>
      ),
    },
    {
      id: "dates",
      title: t("steps.dates"),
      panel: page?.schedules.value.length ? (
        <AdmissionDates schedules={page.schedules.value} lang={langAttr(page.schedules, locale)} />
      ) : (
        missing(t("missingDates"))
      ),
    },
    {
      id: "apply",
      title: t("steps.apply"),
      panel: (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 rounded-2xl bg-forest-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex flex-col gap-1">
              <p className="text-heading-md">{t("portalTitle")}</p>
              <p className="text-body-sm text-white/85">{t("portalText")}</p>
            </div>
            <SmartLink href={portal} external externalIcon={false} className={cn(buttonVariants({ variant: "accent", size: "lg" }), "shrink-0")}>
              {t("applyOnPortal")}
              <ExternalLink aria-hidden />
            </SmartLink>
          </div>
          {page?.steps.value.length ? (
            <div className="flex flex-col gap-4">
              <h3 className="text-heading-sm text-fg">{t("onThePortal")}</h3>
              {page.stepsSource ? <SourceTag link={page.stepsSource} locale={locale} /> : null}
              <ApplySteps steps={page.steps.value} lang={langAttr(page.steps, locale)} />
            </div>
          ) : null}
          <p className="flex gap-2 text-body-sm text-fg-muted">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary-text" />
            {t("noData")}
          </p>
        </div>
      ),
    },
  ];

  return (
    <ClientMessages namespaces={["admissions", "admissionGuide"]}>
      <ContentStatusNote locale={locale} loaded={() => admissionsLoaded(locale)} />
      <div style={accentStyle("green")}>
        <PageHero
          locale={locale}
          art={<FacultyArt id="guide" accent="green" icon={ListChecks} />}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: tAdmissions("breadcrumb"), href: "/admissions" }, { label: t("title") }]}
          eyebrow={t("eyebrow")}
          title={t("title")}
          intro={t("intro")}
        />
        <Container size="content" className="pt-section-sm pb-6 sm:pb-8">
          <AdmissionGuide steps={steps} />
        </Container>
      </div>
    </ClientMessages>
  );
}
