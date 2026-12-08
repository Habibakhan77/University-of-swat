/**
 * Adds the December 2026 features' content to an existing database without a full reseed:
 * the Admissions page's merit-formula settings (empty, unconfirmed) and documents checklist, and the
 * homepage Welcome popup, and the department merit formulas confirmed so far (DCST). Leaves anything an
 * editor already entered alone.
 *
 *   npm run admissions-extras
 */
import type { Core } from '@strapi/strapi';
import { DEPARTMENT_MERIT_FORMULAS, DOCUMENTS_CHECKLIST, MERIT_FORMULA, WELCOME_POPUP } from './data/site';

const log = (msg: string) => console.log(`[extras] ${msg}`);

export async function runAdmissionsExtras(strapi: Core.Strapi): Promise<void> {
  const admissions = strapi.documents('api::admissions-page.admissions-page');
  for (const locale of ['en', 'ur'] as const) {
    const draft = await admissions.findFirst({
      locale,
      status: 'draft',
      populate: { meritFormula: true, documentsChecklist: true, departmentMeritFormulas: { populate: { department: { fields: ['name'] } } } },
    });
    const published = await admissions.findFirst({ locale, status: 'published', fields: ['updatedAt'] });
    if (!draft) {
      log(`Admissions page (${locale}) not found; skipped`);
      continue;
    }
    // Publishing below would also publish any unpublished edits: stop if the draft has some.
    if (!published || new Date(draft.updatedAt as string).getTime() - new Date(published.updatedAt as string).getTime() > 2000) {
      throw new Error(`Admissions page (${locale}) has unpublished changes; publish or discard them first`);
    }
    const data: Record<string, unknown> = {};
    if (locale === 'en' && !draft.meritFormula) data.meritFormula = MERIT_FORMULA;
    if (locale === 'en') {
      // Shared by both languages: add the confirmed formulas of departments that have none yet, keep the rest.
      const current = (draft.departmentMeritFormulas ?? []) as Array<Record<string, unknown> & { department?: { name?: string; documentId?: string } | null }>;
      const have = new Set(current.map((f) => f.department?.name));
      const missing = DEPARTMENT_MERIT_FORMULAS.filter((f) => !have.has(f.department));
      if (missing.length) {
        const added = [];
        for (const { department, ...formula } of missing) {
          const dept = await strapi.documents('api::department.department').findFirst({ locale: 'en', filters: { name: department }, fields: ['name'] });
          if (!dept) throw new Error(`Department merit formula: unknown department ${department}`);
          added.push({ ...formula, department: dept.documentId });
        }
        const kept = current.map(({ id: _id, department, ...rest }) => ({ ...rest, department: department?.documentId ?? null }));
        data.departmentMeritFormulas = [...kept, ...added];
      }
    }
    const list = draft.documentsChecklist as unknown[] | null;
    if (!list?.length) data.documentsChecklist = DOCUMENTS_CHECKLIST[locale];
    if (!Object.keys(data).length) {
      log(`Admissions page (${locale}) already has them; unchanged`);
      continue;
    }
    await admissions.update({ documentId: draft.documentId, locale, data: data as never });
    await admissions.publish({ documentId: draft.documentId, locale });
    log(`Admissions page (${locale}): added ${Object.keys(data).join(', ')}`);
  }

  const popup = strapi.documents('api::welcome-popup.welcome-popup');
  const existing = await popup.findFirst({ locale: 'en', status: 'draft' });
  if (existing) {
    log('Welcome popup exists; unchanged');
  } else {
    const created = await popup.create({ locale: 'en', data: WELCOME_POPUP.en as never });
    await popup.publish({ documentId: created.documentId, locale: 'en' });
    await popup.update({ documentId: created.documentId, locale: 'ur', data: { ...WELCOME_POPUP.en, ...WELCOME_POPUP.ur } as never });
    await popup.publish({ documentId: created.documentId, locale: 'ur' });
    log('Welcome popup created and published (en, ur)');
  }
}
