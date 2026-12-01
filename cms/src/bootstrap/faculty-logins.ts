import type { Core } from '@strapi/strapi';
import { ROLE_CODES, SUPER_ADMIN_CODE } from './constants';
import { departmentsFor } from './roles';
import { roleCodes, type Ctx } from './dashboard';

/*
 * Faculty logins, managed by a Department Editor for their own department(s) (and by a Super Admin):
 *
 *   GET  /uswat/faculty-logins          faculty members of the caller's departments, with their login status
 *   POST /uswat/faculty-logins          invite a new Faculty Member login linked to one of those members
 *   POST /uswat/faculty-logins/status   deactivate or reactivate one of those Faculty Member logins
 *
 * Every rule is enforced here, not in the widget:
 * - the member must belong to one of the caller's departments (Super Admin: any department)
 * - the new account always gets the Faculty Member role, whatever the request says
 * - only accounts whose sole role is Faculty Member, and whose linked profiles are all in the caller's
 *   departments, can be deactivated or reactivated
 */

const MEMBER = 'api::faculty-member.faculty-member';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;

export type LoginStatus = 'active' | 'invited' | 'inactive';

interface UserRow {
  id: number;
  email: string;
  firstname: string | null;
  lastname: string | null;
  isActive: boolean;
  registrationToken: string | null;
  password: string | null;
  roles: Array<{ code: string }>;
}

interface AdminUserService {
  create(data: Record<string, unknown>): Promise<{ id: number; registrationToken: string | null }>;
  updateById(id: number, data: Record<string, unknown>): Promise<unknown>;
}
interface TokenService {
  createToken(): string;
}
interface RoleService {
  findOne(params: { code: string }): Promise<{ id: number } | null>;
}

const userService = (strapi: Core.Strapi) => strapi.service('admin::user') as unknown as AdminUserService;

/** Who is asking: a Super Admin (every department) or a Department Editor (their own), else null. */
async function scopeOf(strapi: Core.Strapi, ctx: Ctx): Promise<{ all: true } | { all: false; departments: string[] } | null> {
  const user = ctx.state.user;
  if (!user) return null;
  const codes = roleCodes(user);
  if (codes.has(SUPER_ADMIN_CODE)) return { all: true };
  if (codes.has(ROLE_CODES.department)) return { all: false, departments: await departmentsFor(strapi, user.email) };
  return null;
}

const inScope = (scope: { all: true } | { all: false; departments: string[] }, departmentId: string | null | undefined) =>
  scope.all || (Boolean(departmentId) && scope.departments.includes(String(departmentId)));

const statusOf = (u: UserRow): LoginStatus => (u.isActive ? 'active' : u.registrationToken ? 'invited' : 'inactive');

/** The only accounts managed here: Faculty Member and nothing else. */
const isFacultyOnly = (u: UserRow) => u.roles.length > 0 && u.roles.every((r) => r.code === ROLE_CODES.faculty);

async function findUser(strapi: Core.Strapi, email: string): Promise<UserRow | null> {
  return (await strapi.db.query('admin::user').findOne({
    where: { email: { $eqi: email.trim() } },
    select: ['id', 'email', 'firstname', 'lastname', 'isActive', 'registrationToken', 'password'],
    populate: { roles: { select: ['code'] } },
  })) as UserRow | null;
}

/** Departments (documentIds) of every faculty profile linked to this login. */
async function linkedDepartments(strapi: Core.Strapi, email: string): Promise<Array<string | null>> {
  const rows = (await strapi.db.query(MEMBER).findMany({
    where: { accountEmail: { $eqi: email.trim() } },
    select: ['documentId'],
    populate: { department: { select: ['documentId'] } },
  })) as Array<{ documentId: string; department: { documentId: string } | null }>;
  return rows.map((r) => r.department?.documentId ?? null);
}

/** The member's department, from any of its rows (the relation is not localized). */
async function memberDepartment(strapi: Core.Strapi, memberId: string) {
  const row = (await strapi.db.query(MEMBER).findOne({
    where: { documentId: memberId, publishedAt: { $null: true } },
    select: ['documentId', 'name', 'accountEmail'],
    populate: { department: { select: ['documentId', 'name'] } },
  })) as { name: string; accountEmail: string | null; department: { documentId: string; name: string } | null } | null;
  return row;
}

function readBody(ctx: Ctx): Record<string, unknown> {
  const body = ctx.request.body;
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

const cleanName = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, MAX_NAME) : '');

/* ---------- Handlers ---------- */

async function list(strapi: Core.Strapi, ctx: Ctx) {
  const scope = await scopeOf(strapi, ctx);
  if (!scope) return ctx.forbidden('Only a Department Editor or a Super Admin can manage faculty logins.');

  const members = (await strapi.db.query(MEMBER).findMany({
    where: {
      locale: 'en',
      publishedAt: { $null: true },
      ...(scope.all ? {} : { department: { documentId: { $in: scope.departments } } }),
    },
    select: ['documentId', 'name', 'isPlaceholder', 'accountEmail', 'designationTitle'],
    populate: { department: { select: ['documentId', 'name'] } },
    orderBy: { name: 'asc' },
  })) as Array<{
    documentId: string;
    name: string;
    isPlaceholder: boolean | null;
    designationTitle: string | null;
    accountEmail: string | null;
    department: { documentId: string; name: string } | null;
  }>;

  const emails = [...new Set(members.map((m) => m.accountEmail?.trim().toLowerCase()).filter((e): e is string => Boolean(e)))];
  const users = emails.length
    ? ((await strapi.db.query('admin::user').findMany({
        where: { email: { $in: emails } },
        select: ['id', 'email', 'firstname', 'lastname', 'isActive', 'registrationToken', 'password'],
        populate: { roles: { select: ['code'] } },
      })) as UserRow[])
    : [];
  const byEmail = new Map(users.map((u) => [u.email.toLowerCase(), u]));

  ctx.body = {
    departments: scope.all ? null : scope.departments,
    members: members.map((m) => {
      const email = m.accountEmail?.trim().toLowerCase() ?? null;
      const user = email ? byEmail.get(email) : undefined;
      const status = user ? statusOf(user) : null;
      return {
        documentId: m.documentId,
        name: m.name,
        designation: m.designationTitle ?? null,
        isPlaceholder: m.isPlaceholder !== false,
        department: m.department?.name ?? null,
        login: email
          ? {
              email,
              name: user ? [user.firstname, user.lastname].filter(Boolean).join(' ') || email : null,
              exists: Boolean(user),
              status,
              // Accounts with other roles (an admin's own login linked for testing, say) are left alone here.
              manageable: Boolean(user && isFacultyOnly(user)),
              registrationToken: user && status === 'invited' && isFacultyOnly(user) ? user.registrationToken : null,
            }
          : null,
      };
    }),
  };
}

