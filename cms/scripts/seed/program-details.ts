/**
 * Program facts from official documents (data/program-details.ts and data/program-schemes.ts): fee per
 * semester (Fee Structure 2025), undergraduate eligibility (Fall 2026 advertisement), length, and the scheme of
 * studies with total credit hours and key courses. Each item gets its source link.
 *
 *   npm run program-details
 *
 * Never overwrites an editor's work: fees, scheme, credit hours, length and key courses are written only while
 * empty; eligibility only while it has no source link yet (older text without a source is replaced by the
 * advertised wording). Writes English and Urdu, publishes the programs it changed and refreshes the website.
 */
import type { Core, UID } from '@strapi/strapi';
import { BS_ELIGIBILITY, ELIGIBILITY_SOURCE, FEE_GROUPS, FEE_SOURCE } from './data/program-details';
import { PROGRAM_SCHEMES } from './data/program-schemes';
import { revalidate } from './dcst-profiles';

type Data = Record<string, unknown>;
interface Ref {
  documentId: string;
}
interface Docs {
  findFirst(params: { locale: string; status: 'draft'; filters: Data; populate?: unknown }): Promise<(Ref & Data) | null>;
  update(params: { documentId: string; data: Data; locale: string }): Promise<Ref | null>;
  publish(params: { documentId: string; locale: string }): Promise<unknown>;
}

const PROGRAM = 'api::program.program' satisfies UID.ContentType;
const LOCALES = ['en', 'ur'] as const;
type Locale = (typeof LOCALES)[number];

const log = (msg: string): void => console.log(`[programs] ${msg}`);

const isEmpty = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

const paragraph = (text: string) => [{ type: 'paragraph', children: [{ type: 'text', text }] }];
/** Plain text of a blocks field (paragraphs joined). */
const blockText = (blocks: unknown): string =>
  Array.isArray(blocks)
    ? blocks
        .flatMap((b: { children?: { text?: string }[] }) => (b.children ?? []).map((c) => c.text ?? ''))
        .join(' ')
        .trim()
    : '';
const semesterLabel = (n: number, locale: Locale) => (locale === 'en' ? `Semester ${n}` : `سمسٹر ${n}`);

export async function runProgramDetails(strapi: Core.Strapi, options: { revalidate?: boolean } = {}): Promise<void> {
  const docs = strapi.documents(PROGRAM) as unknown as Docs;
  const fees = new Map(FEE_GROUPS.flatMap((g) => g.programs.map((slug) => [slug, g] as const)));
  const eligibility = new Map(BS_ELIGIBILITY.flatMap((r) => r.programs.map((slug) => [slug, r] as const)));
  const schemes = new Map(PROGRAM_SCHEMES.map((s) => [s.program, s] as const));
  const slugs = [...new Set([...fees.keys(), ...eligibility.keys(), ...schemes.keys()])];

  const counts = { programs: 0, fees: 0, eligibility: 0, schemes: 0, missing: [] as string[] };
  for (const slug of slugs) {
    let changed = false;
    // English eligibility as it stood before this run: the Urdu text follows it while it is the advertised wording.
    let englishEligibility: { advertised: boolean } = { advertised: false };
    for (const locale of LOCALES) {
      const doc = await docs.findFirst({
        locale,
        status: 'draft',
        filters: { slug },
        populate: { feeBreakdown: true, keyCourses: true, scheme: { populate: { courses: true } } },
      });
      if (!doc) {
        if (locale === 'en') counts.missing.push(slug);
        continue;
      }
      const data: Data = {};
      const fee = fees.get(slug);
      if (fee && isEmpty(doc.feeBreakdown)) {
        data.feeBreakdown = fee.fees.map((amount, i) => ({ label: semesterLabel(i + 1, locale), amount }));
        data.feeSourceUrl = FEE_SOURCE.url;
        data.feeSourceTitle = FEE_SOURCE.title;
        if (isEmpty(doc.semesters)) data.semesters = fee.fees.length;
        if (isEmpty(doc.durationYears)) data.durationYears = fee.years;
        if (locale === 'en') counts.fees++;
      }
      const rule = eligibility.get(slug);
      const text = blockText(doc.eligibility);
      if (locale === 'en') englishEligibility = { advertised: Boolean(rule) && (isEmpty(doc.eligibilitySourceUrl) || text === rule?.en) };
      // English: only while it has no source yet. Urdu: the source field is shared with English, so it follows
      // the English text while that is still the advertised wording (and is not already the advertised Urdu).
      const writeEligibility = locale === 'en' ? isEmpty(doc.eligibilitySourceUrl) : englishEligibility.advertised && text !== rule?.ur;
      if (rule && writeEligibility) {
        data.eligibility = paragraph(rule[locale]);
        data.eligibilitySourceUrl = ELIGIBILITY_SOURCE;
        if (locale === 'en') counts.eligibility++;
      }
      const scheme = schemes.get(slug);
      if (scheme && isEmpty(doc.scheme)) {
        data.scheme = scheme.semesters.map((s) => ({ number: s.number, courses: s.courses }));
        data.schemeSourceUrl = scheme.source.url;
        data.schemeSourceTitle = scheme.source.title;
        if (scheme.creditHours && isEmpty(doc.creditHours)) data.creditHours = scheme.creditHours;
        // Key courses are official course titles (English); the Urdu page shows them marked as English.
        if (locale === 'en' && scheme.keyCourses && isEmpty(doc.keyCourses)) data.keyCourses = scheme.keyCourses.map((label) => ({ label }));
        if (locale === 'en') counts.schemes++;
      }
      if (!Object.keys(data).length) continue;
      await docs.update({ documentId: doc.documentId, locale, data });
      await docs.publish({ documentId: doc.documentId, locale });
      changed = true;
    }
    if (changed) counts.programs++;
  }

  log(
    `Updated and published ${counts.programs} programs: fees for ${counts.fees}, eligibility for ${counts.eligibility}, ` +
      `schemes of studies for ${counts.schemes}.`,
  );
  if (counts.missing.length) log(`Not found in Strapi (check the slug): ${counts.missing.join(', ')}`);
  if (options.revalidate) await revalidate([PROGRAM], log);
}
