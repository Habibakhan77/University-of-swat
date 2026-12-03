import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';
import { emailIsOn } from '../alerts/mailer';
import { ALERT_LOG, CATEGORIES, DEPARTMENT, POST, SUBSCRIBER, findCategory, type LogRow } from '../alerts/model';
import { markInterruptedSends, sendNoticeAlert } from '../alerts/send';
import { smsProvider } from '../alerts/sms';
import { ROLE_CODES, SUPER_ADMIN_CODE } from './constants';
import { roleCodes, type AdminCtxUser, type Ctx } from './dashboard';
import { departmentsFor } from './roles';

type Data = Record<string, unknown>;

/**
 * Rules for a post's alert category, for every write however it is made:
 *  - Department Editors may only use "My department's news" (the Media Cell and Super Admins: all).
 *  - A department alert needs a department.
 *  - A duplicated post starts at "none", so copying a notice never sends it again.
 * A category saved by someone else may stay when an editor changes other fields, but only someone
 * allowed to send it can publish it. Once the alert is sent, the notice can be published again freely.
 */
export function registerAlertGuard(strapi: Core.Strapi): void {
  strapi.documents.use(async (context, next) => {
    if (context.uid !== POST) return next();
    const params = context.params as { documentId?: string; data?: Data };

    if (context.action === 'clone') {
      params.data = { ...params.data, alertCategory: 'none' };
      return next();
    }
    const publishing = context.action === 'publish';
    if (!publishing && context.action !== 'create' && context.action !== 'update') return next();

    const saved = params.documentId
      ? ((await strapi.db.query(POST).findOne({
          where: { documentId: params.documentId, publishedAt: { $null: true }, alertCategory: { $notNull: true } },
          select: ['alertCategory'],
          populate: { department: { select: ['id'] } },
        })) as { alertCategory: string | null; department: { id: number } | null } | null)
      : null;
    const wanted = publishing ? saved?.alertCategory : params.data?.alertCategory;
    const category = findCategory(wanted);
    if (!category) return next();
    if (!publishing && wanted === saved?.alertCategory) return next();
    if (publishing && (await strapi.db.query(ALERT_LOG).count({ where: { noticeId: params.documentId } }))) return next();

    const codes = roleCodes(strapi.requestContext.get()?.state?.user as AdminCtxUser | undefined);
    const departmentOnly = codes.has(ROLE_CODES.department) && !codes.has(SUPER_ADMIN_CODE) && !codes.has(ROLE_CODES.mediaCell);
    if (departmentOnly && category.key !== 'department') {
      throw new errors.ForbiddenError('Department Editors can only send department alerts. Set the alert category to "department" or "none".');
    }
    if (publishing && category.key === 'department' && !saved?.department) {
      throw new errors.ValidationError('Choose a department before publishing a department alert.');
    }
    return next();
  });
}

/** Sends the alert after a publish is saved, in the background so the editor never waits for emails. */
function listenForPublish(strapi: Core.Strapi): void {
  strapi.eventHub.on('entry.publish', async (payload: unknown) => {
    const { uid, entry } = payload as { uid?: string; entry?: { documentId?: string } };
    const documentId = entry?.documentId;
    if (uid !== POST || !documentId) return;
    setImmediate(() => {
      sendNoticeAlert(strapi, documentId).catch((error: unknown) => {
        strapi.log.error(`[alerts] notice ${documentId}: ${error instanceof Error ? error.message : String(error)}`);
      });
    });
  });
}

interface ActionDef {
  actionId: string;
  subjects?: string[];
}

/** Content Manager actions removed for everybody, Super Admins included. */
const LOCKED: Record<string, string[]> = {
  [ALERT_LOG]: ['create', 'update', 'delete', 'publish'],
  // People subscribe and change their choices themselves; a Super Admin can view and delete.
  [SUBSCRIBER]: ['create', 'update', 'publish'],
};

/**
 * Makes the Alert log read-only and subscribers view/delete only: these actions stop existing for the two
 * types, then Super Admins' permissions are refreshed, so the buttons disappear and the admin API refuses too.
 */
async function lockContentManager(strapi: Core.Strapi): Promise<void> {
  const { actionProvider } = strapi.service('admin::permission') as unknown as { actionProvider: { values(): ActionDef[] } };
  for (const action of actionProvider.values()) {
    const name = action.actionId.split('plugin::content-manager.explorer.')[1];
    if (!name || !action.subjects) continue;
    action.subjects = action.subjects.filter((uid) => !LOCKED[uid]?.includes(name));
  }
  await (strapi.service('admin::role') as unknown as { resetSuperAdminPermissions(): Promise<void> }).resetSuperAdminPermissions();
}

interface ListConfig {
  settings: Record<string, unknown>;
  metadatas: Record<string, unknown>;
  layouts: { list: string[]; edit: unknown };
}

