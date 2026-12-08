import type { StrapiApp } from '@strapi/strapi/admin';
import { Bell, ChartPie, File, Heart, Lightning, User, WarningCircle } from '@strapi/icons';
import { addLogoGold } from './brand/logo-gold';
import crest from './extensions/uswat-logo.png';
import { darkenFieldOutlines } from './fields/field-outlines';
import { FieldFocus } from './fields/field-focus';
import { PostCategoryPrefill } from './fields/post-category-prefill';
import { brandLoginPage } from './login/login';
import { roleMenu } from './role-menu';

/** Shown in the browser tab; Strapi's own pages set "<page> | Strapi", rewritten in bootstrap(). */
const ADMIN_TITLE = 'University of Swat — Admin';

/**
 * University colours. The admin opens in the LIGHT theme for everyone (see defaultToLightTheme below);
 * Strapi's own default would follow the operating system.
 *
 * Light theme, matching the website: British Racing Green #004225 as the primary colour (buttons,
 * active menu item, links, focus rings), Antique Ruby #841B2D for Strapi's "alternative" accents, grey
 * page #DFE3E2, cards and panels #EEF0EF, borders #C9CDCC (form fields get a darker #727A78 outline,
 * fields/field-outlines.ts). No gold and no pure white: the logo has no
 * gold, so warnings use the neutral grey. Contrast (WCAG AA, checked): button text #EEF0EF on #004225
 * 10.2:1; links #004225 on the page 9.0:1 and on cards 10.2:1; body text (neutral800) 11:1; the faintest
 * text (neutral500) 5.2:1 on the page and 5.9:1 on cards; Antique Ruby 7.5:1 on the page.
 *
 * The dark theme (chosen in a user's profile) keeps the lighter forest greens that read on dark grey.
 */
const forest = {
  200: '#b5d3b8',
  300: '#86b68b',
  400: '#5a9660',
  500: '#447549',
  700: '#182d1a',
  900: '#0d190e',
} as const;

/** British Racing Green and Antique Ruby, with the tints Strapi needs around them. */
const racingGreen = { 100: '#d2e2d8', 200: '#a9c8b5', 500: '#1f6b47', 600: '#004225', 700: '#00301b' } as const;
const antiqueRuby = { 100: '#f1dde1', 200: '#e2b8c0', 500: '#a3384c', 600: '#841b2d', 700: '#6a1524' } as const;

/** Light surfaces: page, cards/panels, and the greys between them and the text (all slightly green). */
const surface = { page: '#dfe3e2', card: '#eef0ef', hover: '#d4d8d7', border: '#c9cdcc' } as const;

