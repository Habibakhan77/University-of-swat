/**
 * Makes the homepage hero slides in Strapi match HERO_SLIDES (data/site.ts) and HERO_PHOTOS (index.ts) without
 * a full reseed: run with `npm run hero-slides` (see scripts/hero-slides.js). Safe to run again.
 *
 * - Slide n is the slide with order n. Its texts (English and Urdu), photo, focal point and "Show image credit"
 *   are written on every row (draft and published, each locale), so nothing is published or unpublished.
 * - A missing slide is created (English and Urdu, published).
 * - Slides after the last one of HERO_SLIDES are deleted, in every locale.
 *
 * A photo already in the Media Library under its seed name is reused when it has the current export size (the
 * photo's own width, at most HERO_MAX_WIDTH); otherwise it is exported again from assets/photos.
 */
import path from 'node:path';
import sharp from 'sharp';
import type { Core, UID } from '@strapi/strapi';
import { HERO_SLIDES } from './data/site';
import { PHOTOS } from './data/photos';
import { HERO_PHOTOS } from './index';
import { Writer } from './lib/docs';
import { HERO_MAX_WIDTH, MediaFactory, PHOTO_PREFIX } from './lib/media';

const HERO = 'api::hero-slide.hero-slide' satisfies UID.ContentType;
const FILE = 'plugin::upload.file' satisfies UID.Schema;
const PHOTO_DIR = path.join('scripts', 'seed', 'assets', 'photos');

const log = (msg: string): void => console.log(`[hero] ${msg}`);

interface SlideRow {
  id: number;
  documentId: string;
  locale: string;
  order: number | null;
}

/** The slide's photo in the Media Library at its current export size, exported if missing. */
async function photoId(strapi: Core.Strapi, media: MediaFactory, key: (typeof HERO_SLIDES)[number]['key']): Promise<number> {
  const { photo } = HERO_PHOTOS[key];
  const { width = 0 } = await sharp(path.join(strapi.dirs.app.root, PHOTO_DIR, PHOTOS[photo].file)).metadata();
  const existing = (await strapi.db.query(FILE).findMany({
    where: { name: `${PHOTO_PREFIX}${photo}.webp`, width: Math.min(width, HERO_MAX_WIDTH) },
    select: ['id'],
    orderBy: { id: 'desc' },
    limit: 1,
  })) as { id: number }[];
  return existing[0]?.id ?? (await media.photo(photo));
}

export async function runHeroSlides(strapi: Core.Strapi): Promise<void> {
  const media = new MediaFactory(strapi);
  await media.init();
  const rows = (await strapi.db.query(HERO).findMany({ select: ['id', 'documentId', 'locale', 'order'] })) as SlideRow[];
  // One document per slide: the English row's order decides its place.
  const byOrder = new Map<number, string>();
  for (const row of rows) {
    if (row.locale === 'en' && row.order && !byOrder.has(row.order)) byOrder.set(row.order, row.documentId);
  }
  const keep = new Set<string>();
  try {
    for (const [i, slide] of HERO_SLIDES.entries()) {
      const { key, ur, ...en } = slide;
      const image = await photoId(strapi, media, key);
      const shared = { image, focalPoint: HERO_PHOTOS[key].focalPoint, showImageCredit: en.showImageCredit, order: i + 1 };
      const documentId = byOrder.get(i + 1);
      if (!documentId) {
        const created = await new Writer(strapi).create(HERO, { ...en, ...shared }, { ctaUrl: en.ctaUrl, secondaryCtaUrl: en.secondaryCtaUrl, ...ur });
        if (created) keep.add(created);
        log(`Slide ${i + 1} (${key}) created.`);
        continue;
      }
      keep.add(documentId);
      const texts = { en, ur: { ...en, ...ur } } as const;
      for (const row of rows.filter((r) => r.documentId === documentId)) {
        const { showImageCredit: _credit, ...localized } = row.locale === 'ur' ? texts.ur : texts.en;
        await strapi.db.query(HERO).update({ where: { id: row.id }, data: { ...localized, ...shared } });
      }
      log(`Slide ${i + 1} (${key}): "${en.title}", ${HERO_PHOTOS[key].photo}, credit ${en.showImageCredit ? 'shown' : 'hidden'}.`);
    }
  } finally {
    await media.dispose();
  }
  const extra = [...new Set(rows.map((r) => r.documentId))].filter((id) => !keep.has(id));
  for (const documentId of extra) {
    const title = rows.find((r) => r.documentId === documentId && r.locale === 'en');
    await strapi.documents(HERO).delete({ documentId, locale: '*' });
    log(`Deleted slide ${title?.order ?? '?'} (${documentId}).`);
  }
  log(`${HERO_SLIDES.length} slide(s) kept, ${extra.length} deleted.`);
  await revalidate();
}

/** Same request the Strapi webhook sends for a hero slide change, so the homepage refreshes now. */
async function revalidate(): Promise<void> {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) {
    log('FRONTEND_REVALIDATE_URL / REVALIDATE_SECRET not set: the website shows the change within the hour.');
    return;
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ event: 'entry.update', uid: HERO, model: 'hero-slide', entry: {} }),
      signal: AbortSignal.timeout(15_000),
    });
    log(res.ok ? 'Website asked to refresh.' : `Website refresh failed (${res.status}); it updates within the hour.`);
  } catch {
    log('Website not reachable for the refresh; it updates within the hour.');
  }
}
