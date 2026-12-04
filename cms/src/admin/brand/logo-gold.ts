/**
 * Logo gold in the admin: the antique brass of the crest's outer ring (#A38E64, the website's "logo-gold"
 * token). Thin details only: a short line under the dashboard title and under the university's name on the
 * sign-in page. Never text, buttons or backgrounds.
 *
 * To switch it off, delete the --uswat-logo-gold line below: both lines then disappear (their border falls
 * back to none). A string, not a .css file: Strapi's production admin page does not link CSS files.
 */
const HOME = 'uswat-home';

export const logoGoldCss = `
:root {
  --uswat-logo-gold: #a38e64;
}

/* Invalid, so "none" applies, when --uswat-logo-gold is removed. */
:root {
  --uswat-logo-gold-rule: 2px solid var(--uswat-logo-gold);
}

/* Dashboard: a short line under "Hello <name>". */
.${HOME} main h1::after {
  content: '';
  display: block;
  width: 4.8rem;
  margin-top: 0.8rem;
  border-top: var(--uswat-logo-gold-rule, none);
  border-radius: 1px;
}
`;

/** True on the admin homepage (the dashboard), wherever the admin is served from. */
function onDashboard(): boolean {
  return /\/admin\/?$/.test(window.location.pathname);
}

export function addLogoGold(): void {
  const style = document.createElement('style');
  style.textContent = logoGoldCss;
  document.head.append(style);

  const sync = () => {
    const home = onDashboard();
    const { classList } = document.documentElement;
    if (classList.contains(HOME) !== home) classList.toggle(HOME, home);
  };
  sync();
  const root = document.getElementById('strapi');
  if (root) new MutationObserver(sync).observe(root, { childList: true, subtree: true });
}
