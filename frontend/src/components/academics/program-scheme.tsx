import { ChevronDown } from "lucide-react";
import type { SchemeSemester } from "@/lib/strapi/academics-model";

/** The leading number of a credit-hour entry as printed ("3", "3(2-1)", "4 (3+1)"); null when there is none. */
export function creditValue(text: string | null): number | null {
  const m = text?.match(/^\s*(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

/** Sum of a semester's credit hours, or null when any course has no readable figure (never a partial total). */
export function semesterCredits(semester: SchemeSemester): number | null {
  const values = semester.courses.map((c) => creditValue(c.creditHours));
  return values.every((v): v is number => v !== null) ? values.reduce((a, b) => a + b, 0) : null;
}

interface ProgramSchemeProps {
  semesters: SchemeSemester[];
  labels: {
    semester: (n: number) => string;
    courses: (count: number) => string;
    credits: (count: number) => string;
    code: string;
    title: string;
    creditHours: string;
  };
}

/**
 * Scheme of studies, one collapsible block per semester (native <details>: works without JavaScript, keyboard and
 * screen readers announce expanded/collapsed). The first semester is open. Course codes and titles are the
 * official English text, so the table is always left to right.
 */
export function ProgramScheme({ semesters, labels }: ProgramSchemeProps) {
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
