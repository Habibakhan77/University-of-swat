import type { Core, UID } from '@strapi/strapi';
import ExcelJS from 'exceljs';
import { DEPARTMENT_SCOPED_TYPES, ROLE_CODES, SUPER_ADMIN_CODE } from './constants';
import { isRealMedia, roleCodes, type Ctx } from './dashboard';
import { BRAND_GREEN, BRAND_TINT, csvCell, pktDate } from './reports';
import { departmentsFor } from './roles';

/*
 * Content health of each department, for the admin "Content health" page and the "Needs attention" widget:
 *
 *   GET /uswat/content-health       the table as JSON, worst first
 *   GET /uswat/content-health/csv   the same table as CSV
 *   GET /uswat/content-health/xlsx  the same table as an Excel workbook
 *
 * Scope comes only from the signed-in user: Super Admins and the Media Cell see every active department,
 * a Department Editor only the departments assigned to them, anyone else gets 403. Read-only.
 */

const DEPARTMENT = 'api::department.department';
const MEMBER = 'api::faculty-member.faculty-member';
const POST = 'api::post.post';
const PROGRAM = 'api::program.program';
const PUBLICATION = 'api::publication.publication';

/** News older than this is "stale" (amber); none for twice as long (or ever) is red. */
const NEWS_MONTHS = 6;
const DAY = 24 * 60 * 60 * 1000;

export type Health = 'green' | 'amber' | 'red';

export interface HealthRow {
  documentId: string;
  name: string;
  slug: string;
  /** Public page path on the website (English), e.g. /academics/<faculty>/<department>. */
  publicPath: string | null;
  faculty: number;
  withoutPhoto: number;
  withoutInterests: number;
  programs: number;
  newsRecent: number;
  /** Date (YYYY-MM-DD) of the department's latest published news post, if any. */
  lastNews: string | null;
  publications: number;
  /** Latest change to the department page or anything it owns (ISO). */
  lastUpdated: string | null;
  health: Health;
  reasons: string[];
  editUrl: string;
}

export interface HealthReport {
  scope: 'university' | 'department';
  generatedAt: string;
  newsMonths: number;
  rows: HealthRow[];
  csvFilename: string;
  xlsxFilename: string;
}

type Version = { documentId: string; updatedAt: string; publishedAt: string | null; locale?: string | null; department?: { documentId: string } | null };

const editUrl = (documentId: string) => `/content-manager/collection-types/${DEPARTMENT}/${documentId}?plugins[i18n][locale]=en`;

/** Whole months between two dates (rounded down). */
const monthsBetween = (from: Date, to: Date) =>
  Math.max(0, (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth()) - (to.getDate() < from.getDate() ? 1 : 0));

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The traffic light and its reasons. Red: something a visitor notices at once (no real teachers, no news
 * for a year). Amber: gaps worth fixing. Green: nothing to fix. Vision, mission (and objectives) are
 * deliberately not scored: they appear only when the department publishes them officially.
 */
export function assess(row: Omit<HealthRow, 'health' | 'reasons' | 'editUrl' | 'publicPath'>, now: Date): { health: Health; reasons: string[] } {
  const red: string[] = [];
  const amber: string[] = [];
  if (!row.faculty) red.push('no faculty members listed');
  if (!row.lastNews) red.push('no news posted yet');
  else {
    const months = monthsBetween(new Date(row.lastNews), now);
    if (months >= NEWS_MONTHS * 2) red.push(`no news for ${months} months`);
    else if (months >= NEWS_MONTHS) amber.push(`no news for ${months} months`);
  }
  if (!row.programs) amber.push('no programs listed');
  if (row.withoutPhoto) amber.push(`${plural(row.withoutPhoto, 'faculty member')} without photos`);
  if (row.faculty && row.withoutInterests * 2 > row.faculty) amber.push(`${row.withoutInterests} of ${row.faculty} faculty without research interests`);
  if (!row.publications) amber.push('no publications');
  return { health: red.length ? 'red' : amber.length ? 'amber' : 'green', reasons: [...red, ...amber] };
}

const RANK: Record<Health, number> = { red: 0, amber: 1, green: 2 };