/** The useful columns of the Alert log list, newest first. Set once; a Super Admin's own layout is kept. */
async function arrangeLogList(strapi: Core.Strapi): Promise<void> {
  const store = strapi.store({ type: 'plugin', name: 'uswat' });
  if (await store.get({ key: 'alert-log-list' })) return;
  const service = strapi.plugin('content-manager').service('content-types') as {
    findConfiguration(type: unknown): Promise<ListConfig>;
    updateConfiguration(type: unknown, config: ListConfig): Promise<unknown>;
  };
  const type = strapi.contentType(ALERT_LOG);
  const { settings, metadatas, layouts } = await service.findConfiguration(type);
  await service.updateConfiguration(type, {
    settings: { ...settings, defaultSortBy: 'sentAt', defaultSortOrder: 'DESC' },
    metadatas,
    layouts: { ...layouts, list: ['notice', 'category', 'recipients', 'deliveryStatus', 'sentAt'] },
  });
  await store.set({ key: 'alert-log-list', value: true });
}

export async function startAlerts(strapi: Core.Strapi): Promise<void> {
  await lockContentManager(strapi);
  await arrangeLogList(strapi);
  await markInterruptedSends(strapi);
  listenForPublish(strapi);
  strapi.log.info(`[alerts] email: ${emailIsOn() ? 'SMTP' : 'preview only (SMTP_HOST / SMTP_FROM not set)'}; SMS: ${smsProvider() ? 'on' : 'off'}`);
}

/* ---------- Admin widget and messages page ---------- */

const label = (key: string) => findCategory(key)?.en ?? key;

async function recentAlerts(strapi: Core.Strapi, where: Data) {
  const rows = (await strapi.db.query(ALERT_LOG).findMany({
    where: { kind: 'alert', ...where },
    select: ['id', 'notice', 'category', 'department', 'recipients', 'deliveryStatus', 'sentAt'],
    orderBy: { id: 'desc' },
    limit: 5,
  })) as LogRow[];
  return rows.map(({ id, notice, category, department, recipients, deliveryStatus, sentAt }) => ({
    id,
    notice,
    category: label(category),
    department,
    recipients,
    status: deliveryStatus,
    sentAt,
  }));
}

/** Counts and titles only. Department Editors: their own department's numbers; never emails or phone numbers. */
async function overview(strapi: Core.Strapi, ctx: Ctx) {
  const user = ctx.state.user;
  if (!user) return ctx.forbidden('Sign in first.');
  const codes = roleCodes(user);
  const subscribers = strapi.db.query(SUBSCRIBER);
  const isSuper = codes.has(SUPER_ADMIN_CODE);
  const categories: Array<{ key: string; label: string; count: number }> = [];

  if (isSuper || codes.has(ROLE_CODES.mediaCell)) {
    for (const c of CATEGORIES) {
      categories.push({ key: c.key, label: c.en, count: await subscribers.count({ where: { subscription: 'confirmed', [c.field]: true } }) });
    }
    ctx.body = { categories, recent: await recentAlerts(strapi, {}), emailOn: emailIsOn(), canPreview: isSuper };
    return;
  }
  if (!codes.has(ROLE_CODES.department)) return ctx.forbidden('Not available for your role.');

  const ids = await departmentsFor(strapi, user.email);
  const departments = (await strapi.db.query(DEPARTMENT).findMany({
    where: { documentId: { $in: ids }, locale: 'en', publishedAt: { $null: true } },
    select: ['documentId', 'name'],
  })) as Array<{ documentId: string; name: string }>;
  for (const d of departments) {
    categories.push({
      key: d.documentId,
      label: d.name,
      count: await subscribers.count({ where: { subscription: 'confirmed', departmentNews: true, departmentId: d.documentId } }),
    });
  }
  ctx.body = {
    categories,
    recent: await recentAlerts(strapi, { category: 'department', departmentId: { $in: ids } }),
    emailOn: emailIsOn(),
    canPreview: false,
  };
}

/** Super Admin only: the messages themselves (they hold addresses and private links). */
async function messages(strapi: Core.Strapi, ctx: Ctx) {
  if (!roleCodes(ctx.state.user).has(SUPER_ADMIN_CODE)) return ctx.forbidden('Only a Super Admin can read alert messages.');
  const rows = (await strapi.db.query(ALERT_LOG).findMany({ orderBy: { id: 'desc' }, limit: 50 })) as LogRow[];
  ctx.set('Cache-Control', 'no-store');
  ctx.body = {
    emailOn: emailIsOn(),
    entries: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      notice: r.notice,
      category: r.kind === 'alert' ? label(r.category) : 'Subscription email',
      department: r.department,
      recipients: r.recipients,
      status: r.deliveryStatus,
      sentAt: r.sentAt,
      messages: r.messages ?? [],
    })),
  };
}

export function registerAlertRoutes(strapi: Core.Strapi): void {
  const policies = ['admin::isAuthenticatedAdmin'];
  const wrap = (fn: (strapi: Core.Strapi, ctx: Ctx) => Promise<void>) => (ctx: Ctx) => fn(strapi, ctx);
  strapi.server.routes({
    type: 'admin',
    prefix: '/uswat',
    routes: [
      { method: 'GET', path: '/alerts', handler: wrap(overview), config: { policies } },
      { method: 'GET', path: '/alerts/messages', handler: wrap(messages), config: { policies } },
    ],
  } as unknown as Parameters<Core.Strapi['server']['routes']>[0]);
}
