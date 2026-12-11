import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { routing, type Locale } from "@/i18n/routing";
import { searchHref } from "@/lib/search/model";
import { absoluteUrl, homeSocialImage, localePath, pageMetadata, SITE_URL } from "@/lib/seo";
import { buildPathways } from "@/lib/pathways";
import { getAcademicIndex, langAttr, levelGroupOf, programsHref } from "@/lib/strapi/academics";
import { getAdmissionsPage } from "@/lib/strapi/admissions";
import { getHomepageData, getHomepageSeo, homepageLoaded } from "@/lib/strapi/home";
import { getDownloads } from "@/lib/strapi/notices";
import { getAlbums, stripPhotos } from "@/lib/strapi/gallery";
import { getSiteChrome, type SiteChrome } from "@/lib/strapi/site";
import { AdmissionsBand } from "@/components/home/admissions-band";
import { AlertsStrip } from "@/components/home/alerts-strip";
import { AudiencePathways } from "@/components/home/audience-pathways";
import { CampusesSection } from "@/components/home/campuses-section";
import { EventsSection } from "@/components/home/events-section";
import { FacultiesGrid } from "@/components/home/faculties-grid";
import { GalleryStrip } from "@/components/home/gallery-strip";
import { HeroSlider } from "@/components/home/hero-slider";
import { NewsSection } from "@/components/home/news-section";
import { PartnersSection } from "@/components/home/partners-section";
import { ProgramQuickFinder, type QuickFinderFaculty, type QuickFinderProgram } from "@/components/home/program-quick-finder";
import { QuickActions } from "@/components/home/quick-actions";
import { StatsBand } from "@/components/home/stats-band";
import { VcMessage } from "@/components/home/vc-message";
import { WelcomePopupLazy } from "@/components/home/welcome-popup-lazy";
import { getWelcomePopup } from "@/lib/strapi/welcome-popup";
import { ContentStatusNote } from "@/components/layout/content-status-note";

/*
 * Rendering: static (ISR). Every Strapi read is a "use cache" function with a cache tag, so this page
 * is prerendered at build time and served from the cache. When an editor publishes, Strapi's webhook
 * calls /api/revalidate, which expires just the affected tags; the next visit gets fresh content.
 */

const intlLocale: Record<Locale, string> = { en: "en-GB", ur: "ur-PK" };
const homePath = (locale: Locale) => (locale === routing.defaultLocale ? "/" : `/${locale}`);

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const [seo, chrome] = await Promise.all([getHomepageSeo(locale), getSiteChrome(locale)]);
  const siteName = chrome?.siteName ?? (await getTranslations({ locale, namespace: "common" }))("siteName");
  const title = seo?.title ?? siteName;
  const description = seo?.description ?? chrome?.tagline ?? undefined;

  // The homepage's own social card (the main gate photo) unless an editor uploads one in Strapi.
  return pageMetadata({ locale, path: "/", title, description, image: seo?.image ?? homeSocialImage(locale), absoluteTitle: true });
}

/**
 * schema.org CollegeOrUniversity (built from Site Settings in Strapi) and the WebSite with its search,
 * which lets search engines offer a search box for the site.
 */
