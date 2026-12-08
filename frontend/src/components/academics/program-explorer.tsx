"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Rosette } from "@/components/brand/motifs";
import { Button } from "@/components/ui/button";
import { ImageCredit } from "@/components/ui/image-credit";
import { cn } from "@/lib/cn";
import type { SiteImage } from "@/lib/strapi/site";
import {
  LEVEL_GROUPS,
  levelGroupOf,
  type FacultyAccent,
  langAttr,
  type LevelGroup,
  type Localized,
  type ProgramSummary,
} from "@/lib/strapi/academics-model";
import { ProgramCard } from "./cards";
import { accentStyle } from "./faculty-art";
import { CompareBar, CompareToggle, MAX_COMPARE, parseCompare } from "./compare";
import { ChipGroup, FacultyChip, ResultCount, SearchField, matches, useUrlFilters } from "./filters";

export interface ExplorerFaculty {
  slug: string;
  name: Localized<string>;
  accent: FacultyAccent;
}

export interface ExplorerDepartment {
  slug: string;
  facultySlug: string;
  name: Localized<string>;
  /** English name too, so English searches work on Urdu pages. */
  englishName: string;
  href: string;
}

/** The two photo cards above the filters: a level band and a real campus photo (credited). */
export type LevelBand = "undergraduate" | "advanced";
export interface LevelCard {
  band: LevelBand;
  image: SiteImage | null;
}

interface ProgramExplorerProps {
  programs: ProgramSummary[];
  faculties: ExplorerFaculty[];
  departments: ExplorerDepartment[];
  levelCards?: LevelCard[];
}

type Filters = { q: string; level: string; faculty: string; department: string; compare: string };
const EMPTY: Filters = { q: "", level: "", faculty: "", department: "", compare: "" };

const PAGE = 24;
/** "advanced" is postgraduate and doctoral together (the second photo card); not a chip of its own. */
const ADVANCED: readonly LevelGroup[] = ["postgraduate", "doctoral"];
const isGroup = (v: string): v is LevelGroup => v in LEVEL_GROUPS;
const isLevel = (v: string) => isGroup(v) || v === "advanced";
const inBand = (level: string, p: ProgramSummary) =>
  !level || (level === "advanced" ? ADVANCED.includes(levelGroupOf(p.level)) : levelGroupOf(p.level) === level);

/**
 * Reads the filters from the URL (?q=&level=&faculty=&department=&compare=a,b). A department implies its
 * faculty, so links from the homepage need only the department. Rendered inside <Suspense>; the fallback is
 * the unfiltered list.
 */
export function ProgramExplorerFromUrl(props: ProgramExplorerProps) {
  const params = useSearchParams();
  const department = props.departments.find((d) => d.slug === params.get("department"));
  const faculty = department?.facultySlug ?? (props.faculties.some((f) => f.slug === params.get("faculty")) ? (params.get("faculty") as string) : "");
  const known = new Set(props.programs.map((p) => p.slug));
  const initial: Filters = {
    q: params.get("q") ?? "",
    level: isLevel(params.get("level") ?? "") ? (params.get("level") as string) : "",
    faculty,
    department: department?.slug ?? "",
    compare: parseCompare(params.get("compare"), known).join(","),
  };
  return <ProgramExplorer {...props} initial={initial} />;
}

/**
 * All programs: search, level chips (undergraduate, postgraduate, doctoral), faculty chips in each faculty's
 * colour and, once a faculty is chosen, its departments. Up to three programs can be ticked for "Compare".
 */
