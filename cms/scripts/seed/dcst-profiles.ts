/**
 * Adds the DCST teachers' profile details in data/dcst-profiles.ts (biography, research interests, experience,
 * awards, courses, academic links, missing qualifications) and the publications found with them.
 *
 *   npm run dcst-profiles                 writes DRAFTS only: the website keeps showing the published profiles
 *   npm run dcst-profiles -- --publish    after review: publishes those drafts and the added publications
 *
 * Never overwrites: a field is written only while it is empty in the draft, so editors' changes are kept and the
 * script is safe to run again. Each profile gets a private review note ("Generated from CV/official sources –
 * please review", the sources and what to check). The Urdu biography goes into an Urdu draft of the profile;
 * its other Urdu fields stay empty, so the Urdu page shows the English text (marked as English).
 */
import type { Core, UID } from '@strapi/strapi';
import { DCST_PROFILES, DCST_PROFILE_PUBLICATIONS, reviewNote, type DcstProfile } from './data/dcst-profiles';
import { DCST_SLUG } from './data/dcst';
import { tidy } from './dcst-content';

type Data = Record<string, unknown>;
interface Ref {
  documentId: string;
}
interface Docs {
  create(params: { data: Data; locale: string }): Promise<Ref>;
  update(params: { documentId: string; data: Data; locale: string }): Promise<Ref | null>;
  publish(params: { documentId: string; locale: string }): Promise<unknown>;
  findOne(params: { documentId: string; locale: string; status: 'draft' | 'published'; populate?: unknown }): Promise<(Ref & Data) | null>;
  findFirst(params: { locale: string; status: 'draft'; filters: Data; fields: string[] }): Promise<Ref | null>;
  findMany(params: { locale: string; status: 'draft' | 'published'; filters: Data; fields: string[]; limit?: number }): Promise<(Ref & Data)[]>;
}
interface AttributeOptions {
  type?: string;
  pluginOptions?: { i18n?: { localized?: boolean } };
}

const MEMBER = 'api::faculty-member.faculty-member' satisfies UID.ContentType;
const PUBLICATION = 'api::publication.publication' satisfies UID.ContentType;
const DEPARTMENT = 'api::department.department' satisfies UID.ContentType;

const log = (msg: string): void => console.log(`[profiles] ${msg}`);

/** Same comparison as the duplicate check: case, punctuation and spacing ignored. */
const normTitle = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isEmpty = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/** The profile fields this script fills, as Strapi data. */
function profileData(p: DcstProfile): Data {
  const data: Data = {
    qualification: p.qualification,
    researchInterests: p.researchInterests?.map((label) => ({ label })),
    experience: p.experience?.map((e) => ({ ...e, isCurrent: e.isCurrent ?? false })),
    awards: p.awards,
    coursesTaught: p.coursesTaught?.map((label) => ({ label })),
    bio: p.bio?.en,
    ...p.links,
  };
  return Object.fromEntries(Object.entries(data).filter(([, v]) => !isEmpty(v)));
}

export interface ProfilesOptions {
  /** Publish the drafts written by this script (after the review). */
  publish?: boolean;
  /** Ask the website to refresh when done. */
  revalidate?: boolean;
}

