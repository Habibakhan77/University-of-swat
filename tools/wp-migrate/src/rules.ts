/**
 * Rules for fields the old site never stored separately: tender/job status, closing date, job type.
 * Agreed with the project owner (8 Dec 2026):
 * - a closing date is used only when the text states one next to words like "last date" / "on or before";
 * - no future closing date and published more than 90 days before the import → closed, "status inferred";
 * - the date found is only written to the editor note; the website's closing-date field stays empty,
 *   because the old text rarely gives a time and we do not invent one.
 */

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?";
const KEYWORDS = /last date|closing date|deadline|on or before|not later than|latest by|due date|submitted (?:by|before|till|until)|till|until/gi;

function iso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1) return null; // e.g. 31 June
  return date.toISOString().slice(0, 10);
}

/** Dates written in a piece of text (day-first numerals, as used in Pakistan). */
function datesIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-/.,]*${MONTH}[\\s\\-/.,]*(\\d{4})`, "gi"))) {
    const d = iso(Number(m[3]), MONTHS[(m[2] ?? "").toLowerCase()] ?? 0, Number(m[1]));
    if (d) out.push(d);
  }
  for (const m of text.matchAll(new RegExp(`${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "gi"))) {
    const d = iso(Number(m[3]), MONTHS[(m[1] ?? "").toLowerCase()] ?? 0, Number(m[2]));
    if (d) out.push(d);
  }
  for (const m of text.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g)) {
    const d = iso(Number(m[3]), Number(m[2]), Number(m[1]));
    if (d) out.push(d);
  }
  return out;
}

/** The latest date stated right after a deadline phrase, if it is not before the publish date. */
export function findDeadline(text: string, published: string): string | null {
  let best: string | null = null;
  for (const kw of text.matchAll(KEYWORDS)) {
    const window = text.slice(kw.index, kw.index + kw[0].length + 80);
    for (const d of datesIn(window)) {
      if (d >= published && (!best || d > best)) best = d;
    }
  }
  return best;
}

export type NoticeState = "open" | "closed";

export function decideState(published: string, deadline: string | null, today: string): { state: NoticeState; note: string } {
  if (deadline) {
    return deadline >= today
      ? { state: "open", note: `Closing date found in the original text: ${deadline}. Status set to open from it.` }
      : { state: "closed", note: `Closing date found in the original text: ${deadline} (passed). Status set to closed from it.` };
  }
  const ageDays = (Date.parse(today) - Date.parse(published)) / 86_400_000;
  return ageDays > 90
    ? { state: "closed", note: "Status inferred: closed (published more than 90 days before the import, no closing date found in the text)." }
    : { state: "open", note: "Status inferred: open (published less than 90 days before the import, no closing date found in the text). Please check." };
}

export type JobType = "faculty" | "administrative" | "project" | "contract" | "internship";

const JOB_TYPES: ReadonlyArray<[JobType, RegExp]> = [
  ["internship", /\bintern(ship)?s?\b/i],
  ["project", /\bproject\b|research (assistant|associate)/i],
  ["faculty", /faculty|lecturer|professor|teaching (?!staff)|\bphd\b/i],
  ["contract", /contract|daily wage|visiting/i],
  ["administrative", /administrative|non-teaching|\bstaff\b|clerk|officer|\bbps\b|assistant|driver|security|naib qasid/i],
];

/** Job type from the title only; null when the title does not say. */
export function jobTypeFromTitle(title: string): JobType | null {
  return JOB_TYPES.find(([, re]) => re.test(title))?.[0] ?? null;
}
