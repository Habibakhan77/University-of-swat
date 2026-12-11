"use client";

import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ChevronDown, GraduationCap } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { LEVEL_GROUPS, programHref, programsHref, type LevelGroup } from "@/lib/strapi/academics-model";
import { Container } from "@/components/ui/container";

export interface QuickFinderProgram {
  slug: string;
  name: string;
  /** Set when the name is in another language than the page (an English name on the Urdu site). */
  lang?: string;
  group: LevelGroup;
  faculty: string;
}

export interface QuickFinderFaculty {
  slug: string;
  name: string;
  lang?: string;
}

interface ProgramQuickFinderProps {
  programs: QuickFinderProgram[];
  faculties: QuickFinderFaculty[];
  /** The programs list in the page's language, the no-JavaScript target of the form (?level=&faculty=). */
  action: string;
  labels: {
    title: string;
    level: string;
    anyLevel: string;
    faculty: string;
    anyFaculty: string;
    program: string;
    anyProgram: string;
    go: string;
    groups: Record<LevelGroup, string>;
  };
}

const GROUPS = Object.keys(LEVEL_GROUPS) as LevelGroup[];

/**
 * "Find your program": one compact bar right under the hero. Level and faculty narrow the program list
 * (all three from Strapi); Go opens the chosen program's page, or the programs list filtered by level and
 * faculty when no program is picked. Without JavaScript it is a plain GET form to that list.
 */
export function ProgramQuickFinder({ programs, faculties, action, labels }: ProgramQuickFinderProps) {
  const router = useRouter();
  const id = useId();
  const [group, setGroup] = useState<LevelGroup | "">("");
  const [faculty, setFaculty] = useState("");
  const [program, setProgram] = useState("");

  const groups = useMemo(() => GROUPS.filter((g) => programs.some((p) => p.group === g)), [programs]);
  const facultyOptions = useMemo(
    () => faculties.filter((f) => programs.some((p) => p.faculty === f.slug && (!group || p.group === group))),
    [faculties, programs, group],
  );
  const programOptions = useMemo(
    () => programs.filter((p) => (!group || p.group === group) && (!faculty || p.faculty === faculty)),
    [programs, group, faculty],
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (program) {
      router.push(programHref(program));
      return;
    }
    const query: Record<string, string> = {};
    if (group) query.level = group;
    if (faculty) query.faculty = faculty;
    router.push({ pathname: programsHref, query });
  }

  return (
    <section aria-labelledby={`${id}-title`} className="relative z-20">
      <Container size="wide">
        <form
          action={action}
          method="get"
          onSubmit={onSubmit}
          className="grid gap-3 rounded-2xl border border-line bg-field p-4 shadow-md max-sm:grid-cols-2 sm:p-5 md:grid-cols-2 lg:grid-cols-[auto_repeat(3,minmax(0,1fr))_auto] lg:items-end lg:gap-4"
        >
          <h2 id={`${id}-title`} className="flex items-center gap-2.5 text-heading-sm text-forest-900 max-sm:col-span-2 md:col-span-2 lg:col-span-1 lg:self-center lg:pe-2 dark:text-grey-50">
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg">
              <GraduationCap className="size-5" />
            </span>
            {labels.title}
          </h2>
          <Select id={`${id}-level`} name="level" label={labels.level} value={group} onChange={(v) => {
            setGroup(v as LevelGroup | "");
            setProgram("");
          }}>
            <option value="">{labels.anyLevel}</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {labels.groups[g]}
              </option>
            ))}
          </Select>
          <Select id={`${id}-faculty`} name="faculty" label={labels.faculty} value={faculty} onChange={(v) => {
            setFaculty(v);
            setProgram("");
          }}>
            <option value="">{labels.anyFaculty}</option>
            {facultyOptions.map((f) => (
              <option key={f.slug} value={f.slug} lang={f.lang}>
                {f.name}
              </option>
            ))}
          </Select>
          <Select id={`${id}-program`} className="max-sm:col-span-2" label={labels.program} value={program} onChange={setProgram}>
            <option value="">{labels.anyProgram}</option>
            {programOptions.map((p) => (
              <option key={p.slug} value={p.slug} lang={p.lang}>
                {p.name}
              </option>
            ))}
          </Select>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-body-sm font-semibold text-primary-fg shadow-sm transition-colors hover:bg-primary-hover max-sm:col-span-2 md:col-span-2 lg:col-span-1"
          >
            {labels.go}
            <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
          </button>
        </form>
      </Container>
    </section>
  );
}

function Select({
  id,
  name,
  label,
  value,
  onChange,
  children,
  className,
}: {
  id: string;
  name?: string;
  className?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-caption font-semibold text-fg-muted">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "h-11 w-full appearance-none truncate rounded-lg border border-field-line bg-field ps-3.5 pe-9 text-body-sm text-fg shadow-xs",
            "transition-colors hover:border-fg-subtle focus-visible:border-ring",
          )}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
      </div>
    </div>
  );
}
