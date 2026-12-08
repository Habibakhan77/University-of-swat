import { cn } from "@/lib/cn";

/** Titles left out of initials, English and Urdu ("Dr. Shazia Sakhi" → "SS", not "DS"). */
const TITLE = /^(?:prof(?:essor)?|dr|mr|mrs|ms|miss|engr|ڈاکٹر|پروفیسر|جناب|محترمہ)(?:\.|\s|$)\s*/i;

/** Up to two initials from a person's name: the first letters of the first and last words, titles skipped. */
export function initialsOf(name: string): string {
  let rest = name.trim();
  for (let previous = ""; previous !== rest; ) {
    previous = rest;
    rest = rest.replace(TITLE, "");
  }
  const words = rest.split(/[\s.]+/).filter((word) => /\p{L}/u.test(word));
  if (!words.length) return "";
  const first = [...words[0]].find((c) => /\p{L}/u.test(c)) ?? "";
  const last = words.length > 1 ? ([...words[words.length - 1]].find((c) => /\p{L}/u.test(c)) ?? "") : "";
  return (first + last).toLocaleUpperCase("en");
}

/**
 * A person's initials filling a portrait frame that has no photo: the same fallback for faculty cards,
 * profiles, colleagues and office heads. Decorative (the name is always written next to it).
 */
export function Initials({ name, lang, className }: { name: string; lang?: string; className?: string }) {
  return (
    <span aria-hidden lang={lang} className={cn("absolute inset-0 grid place-items-center font-semibold tracking-wide select-none", className)}>
      {initialsOf(name)}
    </span>
  );
}
