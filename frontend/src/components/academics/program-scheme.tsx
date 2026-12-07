import { ChevronDown } from "lucide-react";
import type { SchemeCourse, SchemeSemester } from "@/lib/strapi/academics-model";

/** "NC" in the scheme: taught, but not counted in the credit total. */
export const isNonCredit = (course: SchemeCourse): boolean => course.category?.trim().toUpperCase() === "NC";

/**
 * Credit value of a course as printed: theory-lab "3-1" counts 4; otherwise the leading number ("3", "3(2-1)",
 * "4 (3+1)"). Non-credit courses count 0. Null when there is no readable figure.
 */
export function creditValue(course: SchemeCourse): number | null {
  if (isNonCredit(course)) return 0;
  const text = course.creditHours;
  const split = text?.match(/^\s*(\d+)\s*-\s*(\d+)\s*$/);
  if (split) return Number(split[1]) + Number(split[2]);
  const m = text?.match(/^\s*(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

/** Sum of the credit hours of some courses, or null when any has no readable figure (never a partial total). */
function sumCredits(courses: SchemeCourse[]): number | null {
  const values = courses.map(creditValue);
  return values.length && values.every((v): v is number => v !== null) ? values.reduce((a, b) => a + b, 0) : null;
}

export const semesterCredits = (semester: SchemeSemester): number | null => sumCredits(semester.courses);
export const schemeCredits = (scheme: SchemeSemester[]): number | null => sumCredits(scheme.flatMap((s) => s.courses));

interface ProgramSchemeProps {
  semesters: SchemeSemester[];
  labels: {
    semester: (n: number) => string;
    courses: (count: number) => string;
    credits: (count: number) => string;
    code: string;
    title: string;
    creditHours: string;
    nonCredit: string;
  };
  /** Language of the labels (the course rows are always English). */
  labelLang: string;
}

/**
 * Scheme of studies, one collapsible block per semester (native <details>: works without JavaScript, keyboard and
 * screen readers announce expanded/collapsed). The first semester is open. Course codes and titles are the
 * official English text, so the table is always left to right.
 */
export function ProgramScheme({ semesters, labels, labelLang }: ProgramSchemeProps) {
  return (
    <div className="flex flex-col gap-3">
      {semesters.map((s, i) => {
        const total = semesterCredits(s);
        return (
          <details key={s.number} open={i === 0} className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-4 py-3 transition-colors hover:bg-fac-soft/60 sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="tabular flex size-9 shrink-0 items-center justify-center rounded-full bg-fac-soft text-body-sm font-bold text-fac">{s.number}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body font-semibold text-fg">{labels.semester(s.number)}</span>
                <span className="text-caption text-fg-muted">
                  {labels.courses(s.courses.length)}
                  {total !== null ? ` · ${labels.credits(total)}` : null}
                </span>
              </span>
              <ChevronDown aria-hidden className="size-5 shrink-0 text-fg-subtle transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="relative overflow-x-auto border-t border-line">
              <table dir="ltr" className="w-full min-w-[28rem] text-left text-body-sm">
                <thead className="bg-surface-sunken text-caption text-fg-muted">
                  <tr>
                    <th scope="col" className="w-32 px-4 py-2.5 font-semibold sm:px-6">
                      {labels.code}
                    </th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">
                      {labels.title}
                    </th>
                    <th scope="col" className="w-28 px-4 py-2.5 text-right font-semibold sm:px-6">
                      {labels.creditHours}
                    </th>
                  </tr>
                </thead>
                <tbody lang="en" className="divide-y divide-line">
                  {s.courses.map((c, j) => (
                    <tr key={`${c.code ?? ""}-${j}`}>
                      <td className="tabular px-4 py-2.5 whitespace-nowrap text-fg-muted sm:px-6">{c.code ?? "—"}</td>
                      <th scope="row" className="px-4 py-2.5 font-medium text-fg">
                        {c.title}
                        {isNonCredit(c) ? (
                          <span lang={labelLang} className="ms-2 inline-block rounded-full bg-surface-sunken px-2 py-0.5 align-middle text-caption font-semibold text-fg-muted">
                            {labels.nonCredit}
                          </span>
                        ) : null}
                      </th>
                      <td className="tabular px-4 py-2.5 text-right whitespace-nowrap text-fg sm:px-6">{c.creditHours ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        );
      })}
    </div>
  );
}
