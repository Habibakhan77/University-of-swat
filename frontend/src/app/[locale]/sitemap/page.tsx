import type { Metadata } from "next";
import { ArrowRight, Map } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { pageMetadata } from "@/lib/seo";
import { getSitemap, type SitemapBranch, type SitemapLink, type SitemapSection } from "@/lib/sitemap";
import { sitemapHref } from "@/lib/sitemap-model";
import { AcademicHero } from "@/components/academics/academic-hero";
import { EmptyState } from "@/components/academics/program-explorer";
import { SmartLink } from "@/components/layout/smart-link";
import { Container } from "@/components/ui/container";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "sitemap" });
  return pageMetadata({ locale, path: sitemapHref, title: t("title"), description: t("intro") });
}

/** Sitemap for people (/sitemap, /ur/sitemap): see lib/sitemap.ts. Search engines use /sitemap.xml. */
export default async function SitemapPage() {
  const locale = await resolveLocale();
  const [t, tCommon, sections] = await Promise.all([
    getTranslations({ locale, namespace: "sitemap" }),
    getTranslations({ locale, namespace: "common" }),
    getSitemap(locale),
  ]);

  return (
    <>
      <AcademicHero
        compact
        id="sitemap"
        accent="green"
        icon={Map}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        eyebrow={t("eyebrow")}
        title={t("title")}
        summary={t("intro")}
      />
      <Container size="wide" className="flex flex-col gap-5 pt-section-sm pb-6 sm:pb-8">
        {sections.length ? sections.map((section) => <Section key={section.id} section={section} />) : <EmptyState title={t("loadFailed")} hint="" />}
      </Container>
    </>
  );
}

function Section({ section }: { section: SitemapSection }) {
  return (
    <section aria-labelledby={section.id} className="rounded-2xl border border-line border-t-4 border-t-primary bg-surface p-5 shadow-sm sm:p-7">
      <h2 id={section.id} className="text-heading-lg text-fg">
        {section.href ? (
          <SmartLink href={section.href} external={false} className="group/s inline-flex items-center gap-2 hover:text-primary-text hover:underline">
            {section.title}
            <ArrowRight aria-hidden className="size-5 text-accent-text rtl:-scale-x-100" />
          </SmartLink>
        ) : (
          section.title
        )}
      </h2>
      {section.links.length ? <LinkList links={section.links} className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" /> : null}
      {section.branches.length === 1 ? (
        <Branch branch={section.branches[0]} className="mt-5 border-t border-line pt-5" listClassName="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" />
      ) : section.branches.length ? (
        <div className="mt-5 grid gap-x-8 gap-y-6 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-3">
          {section.branches.map((branch) => (
            <Branch key={branch.heading.label} branch={branch} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Branch({ branch, className, listClassName }: { branch: SitemapBranch; className?: string; listClassName?: string }) {
  const { heading } = branch;
  return (
    <div className={className}>
      <h3 lang={heading.lang} className="text-heading-sm text-accent-text">
        {"href" in heading ? (
          <SmartLink href={heading.href} external={heading.external} className="hover:underline">
            {heading.label}
          </SmartLink>
        ) : (
          heading.label
        )}
      </h3>
      {branch.links.length ? <LinkList links={branch.links} className={listClassName} /> : null}
    </div>
  );
}

function LinkList({ links, className }: { links: SitemapLink[]; className?: string }) {
  return (
    <ul className={className}>
      {links.map((link) => (
        <li key={`${link.href}-${link.label}`} className="min-w-0">
          <SmartLink
            href={link.href}
            external={link.external}
            lang={link.lang}
            className="inline-flex min-h-9 items-center gap-1.5 py-1 text-body-sm text-fg-muted hover:text-primary-text hover:underline"
          >
            {link.label}
          </SmartLink>
        </li>
      ))}
    </ul>
  );
}