const theme = {
  light: {
    colors: {
      // Surfaces. neutral0 is every card, panel, input and menu; neutral100 the page behind them.
      neutral0: surface.card,
      buttonNeutral0: surface.card,
      neutral100: surface.page,
      neutral150: surface.hover,
      neutral200: surface.border,
      neutral300: '#a7afab',
      neutral400: '#7d8783',
      // Text greys, darkest last-but-one: each passes 4.5:1 on the page and on cards.
      neutral500: '#545e5a',
      neutral600: '#4a5450',
      neutral700: '#3a4440',
      neutral800: '#232d29',
      neutral900: '#18211d',
      neutral1000: '#0f1613',
      primary100: racingGreen[100],
      primary200: racingGreen[200],
      primary500: racingGreen[500],
      primary600: racingGreen[600],
      primary700: racingGreen[700],
      buttonPrimary500: racingGreen[500],
      buttonPrimary600: racingGreen[600],
      alternative100: antiqueRuby[100],
      alternative200: antiqueRuby[200],
      alternative500: antiqueRuby[500],
      alternative600: antiqueRuby[600],
      alternative700: antiqueRuby[700],
      // Grey, not gold, for warnings.
      warning100: '#e4e7e6',
      warning200: surface.border,
      warning500: '#6c7473',
      warning600: '#525958',
      warning700: '#3e4443',
      // Darker than Strapi's defaults so status text stays readable on the grey page.
      success100: '#d9e8dc',
      success200: '#b3d1ba',
      success600: '#2d6a3e',
      success700: '#245533',
      danger100: '#f3dedb',
      danger200: '#e6b8b2',
      danger600: '#b42318',
      danger700: '#912018',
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
  // Sign-in, forgot-password and registration forms: the staff address format, not Strapi's "e.g. kai@doe.com".
  'Auth.form.email.placeholder': 'name@uswat.edu.pk',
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
 * Light theme by default for every user, instead of Strapi's "system" (which follows the device).
 * Strapi reads its theme from localStorage when the admin first renders, after register(), so this runs
 * there. A user who later picks Dark or System in their profile keeps that choice: the "system" value
 * Strapi saved before this change (it stores it on every profile save) is turned into "light" once,
 * and the marker key stops that from happening again.
 */
function defaultToLightTheme() {
  const key = 'STRAPI_THEME';
  const migrated = 'USWAT_LIGHT_DEFAULT';
  try {
    const current = window.localStorage.getItem(key);
    if (current === null || (current === 'system' && window.localStorage.getItem(migrated) === null)) {
      window.localStorage.setItem(key, 'light');
    }
    window.localStorage.setItem(migrated, '1');
  } catch {
    // Storage blocked: Strapi falls back to its own default for this visit.
  }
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
    defaultToLightTheme();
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
      to: 'uswat-my-portal',
      icon: User,
      intlLabel: { id: 'uswat.menu.myPortal', defaultMessage: 'My portal' },
      Component: () => import('./pages/MyPortal'),
      // Everyone who can add a publication; role-menu.ts shows it to Faculty Members only.
      permissions: [{ action: 'plugin::content-manager.explorer.create', subject: 'api::publication.publication' }],
    });
    app.addMenuLink({
      to: 'uswat-content-health',
      icon: Heart,
      intlLabel: { id: 'uswat.menu.contentHealth', defaultMessage: 'Content health' },
      Component: () => import('./pages/ContentHealth'),
      // Super Admins, the Media Cell and Department Editors (everyone who can add a post); not Faculty Members
      // or the Admissions Editor. GET /uswat/content-health checks the role again and scopes the rows.
      permissions: [{ action: 'plugin::content-manager.explorer.create', subject: 'api::post.post' }],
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
      // First, so it sits at the top of the dashboard. Shown to everyone; it lists only the buttons the
      // signed-in user's permissions allow (widgets/QuickActions.tsx).
      {
        id: 'uswat-quick-actions',
        icon: Lightning,
        title: { id: 'uswat.widget.quickActions', defaultMessage: 'Quick actions' },
        component: async () => (await import('./widgets/QuickActions')).QuickActions,
      },
      {
        id: 'uswat-dashboard',
        icon: ChartPie,
        title: { id: 'uswat.widget.dashboard', defaultMessage: 'University of Swat dashboard' },
        component: async () => (await import('./widgets/Dashboard')).Dashboard,
      },
      {
        id: 'uswat-needs-attention',
        icon: WarningCircle,
        title: { id: 'uswat.widget.needsAttention', defaultMessage: 'Needs attention' },
        component: async () => (await import('./widgets/NeedsAttention')).NeedsAttention,
        // Super Admins and the Media Cell: the only roles that manage homepage hero slides. Department
        // Editors see their own health row in their dashboard instead.
        permissions: [{ action: 'plugin::content-manager.explorer.create', subject: 'api::hero-slide.hero-slide' }],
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
  bootstrap(app: StrapiApp) {
    // "Add event" / "Add notice" on the dashboard open a new post with that category chosen.
    const contentManager = app.getPlugin('content-manager') as unknown as {
      apis: { addEditViewSidePanel: (panels: Array<typeof PostCategoryPrefill | typeof FieldFocus>) => void };
    };
    // "Add my research interests" on the faculty portal opens the profile at that field.
    contentManager.apis.addEditViewSidePanel([PostCategoryPrefill, FieldFocus]);
    roleMenu();
    brandDocumentTitle();
    brandFavicon();
    brandLoginPage();
    darkenFieldOutlines();
    addLogoGold();
  },
};

