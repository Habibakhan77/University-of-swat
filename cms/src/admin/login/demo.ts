/*
 * "Demo access" on the sign-in page: one card per demo role that fills in Strapi's own sign-in form and submits
 * it, so a presenter can switch roles in one click. Shown only when the server is in demo mode
 * (DEMO_MODE=true, cms/src/bootstrap/demo-accounts.ts): otherwise GET /uswat/demo-accounts does not exist and
 * nothing is added to the page. Signing in goes through Strapi's normal form, so nothing is bypassed.
 */

interface DemoAccount {
  key: string;
  role: string;
  short: string;
  can: string;
  email: string;
  password: string;
}

const isAccount = (a: unknown): a is DemoAccount =>
  typeof a === 'object' &&
  a !== null &&
  ['key', 'role', 'short', 'can', 'email', 'password'].every((k) => typeof (a as Record<string, unknown>)[k] === 'string');

/** The demo logins, or null when demo mode is off (or the request fails). */
export async function loadDemoAccounts(): Promise<DemoAccount[] | null> {
  try {
    const res = await fetch('/uswat/demo-accounts', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return null;
    const body: unknown = await res.json();
    const list = body && typeof body === 'object' && 'accounts' in body ? (body as { accounts: unknown }).accounts : null;
    const accounts = Array.isArray(list) ? list.filter(isAccount) : [];
    return accounts.length ? accounts : null;
  } catch {
    return null;
  }
}

/** Sets a React-controlled input's value so React sees the change (as if typed). */
function typeInto(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Strapi's sign-in request (POST /admin/login), not /uswat/login-stats or the token refresh. */
const isLoginRequest = (input: RequestInfo | URL, init?: RequestInit): boolean => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
  return method === 'POST' && /\/admin\/login(?:[?#]|$)/.test(url);
};

/**
 * Resolves with whether Strapi's next sign-in request succeeded: Strapi sends it with the browser's fetch, so
 * fetch is wrapped while one demo sign-in is pending. False too if no request is sent (the form's own
 * validation stopped it) or no answer comes in time.
 */
function nextLoginResult(): Promise<boolean> {
  return new Promise((resolve) => {
    const original = window.fetch;
    let sent = false;
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      if (window.fetch === wrapped) window.fetch = original;
      resolve(ok);
    };
    const wrapped: typeof window.fetch = (input, init) => {
      const response = original.call(window, input, init);
      if (!done && isLoginRequest(input, init)) {
        sent = true;
        response.then(
          (res) => finish(res.ok),
          () => finish(false),
        );
      }
      return response;
    };
    window.fetch = wrapped;
    window.setTimeout(() => !sent && finish(false), 3000);
    window.setTimeout(() => finish(false), 20000);
  });
}

const NOT_FOUND = 'Demo account not found – create it in Settings → Users';

function setBusy(panel: HTMLElement, button: HTMLButtonElement | null): void {
  for (const b of panel.querySelectorAll<HTMLButtonElement>('.uswat-demo-button')) {
    const busy = b === button;
    b.disabled = button !== null;
    if (busy) b.setAttribute('aria-busy', 'true');
    else b.removeAttribute('aria-busy');
    b.textContent = busy ? 'Signing in…' : (b.dataset.label ?? '');
  }
}

/** Fills Strapi's sign-in form with the account and submits it; on failure says so under the card. */
async function signInAs(account: DemoAccount, button: HTMLButtonElement, status: HTMLElement): Promise<void> {
  const panel = button.closest<HTMLElement>('.uswat-demo');
  const form = document.querySelector<HTMLFormElement>('#strapi main form');
  const email = form?.querySelector<HTMLInputElement>('input[name="email"]');
  const password = form?.querySelector<HTMLInputElement>('input[name="password"]');
  if (!panel || !form || !email || !password) return;
  for (const s of panel.querySelectorAll('.uswat-demo-error')) s.textContent = '';
  typeInto(email, account.email);
  typeInto(password, account.password);
  setBusy(panel, button);
  const result = nextLoginResult();
  // Let React apply the new values before Strapi's own submit handler reads them.
  await new Promise((r) => requestAnimationFrame(r));
  form.requestSubmit();
  if (await result) return; // Strapi opens the dashboard.
  setBusy(panel, null);
  status.textContent = NOT_FOUND;
  // Don't leave the demo password in the form.
  typeInto(password, '');
  button.focus();
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** The panel; appended under the sign-in card by login.ts (and put back if React redraws the card). */
export function demoPanel(accounts: DemoAccount[]): HTMLElement {
  const panel = el('section', 'uswat-demo');
  panel.setAttribute('aria-labelledby', 'uswat-demo-title');
  const head = el('div', 'uswat-demo-head');
  const title = el('h2', 'uswat-demo-title', 'Demo access');
  title.id = 'uswat-demo-title';
  head.append(title, el('span', 'uswat-demo-badge', 'Demo mode – disabled on the live server'));

  const list = el('ul', 'uswat-demo-list');
  for (const a of accounts) {
    const item = el('li', 'uswat-demo-card');
    const icon = el('span', 'uswat-demo-icon');
    icon.dataset.role = a.key;
    icon.setAttribute('aria-hidden', 'true');
    const text = el('div', 'uswat-demo-text');
    text.append(el('p', 'uswat-demo-role', a.role), el('p', 'uswat-demo-can', a.can));
    const label = `Sign in as ${a.short}`;
    const button = el('button', 'uswat-demo-button', label) as HTMLButtonElement;
    button.type = 'button';
    button.dataset.label = label;
    button.setAttribute('aria-label', `Sign in as ${a.role}`);
    const status = el('p', 'uswat-demo-error');
    status.setAttribute('role', 'alert');
    button.addEventListener('click', () => void signInAs(a, button, status));
    item.append(icon, text, button, status);
    list.append(item);
  }
  panel.append(head, list);
  return panel;
}

const svg = (paths: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E${paths}%3C/svg%3E")`;

/** Role icons (Lucide shapes): shield, megaphone, graduation cap, building, user. */
const ICONS: Record<string, string> = {
  superadmin: svg("%3Cpath d='M20 13c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6c3 0 6-1.5 8-3.5C14 4.5 17 6 20 6z'/%3E"),
  mediacell: svg("%3Cpath d='m3 11 18-5v12L3 14v-3z'/%3E%3Cpath d='M11.6 16.8a3 3 0 1 1-5.8-1.6'/%3E"),
  admissions: svg("%3Cpath d='M22 10 12 5 2 10l10 5 10-5z'/%3E%3Cpath d='M6 12v5c3 3 9 3 12 0v-5'/%3E"),
  department: svg("%3Crect x='4' y='2' width='16' height='20' rx='2'/%3E%3Cpath d='M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01'/%3E"),
  faculty: svg("%3Ccircle cx='12' cy='8' r='4'/%3E%3Cpath d='M4 21a8 8 0 0 1 16 0'/%3E"),
};

/** Styles for the panel, in the sign-in page's light and dark colours (login/styles.ts variables). */
export const demoCss = `
.uswat-login .uswat-demo {
  box-sizing: border-box;
  margin-top: 2.4rem;
  padding: 2.4rem;
  border: 1px dashed var(--edge);
  border-radius: 2rem;
  background: var(--card);
}
.uswat-login .uswat-demo-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  margin-bottom: 1.6rem;
}
.uswat-login .uswat-demo-title {
  margin: 0;
  color: var(--badge-text);
  font-size: 1.6rem;
  font-weight: 700;
}
/* Amber: 7:1 text in light mode, 9:1 in dark. */
.uswat-login .uswat-demo-badge {
  padding: 0.3rem 1rem;
  border-radius: 999px;
  background: #fdf1d8;
  color: #6b4200;
  font-size: 1.2rem;
  font-weight: 700;
}
.uswat-login.uswat-dark .uswat-demo-badge {
  background: #3a2a08;
  color: #f5d48a;
}
.uswat-login .uswat-demo-list {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.uswat-login .uswat-demo-card {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 1.2rem;
  padding: 1.2rem;
  border: 1px solid var(--edge);
  border-radius: 1.2rem;
  background: var(--page);
}
.uswat-login .uswat-demo-icon {
  display: block;
  width: 3.6rem;
  height: 3.6rem;
  border-radius: 50%;
  background: var(--badge);
  position: relative;
}
.uswat-login .uswat-demo-icon::after {
  content: '';
  position: absolute;
  inset: 0.9rem;
  background: var(--badge-text);
  mask: var(--demo-icon) center / contain no-repeat;
}
${Object.entries(ICONS)
  .map(([key, url]) => `.uswat-login .uswat-demo-icon[data-role='${key}'] { --demo-icon: ${url}; }`)
  .join('\n')}
.uswat-login .uswat-demo-role {
  margin: 0;
  color: var(--badge-text);
  font-size: 1.4rem;
  font-weight: 700;
}
.uswat-login .uswat-demo-can {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 1.2rem;
  line-height: 1.45;
}
.uswat-login .uswat-demo-button {
  padding: 0.8rem 1.2rem;
  border: 1px solid var(--button-edge);
  border-radius: 0.8rem;
  background: var(--button);
  color: var(--button-text);
  font: inherit;
  font-size: 1.3rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.uswat-login .uswat-demo-button:hover {
  background: var(--button-hover);
}
.uswat-login .uswat-demo-button:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.uswat-login .uswat-demo-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.uswat-login .uswat-demo-button[aria-busy] {
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  opacity: 1;
  cursor: progress;
}
.uswat-login .uswat-demo-button[aria-busy]::before {
  content: '';
  width: 1.2rem;
  height: 1.2rem;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: uswat-demo-spin 0.8s linear infinite;
}
@keyframes uswat-demo-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .uswat-login .uswat-demo-button[aria-busy]::before {
    animation-duration: 2.4s;
  }
}
.uswat-login .uswat-demo-error {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--link);
  font-size: 1.2rem;
  font-weight: 600;
}
.uswat-login .uswat-demo-error:empty {
  display: none;
}
/* Phones: the button goes under the text. */
@media (max-width: 560px) {
  .uswat-login .uswat-demo-card {
    grid-template-columns: auto 1fr;
  }
  .uswat-login .uswat-demo-button {
    grid-column: 1 / -1;
  }
}
`;
