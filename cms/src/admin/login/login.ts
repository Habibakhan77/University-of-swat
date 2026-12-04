import crest from '../extensions/uswat-logo.png';
import photo from '../extensions/login-gate.webp';
import { loginCss } from './styles';

/*
 * Split-screen sign-in page (/admin/auth/login). Strapi has no setting for this, so its own login form stays
 * as it is (sign-in, "remember me", redirects) and this only adds a photo panel and a footer beside Strapi's
 * root element, and a class on <html> that styles.ts uses. Every other page is untouched.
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
  root.before(photoPanel());
  root.after(footer());

  const sync = () => {
    const onLogin = /\/auth\/login\/?$/.test(window.location.pathname);
    const { classList } = document.documentElement;
    classList.toggle(LOGIN, onLogin);
    classList.toggle(DARK, onLogin && isDark());
    if (!onLogin) return;
    // Strapi uses one title for sign-in and registration, so it can't be changed for sign-in alone in app.tsx.
    const heading = root.querySelector('main h1');
    if (heading && heading.textContent !== 'Staff sign-in') heading.textContent = 'Staff sign-in';
  };
  sync();
  new MutationObserver(sync).observe(root, { childList: true, subtree: true, characterData: true });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
}