export async function runDcstProfiles(strapi: Core.Strapi, options: ProfilesOptions = {}): Promise<void> {
  const docs = (uid: UID.ContentType): Docs => strapi.documents(uid) as unknown as Docs;
  const department = await docs(DEPARTMENT).findFirst({ locale: 'en', status: 'draft', filters: { slug: DCST_SLUG }, fields: ['documentId'] });
  if (!department) throw new Error(`Department ${DCST_SLUG} not found (run npm run seed first)`);

  const memberAttributes = strapi.contentType(MEMBER).attributes as Record<string, AttributeOptions>;
  const members = new Map<string, string>();
  const memberId = async (slug: string): Promise<string | null> => {
    if (!members.has(slug)) {
      const found = await docs(MEMBER).findFirst({ locale: 'en', status: 'draft', filters: { slug }, fields: ['documentId'] });
      if (found) members.set(slug, found.documentId);
    }
    return members.get(slug) ?? null;
  };

  const counts = { profiles: 0, fields: 0, urdu: 0, publications: 0, skipped: 0, published: 0, publicationsPublished: 0 };

  if (options.publish) {
    for (const p of DCST_PROFILES) {
      const id = await memberId(p.member);
      if (!id) continue;
      for (const locale of ['en', 'ur']) {
        if (!(await docs(MEMBER).findOne({ documentId: id, locale, status: 'draft' }))) continue;
        await docs(MEMBER).publish({ documentId: id, locale });
        counts.published += 1;
      }
    }
    for (const pub of DCST_PROFILE_PUBLICATIONS) {
      const id = await memberId(pub.member);
      if (!id) continue;
      const drafts = await docs(PUBLICATION).findMany({ locale: 'en', status: 'draft', filters: { facultyMember: { documentId: id } }, fields: ['documentId', 'title'] });
      const draft = drafts.find((d) => normTitle(String(d.title)) === normTitle(pub.title));
      if (!draft) continue;
      const live = await docs(PUBLICATION).findOne({ documentId: draft.documentId, locale: 'en', status: 'published' });
      if (live) continue;
      await docs(PUBLICATION).publish({ documentId: draft.documentId, locale: 'en' });
      counts.publicationsPublished += 1;
    }
    log(`Published ${counts.published} profile versions (English and Urdu) and ${counts.publicationsPublished} publications.`);
    if (options.revalidate) await revalidate([MEMBER, PUBLICATION]);
    return;
  }

  // ---------- Profiles: drafts only ----------
  for (const p of DCST_PROFILES) {
    const id = await memberId(p.member);
    if (!id) {
      log(`skipped (no faculty member "${p.member}")`);
      continue;
    }
    const current = await docs(MEMBER).findOne({
      documentId: id,
      locale: 'en',
      status: 'draft',
      populate: { researchInterests: true, experience: true, awards: true, coursesTaught: true, department: { fields: ['documentId'] }, photo: { fields: ['id'] } },
    });
    if (!current) continue;
    const wanted = profileData(p);
    const data: Data = Object.fromEntries(Object.entries(wanted).filter(([key]) => isEmpty(current[key])));
    const note = reviewNote(p);
    if (isEmpty(current.reviewNote)) data.reviewNote = note;
    if (Object.keys(data).length) {
      await docs(MEMBER).update({ documentId: id, locale: 'en', data });
      counts.profiles += 1;
      counts.fields += Object.keys(data).filter((k) => k !== 'reviewNote').length;
      log(`${p.member}: ${Object.keys(data).join(', ')}`);
    } else counts.skipped += 1;

    // Urdu biography (needs native review): an Urdu draft holding only what differs from English.
    if (p.bio) {
      const urdu = await docs(MEMBER).findOne({ documentId: id, locale: 'ur', status: 'draft' });
      if (!urdu) {
        // A new locale needs the required fields; the shared (non-localized) ones are copied from English.
        const shared = Object.fromEntries(
          Object.entries(current).filter(([key, value]) => {
            const attribute = memberAttributes[key];
            return attribute?.pluginOptions?.i18n?.localized === false && attribute.type !== 'relation' && attribute.type !== 'media' && value !== undefined;
          }),
        );
        const dept = (current.department as Ref | null)?.documentId;
        const photo = (current.photo as { id?: number } | null)?.id;
        await docs(MEMBER).update({
          documentId: id,
          locale: 'ur',
          data: { ...shared, name: current.name, bio: p.bio.ur, ...(dept ? { department: dept } : {}), ...(photo ? { photo } : {}) },
        });
        counts.urdu += 1;
      } else if (isEmpty(urdu.bio)) {
        await docs(MEMBER).update({ documentId: id, locale: 'ur', data: { bio: p.bio.ur } });
        counts.urdu += 1;
      }
    }
  }

  // ---------- Publications: drafts only, no duplicates per teacher ----------
  for (const pub of DCST_PROFILE_PUBLICATIONS) {
    const id = await memberId(pub.member);
    if (!id) continue;
    const existing = await docs(PUBLICATION).findMany({
      locale: 'en',
      status: 'draft',
      filters: { facultyMember: { documentId: id } },
      fields: ['documentId', 'title', 'doi'],
    });
    const doi = pub.doi?.toLowerCase();
    const duplicate = existing.some(
      (e) => normTitle(String(e.title)) === normTitle(pub.title) || (doi !== undefined && typeof e.doi === 'string' && e.doi.toLowerCase() === doi),
    );
    if (duplicate) {
      counts.skipped += 1;
      continue;
    }
    await docs(PUBLICATION).create({
      locale: 'en',
      data: {
        title: pub.title,
        authors: tidy(pub.authors),
        year: pub.year,
        publicationType: 'journal_article',
        venue: tidy(pub.venue),
        details: pub.details,
        doi: pub.doi,
        sourceUrl: pub.source,
        department: department.documentId,
        facultyMember: id,
      },
    });
    counts.publications += 1;
  }

  log(
    `Drafts: ${counts.profiles} profiles (${counts.fields} fields), ${counts.urdu} Urdu biographies, ${counts.publications} publications; ` +
      `${counts.skipped} already there. Nothing was published: review in the admin panel, then run with --publish.`,
  );
}

/** Same requests the Strapi webhook sends when these types change, so the website refreshes now. */
export async function revalidate(uids: UID.ContentType[], say: (msg: string) => void = log): Promise<void> {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!url || !secret) {
    say('FRONTEND_REVALIDATE_URL / REVALIDATE_SECRET not set: the website shows the content within the hour.');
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
      say(res.ok ? `Website refreshed (${uid}).` : `Website refresh failed for ${uid} (${res.status}); it updates within the hour.`);
    } catch {
      say(`Website not reachable for the refresh (${uid}); it updates within the hour.`);
    }
  }
}
