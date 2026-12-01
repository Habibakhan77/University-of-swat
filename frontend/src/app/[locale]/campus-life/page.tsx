import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Trees } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { campusLifeHref, getFacilities, facilitiesLoaded } from "@/lib/strapi/organisation";
import { getSiteChrome, type NavLink } from "@/lib/strapi/site";
import { HeroChip } from "@/components/academics/academic-hero";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { PageHero } from "@/components/layout/page-hero";
import { EmptyState } from "@/components/academics/program-explorer";
import { FacilityCard, NamedIcon } from "@/components/organisation/facility-card";
import { Container } from "@/components/ui/container";
import { ContentStatusNote } from "@/components/layout/content-status-note";
import { SmartLink } from "@/components/layout/smart-link";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "organisation" });
  return pageMetadata({ locale, path: campusLifeHref, title: t("campusLifeTitle"), description: t("campusLifeIntro") });
}

/**
 * Students & Campus Life: the students' hub. Its links are the "Students & Campus Life" menu item in Strapi
 * (Site Settings → Main navigation), each with its icon and one line; then the online services students use
 * (Site Settings → External systems); then one card per Campus Life page (library, sports, hostels, …).
 */
export default async function CampusLifePage() {
  const locale = await resolveLocale();
  const [facilities, chrome, t, tCommon] = await Promise.all([
    getFacilities(locale),
    getSiteChrome(locale),
    getTranslations({ locale, namespace: "organisation" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

  // No Campus Life landing entry in Strapi: the hero shows the first page's real (credited) photo.
  const heroImage = facilities.find((f) => f.image)?.image ?? null;
  // The hub's own links, minus the jump to this page's online services (shown right below).
  const hubLinks = (chrome?.mainNavigation.find((g) => g.href === campusLifeHref)?.links ?? []).filter((l) => !l.href.startsWith(`${campusLifeHref}#`));
  const services = chrome?.externalSystems ?? [];

  return (
    <div style={accentStyle("green")}>
      <ContentStatusNote locale={locale} loaded={() => facilitiesLoaded(locale)} />
      <PageHero
        locale={locale}
        image={heroImage}
        art={<FacultyArt id="campus-life" accent="green" icon={Trees} />}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("campusLifeTitle") }]}
        eyebrow={t("campusLifeEyebrow")}
        title={t("campusLifeTitle")}
        intro={t("campusLifeIntro")}
        meta={facilities.length ? <HeroChip icon={Trees}>{t("facilitiesCount", { count: facilities.length })}</HeroChip> : null}
      />
      {hubLinks.length ? (
        <Container as="section" size="wide" aria-labelledby="hub" className="flex flex-col gap-8 pt-section-sm">
          <HomeSectionHeader id="hub" locale={locale} size="md" eyebrow={t("hubEyebrow")} title={t("hubTitle")} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {hubLinks.map((link) => (
              <li key={link.href} className="flex">
                <HubTile link={link} />
              </li>
            ))}
          </ul>
        </Container>
      ) : null}

      {services.length ? (
        <Container as="section" size="wide" id="online-services" aria-labelledby="online-services-title" className="flex flex-col gap-8 pt-section-sm">
          <HomeSectionHeader id="online-services-title" locale={locale} size="md" eyebrow={t("onlineServicesEyebrow")} title={t("onlineServicesTitle")} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((link) => (
              <li key={link.href} className="flex">
                <HubTile link={link} />
              </li>
            ))}
          </ul>
        </Container>
      ) : null}

      {/* Small bottom padding: with the footer's apply card above it, about one section gap. */}
      <Container as="section" size="wide" aria-labelledby="explore" className="flex flex-col gap-8 pt-section-sm pb-6 sm:pb-8">
        <HomeSectionHeader id="explore" locale={locale} eyebrow={t("facilityEyebrows.explore")} title={t("exploreCampusLife")} />
        {facilities.length ? (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {facilities.map((f) => (
              <li key={f.slug}>
                <FacilityCard facility={f} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t("unavailable")} hint={t("tryLater")} />
        )}
      </Container>
    </div>
  );
}

/** One hub link: icon tile, label and its one line from Strapi. */
function HubTile({ link }: { link: NavLink }) {
  return (
    <SmartLink
      href={link.href}
      external={link.external}
      externalIcon={false}
      className="group/hub flex w-full items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md"
    >
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-fg transition-colors group-hover/hub:bg-primary group-hover/hub:text-primary-fg">
        <NamedIcon iconName={link.icon} className="size-5" strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm font-semibold text-fg group-hover/hub:text-primary-text">{link.label}</span>
        {link.description ? <span className="text-caption text-fg-subtle">{link.description}</span> : null}
      </span>
      {link.external ? (
        <ArrowUpRight aria-hidden className="size-4 shrink-0 text-fg-subtle rtl:-scale-x-100" />
      ) : (
        <ArrowRight aria-hidden className="size-4 shrink-0 text-fg-subtle transition-transform group-hover/hub:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/hub:-translate-x-0.5" />
      )}
    </SmartLink>
  );
}
