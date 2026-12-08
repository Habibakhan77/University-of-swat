import type { Core } from '@strapi/strapi';

/*
 * Demo sign-in for presentations: GET /uswat/demo-accounts lists the demo logins for the "Demo access" panel
 * on the admin sign-in page (src/admin/login/demo.ts).
 *
 * Only when DEMO_MODE=true. Otherwise the route is not registered at all (the request gets the admin page's
 * usual 404/HTML), so the panel never appears. Never set DEMO_MODE on the live server: these are passwords,
 * sent to anyone who opens the sign-in page.
 *
 * Emails and passwords come only from the environment (cms/.env), one pair per role; a role whose pair is
 * not set is left out. Nothing here is stored or committed.
 *
 *   DEMO_MODE=true
 *   DEMO_SUPERADMIN_EMAIL / DEMO_SUPERADMIN_PASSWORD
 *   DEMO_MEDIACELL_EMAIL  / DEMO_MEDIACELL_PASSWORD
 *   DEMO_ADMISSIONS_EMAIL / DEMO_ADMISSIONS_PASSWORD
 *   DEMO_DEPARTMENT_EMAIL / DEMO_DEPARTMENT_PASSWORD   (a Department Editor of DCST)
 *   DEMO_FACULTY_EMAIL    / DEMO_FACULTY_PASSWORD      (a DCST teacher with the Faculty Member role)
 */

export interface DemoAccount {
  key: 'superadmin' | 'mediacell' | 'admissions' | 'department' | 'faculty';
  role: string;
  /** For the button: "Sign in as <short>". */
  short: string;
  can: string;
  email: string;
  password: string;
}

const ROLES: Array<Omit<DemoAccount, 'email' | 'password'>> = [
  { key: 'superadmin', role: 'Super Admin', short: 'Super Admin', can: 'Everything: all content, users, roles and settings.' },
  { key: 'mediacell', role: 'Media Cell', short: 'Media Cell', can: 'News, notices, events, homepage slides, gallery albums and the welcome popup.' },
  { key: 'admissions', role: 'Admissions Editor', short: 'Admissions Editor', can: 'The Admissions page: dates, eligibility, merit formulas and admissions FAQs.' },
  { key: 'department', role: 'Department Editor (DCST)', short: 'Department Editor', can: 'Only Computer and Software Technology: its page, programs, faculty, news and publications.' },
  { key: 'faculty', role: 'Faculty (DCST teacher)', short: 'Faculty', can: 'Only their own profile and publications, from My portal.' },
];

export const isDemoMode = (): boolean => process.env.DEMO_MODE === 'true';

/** The roles whose email and password are both set in the environment. */
export function demoAccounts(env: NodeJS.ProcessEnv = process.env): DemoAccount[] {
  return ROLES.flatMap((r) => {
    const prefix = `DEMO_${r.key.toUpperCase()}`;
    const email = env[`${prefix}_EMAIL`]?.trim();
    const password = env[`${prefix}_PASSWORD`];
    return email && password ? [{ ...r, email, password }] : [];
  });
}

export function registerDemoAccountsRoute(strapi: Core.Strapi): void {
  if (!isDemoMode()) return;
  const accounts = demoAccounts();
  strapi.log.warn(
    `[demo] DEMO_MODE is on: the sign-in page shows ${accounts.length} demo login(s) with their passwords. Never enable it on the live server.`,
  );
  // Names only, never values: which roles are missing half of their pair (one variable per line in .env).
  const incomplete = ROLES.map((r) => `DEMO_${r.key.toUpperCase()}`).filter((p) => {
    const email = process.env[`${p}_EMAIL`]?.trim();
    const password = process.env[`${p}_PASSWORD`];
    return Boolean(email) !== Boolean(password) || /\sDEMO_/.test(email ?? '');
  });
  if (incomplete.length) {
    strapi.log.warn(
      `[demo] Left out, set ${incomplete.map((p) => `${p}_EMAIL and ${p}_PASSWORD`).join(', ')} on separate lines in cms/.env.`,
    );
  }
  const handler = (ctx: { body: unknown; set(field: string, value: string): void }) => {
    ctx.set('Cache-Control', 'no-store');
    ctx.body = { accounts };
  };
  strapi.server.routes({
    type: 'admin',
    prefix: '/uswat',
    routes: [{ method: 'GET', path: '/demo-accounts', handler, config: { auth: false } }],
  } as unknown as Parameters<Core.Strapi['server']['routes']>[0]);
}
