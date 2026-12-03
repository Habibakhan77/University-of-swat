import type { StrapiApp } from '@strapi/strapi/admin';
import { Bell, ChartPie, File, User } from '@strapi/icons';
import crest from './extensions/uswat-logo.png';
import { brandLoginPage } from './login/login';

/** Shown in the browser tab; Strapi's own pages set "<page> | Strapi", rewritten in bootstrap(). */
const ADMIN_TITLE = 'University of Swat — Admin';

/**
 * University colours (frontend/src/app/globals.css): forest green as the primary colour (buttons, links,
 * active menu items, focus rings), maroon for Strapi's "alternative" accents and the flag's neutral grey for
 * warnings: the university's logo has no gold or yellow, so neither has the admin. White text on primary600
 * (#28492c) is 10.1:1, and on the dark theme's buttons (#447549) 5.4:1. Step 700 is the logo green
 * (#182d1a) and logo maroon (#6d1a1c), both sampled from the crest image.
 */
const forest = {
  50: '#eef6ee',
  100: '#d9e9da',
  200: '#b5d3b8',
  300: '#86b68b',
  400: '#5a9660',
  500: '#447549',
  600: '#28492c',
  700: '#182d1a',
  800: '#132314',
  900: '#0d190e',
} as const;
const maroon = { 100: '#f8e0e1', 200: '#efbdbe', 500: '#ab3537', 600: '#822425', 700: '#6d1a1c' } as const;
const grey = { 100: '#eef0f0', 200: '#c9cecd', 500: '#6c7473', 600: '#525958', 700: '#3e4443' } as const;

const theme = {
  light: {
    colors: {
      primary100: forest[50],
      primary200: forest[200],
      primary500: forest[500],
      primary600: forest[600],
      primary700: forest[700],
      buttonPrimary500: forest[500],
      buttonPrimary600: forest[600],
      alternative100: maroon[100],
      alternative200: maroon[200],
      alternative500: maroon[500],
      alternative600: maroon[600],
      alternative700: maroon[700],
      warning100: grey[100],
      warning200: grey[200],
      warning500: grey[500],
      warning600: grey[600],
      warning700: grey[700],
    },
  },
  dark: {
    colors: {
      primary100: forest[900],
      primary200: forest[700],
      primary500: forest[400],
      primary600: forest[300],
      primary700: forest[200],
      buttonPrimary500: forest[400],
      buttonPrimary600: forest[500],
      alternative100: '#2e1218',
      alternative200: '#511314',
      alternative500: '#df8c8d',
      alternative600: '#efbdbe',
      alternative700: '#f8e0e1',
      warning100: '#1d2221',
      warning200: '#3e4443',
      warning500: '#9aa1a0',
      warning600: '#c9cecd',
      warning700: '#eef0f0',
    },
  },
};

/** English wording that names the university instead of Strapi (login page, menu, homepage). */
const en = {
  'Auth.form.welcome.title': 'Welcome to the University of Swat',
  'Auth.form.welcome.subtitle': 'Manage the University of Swat website',
  'Auth.form.register.subtitle':
    'Your details are only used to sign in to the University of Swat website admin.',
  'app.components.LeftMenu.navbrand.title': 'University of Swat',
  'app.components.LeftMenu.navbrand.workplace': 'Website admin',
  'HomePage.header.subtitle': 'Welcome to the University of Swat website admin',
  'Settings.permissions.users.listview.header.subtitle':
    'All the staff who can sign in to the University of Swat website admin',
};

/** Keeps the browser tab on the university's name: Strapi titles pages "<page> | Strapi". */
function brandDocumentTitle() {
  const apply = () => {
    const current = document.title;
    const next =
      !current || current === 'Strapi Admin'
        ? ADMIN_TITLE
        : current.replace(/ \| Strapi$/, ` | ${ADMIN_TITLE}`);
    if (next !== current) document.title = next;
  };
  apply();
  new MutationObserver(apply).observe(document.head, { childList: true, subtree: true, characterData: true });
}

/** The crest as the tab icon, wherever the admin is served from (<site>/admin or the CMS host). */
function brandFavicon() {
  document.querySelectorAll('link[rel~="icon"]').forEach((link) => link.remove());
  const icon = document.createElement('link');
  icon.rel = 'icon';
  icon.type = 'image/png';
  icon.href = crest;
  document.head.appendChild(icon);
}

/**
 * Strapi's guided tour ("Discover your application!") is for developers setting up a new project; it
 * appears in development for the first Super Admin. Its state lives in localStorage, so switch it off
 * there before the admin renders. The tour's own migration fills in anything else it needs.
 */
function disableGuidedTour() {
  const key = 'STRAPI_GUIDED_TOUR';
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    const state = stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
    if (state.enabled === false) return;
    window.localStorage.setItem(key, JSON.stringify({ ...state, enabled: false }));
  } catch {
    window.localStorage.setItem(key, JSON.stringify({ enabled: false }));
  }
}

