"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowRight, GraduationCap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CardLink } from "@/components/ui/card";
import { Initials } from "@/components/ui/initials";
import { cn } from "@/lib/cn";
import { langAttr, memberHref, type FacultyMember } from "@/lib/strapi/academics-model";
import { accentStyle } from "@/components/academics/faculty-art";
import { ChipGroup, ResultCount, SearchField, matches, normalize, useUrlFilters } from "@/components/academics/filters";
import { EmptyState, type ExplorerDepartment, type ExplorerFaculty } from "@/components/academics/program-explorer";

interface ExpertFinderProps {
  members: FacultyMember[];
  faculties: ExplorerFaculty[];
  departments: ExplorerDepartment[];
}

type Filters = { q: string; area: string };

const PAGE = 24;
/** Area chips: the most common areas, each shared by at least two people (a chip for one person is a search). */
const MAX_AREAS = 12;
const MIN_PEOPLE = 2;

/** Every area a person is known for: published research interests, then the subject of their highest degree. */
const areasOf = (m: FacultyMember) => [...(m.researchInterests?.value ?? []), ...(m.degreeSubject ? [m.degreeSubject] : [])];
const keyOf = (area: string) => normalize(area).trim();

export function ExpertFinderFromUrl(props: ExpertFinderProps) {
  const params = useSearchParams();
  return <ExpertFinder {...props} initial={{ q: params.get("q") ?? "", area: params.get("area") ?? "" }} />;
}

/**
 * Find an expert: search by name, department, research interest or degree subject, with chips for the most
 * common areas. Everything shown is what the department pages publish; nobody's expertise is inferred.
 */
export function ExpertFinder({ members, faculties, departments, initial }: ExpertFinderProps & { initial?: Filters }) {
  const t = useTranslations("experts");
  const tAcademics = useTranslations("academics");
  const [filters, update] = useUrlFilters<keyof Filters>(initial ?? { q: "", area: "" });
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(filters.q);

  const deptBySlug = useMemo(() => new Map(departments.map((d) => [d.slug, d])), [departments]);
  const accentOf = useMemo(() => new Map(faculties.map((f) => [f.slug, f.accent])), [faculties]);

  // People with published interests first, then those with a degree subject; the loader's order within each.
  const searchable = useMemo(() => {
    const rank = (m: FacultyMember) => (m.researchInterests ? 0 : m.degreeSubject ? 1 : 2);
    return members
      .map((m, i) => ({ m, i }))
      .sort((a, b) => rank(a.m) - rank(b.m) || a.i - b.i)
      .map(({ m }) => {
        const d = m.departmentSlug ? deptBySlug.get(m.departmentSlug) : undefined;
        const areas = areasOf(m);
        return {
          member: m,
          areas: new Set(areas.map(keyOf)),
          text: [m.name.value, ...areas, m.qualification?.value, m.designationTitle, tAcademics(`designations.${m.designation}`), d?.name.value, d?.englishName].join(" "),
        };
      });
  }, [members, deptBySlug, tAcademics]);

  // The most common areas, one spelling each (the first one met).
  const topAreas = useMemo(() => {
    // People per area (each person once, even if an interest repeats their degree subject).
    const counts = new Map<string, { label: string; count: number }>();
    for (const s of searchable) {
      const labels = new Map(areasOf(s.member).map((a) => [keyOf(a), a]));
      for (const [key, label] of labels) {
        const entry = counts.get(key);
        if (entry) entry.count += 1;
        else counts.set(key, { label, count: 1 });
      }
    }
    return [...counts.entries()]
      .filter(([, v]) => v.count >= MIN_PEOPLE)
      .sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label))
      .slice(0, MAX_AREAS)
      .map(([key, v]) => ({ value: key, label: v.label, count: v.count }));
  }, [searchable]);

  const area = topAreas.some((a) => a.value === filters.area) ? filters.area : "";
  const results = searchable.filter((s) => (!area || s.areas.has(area)) && matches(q, s.text)).map((s) => s.member);
  const withAreas = members.filter((m) => areasOf(m).length > 0).length;

  const set = (patch: Partial<Filters>) => {
    setLimit(PAGE);
    update(patch);
  };
  const active = Boolean(filters.q || area);

  return (
    <div className="flex flex-col gap-6">
      <div role="search" aria-label={t("searchLabel")} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-6">
        <div className="max-w-2xl">
          <SearchField
            id="expert-search"
            label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={filters.q}
            onChange={(value) => set({ q: value })}
            clearLabel={tAcademics("filters.clear")}
          />
        </div>
        {topAreas.length ? (
          <ChipGroup
            label={t("areas")}
            value={area}
            options={[{ value: "", label: t("allAreas"), count: members.length }, ...topAreas]}
            onChange={(value) => set({ area: value })}
          />
        ) : null}
        <p className="text-caption text-fg-subtle">{t("sourceNote", { count: withAreas, total: members.length })}</p>
      </div>

      <ResultCount onClear={() => set({ q: "", area: "" })} clearLabel={tAcademics("filters.clear")} showClear={active}>
        {tAcademics("filters.peopleResults", { count: results.length })}
      </ResultCount>

      {results.length ? (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.slice(0, limit).map((m) => {
              const d = m.departmentSlug ? deptBySlug.get(m.departmentSlug) : undefined;
              return (
                <li key={m.id} className="min-w-0" style={accentStyle((d && accentOf.get(d.facultySlug)) || "green")}>
                  <ExpertCard member={m} department={d ?? null} activeArea={area} />
                </li>
              );
            })}
          </ul>
          {results.length > limit ? (
            <div className="flex justify-center">
              <Button variant="outline" size="lg" onClick={() => setLimit((n) => n + PAGE)}>
                {tAcademics("filters.showMore", { count: Math.min(PAGE, results.length - limit) })}
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState title={tAcademics("filters.noResults")} hint={t("noResultsHint")} />
      )}
    </div>
  );
}

