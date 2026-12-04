/**
 * Darker outlines for form fields in the light admin theme (WCAG 1.4.11: a field's boundary needs 3:1).
 *
 * Strapi's design system draws field outlines with the same token (neutral200) as card, table and divider
 * borders, and those stay the soft #C9CDCC. So this stylesheet darkens only the field outlines, to the same
 * #727A78 the website uses for its form fields: 3.9:1 against a field (#EEF0EF), 3.4:1 against the page
 * (#DFE3E2) and 3.1:1 against a disabled field (#D4D8D7).
 *
 * The rules only apply in the light theme (the `uswat-light` class on <html>), never to a focused field
 * (green ring) and never to a field with an error (red outline, restored below with the theme's danger600).
 * A string, not a .css file: Strapi's production admin page does not link CSS files.
 */
const LIGHT = 'uswat-light';
const OUTLINE = '#727a78';
const DANGER = '#b42318'; // danger600 in app.tsx

/** The design-system elements that draw a field's outline. */
const fields = [
  // Text, email, password, number, date and time inputs: the outline is on the wrapper around the <input>.
  'div:has(> input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="file"], [type="range"]))',
  // Combobox (search-as-you-type select).
  'div:has(> span > input[role="combobox"])',
  // Single and multi select.
  'div[role="combobox"]',
  // Textarea.
  'div:has(> textarea)',
  // JSON field.
  '.cm-scroller',
];

const all = (suffix: string) => fields.map((field) => `.${LIGHT} ${field}${suffix}`).join(',\n');

/** Field.Error renders `<p data-strapi-field-error>` inside the field's root, next to the control. */
const inError = fields.map((field) => `.${LIGHT} div:has(> [data-strapi-field-error]) ${field}:not(:focus-within)`).join(',\n');

export const fieldOutlineCss = `
${all(':not(:focus-within)')} {
  border-color: ${OUTLINE} !important;
}

${inError} {
  border-color: ${DANGER} !important;
}
`;

/**
 * Strapi stores the theme in localStorage and puts no mark on the page, so mirror it as a class on <html>.
 * "system" follows the device. Checked again whenever the admin re-renders (a profile change).
 */
function isLight(): boolean {
  const theme = window.localStorage.getItem('STRAPI_THEME') ?? 'light';
  return theme === 'light' || (theme === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function darkenFieldOutlines(): void {
  const style = document.createElement('style');
  style.textContent = fieldOutlineCss;
  document.head.append(style);

  const sync = () => {
    const light = isLight();
    const { classList } = document.documentElement;
    if (classList.contains(LIGHT) !== light) classList.toggle(LIGHT, light);
  };
  sync();
  const root = document.getElementById('strapi');
  if (root) new MutationObserver(sync).observe(root, { childList: true, subtree: true });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
}
