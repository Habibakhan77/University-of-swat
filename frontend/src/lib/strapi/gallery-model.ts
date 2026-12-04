import type { Localized } from "./academics-model";
import type { SiteImage } from "./site";

/** View models for the Media Gallery. No server code, so Client Components can import them. */

export const galleryHref = "/gallery";

export interface GalleryAlbum {
  slug: string;
  title: Localized<string>;
  description: Localized<string> | null;
  /** Calendar day, when the album is of one occasion. */
  date: string | null;
  photos: SiteImage[];
}

/** A few photos for the homepage strip: one from each album in turn, so every album is represented. */
export function stripPhotos(albums: GalleryAlbum[], count: number): SiteImage[] {
  const picked: SiteImage[] = [];
  const longest = Math.max(0, ...albums.map((a) => a.photos.length));
  for (let i = 0; i < longest && picked.length < count; i += 1) {
    for (const album of albums) {
      const photo = album.photos[i];
      if (photo && picked.length < count && !picked.some((p) => p.src === photo.src)) picked.push(photo);
    }
  }
  return picked;
}
