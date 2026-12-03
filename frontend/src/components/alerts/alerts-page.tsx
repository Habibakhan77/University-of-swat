import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Bell, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { resolveLocale } from "@/i18n/locale";
import { alertsHref } from "@/lib/alerts-model";
import { pageMetadata } from "@/lib/seo";
import { langAttr } from "@/lib/strapi/academics-model";
import { getAcademicIndex } from "@/lib/strapi/academics";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { PageHero } from "@/components/layout/page-hero";
import { Container } from "@/components/ui/container";
import { ClientMessages } from "@/i18n/client-messages";
import type { DepartmentOption } from "./alerts-form";

export type AlertsSubpage = "confirm" | "manage" | "unsubscribe";

/** Metadata of a page behind a private link: never indexed, and the link is never passed on to other sites. */
export async function privatePageMetadata(page: AlertsSubpage): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "alerts" });
  return {
    ...pageMetadata({ locale, path: `${alertsHref}/${page}`, title: t(`${page}.title`), description: t(`${page}.intro`), noIndex: true }),
    referrer: "no-referrer",
    robots: { index: false, follow: false },
  };
}

/** Departments for the drop-down, from Strapi (hidden departments are left out there). */
export async function getDepartmentOptions(locale: Locale): Promise<DepartmentOption[]> {
  const { departments } = await getAcademicIndex(locale);
  return departments
    .map((d) => ({ slug: d.slug, name: d.name.value, lang: langAttr(d.name, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

/** Shared frame of the alerts pages: hero band, then the content in a card. */
export async function AlertsPage({ subpage, icon = Bell, children }: { subpage?: AlertsSubpage; icon?: LucideIcon; children: ReactNode }) {
  const locale = await resolveLocale();
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "alerts" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const title = subpage ? t(`${subpage}.title`) : t("title");
  return (
    <ClientMessages namespaces={["alerts"]}>
      <div style={accentStyle("green")}>
        <PageHero
          locale={locale}
          art={<FacultyArt id="alerts" accent="green" icon={icon} />}
          breadcrumbs={[
            { label: tCommon("home"), href: "/" },
            ...(subpage ? [{ label: t("title"), href: alertsHref }] : []),
            { label: title },
          ]}
          eyebrow={t("eyebrow")}
          title={title}
          intro={subpage ? t(`${subpage}.intro`) : t("intro")}
        />
        <Container size="wide" className="pt-section-sm pb-6 sm:pb-8">
          {children}
        </Container>
      </div>
    </ClientMessages>
  );
}

export function AlertsCard({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-8">{children}</div>;
}