const MAX_CHIPS = 4;

function ExpertCard({ member, department, activeArea }: { member: FacultyMember; department: ExplorerDepartment | null; activeArea: string }) {
  const t = useTranslations("experts");
  const tAcademics = useTranslations("academics");
  const locale = useLocale();
  const interests = member.researchInterests?.value ?? [];
  const shown = interests.slice(0, MAX_CHIPS);
  const more = interests.length - shown.length;
  const chip = (on: boolean) =>
    cn("inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium", on ? "bg-primary text-primary-fg" : "bg-fac-soft text-fg");

  return (
    <article className="group/card relative isolate flex h-full flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] hover:border-fac hover:shadow-lg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-canvas">
      <div className="flex items-start gap-4">
        <div className="relative size-18 shrink-0 overflow-hidden rounded-full bg-fac-soft ring-2 ring-fac/30">
          {member.photo ? (
            <Image src={member.photo.src} alt="" fill sizes="72px" className="object-cover" />
          ) : (
            <Initials name={member.name.value} lang={member.name.lang} className="text-xl text-fac" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-heading-sm text-pretty text-fg rtl:text-right" lang={langAttr(member.name, locale)}>
            <CardLink href={memberHref(member.slug)} className="group-hover/card:text-fac focus-visible:underline">
              {member.name.value}
            </CardLink>
          </h3>
          <p className="text-body-sm font-medium text-fac">
            {locale === "en" && member.designationTitle ? member.designationTitle : tAcademics(`designations.${member.designation}`)}
          </p>
          {department ? (
            <p className="text-body-sm text-fg-muted" lang={langAttr(department.name, locale)}>
              {department.name.value}
            </p>
          ) : null}
        </div>
      </div>

      {shown.length || member.degreeSubject ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("expertise")} lang={member.researchInterests ? langAttr(member.researchInterests, locale) : "en"}>
          {shown.map((i) => (
            <li key={i} className={chip(keyOf(i) === activeArea)}>
              <span className="truncate">{i}</span>
            </li>
          ))}
          {more > 0 ? <li className={chip(false)}>+{more}</li> : null}
          {member.degreeSubject ? (
            <li className={chip(keyOf(member.degreeSubject) === activeArea)} lang="en">
              <GraduationCap aria-hidden className="size-3.5 shrink-0" />
              <span className="sr-only" lang={locale}>
                {t("degreeSubject")}:{" "}
              </span>
              <span className="truncate">{member.degreeSubject}</span>
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="text-body-sm text-fg-subtle">{t("noAreas")}</p>
      )}

      {/* The whole card is the profile link (the name); this is its visible label. */}
      <span aria-hidden className="mt-auto inline-flex items-center gap-1.5 self-end text-body-sm font-semibold text-primary-text">
        {t("viewProfile")}
        <ArrowRight className="size-4 rtl:-scale-x-100" />
      </span>
    </article>
  );
}
