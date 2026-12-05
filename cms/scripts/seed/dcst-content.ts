/**
 * Adds the Department of Computer and Software Technology content in data/dcst.ts (achievements, news, labs,
 * gallery photos and publications) to Strapi, in English and Urdu where the type is localized.
 *
 *   npm run dcst-content        (see scripts/dcst-content.js; also run at the end of `npm run seed`)
 *
 * Safe to run again, and after an interrupted run: an entry that already exists (same post slug, achievement
 * source, lab name, gallery caption, or publication title for the same teacher) is left as it is, so editors'
 * changes are never overwritten. Items marked `draft` are created as drafts only.
 */
import type { Core, UID } from '@strapi/strapi';
import { DCST_ACHIEVEMENTS, DCST_LABS, DCST_POSTS, DCST_PUBLICATIONS, DCST_SLUG } from './data/dcst';
import type { PhotoKey } from './data/photos';
import { MediaFactory, PHOTO_PREFIX } from './lib/media';

type Data = Record<string, unknown>;
type Status = 'published' | 'draft';
interface Ref {
  documentId: string;
}
interface Docs {
  create(params: { data: Data; locale: string; status?: 'published' }): Promise<Ref>;
  update(params: { documentId: string; data: Data; locale: string; status?: 'published' }): Promise<Ref | null>;
  findFirst(params: { locale: string; status: 'draft'; filters: Data; fields: string[] }): Promise<Ref | null>;
  findMany(params: { locale: string; status: 'draft'; filters: Data; fields: string[]; sort: string; limit: number }): Promise<(Ref & { order?: number })[]>;
}
interface AttributeOptions {
  pluginOptions?: { i18n?: { localized?: boolean } };
}

const POST = 'api::post.post' satisfies UID.ContentType;
const ACHIEVEMENT = 'api::achievement.achievement' satisfies UID.ContentType;
const LAB = 'api::lab.lab' satisfies UID.ContentType;
const GALLERY = 'api::gallery-item.gallery-item' satisfies UID.ContentType;
const PUBLICATION = 'api::publication.publication' satisfies UID.ContentType;
const DEPARTMENT = 'api::department.department' satisfies UID.ContentType;
const MEMBER = 'api::faculty-member.faculty-member' satisfies UID.ContentType;
const FILE = 'plugin::upload.file' satisfies UID.Schema;

const log = (msg: string): void => console.log(`[dcst] ${msg}`);