async function invite(strapi: Core.Strapi, ctx: Ctx) {
  const scope = await scopeOf(strapi, ctx);
  if (!scope) return ctx.forbidden('Only a Department Editor or a Super Admin can invite faculty logins.');
  const body = readBody(ctx);
  const { memberId } = body;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const firstname = cleanName(body.firstname);
  const lastname = cleanName(body.lastname);
  if (typeof memberId !== 'string' || !memberId) return ctx.badRequest('Choose a faculty member.');
  if (!EMAIL.test(email)) return ctx.badRequest('Enter a valid email address.');
  if (!firstname) return ctx.badRequest('Enter a first name.');

  const member = await memberDepartment(strapi, memberId);
  if (!member) return ctx.notFound('Faculty member not found.');
  if (!inScope(scope, member.department?.documentId)) {
    return ctx.forbidden('This faculty member is not in your department. You can only create logins for your own faculty members.');
  }
  if (member.accountEmail && (await findUser(strapi, member.accountEmail))) {
    return ctx.badRequest(`${member.name} already has a login (${member.accountEmail.toLowerCase()}).`);
  }
  if (await findUser(strapi, email)) {
    return ctx.badRequest('An account with this email already exists. Ask a Super Admin to link it.');
  }
  // Fixed server-side: whatever else the request carries, this is a Faculty Member account.
  const role = await (strapi.service('admin::role') as unknown as RoleService).findOne({ code: ROLE_CODES.faculty });
  if (!role) return ctx.badRequest('The Faculty Member role is missing. Ask a Super Admin.');

  const created = await userService(strapi).create({ email, firstname, lastname: lastname || null, roles: [role.id] });
  // accountEmail is not localized: every row of the document carries it.
  await strapi.db.query(MEMBER).updateMany({ where: { accountEmail: { $eqi: email } }, data: { accountEmail: null } });
  await strapi.db.query(MEMBER).updateMany({ where: { documentId: memberId }, data: { accountEmail: email } });
  strapi.log.info(`[uswat] ${ctx.state.user?.email} invited faculty login ${email} for "${member.name}"`);
  ctx.status = 201;
  ctx.body = { memberId, email, status: 'invited' as LoginStatus, registrationToken: created.registrationToken };
}

async function setStatus(strapi: Core.Strapi, ctx: Ctx) {
  const scope = await scopeOf(strapi, ctx);
  if (!scope) return ctx.forbidden('Only a Department Editor or a Super Admin can change faculty logins.');
  const body = readBody(ctx);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!EMAIL.test(email) || typeof body.active !== 'boolean') return ctx.badRequest('Send an email and active: true or false.');
  const active = body.active;

  const user = await findUser(strapi, email);
  if (!user) return ctx.notFound('No login has this email.');
  if (!isFacultyOnly(user)) return ctx.forbidden('Only Faculty Member logins can be changed here.');
  const departments = await linkedDepartments(strapi, email);
  if (!scope.all && (departments.length === 0 || !departments.every((d) => inScope(scope, d)))) {
    return ctx.forbidden('This login does not belong to your department.');
  }

  const users = userService(strapi);
  if (!active) {
    // Blocks sign-in at once (Strapi checks isActive on every request) and voids an unused invite link.
    await users.updateById(user.id, { isActive: false, registrationToken: null });
  } else if (user.password) {
    await users.updateById(user.id, { isActive: true });
  } else {
    // Never registered: reactivating issues a fresh invite link instead.
    const token = (strapi.service('admin::token') as unknown as TokenService).createToken();
    await users.updateById(user.id, { registrationToken: token });
  }
  strapi.log.info(`[uswat] ${ctx.state.user?.email} ${active ? 'reactivated' : 'deactivated'} faculty login ${email}`);
  const after = await findUser(strapi, email);
  ctx.body = {
    email,
    status: after ? statusOf(after) : null,
    registrationToken: after && !after.isActive ? after.registrationToken : null,
  };
}

export function registerFacultyLoginRoutes(strapi: Core.Strapi): void {
  const policies = ['admin::isAuthenticatedAdmin'];
  const wrap = (fn: (strapi: Core.Strapi, ctx: Ctx) => Promise<void>) => (ctx: Ctx) => fn(strapi, ctx);
  strapi.server.routes({
    type: 'admin',
    prefix: '/uswat',
    routes: [
      { method: 'GET', path: '/faculty-logins', handler: wrap(list), config: { policies } },
      { method: 'POST', path: '/faculty-logins', handler: wrap(invite), config: { policies } },
      { method: 'POST', path: '/faculty-logins/status', handler: wrap(setStatus), config: { policies } },
    ],
  } as unknown as Parameters<Core.Strapi['server']['routes']>[0]);
}
