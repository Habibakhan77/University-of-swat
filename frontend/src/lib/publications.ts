/**
 * "First Author et al." from an author list written as each CV writes it. CVs separate authors in four ways:
 * "A, B and C", "Last, First / Last, First", "Last, F.; Last, F." and "Last, First & Last, First". The separator is
 * chosen in that order of certainty, so a "Last, First" name is never cut at its own comma.
 */
export function shortAuthors(authors: string): string {
  const text = authors.trim();
  const separator = text.includes(" / ") ? " / " : text.includes(";") ? ";" : /\S, [^,&]+ & /.test(text) ? " & " : /,|\s+and\s+/;
  const names = text
    .split(separator)
    .map((n) => n.trim())
    .filter((n) => n && n.toLowerCase() !== "and");
  const first = names[0] ?? text;
  if (/\bet al\.?$/i.test(first)) return first;
  return names.length > 1 ? `${first} et al.` : first;
}

/** Newest first; entries without a year last; then by title. */
export function byNewest<T extends { year: number | null; title: string }>(a: T, b: T): number {
  return (b.year ?? -Infinity) - (a.year ?? -Infinity) || a.title.localeCompare(b.title);
}
