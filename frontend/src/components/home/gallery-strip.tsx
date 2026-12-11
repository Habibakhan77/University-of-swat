import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { galleryHref } from "@/lib/strapi/gallery-model";
import type { SiteImage } from "@/lib/strapi/site";
import { Container } from "@/components/ui/container";
import { ImageCredit } from "@/components/ui/image-credit";
import { HomeSectionHeader } from "@/components/home/home-section-header";
import { swipeItem, swipeRow } from "@/components/ui/swipe-row";
import { cn } from "@/lib/cn";

/** Six real photos from the Media Gallery albums. Hidden until an album is published in Strapi. */
export function GalleryStrip({ photos, locale, labels }: { photos: SiteImage[]; locale: Locale; labels: { eyebrow: string; title: string; all: string } }) {
  if (!photos.length) return null;
  return (
    <section aria-labelledby="home-gallery">
      <Container size="wide" className="flex flex-col gap-8 max-sm:gap-5">
        <HomeSectionHeader
          id="home-gallery"
          locale={locale}
          eyebrow={labels.eyebrow}
          title={labels.title}
          action={
            <Link href={galleryHref} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-primary-text hover:underline max-sm:min-h-11">
              {labels.all}
              <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
            </Link>
          }
        />
        <ul className={cn("grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6", swipeRow)}>
          {photos.map((photo) => (
            // Phones: a swipe row of 160px photos.
            <li
              key={photo.src}
              className={cn("group/strip relative aspect-4/3 overflow-hidden rounded-2xl bg-surface-sunken ring-1 ring-line max-sm:aspect-auto max-sm:h-40 lg:aspect-4/5", swipeItem)}
            >
              <Link href={galleryHref} className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  lang="en"
                  fill
                  sizes="(min-width: 1024px) 230px, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 80vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover/strip:scale-[1.04]"
                />
              </Link>
              <div className="absolute inset-x-2 bottom-2 flex justify-end">
                <ImageCredit credit={photo.credit} className="max-w-full" />
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
