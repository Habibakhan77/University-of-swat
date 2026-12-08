/**
 * The subject of a teacher's highest published degree, read from the qualification text exactly as the
 * department page publishes it: "PhD in Islamic Studies (Seerat)" → "Islamic Studies",
 * "Ph.D in Physical Chemistry; University of Peshawar" → "Physical Chemistry",
 * "PhD (Computer Science), Inha University…" → "Computer Science". Doctorates first, then MPhil, then
 * master's degrees. Post-docs, degrees in progress and entries without a subject ("PhD Scholar",
 * "PhD from the University of Leeds") give nothing: no subject is guessed.
 */

const LEVELS: [rank: number, pattern: string][] = [
  [0, String.raw`Ph\.?\s?D\.?`],
  [1, String.raw`M\.?\s?Phil\.?`],
  [2, String.raw`(?:Masters? of (?:Science|Sciences|Arts)|M\.?\s?Sc\.?|MS|M\.?\s?A\.?|LLM)`],
];

/** Words that start an institution or a note rather than a subject. */
const NOT_SUBJECT = /^(?:scholar|from|in progress|progress|university|institute|school|department|candidate)\b/i;
const SUFFIX = /\s*(?:\(.*|,.*|;.*|\bfrom\b.*)$/i;

function clean(raw: string): string | null {
  const text = raw.replace(/\s+/g, " ").trim().replace(SUFFIX, "").replace(/[)\s]+$/, "").trim();
  if (!text || NOT_SUBJECT.test(text) || /\bprogress\b/i.test(raw) || !/^\p{L}/u.test(text)) return null;
  // One spelling per subject: "Arabic literature" and "Arabic Literature" are the same field.
  return text
    .split(" ")
    .map((w) => (/^(?:and|of|in|&)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function subjectAt(segment: string, level: string): string | null {
  if (/post\s?-?doc/i.test(segment) || /\bin progress\b/i.test(segment)) return null;
  const m = new RegExp(String.raw`^\s*${level}(?![A-Za-z])\s*(?:\(([^)]+)\)|in\s+(.+)|(.+))?`, "i").exec(segment);
  if (!m) return null;
  return clean(m[1] ?? m[2] ?? m[3] ?? "");
}

export function degreeSubject(qualification: string | null | undefined): string | null {
  if (!qualification) return null;
  const segments = qualification.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
  for (const [, level] of LEVELS) {
    for (const segment of segments) {
      const subject = subjectAt(segment, level);
      if (subject) return subject;
    }
  }
  return null;
}
