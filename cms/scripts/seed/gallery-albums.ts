/**
 * Media Gallery albums and Downloads centre sections, added to existing content without a full reseed (run with
 * `npm run gallery-albums`, see scripts/gallery-albums.js; `npm run seed` calls the same functions).
 *
 * An album whose slug already exists is left alone, and a download that already has a section keeps it, so
 * running it again never overwrites an editor's work. A download with unpublished edits is skipped.
 */
import type { Core, UID } from '@strapi/strapi';
import { DOWNLOAD_SECTIONS, GALLERY_ALBUMS } from './data/gallery';
import type { PhotoKey } from './data/photos';
import { Writer } from './lib/docs';
import { MediaFactory, PHOTO_PREFIX } from './lib/media';
import { pendingDocumentIds, type VersionRow } from '../../src/bootstrap/dashboard';

const ALBUM = 'api::gallery-album.gallery-album' satisfies UID.ContentType;
const DOWNLOAD = 'api::download.download' satisfies UID.ContentType;
const FILE = 'plugin::upload.file' satisfies UID.Schema;

/** The two calls used here, typed by hand so this compiles before Strapi regenerates its types. */
interface DownloadDocs {
  update(params: { documentId: string; locale: string; data: { section: string } }): Promise<unknown>;
  publish(params: { documentId: string; locale: string }): Promise<unknown>;
}

const log = (msg: string): void => console.log(`[gallery-albums] ${msg}`);

/** The whole photo (not cropped); reuses the copy already in the Media Library. */
async function photoId(strapi: Core.Strapi, media: MediaFactory, key: PhotoKey): Promise<number> {
  const existing = (await strapi.db.query(FILE).findMany({
    where: { name: `${PHOTO_PREFIX}original-${key}.webp` },
    select: ['id'],
    orderBy: { id: 'desc' },
    limit: 1,
  })) as { id: number }[];
  return existing[0]?.id ?? media.photo(key, 'original');
}

export async function createAlbums(strapi: Core.Strapi, media: MediaFactory): Promise<number> {
  const writer = new Writer(strapi);
  let created = 0;
  for (const [i, album] of GALLERY_ALBUMS.entries()) {
    const exists = await strapi.db.query(ALBUM).count({ where: { slug: album.slug } });
    if (exists) {
      log(`${album.slug}: already there, not changed`);
      continue;
    }
    const photos: number[] = [];
    for (const key of album.photos) photos.push(await photoId(strapi, media, key));
    await writer.create(
      ALBUM,
      { title: album.title, slug: album.slug, description: album.description, photos, order: i + 1 },
      { title: album.titleUr, description: album.descriptionUr },
    );
    created += 1;
    log(`${album.slug}: created and published (en, ur) with ${photos.length} photos`);
  }
  return created;
}

export async function fileDownloadSections(strapi: Core.Strapi): Promise<number> {
  const docs = strapi.documents(DOWNLOAD) as unknown as DownloadDocs;
  const rows = (await strapi.db.query(DOWNLOAD).findMany({
    select: ['documentId', 'title', 'section', 'updatedAt', 'publishedAt', 'locale'],
  })) as Array<VersionRow & { title: string; section: string | null }>;
  const pending = pendingDocumentIds(rows);
  let changed = 0;
  for (const [section, titles] of Object.entries(DOWNLOAD_SECTIONS) as Array<[keyof typeof DOWNLOAD_SECTIONS, string[]]>) {
    for (const title of titles) {
      const matches = rows.filter((r) => !r.publishedAt && r.locale === 'en' && r.title === title);
      if (!matches.length) log(`download "${title}": not found`);
      for (const row of matches) {
        if (row.section) continue;
        if (pending.has(row.documentId)) {
          log(`download "${title}": has unpublished edits, skipped`);
          continue;
        }
        await docs.update({ documentId: row.documentId, locale: 'en', data: { section } });
        for (const locale of ['en', 'ur']) {
          const draft = rows.some((r) => r.documentId === row.documentId && r.locale === locale);
          if (draft) await docs.publish({ documentId: row.documentId, locale });
        }
        changed += 1;
      }
    }
  }
  log(`${changed} downloads filed under a section`);
  return changed;
}

export async function runGalleryAlbums(strapi: Core.Strapi): Promise<void> {
  const media = new MediaFactory(strapi);
  await media.init();
  let albums = 0;
  try {
    albums = await createAlbums(strapi, media);
  } finally {
    await media.dispose();
  }
  const downloads = await fileDownloadSections(strapi);
  if (albums) await revalidate(ALBUM, 'gallery-album');
  if (downloads) await revalidate(DOWNLOAD, 'download');
}

/** Same request the Strapi webhook sends, so the website refreshes now. */
async function revalidate(uid: string, model: string): Promise<void> {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) {
    log('FRONTEND_REVALIDATE_URL / REVALIDATE_SECRET not set: restart the website to see the changes.');
    return;
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ event: 'entry.publish', uid, model }),
      signal: AbortSignal.timeout(15_000),
    });
    log(res.ok ? `Website refreshed (${model}).` : `Website refresh failed (${res.status}): restart the website.`);
  } catch {
    log('Website not reachable for the refresh: restart it to see the changes.');
  }
}
