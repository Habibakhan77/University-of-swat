/**
 * Departments whose logo tones have been sampled into a CSS theme (globals.css). A department with a logo but no
 * entry here uses the site's own tones (`.dept-themed`).
 */
const THEMES: Record<string, string> = {
  "computer-and-software-technology": "theme-dcst",
};

export function departmentThemeClass(slug: string): string {
  const theme = THEMES[slug];
  return theme ? `dept-themed ${theme}` : "dept-themed";
}