/** Spacing only: no space before a comma, one after it, single spaces. Words and punctuation stay as in the CV. */
export const tidy = (s: string): string =>
  s
    .replace(/\s+,/g, ',')
    .replace(/,(?=[^\s\d,])/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();

export interface DcstOptions {
  /** Ask the website to refresh when done (the standalone script); the full seed skips it. */
  revalidate?: boolean;
}

export async function runDcstContent(strapi: Core.Strapi, options: DcstOptions = {}): Promise<void> {
  const docs = (uid: UID.ContentType): Docs => strapi.documents(uid) as unknown as Docs;
  const find = (uid: UID.ContentType, filters: Data): Promise<Ref | null> =>
    docs(uid).findFirst({ locale: 'en', status: 'draft', filters, fields: ['documentId'] });

  /** English, then Urdu with the shared (non-localized) fields copied, both published or both left as drafts. */
  const create = async (uid: UID.ContentType, status: Status, en: Data, ur?: Data): Promise<string> => {
    const publish = status === 'published' ? { status: 'published' as const } : {};
    const { documentId } = await docs(uid).create({ data: en, locale: 'en', ...publish });
    if (ur) {
      const attributes = strapi.contentType(uid).attributes as Record<string, AttributeOptions>;
      const shared = Object.fromEntries(Object.entries(en).filter(([key]) => attributes[key]?.pluginOptions?.i18n?.localized === false));
      await docs(uid).update({ documentId, data: { ...shared, ...ur }, locale: 'ur', ...publish });
    }
    return documentId;
  };

  const department = await find(DEPARTMENT, { slug: DCST_SLUG });
  if (!department) throw new Error(`Department ${DCST_SLUG} not found (run npm run seed first)`);
  const dept = department.documentId;

  const media = new MediaFactory(strapi);
  await media.init();
  /** A seed photo already in the Media Library is reused (same name as MediaFactory.photo gives it). */
  const photo = async (key: PhotoKey, ratio: 'cover' | 'original'): Promise<number> => {
    const name = `${PHOTO_PREFIX}${ratio}-${key}.webp`;
    const existing = (await strapi.db.query(FILE).findMany({ where: { name }, select: ['id'], orderBy: { id: 'desc' }, limit: 1 })) as { id: number }[];
    return existing[0]?.id ?? media.photo(key, ratio);
  };

  const added = { achievements: 0, posts: 0, gallery: 0, labs: 0, published: 0, drafts: 0, skipped: 0 };
  try {
    // ---------- Achievements (published, en + ur) ----------
    for (const a of DCST_ACHIEVEMENTS) {
      if (await find(ACHIEVEMENT, { sourceUrl: a.source, department: { documentId: dept } })) {
        added.skipped += 1;
        continue;
      }
      const image = a.photo ? await photo(a.photo, 'original') : undefined;
      await create(
        ACHIEVEMENT,
        'published',
        { title: a.title, category: a.category, date: a.date, summary: a.summary, image, sourceUrl: a.source, department: dept },
        { title: a.ur.title, summary: a.ur.summary, department: dept },
      );
      added.achievements += 1;
      log(`achievement: ${a.title}`);
    }

    // ---------- News (published, en + ur title/excerpt; the body stays English) + gallery photos ----------
    const last = await docs(GALLERY).findMany({
      locale: 'en',
      status: 'draft',
      filters: { department: { documentId: dept } },
      fields: ['documentId', 'order'],
      sort: 'order:desc',
      limit: 1,
    });
    let order = last[0]?.order ?? 0;
    for (const p of DCST_POSTS) {
      if (await find(POST, { slug: p.slug })) {
        added.skipped += 1;
      } else {
        const coverImage = p.cover ? await photo(p.cover, 'cover') : undefined;
        const gallery = await Promise.all((p.gallery ?? []).map((key) => photo(key, 'original')));
        await create(
          POST,
          'published',
          {
            title: p.title,
            slug: p.slug,
            category: p.category,
            excerpt: p.excerpt,
            content: p.content,
            coverImage,
            gallery,
            sourceUrl: p.source,
            date: p.date,
            department: dept,
            seo: { metaTitle: p.title.slice(0, 60), metaDescription: p.excerpt.slice(0, 160) },
          },
          { title: p.ur.title, excerpt: p.ur.excerpt, department: dept },
        );
        added.posts += 1;
        log(`post: ${p.slug}`);
      }
      // As in the seed, a department post's cover photo also goes into the department gallery.
      if (p.cover && !(await find(GALLERY, { caption: p.title, department: { documentId: dept } }))) {
        order += 1;
        await create(
          GALLERY,
          'published',
          { caption: p.title, image: await photo(p.cover, 'cover'), takenOn: p.date, sourceUrl: p.source, order, department: dept },
          { caption: p.ur.title, department: dept },
        );
        added.gallery += 1;
      }
    }

    // ---------- Labs ----------
    const labs = await docs(LAB).findMany({ locale: 'en', status: 'draft', filters: { department: { documentId: dept } }, fields: ['documentId', 'order'], sort: 'order:desc', limit: 1 });
    let labOrder = labs[0]?.order ?? 0;
    for (const lab of DCST_LABS) {
      if (await find(LAB, { name: lab.name, department: { documentId: dept } })) {
        added.skipped += 1;
        continue;
      }
      const images = await Promise.all(lab.photos.map((key) => photo(key, 'original')));
      labOrder += 1;
      await create(
        LAB,
        lab.status,
        {
          name: lab.name,
          state: lab.state,
          summary: lab.summary,
          description: lab.description,
          inauguratedOn: lab.inauguratedOn,
          image: images[0],
          gallery: images,
          sourceUrl: lab.source,
          order: labOrder,
          department: dept,
        },
        { name: lab.ur.name, summary: lab.ur.summary, description: lab.ur.description, department: dept },
      );
      added.labs += 1;
      log(`lab (${lab.status}): ${lab.name}`);
    }

    // ---------- Publications (not localized) ----------
    const members = new Map<string, string>();
    for (const p of DCST_PUBLICATIONS) {
      let member = members.get(p.member);
      if (!member) {
        const found = await find(MEMBER, { slug: p.member });
        if (!found) throw new Error(`Faculty member ${p.member} not found`);
        member = found.documentId;
        members.set(p.member, member);
      }
      if (await find(PUBLICATION, { title: p.title, facultyMember: { documentId: member } })) {
        added.skipped += 1;
        continue;
      }
      await create(PUBLICATION, p.status, {
        title: p.title,
        authors: tidy(p.authors),
        year: p.year,
        publicationType: 'journal_article',
        venue: p.venue ? tidy(p.venue) : undefined,
        details: p.details,
        doi: p.doi,
        sourceUrl: p.cv,
        department: dept,
        facultyMember: member,
      });
      added[p.status === 'published' ? 'published' : 'drafts'] += 1;
    }
  } finally {
    await media.dispose();
  }

  log(
    `Added ${added.achievements} achievements, ${added.posts} posts, ${added.gallery} gallery photos, ${added.labs} labs, ` +
      `${added.published} published and ${added.drafts} draft publications; ${added.skipped} already there.`,
  );
  if (options.revalidate) await revalidate([POST, ACHIEVEMENT, LAB, GALLERY, PUBLICATION]);
}

/** Same requests the Strapi webhook sends when these types change, so the website refreshes now. */
async function revalidate(uids: UID.ContentType[]): Promise<void> {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) {
    log('FRONTEND_REVALIDATE_URL / REVALIDATE_SECRET not set: the website shows the content within the hour.');
    return;
  }
  for (const uid of uids) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': secret },
        body: JSON.stringify({ event: 'entry.publish', uid, model: uid.split('.').pop() }),
        signal: AbortSignal.timeout(15_000),
      });
      log(res.ok ? `Website refreshed (${uid}).` : `Website refresh failed for ${uid} (${res.status}); it updates within the hour.`);
    } catch {
      log(`Website not reachable for the refresh (${uid}); it updates within the hour.`);
    }
  }
}