function structuredData(chrome: SiteChrome | null, locale: Locale) {
  if (!chrome) return null;
  const home = `${SITE_URL}${homePath(locale)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollegeOrUniversity",
        "@id": `${SITE_URL}/#university`,
        name: chrome.siteName,
        alternateName: chrome.shortName ?? undefined,
        url: home,
        description: chrome.tagline ?? undefined,
        logo: absoluteUrl(chrome.logo?.src),
        image: absoluteUrl(chrome.logo?.src),
        email: chrome.contact.email ?? undefined,
        telephone: chrome.contact.phone ?? undefined,
        address: chrome.contact.address
          ? { "@type": "PostalAddress", streetAddress: chrome.contact.address, addressLocality: "Swat", addressRegion: "Khyber Pakhtunkhwa", addressCountry: "PK" }
          : undefined,
        sameAs: chrome.socialLinks.map((s) => s.url),
      },
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        url: home,
        name: chrome.siteName,
        inLanguage: locale === "ur" ? "ur-PK" : "en-PK",
        publisher: { "@id": `${SITE_URL}/#university` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}${localePath(searchHref, locale)}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export default async function HomePage() {
  const locale = await resolveLocale();
  const [data, chrome, admissions, downloads, academics, albums, t, tCommon, tPaths, tAcademics, welcome] = await Promise.all([
    getHomepageData(locale),
    getSiteChrome(locale),
    getAdmissionsPage(locale),
    getDownloads(locale),
    getAcademicIndex(locale),
    getAlbums(locale),
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "home.pathways" }),
    getTranslations({ locale, namespace: "academics" }),
    getWelcomePopup(locale),
  ]);
  const { home, slides, stats, news, events, announcements, vc, faculties, campuses } = data;
  // "Find your program": every program and faculty from Strapi, names in the page language where written.
  const finderFaculties: QuickFinderFaculty[] = academics.faculties
    .filter((f) => academics.programs.some((p) => p.facultySlug === f.slug))
    .map((f) => ({ slug: f.slug, name: f.name.value, lang: langAttr(f.name, locale) }));
  const finderPrograms: QuickFinderProgram[] = academics.programs
    .map((p) => ({ slug: p.slug, name: p.name.value, lang: langAttr(p.name, locale), group: levelGroupOf(p.level), faculty: p.facultySlug }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const siteName = chrome?.siteName ?? tCommon("siteName");
  const quickActions = home?.quickActions ?? [];
  const jsonLd = structuredData(chrome, locale);
  const pathways = buildPathways({
    strapiLinks: [...quickActions, ...(home?.admissionsLinks ?? []), ...(chrome?.externalSystems ?? []), ...(chrome?.utilityLinks ?? [])],
    downloads,
    admissions: {
      hasSteps: Boolean(admissions?.steps.value.length),
      hasScholarships: Boolean(admissions?.scholarships),
      hasFaqs: Boolean(admissions?.faqs.length),
    },
    hasCampuses: campuses.length > 0,
    t: (key) => tPaths(key as Parameters<typeof tPaths>[0]),
  });

  return (
    <>
      <ContentStatusNote locale={locale} loaded={() => homepageLoaded(locale)} />
      {jsonLd ? (
        <script
          type="application/ld+json"
          // JSON.stringify output with "<" escaped, so CMS text can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}

      {slides.length ? (
        <HeroSlider
          slides={slides}
          locale={locale}
          heading={siteName}
          labels={{
            region: t("heroLabel"),
            slide: t.raw("slideLabel") as string,
            previous: t("previous"),
            next: t("next"),
            pause: t("pause"),
            play: t("play"),
            goTo: t.raw("goToSlide") as string,
          }}
        />
      ) : (
        <h1 className="sr-only">{siteName}</h1>
      )}

      <ProgramQuickFinder
        programs={finderPrograms}
        faculties={finderFaculties}
        action={localePath(programsHref, locale)}
        labels={{
          title: t("finder.title"),
          level: tAcademics("filters.level"),
          anyLevel: tAcademics("filters.allLevels"),
          faculty: tAcademics("filters.faculty"),
          anyFaculty: tAcademics("filters.allFaculties"),
          program: t("finder.program"),
          anyProgram: t("finder.anyProgram"),
          go: t("finder.go"),
          groups: {
            undergraduate: tAcademics("levelGroups.undergraduate"),
            postgraduate: tAcademics("levelGroups.postgraduate"),
            doctoral: tAcademics("levelGroups.doctoral"),
            short: tAcademics("levelGroups.short"),
          },
        }}
      />

      {/* The Vice Chancellor's message is the second section, straight after the hero. */}
      {vc ? (
        <div className="pt-section">
          <VcMessage
            vc={vc}
            locale={locale}
            labels={{
              eyebrow: t("vcEyebrow"),
              read: t("readMessage"),
              source: t("vcSource"),
              originalLanguage: t("vcOriginalLanguage"),
              role: vc.designation ? t("vcRole", { designation: vc.designation }) : null,
            }}
          />
        </div>
      ) : null}

      <QuickActions actions={quickActions} label={t("quickActions")} applyImage={home?.applyCardImage ?? null} />

      <AudiencePathways
        pathways={pathways}
        locale={locale}
        photos={home?.pathwayPhotos ?? {}}
        labels={{ eyebrow: t("pathways.eyebrow"), title: t("pathways.title") }}
      />

      <div className="mt-section">
        <StatsBand
          stats={stats}
          eyebrow={t("statsEyebrow")}
          title={home?.headings.stats ?? null}
          intlLocale={intlLocale[locale]}
          serifTitle={locale === "en"}
          image={home?.statsImage ?? null}
        />
      </div>

      {/* Below the fold: rendered when scrolled near (content-visibility), see .home-below in globals.css.
          Sections carry no vertical padding of their own: the one gap-section here spaces them all evenly.
          The footer's apply card brings its own top space (2.5rem, 3.5rem from sm), so the bottom padding
          only tops it up to one standard section gap after Partners & MoUs. */}
      <div className="home-below flex flex-col gap-section pt-section pb-[max(0px,calc(var(--spacing-section)_-_2.5rem))] sm:pb-[max(0px,calc(var(--spacing-section)_-_3.5rem))]">
        <NewsSection
          news={news}
          locale={locale}
          labels={{
            eyebrow: t("newsEyebrow"),
            title: home?.headings.news ?? t("newsEyebrow"),
            all: t("allNews"),
            notices: t("allNotices"),
            featured: t("featured"),
            readMore: t("readMore"),
          }}
        />

        <AlertsStrip labels={{ text: t("alerts.text"), button: t("alerts.button") }} />

        <EventsSection
          events={events}
          announcements={announcements}
          locale={locale}
          labels={{
            eyebrow: t("eventsEyebrow"),
            title: home?.headings.events ?? t("eventsEyebrow"),
            upcoming: t("upcoming"),
            past: t("past"),
            allEvents: t("allEvents"),
            announcements: t("announcements"),
            allAnnouncements: t("allAnnouncements"),
          }}
        />

        {home?.banner ? (
          <AdmissionsBand
            banner={home.banner}
            links={home.admissionsLinks}
            image={home.admissionsImage}
            locale={locale}
            labels={{ eyebrow: t("admissionsEyebrow"), applyBy: t.raw("applyBy") as string }}
          />
        ) : null}

        <FacultiesGrid
          faculties={faculties}
          locale={locale}
          labels={{
            eyebrow: t("facultiesEyebrow"),
            title: home?.headings.faculties ?? t("facultiesEyebrow"),
            intro: home?.facultiesIntro ?? null,
            all: t("allFaculties"),
            centre: t("centre"),
            centreChip: t("centreChip"),
            departments: (count) => t("departments", { count }),
          }}
        />

        <CampusesSection
          campuses={campuses}
          locale={locale}
          labels={{
            eyebrow: t("campusesEyebrow"),
            title: home?.headings.campuses ?? t("campusesEyebrow"),
            established: (year) => t("established", { year: String(year) }),
            about: t("aboutCampus"),
          }}
        />

        <GalleryStrip
          photos={stripPhotos(albums, 6)}
          locale={locale}
          labels={{ eyebrow: t("gallery.eyebrow"), title: t("gallery.title"), all: t("gallery.all") }}
        />

        <PartnersSection
          partners={home?.partners ?? []}
          locale={locale}
          labels={{
            eyebrow: t("partnersEyebrow"),
            title: home?.headings.partners ?? t("partnersEyebrow"),
            mou: (year) => t("mou", { year: String(year) }),
          }}
        />
      </div>
      {welcome ? (
        <WelcomePopupLazy
          popup={welcome}
          messageHref="/about/vice-chancellor"
          labels={{ title: t("welcome.title"), readMessage: t("welcome.readMessage"), continue: t("welcome.continue"), close: t("welcome.close"), source: t("welcome.source") }}
        />
      ) : null}
    </>
  );
}
