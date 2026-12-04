import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { routing, type Locale } from "@/i18n/routing";
import { fetchPairs, guarded, loads, pick, populateImage, safely, selectFields, toRealImage, type Doc, type Loaded } from "./query";
import type { GalleryAlbum } from "./gallery-model";
import type { StrapiMedia } from "./types";

export * from "./gallery-model";

interface StrapiAlbum extends Doc {
  title: string;
  slug: string;
  description: string | null;
  date: string | null;
  photos: StrapiMedia[] | null;
}

/** Albums of the Media Gallery in the editors' order. Photos, captions (alt text) and credits come from the Media Library. */
async function loadAlbums(locale: Locale): Promise<Loaded<GalleryAlbum[]>> {
  "use cache";
  cacheTag("gallery", `gallery:${locale}`);
  cacheLife("max");

  return guarded(`gallery albums (${locale})`, async () => {
    const pairs = await fetchPairs<StrapiAlbum>(
      "/gallery-albums",
      {
        "sort[0]": "order:asc",
        "sort[1]": "date:desc",
        ...selectFields("fields", ["title", "slug", "description", "date"]),
        ...populateImage("photos"),
      },
      locale,
    );
    return pairs
      .map(
        (p): GalleryAlbum => ({
          slug: p.en.slug,
          title: pick(p, "title", locale) ?? { value: p.en.title, lang: routing.defaultLocale },
          description: pick(p, "description", locale),
          date: p.en.date,
          photos: (p.en.photos ?? []).flatMap((m) => toRealImage(m, p.en.title) ?? []),
        }),
      )
      .filter((album) => album.photos.length > 0);
  });
}

export const getAlbums = (locale: Locale) => safely(`gallery albums (${locale})`, [], () => loadAlbums(locale));
export const albumsLoaded = (locale: Locale) => loads(() => loadAlbums(locale));