export async function buildHealthReport(strapi: Core.Strapi, scope: { all: true } | { departmentIds: string[] }, now = new Date()): Promise<HealthReport> {
  const departments = (await strapi.db.query(DEPARTMENT).findMany({
    where: { locale: 'en', publishedAt: { $null: true }, ...('all' in scope ? { $or: [{ isActive: true }, { isActive: { $null: true } }] } : { documentId: { $in: scope.departmentIds } }) },
    select: ['documentId', 'name', 'slug', 'updatedAt'],
    populate: { faculty: { select: ['slug'] } },
  })) as Array<{ documentId: string; name: string; slug: string; updatedAt: string; faculty: { slug: string | null } | null }>;
  const ids = departments.map((d) => d.documentId);
  const inDepts = { department: { documentId: { $in: ids } } };
  const byDept = <T extends { department?: { documentId: string } | null }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) {
      const id = r.department?.documentId;
      if (!id) continue;
      m.set(id, [...(m.get(id) ?? []), r]);
    }
    return m;
  };

  // Published English rows: one per document.
  const published = { publishedAt: { $notNull: true }, locale: 'en' };
  const members = ids.length
    ? ((await strapi.db.query(MEMBER).findMany({
        where: { ...inDepts, ...published, isPlaceholder: false },
        select: ['documentId'],
        populate: { department: { select: ['documentId'] }, photo: { select: ['name'] }, researchInterests: true },
      })) as Array<Version & { photo: unknown; researchInterests: unknown[] | null }>)
    : [];
  const programs = ids.length ? ((await strapi.db.query(PROGRAM).findMany({ where: { ...inDepts, ...published }, select: ['documentId'], populate: { department: { select: ['documentId'] } } })) as Version[]) : [];
  const publications = ids.length
    ? ((await strapi.db.query(PUBLICATION).findMany({ where: { ...inDepts, publishedAt: { $notNull: true } }, select: ['documentId'], populate: { department: { select: ['documentId'] } } })) as Version[])
    : [];
  const news = ids.length
    ? ((await strapi.db.query(POST).findMany({ where: { ...inDepts, ...published, category: 'news' }, select: ['documentId', 'date'], populate: { department: { select: ['documentId'] } } })) as Array<Version & { date: string | null }>)
    : [];

  // Last change: the department page or anything its editors manage.
  const lastUpdated = new Map(departments.map((d) => [d.documentId, d.updatedAt]));
  for (const uid of DEPARTMENT_SCOPED_TYPES as readonly UID.ContentType[]) {
    if (!ids.length) break;
    const rows = (await strapi.db.query(uid).findMany({ where: inDepts, select: ['updatedAt'], populate: { department: { select: ['documentId'] } } })) as Version[];
    for (const r of rows) {
      const id = r.department?.documentId;
      if (id && r.updatedAt > (lastUpdated.get(id) ?? '')) lastUpdated.set(id, new Date(r.updatedAt).toISOString());
    }
  }

  const memberGroups = byDept(members);
  const programGroups = byDept(programs);
  const publicationGroups = byDept(publications);
  const newsGroups = byDept(news);
  const since = new Date(now.getTime() - NEWS_MONTHS * 30.44 * DAY).toISOString().slice(0, 10);

  const rows: HealthRow[] = departments.map((d) => {
    const people = memberGroups.get(d.documentId) ?? [];
    const posts = (newsGroups.get(d.documentId) ?? []).map((p) => p.date).filter((x): x is string => Boolean(x)).sort();
    const base = {
      documentId: d.documentId,
      name: d.name,
      slug: d.slug,
      faculty: people.length,
      withoutPhoto: people.filter((m) => !isRealMedia(m.photo)).length,
      withoutInterests: people.filter((m) => !m.researchInterests?.length).length,
      programs: (programGroups.get(d.documentId) ?? []).length,
      newsRecent: posts.filter((x) => x >= since).length,
      lastNews: posts.at(-1) ?? null,
      publications: (publicationGroups.get(d.documentId) ?? []).length,
      lastUpdated: lastUpdated.get(d.documentId) ? new Date(lastUpdated.get(d.documentId) as string).toISOString() : null,
    };
    const publicPath = d.faculty?.slug && d.slug ? `/academics/${d.faculty.slug}/${d.slug}` : null;
    return { ...base, ...assess(base, now), publicPath, editUrl: editUrl(d.documentId) };
  });
  // Worst first: red, then amber, then green; more reasons first; then by name.
  rows.sort((a, b) => RANK[a.health] - RANK[b.health] || b.reasons.length - a.reasons.length || a.name.localeCompare(b.name));

  const own = 'all' in scope ? '' : rows.length === 1 ? `${rows[0].slug}-` : 'my-departments-';
  const base = `uswat-content-health-${own}${pktDate(now)}`;
  return {
    scope: 'all' in scope ? 'university' : 'department',
    generatedAt: now.toISOString(),
    newsMonths: NEWS_MONTHS,
    rows,
    csvFilename: `${base}.csv`,
    xlsxFilename: `${base}.xlsx`,
  };
}

