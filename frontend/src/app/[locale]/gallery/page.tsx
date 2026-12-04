import type { Metadata } from "next";
import { Images } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { ClientMessages } from "@/i18n/client-messages";
import { pageMetadata } from "@/lib/seo";
import { langAttr } from "@/lib/strapi/academics-model";
import { albumsLoaded, galleryHref, getAlbums } from "@/lib/strapi/gallery";
import { formatDay } from "@/lib/strapi/notices-model";
import { HeroChip } from "@/components/academics/academic-hero";
import { EmptyState } from "@/components/academics/program-explorer";
import { PhotoGrid } from "@/components/gallery/photo-grid";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { ContentStatusNote } from "@/components/layout/content-status-note";
import { PageHero } from "@/components/layout/page-hero";
import { Container } from "@/components/ui/container";
import { SectionNav } from "@/components/ui/section-nav";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const t = await getTranslations({ locale, namespace: "gallery" });
  return pageMetadata({ locale, path: galleryHref, title: t("title"), description: t("intro") });
}

/** Media Gallery: photo albums from Strapi (Gallery album, edited by the Media Cell), each photo in a lightbox with its credit. */
export default async function GalleryPage() {
  const locale = await resolveLocale();
  const [albums, t, tCommon] = await Promise.all([
    getAlbums(locale),
    getTranslations({ locale, namespace: "gallery" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const count = albums.reduce((sum, a) => sum + a.photos.length, 0);

  return (
    <ClientMessages namespaces={["gallery"]}>
      <ContentStatusNote locale={locale} loaded={() => albumsLoaded(locale)} />
      <PageHero
        locale={locale}
        image={albums[0]?.photos[0] ?? null}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        eyebrow={t("eyebrow")}
        title={t("title")}
        intro={t("intro")}
        meta={count ? <HeroChip icon={Images}>{t("photosCount", { count })}</HeroChip> : null}
      />
      {albums.length > 1 ? <SectionNav label={t("albums")} items={albums.map((a) => ({ id: a.slug, label: a.title.value }))} className="mt-6" /> : null}
      <div className="flex flex-col gap-section pt-section-sm pb-6 sm:pb-8">
        {albums.length ? (
          albums.map((album) => (
            <Container key={album.slug} as="section" size="wide" aria-labelledby={album.slug} className="flex flex-col gap-6">
              <HomeSectionHeader
                id={album.slug}
                locale={locale}
                eyebrow={album.date ? formatDay(album.date, locale, "long") : t("photosCount", { count: album.photos.length })}
                title={album.title.value}
                intro={album.description?.value}
                introLang={album.description ? langAttr(album.description, locale) : undefined}
              />
              <PhotoGrid photos={album.photos} album={album.title.value} />
            </Container>
          ))
        ) : (
          <Container size="wide">
            <EmptyState title={t("empty")} hint={t("emptyHint")} />
          </Container>
        )}
      </div>
    </ClientMessages>
  );
}
