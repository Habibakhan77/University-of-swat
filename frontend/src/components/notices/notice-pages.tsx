import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, CalendarClock, ExternalLink, FileStack, Info, Tag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { jsonLd, localePath, pageMetadata, SITE_URL } from "@/lib/seo";
import { langAttr, OFFLINE_SLUG } from "@/lib/strapi/academics-model";
import { blocksToText } from "@/lib/strapi/blocks";
import { formatDay, getLatestSlugs, getNoticeBySlug, getNoticePage, type Notice, type NoticeKind, jobsLoaded, tendersLoaded } from "@/lib/strapi/notices";
import { hiddenEntryTarget } from "@/lib/strapi/hidden";
import { HeroChip } from "@/components/academics/academic-hero";
import { FacultyArt, accentStyle } from "@/components/academics/faculty-art";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { PageHero } from "@/components/layout/page-hero";
import { EnglishOnlyNote } from "@/components/academics/panels";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { RichText } from "@/components/ui/rich-text";
import { LiveStatus } from "./live-status";
import { NOTICE_PAGE_SIZE, NoticeList, NoticeListFromUrl, listHref, noticeFacts } from "./notice-views";
import { ShareButtons } from "./share-buttons";
import { Documents, SourceNote } from "./shared";
import { ClientMessages } from "@/i18n/client-messages";
import { ContentStatusNote } from "@/components/layout/content-status-note";

/**
 * Tenders and Jobs share one layout: a filterable, paginated list and a detail page per notice.
 * The route files under app/[locale]/tenders and app/[locale]/jobs only pick the kind.
 */

const copy = (kind: NoticeKind) =>
  kind === "tender"
    ? ({
        title: "tendersTitle",
        intro: "tendersIntro",
        eyebrow: "tendersEyebrow",
        accent: "maroon",
        icon: FileStack,
      } as const)
    : ({
        title: "jobsTitle",
        intro: "jobsIntro",
        eyebrow: "jobsEyebrow",
        accent: "grey",
        icon: Briefcase,
      } as const);

export async function noticeListMetadata(kind: NoticeKind): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "notices" });
  const c = copy(kind);
  return pageMetadata({
    locale,
    path: listHref(kind),
    title: t(c.title),
    description: t(c.intro),
  });
}

export async function NoticeListPage({
  kind,
  searchParams,
}: {
  kind: NoticeKind;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await resolveLocale();
  // Only the first page (cached): its total labels the hero; the list below asks for the page in the URL.
  const [first, t, tCommon] = await Promise.all([
    getNoticePage(kind, locale, "", "", 1, NOTICE_PAGE_SIZE),
    getTranslations({ locale, namespace: "notices" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const c = copy(kind);
  return (
    <ClientMessages namespaces={["notices"]}>
      <ContentStatusNote locale={locale} loaded={() => (kind === "job" ? jobsLoaded : tendersLoaded)(locale)} />
      <div style={accentStyle(c.accent)}>
        <PageHero
          locale={locale}
          art={<FacultyArt id={kind} accent={c.accent} icon={c.icon} />}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t(c.title) }]}
          eyebrow={t(c.eyebrow)}
          title={t(c.title)}
          intro={t(c.intro)}
          meta={first.total ? <HeroChip icon={c.icon}>{t("itemsCount", { count: first.total })}</HeroChip> : null}
        />
        {/* Small bottom padding: with the footer's apply card above it, about one section gap. */}
        <Container as="section" size="wide" aria-labelledby="notices" className="flex flex-col gap-8 pt-section-sm pb-6 sm:pb-8">
          <HomeSectionHeader id="notices" locale={locale} eyebrow={t("eyebrows.list")} title={kind === "tender" ? t("allTenders") : t("allJobs")} />
          <Suspense fallback={<NoticeList kind={kind} status="" page={1} now={null} locale={locale} />}>
            <NoticeListFromUrl kind={kind} searchParams={searchParams} locale={locale} />
          </Suspense>
        </Container>
      </div>
    </ClientMessages>
  );
}

/**
 * Only the newest are prerendered at build time (hundreds were imported from the old site); every other one
 * renders on its first visit and is then cached like the rest, until Strapi's webhook refreshes it.
 */
export const PRERENDER_LATEST = 30;

/** The same slugs for both languages (slugs are shared). */
export async function noticeStaticParams(kind: NoticeKind) {
  const slugs = await getLatestSlugs(kind === "tender" ? "/tenders" : "/jobs", PRERENDER_LATEST);
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: OFFLINE_SLUG }];
}

async function find(kind: NoticeKind, params: Promise<{ slug: string }>): Promise<{ locale: Locale; notice: Notice }> {
  const { slug } = await params;
  const locale = await resolveLocale();
  const notice = await getNoticeBySlug(kind, locale, slug);
  if (!notice) {
    // Not published: hidden entries (personal data) go to the News page; anything else is a 404.
    const target = await hiddenEntryTarget(`${listHref(kind)}/${slug}`);
    if (target) redirect({ href: target, locale });
    notFound();
  }
  return { locale, notice };
}

export async function noticeMetadata(kind: NoticeKind, params: Promise<{ slug: string }>): Promise<Metadata> {
  const { locale, notice } = await find(kind, params);
  return pageMetadata({
    locale,
    path: notice.href,
    title: notice.title.value,
    description: notice.summary?.value ?? blocksToText(notice.description?.value),
    image: notice.documents.find((d) => d.image)?.image,
  });
}