/* ---------- Export (same columns in CSV and Excel) ---------- */

const COLUMNS: Array<{ label: string; value: (r: HealthRow) => string | number }> = [
  { label: 'Department', value: (r) => r.name },
  { label: 'Health', value: (r) => r.health[0].toUpperCase() + r.health.slice(1) },
  { label: 'Reasons', value: (r) => r.reasons.join('; ') || 'Nothing to fix' },
  { label: 'Faculty', value: (r) => r.faculty },
  { label: 'Without photo', value: (r) => r.withoutPhoto },
  { label: 'Without research interests', value: (r) => r.withoutInterests },
  { label: 'Programs', value: (r) => r.programs },
  { label: `News (last ${NEWS_MONTHS} months)`, value: (r) => r.newsRecent },
  { label: 'Latest news', value: (r) => r.lastNews ?? '' },
  { label: 'Publications', value: (r) => r.publications },
  { label: 'Last updated', value: (r) => (r.lastUpdated ? pktDate(new Date(r.lastUpdated)) : '') },
];

export function healthCsv(report: HealthReport): string {
  const lines = [COLUMNS.map((c) => c.label), ...report.rows.map((r) => COLUMNS.map((c) => c.value(r)))];
  return `﻿${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

const FILL: Record<Health, string> = { red: 'FFFBE4E4', amber: 'FFFDF1D8', green: BRAND_TINT };

export async function healthXlsx(report: HealthReport): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'University of Swat CMS';
  wb.title = 'Content health';
  wb.created = new Date(report.generatedAt);
  const ws = wb.addWorksheet('Content health', { views: [{ state: 'frozen', xSplit: 1, ySplit: 1, activeCell: 'B2' }] });
  const header = ws.addRow(COLUMNS.map((c) => c.label));
  header.height = 32;
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_GREEN } };
    cell.alignment = { vertical: 'middle', wrapText: true };
  });
  for (const r of report.rows) {
    const row = ws.addRow(COLUMNS.map((c) => c.value(r)));
    row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[r.health] } };
    row.getCell(2).font = { bold: true };
    row.getCell(3).alignment = { wrapText: true, vertical: 'top' };
  }
  const widths = [44, 10, 60, 9, 10, 14, 10, 12, 13, 13, 13];
  widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/* ---------- Handlers ---------- */

async function reportFor(strapi: Core.Strapi, ctx: Ctx): Promise<HealthReport | null> {
  const user = ctx.state.user;
  if (!user) {
    ctx.forbidden('Sign in first.');
    return null;
  }
  const codes = roleCodes(user);
  if (codes.has(SUPER_ADMIN_CODE) || codes.has(ROLE_CODES.mediaCell)) return buildHealthReport(strapi, { all: true });
  if (codes.has(ROLE_CODES.department)) return buildHealthReport(strapi, { departmentIds: await departmentsFor(strapi, user.email) });
  ctx.forbidden('Content health is available to Super Admins, the Media Cell and Department Editors.');
  return null;
}

export function registerContentHealthRoutes(strapi: Core.Strapi): void {
  const policies = ['admin::isAuthenticatedAdmin'];
  const handle = (send: (ctx: Ctx, report: HealthReport) => Promise<void> | void) => async (ctx: Ctx) => {
    const report = await reportFor(strapi, ctx);
    if (!report) return;
    ctx.set('Cache-Control', 'no-store');
    await send(ctx, report);
  };
  strapi.server.routes({
    type: 'admin',
    prefix: '/uswat',
    routes: [
      { method: 'GET', path: '/content-health', handler: handle((ctx, r) => void (ctx.body = r)), config: { policies } },
      {
        method: 'GET',
        path: '/content-health/csv',
        handler: handle((ctx, r) => {
          ctx.set('Content-Disposition', `attachment; filename="${r.csvFilename}"`);
          ctx.type = 'text/csv; charset=utf-8';
          ctx.body = healthCsv(r);
        }),
        config: { policies },
      },
      {
        method: 'GET',
        path: '/content-health/xlsx',
        handler: handle(async (ctx, r) => {
          ctx.set('Content-Disposition', `attachment; filename="${r.xlsxFilename}"`);
          ctx.type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          ctx.body = await healthXlsx(r);
        }),
        config: { policies },
      },
    ],
  } as unknown as Parameters<Core.Strapi['server']['routes']>[0]);
}
