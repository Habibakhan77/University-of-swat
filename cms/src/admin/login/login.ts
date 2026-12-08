import crest from '../extensions/uswat-logo.png';
import photo from '../extensions/login-gate.webp';
import { demoCss, demoPanel, loadDemoAccounts } from './demo';
import { loginCss } from './styles';

/*
 * Split-screen sign-in page (/admin/auth/login). Strapi has no setting for this, so its own login form stays
 * as it is (sign-in, "remember me", redirects) and this only adds a photo panel and a footer beside Strapi's
 * root element, a badge and a security note inside the form card, and a class on <html> that styles.ts uses.
 * Every other page is untouched.
 */

const LOGIN = 'uswat-login';
const DARK = 'uswat-dark';

function element(tag: string, className: string, text?: string): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}

/** The website's homepage, also when the admin is opened on Strapi's own address (port 1337, or cms.<site>). */
export function websiteUrl(): string {
  const { protocol, hostname, port } = window.location;
  if (port === '1337') return `${protocol}//${hostname}:3000/`;
  if (hostname.startsWith('cms.')) return `${protocol}//${hostname.slice(4)}${port ? `:${port}` : ''}/`;
  return '/';
}

interface LoginStats {
  departments: number;
  programs: number;
  facultyMembers: number;
}

const isStats = (data: unknown): data is LoginStats =>
  typeof data === 'object' &&
  data !== null &&
  ['departments', 'programs', 'facultyMembers'].every((key) => {
    const value = (data as Record<string, unknown>)[key];
    return typeof value === 'number' && value > 0;
  });

/** Live totals from cms/src/bootstrap/login-stats.ts. If they can't be loaded, there are simply no chips. */
async function addStats(): Promise<void> {
  try {
    const res = await fetch('/uswat/login-stats');
    const data: unknown = res.ok ? await res.json() : null;
    const text = document.querySelector('.uswat-login-text');
    if (!isStats(data) || !text) return;
    const list = element('dl', 'uswat-login-stats');
    const chips: Array<[string, number]> = [
      ['Departments', data.departments],
      ['Programs', data.programs],
      ['Faculty members', data.facultyMembers],
    ];
    for (const [label, value] of chips) {
      const chip = element('div', 'uswat-login-stat');
      chip.append(element('dt', '', label), element('dd', '', value.toLocaleString('en')));
      list.append(chip);
    }
    text.append(list);
  } catch {
    // Offline or an older server: no chips.
  }
}

/**
 * Additions inside Strapi's form card. They only ever sit next to React's own elements (never replace them),
 * and are added again if React redraws the card.
 */
function decorateCard(root: HTMLElement): void {
  const logo = root.querySelector('main img');
  if (logo && !logo.parentElement?.querySelector('.uswat-login-badge')) {
    logo.after(element('span', 'uswat-login-badge', 'Website Admin'));
  }
  const form = root.querySelector('main form');
  if (form && !form.querySelector('.uswat-login-secure')) {
    form.append(element('p', 'uswat-login-secure', 'Secure sign-in for Super Admin, Department Editors, Media Cell and Faculty'));
  }
  // Strapi's value ("password") is not a valid one, so password managers may miss the field.
  const password = root.querySelector('main input[name="password"]');
  if (password && password.getAttribute('autocomplete') !== 'current-password') {
    password.setAttribute('autocomplete', 'current-password');
  }
}

function photoPanel(): HTMLElement {
  const panel = element('aside', 'uswat-login-photo');
  panel.setAttribute('aria-label', 'University of Swat');
  // A background, so phones and the other admin pages never download it.
  panel.style.setProperty('--uswat-photo', `url("${photo}")`);
  const logo = document.createElement('img');
  logo.src = crest;
  logo.alt = '';
  logo.width = 88;
  logo.height = 88;
  const text = element('div', 'uswat-login-text');
  text.append(
    logo,
    element('p', 'uswat-login-name', 'University of Swat'),
    element('p', 'uswat-login-line', 'Website administration for departments, faculty and the Media Cell.'),
  );
  panel.append(text, element('p', 'uswat-login-credit', 'Photo: University of Swat'));
  return panel;
}

function footer(): HTMLElement {
  const el = element('footer', 'uswat-login-footer');
  const link = document.createElement('a');
  link.href = websiteUrl();
  link.textContent = 'Back to website';
  el.append('© University of Swat · ', link);
  return el;
}

/**
 * Strapi keeps the chosen theme here and puts no mark on the page. app.tsx makes "light" the default;
 * "system" only when a user picks it in their profile.
 */
function isDark(): boolean {
  const theme = window.localStorage.getItem('STRAPI_THEME') ?? 'light';
  return theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function brandLoginPage(): void {
  const root = document.getElementById('strapi');
  if (!root) return;
  const style = document.createElement('style');
  style.textContent = loginCss;
  document.head.append(style);
  document.documentElement.style.setProperty('--uswat-crest', `url("${crest}")`);
  root.before(photoPanel());
  root.after(footer());

  let statsAsked = false;
  // "Demo access" under the card, only when the server is in demo mode (DEMO_MODE=true).
  let demo: HTMLElement | null = null;
  const placeDemo = () => {
    const main = root.querySelector('main');
    const onLogin = /\/auth\/login\/?$/.test(window.location.pathname);
    if (demo && main && onLogin && demo.parentElement !== main) main.append(demo);
  };
  void loadDemoAccounts().then((accounts) => {
    if (!accounts) return;
    const css = document.createElement('style');
    css.textContent = demoCss;
    document.head.append(css);
    demo = demoPanel(accounts);
    placeDemo();
  });
  const sync = () => {
    const onLogin = /\/auth\/login\/?$/.test(window.location.pathname);
    const { classList } = document.documentElement;
    classList.toggle(LOGIN, onLogin);
    classList.toggle(DARK, onLogin && isDark());
    if (!onLogin) return;
    if (!statsAsked) {
      statsAsked = true;
      void addStats();
    }
    decorateCard(root);
    placeDemo();
    // Strapi uses one title for sign-in and registration, so it can't be changed for sign-in alone in app.tsx.
    const heading = root.querySelector('main h1');
    if (heading && heading.textContent !== 'Staff sign-in') heading.textContent = 'Staff sign-in';
  };
  sync();
  new MutationObserver(sync).observe(root, { childList: true, subtree: true, characterData: true });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
}
