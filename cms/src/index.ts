import type { Core } from '@strapi/strapi';
import { registerAlertGuard, registerAlertRoutes, startAlerts } from './bootstrap/alerts';
import { ensureLocales } from './bootstrap/locales';
import { registerDashboardRoutes } from './bootstrap/dashboard';
import { registerDepartmentGuard } from './bootstrap/department-guard';
import { applyEditorLayouts } from './bootstrap/editor-layouts';
import { registerDraftGuard } from './bootstrap/draft-guard';
import { renameFacultyAccents } from './bootstrap/faculty-accents';
import { registerFacultyLoginRoutes } from './bootstrap/faculty-logins';
import { registerLoginStatsRoute } from './bootstrap/login-stats';
import { registerDemoAccountsRoute } from './bootstrap/demo-accounts';
import { registerReportRoutes } from './bootstrap/reports';
import { registerContentHealthRoutes } from './bootstrap/content-health';
import { ensurePublicPermissions } from './bootstrap/public-permissions';
import { ensureAdminRoles, registerConditions } from './bootstrap/roles';
import { ensureRevalidateWebhook } from './bootstrap/revalidate-webhook';

export default {
  /**
   * - Department Editors can only create or move entries into their own departments; Faculty Members
   *   can only change their own profile and publications (document-service middleware)
   * - Admin API for the dashboard widgets on the admin homepage (incl. Department Editors' faculty
   *   logins) and the Reports page (/uswat/*)
   * - The public API never serves drafts (`?status=draft` needs an API token)
   */
  register({ strapi }: { strapi: Core.Strapi }) {
    registerDraftGuard(strapi);
    registerDepartmentGuard(strapi);
    registerAlertGuard(strapi);
    registerAlertRoutes(strapi);
    registerDashboardRoutes(strapi);
    registerFacultyLoginRoutes(strapi);
    registerReportRoutes(strapi);
    registerContentHealthRoutes(strapi);
    registerLoginStatsRoute(strapi);
    // Only when DEMO_MODE=true (never on the live server).
    registerDemoAccountsRoute(strapi);
  },

  /**
   * Idempotent setup that runs on every boot:
   * - Urdu locale (English is the default)
   * - Public API read permissions for website content
   * - RBAC conditions: my department, belongs to my department, my profile, my publications
   * - Media Cell Editor, Department Editor and Faculty Member admin roles
   * - Old faculty accent names (teal, blue, coral, gold) become the green, maroon and grey shades
   * - Alerts: read-only Alert log; subscribers get an email when a notice with a category is published
   * - Webhook that refreshes the website when content changes (on-demand ISR)
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await ensureLocales(strapi);
    await ensurePublicPermissions(strapi);
    await registerConditions(strapi);
    await ensureAdminRoles(strapi);
    await renameFacultyAccents(strapi);
    await ensureRevalidateWebhook(strapi);
    await startAlerts(strapi);
    await applyEditorLayouts(strapi);
  },
};