/**
 * Strapi's "Introducing the new Media Library… Read blog post" banner. It hides once dismissed, under a
 * localStorage key that includes this Strapi instance's id (public GET /admin/init, same address the
 * admin was loaded from), so mark it dismissed for both of its variants.
 */
async function dismissMediaLibraryBanner() {
  try {
    const response = await fetch('/admin/init', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const body: unknown = await response.json();
    const data = body && typeof body === 'object' && 'data' in body ? (body as { data: unknown }).data : null;
    const uuid = data && typeof data === 'object' && 'uuid' in data ? (data as { uuid: unknown }).uuid : null;
    if (typeof uuid !== 'string' || !uuid) return;
    for (const legacy of [true, false]) {
      window.localStorage.setItem(`STRAPI_MEDIA_LIBRARY_BANNER_DISMISSED_FOR_${legacy}:${uuid}`, 'true');
    }
  } catch {
    // Not important enough to report: at worst the banner shows and can be closed.
  }
}

/**
 * Admin homepage dashboards. Strapi 5 shows a widget when the user has its `permissions`, so:
 *
 * - "University of Swat dashboard" is shown to everyone; GET /uswat/dashboard (src/bootstrap/dashboard.ts)
 *   decides the view and scopes the numbers on the server: university-wide counts for a Super Admin,
 *   their own department for a Department Editor, profile completeness and publications for a Faculty Member.
 * - "Department admins & faculty logins" needs permission to edit admin users, which only Super Admins have
 *   (the assignment endpoints check the Super Admin role again on the server).
 *
 * "Reports" (left menu) is shown to users who can edit a department page: Super Admins and Department
 * Editors, not Faculty Members or the Media Cell. GET /uswat/reports/* (src/bootstrap/reports.ts) scopes
 * the data to the signed-in user on the server, whatever the menu shows.
 */
export default {
  // University branding (logo, colours, wording). Strapi marketing is off: no guided tour, Media Library
  // "read blog post" banner or release notifications, and (config/admin.ts) no survey, Enterprise
  // promotion or documentation links.
  config: {
    locales: [],
    auth: { logo: crest },
    menu: { logo: crest },
    theme,
    translations: { en },
    tutorials: false,
    notifications: { releases: false },
  },
  register(app: StrapiApp) {
    disableGuidedTour();
    void dismissMediaLibraryBanner();
    app.addMenuLink({
      to: 'uswat-reports',
      icon: File,
      intlLabel: { id: 'uswat.menu.reports', defaultMessage: 'Reports' },
      Component: () => import('./pages/Reports'),
      permissions: [{ action: 'plugin::content-manager.explorer.update', subject: 'api::department.department' }],
    });
    app.addMenuLink({
      to: 'uswat-alerts',
      icon: Bell,
      intlLabel: { id: 'uswat.menu.alerts', defaultMessage: 'Alerts' },
      Component: () => import('./pages/Alerts'),
      // Only Super Admins can read the Alert log; GET /uswat/alerts/messages checks the role again.
      permissions: [{ action: 'plugin::content-manager.explorer.read', subject: 'api::alert-log.alert-log' }],
    });
    // A reducer, so the university widgets come before Strapi's own (last edited entries, statistics…).
    app.widgets.register((builtIn) => [
      {
        id: 'uswat-dashboard',
        icon: ChartPie,
        title: { id: 'uswat.widget.dashboard', defaultMessage: 'University of Swat dashboard' },
        component: async () => (await import('./widgets/Dashboard')).Dashboard,
      },
      {
        id: 'uswat-account-assignments',
        icon: User,
        title: { id: 'uswat.widget.assignments', defaultMessage: 'Department admins & faculty logins' },
        component: async () => (await import('./widgets/AccountAssignments')).AccountAssignments,
        // Super Admins and Department Editors (their faculty logins); not Media Cell or Faculty Members.
        permissions: [{ action: 'plugin::content-manager.explorer.update', subject: 'api::department.department' }],
      },
      {
        id: 'uswat-alerts',
        icon: Bell,
        title: { id: 'uswat.widget.alerts', defaultMessage: 'Alerts' },
        component: async () => (await import('./widgets/Alerts')).Alerts,
        // Everyone who can publish posts; GET /uswat/alerts limits Department Editors to their department.
        permissions: [{ action: 'plugin::content-manager.explorer.publish', subject: 'api::post.post' }],
      },
      // Strapi Cloud's "Deploy Now" advert (only present when the Cloud plugin is installed).
      ...builtIn.filter((widget) => widget.id !== 'deploy-now'),
    ]);
  },
  bootstrap() {
    brandDocumentTitle();
    brandFavicon();
    brandLoginPage();
  },
};

