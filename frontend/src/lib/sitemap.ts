import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { alertsHref } from "@/lib/alerts-model";
import { azHref } from "@/lib/sitemap-model";
import { displayName, getAcademicIndex, langAttr } from "@/lib/strapi/academics";
import { galleryHref } from "@/lib/strapi/gallery-model";
import { getFacilities, getOffices } from "@/lib/strapi/organisation";
import { getSiteChrome } from "@/lib/strapi/site";

export interface SitemapLink {
  label: string;
  href: string;
  external: boolean;
  /** Set when the label is in another language than the page. */
  lang?: Locale;
}

/** A titled list inside a section, e.g. a faculty (linked) with its departments. */
export interface SitemapBranch {
  heading: SitemapLink | { label: string; lang?: Locale };
  links: SitemapLink[];
}

export interface SitemapSection {
  id: string;
  title: string;
  href: string | null;
  links: SitemapLink[];
  branches: SitemapBranch[];
}

/**
 * The /sitemap page: the menu from Strapi (Site Settings → main navigation), with every faculty and department
 * under Academics, offices under About and facilities under Campus Life, then the pages that are not in the
 * menu. Each section is found by its address, so renaming or reordering the menu in Strapi just works, and
 * a list whose menu section is missing is shown with the other pages at the end.
 */
export async function getSitemap(locale: Locale): Promise<SitemapSection[]> {
  const [chrome, academics, offices, facilities, t, tHeader, tAz, tGallery] = await Promise.all([
    getSiteChrome(locale),
    getAcademicIndex(locale),
    getOffices(locale),
    getFacilities(locale),
    getTranslations({ locale, namespace: "sitemap" }),
    getTranslations({ locale, namespace: "header" }),
    getTranslations({ locale, namespace: "search.az" }),
    getTranslations({ locale, namespace: "gallery" }),
  ]);

  const extra: Record<string, SitemapBranch[]> = {
    "/about": [
      {
        heading: { label: t("offices") },
        links: offices.map((o) => ({ label: o.name.value, href: o.href, external: false, lang: langAttr(o.name, locale) })),
      },
    ],
    "/academics": academics.faculties.map((f) => {
      const name = displayName({ name: f.name }, locale);
      return {
        heading: { label: name.value, href: f.href, external: false, lang: langAttr(name, locale) },
        links: f.departments.map((d) => ({ label: d.name.value, href: d.href, external: false, lang: langAttr(d.name, locale) })),
      };
    }),
    "/campus-life": [
      {
        heading: { label: t("facilities") },
        links: facilities.map((f) => ({ label: f.title.value, href: f.href, external: false, lang: langAttr(f.title, locale) })),
      },
    ],
  };

  const sections: SitemapSection[] = [];
  const listed = new Set<string>();
  for (const [i, group] of (chrome?.mainNavigation ?? []).entries()) {
    const branches = (group.href && extra[group.href]) || [];
    if (group.href) delete extra[group.href];
    // The same address is listed once per section: the section title already links its first page.
    const seen = new Set<string>(group.href ? [group.href] : []);
    for (const branch of branches) for (const link of branch.links) seen.add(link.href);
    const links = group.links
      .filter((link) => !seen.has(link.href) && seen.add(link.href))
      .map((link) => ({ label: link.label, href: link.href, external: link.external }));
    for (const href of seen) listed.add(href);
    sections.push({ id: `section-${i}`, title: group.label, href: group.href, links, branches: branches.filter((b) => b.links.length || "href" in b.heading) });
  }

  // Footer pages that are not in the menu, then the two pages the site adds itself.
  const more: SitemapLink[] = [];
  const add = (link: SitemapLink) => {
    if (listed.has(link.href)) return;
    listed.add(link.href);
    more.push(link);
  };
  add({ label: tHeader("getAlerts"), href: alertsHref, external: false });
  add({ label: tGallery("title"), href: galleryHref, external: false });
  add({ label: tAz("title"), href: azHref, external: false });
  for (const column of chrome?.footerColumns ?? []) {
    for (const link of column.links) add({ label: link.label, href: link.href, external: link.external });
  }
  // Contact is in the About menu too; people look for it on its own.
  const contact = [...(chrome?.mainNavigation ?? []).flatMap((g) => g.links), ...(chrome?.footerColumns ?? []).flatMap((c) => c.links)].find((l) => l.href === "/contact");
  if (contact && !more.some((l) => l.href === contact.href)) more.push({ label: contact.label, href: contact.href, external: false });

  const left = Object.values(extra).flat().filter((b) => b.links.length);
  // With nothing from Strapi at all, the page shows its "try again" note instead of two lonely links.
  if (sections.length || left.length) {
    sections.push({ id: "section-more", title: t("more"), href: null, links: more, branches: left });
  }

  const services = (chrome?.externalSystems ?? []).map((s) => ({ label: s.label, href: s.href, external: s.external }));
  if (services.length) sections.push({ id: "section-services", title: t("services"), href: null, links: services, branches: [] });
  return sections;
}
