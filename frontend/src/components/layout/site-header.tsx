import { ArrowRight, ArrowUpRight, Bell } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localeNames, routing, type Locale } from "@/i18n/routing";
import { alertsHref } from "@/lib/alerts-model";
import { cn } from "@/lib/cn";
import { iconFor } from "@/lib/icons";
import { getLatestPost } from "@/lib/strapi/posts";
import type { SiteChrome } from "@/lib/strapi/site";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Brand } from "./brand";
import { DesktopNav, type NavFeature } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { SearchCommand } from "./search-command";
import { SmartLink } from "./smart-link";

interface SiteHeaderProps {
  locale: Locale;
  chrome: SiteChrome | null;
}

/**
 * Two rows:
 * 1. Utility bar (deep forest green, 32px, desktop only): daily portals from Strapi + language + theme. It is not
 *    sticky, so it scrolls away (hides) as soon as the page scrolls. On phones the same links live in the menu.
 * 2. Main bar (sticky, one compact row): crest and name, menu, search, Apply. Once it sticks it shrinks to a thin
 *    opaque strip with a soft shadow: crest + menu + Apply (the name and the search button fold away from
 *    1280px; Ctrl/Cmd+K still opens search).
 */
export async function SiteHeader({ locale, chrome }: SiteHeaderProps) {
  const [t, tTheme, tCommon, tLanguage, tSearch, latestNews] = await Promise.all([
    getTranslations({ locale, namespace: "header" }),
    getTranslations({ locale, namespace: "theme" }),
    getTranslations({ locale, namespace: "common" }),
    getTranslations({ locale, namespace: "language" }),
    getTranslations({ locale, namespace: "search" }),
    getLatestPost(locale, "news"),
  ]);

  const siteName = chrome?.siteName ?? tCommon("siteName");
  const homeLabel = t("homeLink", { siteName });
  const groups = chrome?.mainNavigation ?? [];
  const themeLabels = { toggle: tTheme("toggle") };
  // Translated here so the always-loaded client components need no message formatting.
  const otherLocale = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;
  const languageLabels = {
    switchTo: tLanguage("switchTo", { language: localeNames[otherLocale] }),
    label: tLanguage("label"),
  };
  const searchLabels = { button: tSearch("button"), buttonLong: tSearch("buttonLong"), shortcut: tSearch("shortcut") };
  const apply = chrome?.applyHref ? { href: chrome.applyHref, external: chrome.applyExternal } : null;

  // Featured slot in the News & Events panel: the newest story from Strapi.
  const features: NavFeature[] = latestNews
    ? [{ groupHref: "/news", eyebrow: t("latestNews"), post: latestNews }]
    : [];

  return (
    <>
      {/* Utility bar (desktop): a slim band in a darker shade of the primary (logo) green, with light text and a
          faint hairline at the bottom. */}
      <div className="relative z-50 hidden bg-forest-900 text-forest-50 lg:block dark:bg-forest-950">
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
        <Container size="wide" className="flex h-8 items-center justify-between gap-6">
          <nav aria-label={t("utilityNavigation")} className="min-w-0">
            <ul className="flex items-center gap-0.5">
              {(chrome?.utilityLinks ?? []).map((link) => {
                const Icon = iconFor(link.icon);
                return (
                  <li key={link.href}>
                    <SmartLink
                      href={link.href}
                      external={link.external}
                      externalIcon={false}
                      title={link.description ?? undefined}
                      className="group/u inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-caption font-medium text-forest-50 transition-colors hover:bg-white/10 hover:text-forest-200 focus-visible:text-forest-200 focus-visible:outline-forest-200"
                    >
                      <Icon aria-hidden className="size-3.5 text-forest-200" strokeWidth={1.75} />
                      {link.label}
                      {link.external ? (
                        <ArrowUpRight
                          aria-hidden
                          className="size-3 opacity-60 transition-opacity group-hover/u:opacity-100 rtl:-scale-x-100"
                        />
                      ) : null}
                    </SmartLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSwitcher tone="inverted" labels={languageLabels} />
            <span aria-hidden className="h-4 w-px bg-white/15" />
            <ThemeToggle size="sm" tone="inverted" labels={themeLabels} />
          </div>
        </Container>
      </div>

      <HeaderShell>
        {/* Background on its own layer: a backdrop-filter on <header> would break `fixed` children. */}
        <div
          aria-hidden
          className={cn(
            // Always opaque (never see-through), so the bar and the menus under it stay readable on any page.
            "absolute inset-0 -z-10 border-b border-line bg-header",
            "transition-[border-color,box-shadow] duration-300 ease-out",
            "group-data-[scrolled=true]/header:border-transparent",
            "group-data-[scrolled=true]/header:shadow-[0_6px_24px_-12px_rgb(0_38_22/0.35)] dark:group-data-[scrolled=true]/header:shadow-[0_6px_24px_-10px_rgb(0_0_0/0.8)]",
          )}
        />
        {/* Shrinks once stuck (height follows --header-h, see globals.css). */}
        <Container
          size="wide"
          className="flex h-(--header-h) items-center gap-3 transition-[height] duration-300 ease-out-expo xl:gap-3 2xl:gap-5"
        >
          <Brand siteName={siteName} logo={chrome?.logo ?? null} homeLabel={homeLabel} compact className="me-auto xl:me-0 xl:shrink-0" />

          <div className="hidden h-full flex-1 justify-center xl:flex">
            <DesktopNav
              groups={groups}
              label={t("mainNavigation")}
              overviewLabel={t("overview")}
              features={features}
              promo={
                apply
                  ? {
                      eyebrow: t("promoEyebrow"),
                      title: t("promoTitle"),
                      text: t("promoText"),
                      cta: t("applyNow"),
                      href: apply.href,
                      external: apply.external,
                    }
                  : null
              }
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-2 xl:gap-1.5 2xl:gap-2">
            <div className="contents xl:group-data-[scrolled=true]/header:hidden">
              <SearchCommand groups={groups} labels={searchLabels} />
              {/* Phones under 408px have no room for a full 44px button; the menu has the same link. */}
              <Link
                href={alertsHref}
                aria-label={t("getAlerts")}
                title={t("getAlerts")}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-transparent text-fg transition-[border-color,background-color,color] duration-150 ease-out hover:bg-canvas-subtle max-[25.5rem]:hidden xl:size-10 xl:rounded-full xl:border-line xl:hover:border-primary/40 xl:hover:bg-primary/8 xl:hover:text-primary-text"
              >
                <Bell aria-hidden className="size-5" />
              </Link>
            </div>
            {apply ? (
              <SmartLink
                href={apply.href}
                external={apply.external}
                className={cn(
                  buttonVariants({ variant: "apply", size: "md" }),
                  // Visible at every width, compact on phones: the admissions path is never hidden in a menu.
                  "group/button inset-ring-0 h-11 gap-1.5 px-3 max-sm:rounded-md sm:h-10 sm:gap-2 sm:px-4.5 xl:px-4 2xl:px-4.5 group-data-[scrolled=true]/header:h-9",
                  // A soft maroon shadow that deepens as the button lifts a pixel on hover (no lift with reduced motion).
                  "shadow-[0_2px_8px_-2px_rgb(106_25_27/0.35)] duration-150 hover:-translate-y-px hover:shadow-[0_6px_16px_-4px_rgb(106_25_27/0.45)] motion-reduce:hover:translate-y-0",
                )}
              >
                {t("apply")}
                <ArrowRight
                  aria-hidden
                  className="transition-transform duration-150 ease-out group-hover/button:translate-x-1 rtl:-scale-x-100 rtl:group-hover/button:-translate-x-1"
                />
              </SmartLink>
            ) : null}
            <MobileMenu
              groups={groups}
              services={chrome?.externalSystems ?? []}
              apply={apply}
              brand={{ siteName, logo: chrome?.logo ?? null }}
              labels={{
                open: t("openMenu"),
                close: t("closeMenu"),
                menu: t("menu"),
                overview: t("overview"),
                apply: t("applyNow"),
                quickLinks: t("quickLinks"),
                preferences: t("preferences"),
                getAlerts: t("getAlerts"),
                adminLogin: t("adminLogin"),
                newTab: tCommon("opensInNewTab"),
                homeLink: homeLabel,
                theme: themeLabels,
                language: languageLabels,
              }}
            />
          </div>
        </Container>
      </HeaderShell>
    </>
  );
}
