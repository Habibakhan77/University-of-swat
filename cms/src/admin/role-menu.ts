import { getFetchClient } from '@strapi/strapi/admin';

/**
 * Menu by role, for a simpler admin. A Faculty Member works from "My portal" (profile, publications,
 * research interests), so the menu hides Content Manager and Media Library for them, and Home shows
 * only the portal; everyone else
 * never sees "My portal". Only menu items are hidden: permissions are unchanged and still enforced by
 * the server, and the portal's buttons open the same Content Manager pages.
 *
 * The signed-in user's roles come from GET /admin/users/me once the admin's menu appears (after sign-in);
 * the result is put on <html data-uswat-role="…">, cleared again when the menu goes (sign-out).
 */
const FACULTY = 'uswat-faculty-member';
const ATTR = 'data-uswat-role';

const STYLE = `
  html[${ATTR}="faculty"] nav li:has(a[href$="/content-manager"]),
  html[${ATTR}="faculty"] nav li:has(a[href$="/plugins/upload"]),
  /* Home: only the portal (the dashboard widget); other widgets' cells and resize handles go. */
  html[${ATTR}="faculty"] [data-strapi-grid-container] > div > div:not(:has([data-strapi-widget-id="global::uswat-dashboard"])),
  html:not([${ATTR}="faculty"]) nav li:has(a[href$="/uswat-my-portal"]) {
    display: none !important;
  }
`;

interface Me {
  data?: { roles?: Array<{ code?: string }> };
}

export function roleMenu(): void {
  const style = document.createElement('style');
  style.dataset.uswat = 'role-menu';
  style.textContent = STYLE;
  document.head.appendChild(style);

  const root = document.documentElement;
  let checking = false;

  const check = async () => {
    const hasMenu = Boolean(document.querySelector('nav a[href$="/admin"], nav a[aria-label="Home"]'));
    if (!hasMenu) {
      root.removeAttribute(ATTR);
      return;
    }
    if (checking || root.hasAttribute(ATTR)) return;
    checking = true;
    try {
      const { get } = getFetchClient();
      const res = await get<Me>('/admin/users/me');
      const codes = (res.data.data?.roles ?? []).map((r) => r.code);
      // Faculty only when it is their only role: a Super Admin who is also a teacher keeps the full menu.
      root.setAttribute(ATTR, codes.length > 0 && codes.every((c) => c === FACULTY) ? 'faculty' : 'staff');
    } catch {
      // Not signed in yet, or the request failed: show the full menu (nothing hidden that the server allows).
    } finally {
      checking = false;
    }
  };

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      void check();
    });
  }).observe(document.body, { childList: true, subtree: true });
  void check();
}