export function ProgramExplorer({ programs, faculties, departments, levelCards = [], initial }: ProgramExplorerProps & { initial?: Filters }) {
  const t = useTranslations("academics");
  const locale = useLocale();
  const [filters, update] = useUrlFilters<keyof Filters>(initial ?? EMPTY);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(filters.q);

  const deptBySlug = useMemo(() => new Map(departments.map((d) => [d.slug, d])), [departments]);
  const accentOf = useMemo(() => new Map(faculties.map((f) => [f.slug, f.accent])), [faculties]);
  const bySlug = useMemo(() => new Map(programs.map((p) => [p.slug, p])), [programs]);

  const searchable = useMemo(
    () =>
      programs.map((p) => {
        const d = deptBySlug.get(p.departmentSlug);
        return { program: p, text: [p.name.value, p.slug.replace(/-/g, " "), d?.name.value, d?.englishName, t(`levels.${p.level}`)].join(" ") };
      }),
    [programs, deptBySlug, t],
  );

  const inLevel = (p: ProgramSummary) => inBand(filters.level, p);
  const inFaculty = (p: ProgramSummary) => !filters.faculty || p.facultySlug === filters.faculty;
  const inDepartment = (p: ProgramSummary) => !filters.department || p.departmentSlug === filters.department;

  const byText = searchable.filter((s) => matches(q, s.text)).map((s) => s.program);
  const results = byText.filter((p) => inLevel(p) && inFaculty(p) && inDepartment(p));

  // Each chip's count follows the other filters, so it says how many programs it would show.
  const groupCounts = (Object.keys(LEVEL_GROUPS) as LevelGroup[])
    .filter((g) => programs.some((p) => levelGroupOf(p.level) === g))
    .map((g) => ({
      value: g,
      label: t(`levelGroups.${g}`),
      count: byText.filter((p) => levelGroupOf(p.level) === g && inFaculty(p) && inDepartment(p)).length,
    }));
  const facultyOptions = faculties
    .filter((f) => programs.some((p) => p.facultySlug === f.slug))
    .map((f) => ({ ...f, count: byText.filter((p) => p.facultySlug === f.slug && inLevel(p)).length }));
  const departmentOptions = filters.faculty
    ? departments
        .filter((d) => d.facultySlug === filters.faculty && programs.some((p) => p.departmentSlug === d.slug))
        .map((d) => ({ ...d, count: byText.filter((p) => p.departmentSlug === d.slug && inLevel(p)).length }))
    : [];

  const compared = filters.compare ? filters.compare.split(",").filter((s) => bySlug.has(s)) : [];
  const setCompare = (slugs: string[]) => update({ compare: slugs.slice(0, MAX_COMPARE).join(",") });

  const set = (patch: Partial<Filters>) => {
    setLimit(PAGE);
    update(patch);
  };
  const active = Boolean(filters.q || filters.level || filters.faculty || filters.department);

  return (
    <div className="flex flex-col gap-6">
      {levelCards.length ? (
        <LevelCards
          cards={levelCards}
          active={filters.level}
          count={(band) => programs.filter((p) => inBand(band, p)).length}
          onSelect={(band) => set({ level: filters.level === band ? "" : band })}
        />
      ) : null}
      <div role="search" aria-label={t("filters.label")} className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-6">
        <div className="max-w-2xl">
          <SearchField
            id="program-search"
            label={t("filters.searchPrograms")}
            placeholder={t("filters.searchProgramsPlaceholder")}
            value={filters.q}
            onChange={(value) => set({ q: value })}
            clearLabel={t("filters.clear")}
          />
        </div>
        <ChipGroup
          label={t("filters.level")}
          value={filters.level}
          options={[{ value: "", label: t("filters.allLevels"), count: byText.filter((p) => inFaculty(p) && inDepartment(p)).length }, ...groupCounts]}
          onChange={(value) => set({ level: value })}
        />
        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="mb-1.5 text-caption font-semibold text-fg-muted">{t("filters.faculty")}</legend>
          <div className="flex flex-wrap gap-2">
            <FacultyChip
              active={!filters.faculty}
              onClick={() => set({ faculty: "", department: "" })}
              label={t("filters.allFaculties")}
              count={byText.filter(inLevel).length}
            />
            {facultyOptions.map((f) => (
              <FacultyChip
                key={f.slug}
                accent={f.accent}
                active={filters.faculty === f.slug}
                onClick={() => set({ faculty: filters.faculty === f.slug ? "" : f.slug, department: "" })}
                label={f.name.value}
                lang={langAttr(f.name, locale)}
                count={f.count}
              />
            ))}
          </div>
        </fieldset>
        {departmentOptions.length > 1 ? (
          <fieldset className="flex min-w-0 flex-col gap-1.5" style={accentStyle(accentOf.get(filters.faculty) ?? "green")}>
            <legend className="mb-1.5 text-caption font-semibold text-fg-muted">{t("filters.department")}</legend>
            <div className="flex flex-wrap gap-2">
              <FacultyChip
                active={!filters.department}
                onClick={() => set({ department: "" })}
                label={t("filters.allDepartments")}
                count={byText.filter((p) => inFaculty(p) && inLevel(p)).length}
              />
              {departmentOptions.map((d) => (
                <FacultyChip
                  key={d.slug}
                  accent={accentOf.get(d.facultySlug)}
                  active={filters.department === d.slug}
                  onClick={() => set({ department: filters.department === d.slug ? "" : d.slug })}
                  label={d.name.value}
                  lang={langAttr(d.name, locale)}
                  count={d.count}
                />
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      <ResultCount onClear={() => set({ q: "", level: "", faculty: "", department: "" })} clearLabel={t("filters.clear")} showClear={active}>
        {t("filters.programResults", { count: results.length })}
      </ResultCount>

      {results.length ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, limit).map((p) => {
              const checked = compared.includes(p.slug);
              return (
                <li key={p.id} style={accentStyle(accentOf.get(p.facultySlug) ?? "green")}>
                  <ProgramCard
                    program={p}
                    departmentName={deptBySlug.get(p.departmentSlug)?.name ?? null}
                    compare={
                      <CompareToggle
                        checked={checked}
                        disabled={!checked && compared.length >= MAX_COMPARE}
                        onChange={(on) => setCompare(on ? [...compared, p.slug] : compared.filter((s) => s !== p.slug))}
                        label={t("compare.toggle")}
                        programName={p.name.value}
                        limitHint={t("compare.limit", { max: MAX_COMPARE })}
                      />
                    }
                  />
                </li>
              );
            })}
          </ul>
          {results.length > limit ? (
            <div className="flex justify-center">
              <Button variant="outline" size="lg" onClick={() => setLimit((n) => n + PAGE)}>
                {t("filters.showMore", { count: Math.min(PAGE, results.length - limit) })}
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState title={t("filters.noResults")} hint={t("filters.noResultsHint")} />
      )}

      <CompareBar
        selected={compared.flatMap((slug) => {
          const p = bySlug.get(slug);
          return p ? [{ slug, name: p.name.value, lang: langAttr(p.name, locale) }] : [];
        })}
        onRemove={(slug) => setCompare(compared.filter((s) => s !== slug))}
        onClear={() => setCompare([])}
        labels={{
          title: t("compare.barTitle"),
          compare: t("compare.go"),
          clear: t("compare.clear"),
          remove: t("compare.remove"),
          pickMore: t("compare.pickMore"),
        }}
      />
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center">
      <Rosette className="size-10 text-accent-text" />
      <p className="text-heading-sm text-fg">{title}</p>
      <p className="text-body-sm text-fg-muted">{hint}</p>
    </div>
  );
}

/**
 * Two large photo cards that filter the list by level band; pressing the active one again shows every level.
 * Toggle buttons (aria-pressed); the photo credit is a sibling link, never inside the button.
 */
function LevelCards({
  cards,
  active,
  count,
  onSelect,
}: {
  cards: LevelCard[];
  active: string;
  count: (band: LevelBand) => number;
  onSelect: (band: LevelBand) => void;
}) {
  const t = useTranslations("academics");
  return (
    <div role="group" aria-label={t("levelCards.label")} className="grid gap-4 sm:grid-cols-2">
      {cards.map(({ band, image }) => {
        const pressed = active === band;
        const n = count(band);
        return (
          <div
            key={band}
            className={cn(
              "group/level relative isolate flex min-h-44 flex-col justify-end overflow-hidden rounded-2xl bg-forest-800 text-white shadow-sm ring-offset-2 ring-offset-canvas transition-shadow sm:min-h-56",
              pressed ? "ring-4 ring-[var(--logo-gold,var(--color-accent))]" : "hover:shadow-lg",
            )}
          >
            {image ? (
              <Image
                src={image.src}
                alt=""
                fill
                sizes="(min-width: 640px) 50vw, 100vw"
                className="-z-10 object-cover transition-transform duration-700 group-hover/level:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/level:scale-100"
              />
            ) : null}
            {/* Green fade so the white text keeps AA contrast on any photo. */}
            <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-forest-900/95 via-forest-900/70 to-forest-900/15" />
            <button
              type="button"
              aria-pressed={pressed}
              onClick={() => onSelect(band)}
              className="flex flex-col items-start gap-1 p-5 text-start outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-white sm:p-6"
            >
              <span className="text-heading-lg font-bold text-balance">{t(`levelCards.${band}`)}</span>
              <span className="text-body-sm text-white/90">
                {t("programsCount", { count: n })}
                <span aria-hidden> · </span>
                {pressed ? t("levelCards.showAll") : t("levelCards.show")}
              </span>
            </button>
            {image?.credit ? <ImageCredit credit={image.credit} className="absolute end-3 top-3" /> : null}
          </div>
        );
      })}
    </div>
  );
}