export async function NoticeDetailPage({ kind, params }: { kind: NoticeKind; params: Promise<{ slug: string }> }) {
  const { locale, notice } = await find(kind, params);
  const [t, tCommon] = await Promise.all([getTranslations({ locale, namespace: "notices" }), getTranslations({ locale, namespace: "common" })]);
  const c = copy(kind);
  const base = listHref(kind);
  const url = `${SITE_URL}${localePath(notice.href, locale)}`;
  const facts = noticeFacts(notice, locale, t);
  // The description is left out when it only repeats the summary.
  const description =
    notice.description && blocksToText(notice.description.value).trim() !== notice.summary?.value.trim() ? notice.description : null;

  const structured =
    kind === "job"
      ? {
          "@context": "https://schema.org",
          "@type": "JobPosting",
          title: notice.title.value,
          description: notice.summary?.value ?? (blocksToText(notice.description?.value) || notice.title.value),
          datePosted: notice.publishDate,
          validThrough: notice.deadline ?? undefined,
          totalJobOpenings: notice.positions ?? undefined,
          hiringOrganization: {
            "@type": "CollegeOrUniversity",
            name: tCommon("siteName"),
            sameAs: SITE_URL,
          },
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Swat",
              addressRegion: "Khyber Pakhtunkhwa",
              addressCountry: "PK",
            },
          },
          url,
        }
      : {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: notice.title.value,
          datePublished: notice.publishDate,
          url,
          publisher: {
            "@type": "CollegeOrUniversity",
            name: tCommon("siteName"),
            url: SITE_URL,
          },
        };

  return (
    <ClientMessages namespaces={["notices"]}>
      <ContentStatusNote locale={locale} loaded={() => (kind === "job" ? jobsLoaded : tendersLoaded)(locale)} />
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
        {/* The title spans the green band (no side art): notice titles are long. */}
        <PageHero
          locale={locale}
          size="compact"
          art={null}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t(c.title), href: base }, { label: notice.title.value }]}
          eyebrow={t(c.title)}
          title={notice.title.value}
          titleLang={langAttr(notice.title, locale)}
          intro={notice.summary?.value}
          introLang={langAttr(notice.summary, locale)}
          meta={
            <>
              <LiveStatus state={notice.state} deadline={notice.deadline} className="h-8 px-3 shadow-sm" />
              {notice.jobType ? <HeroChip icon={Tag}>{t(`jobTypes.${notice.jobType}`)}</HeroChip> : null}
              {notice.deadline ? (
                <HeroChip icon={CalendarClock}>
                  {kind === "tender" ? t("closingDate") : t("lastDate")}:{" "}
                  <time dateTime={notice.deadline}>{formatDay(notice.deadline, locale)}</time>
                </HeroChip>
              ) : null}
            </>
          }
        />

        {/* Small bottom padding: with the footer's apply card above it, about one section gap. */}
        <Container size="wide" className="grid gap-section-sm pt-section-sm pb-6 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          <article className="flex min-w-0 flex-col gap-8">
            {notice.state !== "open" ? <ClosedNote message={t("closedNote", { kind })} /> : null}

            {description ? (
              <div className="flex flex-col gap-2">
                <EnglishOnlyNote content={description} />
                <RichText blocks={description.value} lang={langAttr(description, locale)} className="max-w-prose text-body-lg" />
              </div>
            ) : null}

            <div className="max-w-3xl">
              <Documents files={notice.documents} headingId="notice-documents" lang={notice.title.lang === locale ? undefined : "en"} />
            </div>

            <div className="max-w-prose">
              <SourceNote url={notice.sourceUrl} />
            </div>

            <div>
              <ButtonLink href={base} variant="ghost" leadingIcon={<ArrowLeft aria-hidden className="rtl:-scale-x-100" />}>
                {kind === "tender" ? t("allTenders") : t("allJobs")}
              </ButtonLink>
            </div>
          </article>

          <aside className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
            <section aria-labelledby="notice-details" className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6 shadow-xs">
              <h2 id="notice-details" className="inline-flex items-center gap-2 text-overline text-maroon-700 uppercase dark:text-forest-100">
                <span aria-hidden className="h-0.5 w-6 rounded-full bg-[var(--logo-gold,var(--color-accent))]" />
                {t("details")}
              </h2>
              <dl className="flex flex-col gap-4">
                {facts.map(({ key, icon: Icon, label, value }) => (
                  <div key={key} className="relative min-h-9 min-w-0 ps-12">
            <dt className="text-caption text-fg-subtle">
              <span aria-hidden className="absolute start-0 top-0 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-fg">
                <Icon aria-hidden className="size-4.5" />
              </span>
              {label}
            </dt>
            <dd className="text-body-sm font-semibold break-words text-fg">{value}</dd>
          </div>
                ))}
              </dl>
              {notice.applyUrl ? (
                <a href={notice.applyUrl} target="_blank" rel="noopener" className={buttonVariants({ fullWidth: true })}>
                  {t("apply")}
                  <ExternalLink aria-hidden className="size-4" />
                  <span className="sr-only">{tCommon("opensInNewTab")}</span>
                </a>
              ) : null}
            </section>
            <ShareButtons url={url} title={notice.title.value} className="rounded-3xl border border-line bg-surface p-6 shadow-xs" />
          </aside>
        </Container>
      </>
    </ClientMessages>
  );
}

/** Shown when an editor has closed or cancelled the notice (deadline-based closing is shown by the badge). */
function ClosedNote({ message }: { message: string }) {
  return (
    <p className="inline-flex items-start gap-2 self-start rounded-xl bg-canvas-subtle px-4 py-3 text-body-sm text-fg-muted">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}
