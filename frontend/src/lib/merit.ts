/**
 * Merit calculator arithmetic. Pure functions: nothing an applicant types is stored or sent anywhere.
 *
 * The weightages come from Strapi (Admissions Page → Merit formula); this file never supplies its own.
 * Eligibility minimums are read from the advertised requirement text ("… with at least 45% marks"),
 * in English or Urdu digits.
 */

export interface Marks {
  obtained: number;
  total: number;
}

export interface Weights {
  ssc: number | null;
  hssc: number | null;
  test: number | null;
}

/** "۴۵" → "45": Urdu (Extended Arabic-Indic) and Arabic-Indic digits to ASCII. */
export function asciiDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** A number typed by an applicant: Urdu digits and a decimal comma or "٫" are accepted. */
export function parseNumber(raw: string): number | null {
  const text = asciiDigits(raw.trim()).replace(/[٫,]/g, ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

export type MarksError = "missing" | "invalid" | "total" | "exceeds";

/** Validates obtained / total marks; null when they are fine. */
export function marksError(obtained: string, total: string, required: boolean): MarksError | null {
  if (!obtained.trim() && !total.trim()) return required ? "missing" : null;
  const o = parseNumber(obtained);
  const t = parseNumber(total);
  if (o === null || t === null) return "invalid";
  if (t <= 0) return "total";
  if (o > t) return "exceeds";
  return null;
}

export const percentOf = ({ obtained, total }: Marks): number => (obtained / total) * 100;

export type RuleCheck =
  /** The minimum applies to the overall HSSC marks: checked against them. */
  | { kind: "total"; min: number }
  /** The minimum applies to one subject (e.g. Chemistry): the applicant checks it themselves. */
  | { kind: "subject"; min: number }
  /** No percentage (CGPA, Associate Degree, 16 years): not assessed by this calculator. */
  | { kind: "other" };

/** Reads the minimum percentage from an advertised requirement, in English or Urdu. */
export function ruleCheck(requirement: string): RuleCheck {
  const text = asciiDigits(requirement);
  if (/associate degree|ایسوسی ایٹ|16[- ]year|16 سالہ|CGPA|سی جی پی اے/i.test(text)) return { kind: "other" };
  const m = /(\d+(?:\.\d+)?)\s*(?:%|فیصد)/.exec(text);
  if (!m) return { kind: "other" };
  const min = Number(m[1]);
  return /in the subject of|مضمون میں/i.test(text) ? { kind: "subject", min } : { kind: "total", min };
}

export interface Aggregate {
  /** The weighted score out of 100, or null when the formula needs a part the applicant has not entered. */
  value: number | null;
  /** True when the formula gives the entry test a weight but no test score was entered. */
  needsTest: boolean;
}

/** True when the Directorate has entered at least one weightage. */
export const hasWeights = (w: Weights): boolean => [w.ssc, w.hssc, w.test].some((x) => x !== null && x > 0);

/**
 * Weighted aggregate: Σ weight% × part%. Weightages are used as entered (they are expected to add up
 * to 100); a part with no weightage counts for nothing.
 */
export function aggregate(w: Weights, parts: { ssc: number; hssc: number; test: number | null }): Aggregate {
  const needsTest = (w.test ?? 0) > 0 && parts.test === null;
  if (needsTest) return { value: null, needsTest };
  const value = ((w.ssc ?? 0) * parts.ssc + (w.hssc ?? 0) * parts.hssc + (w.test ?? 0) * (parts.test ?? 0)) / 100;
  return { value, needsTest };
}
