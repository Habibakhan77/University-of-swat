"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Calculator, CheckCircle2, ChevronDown, CircleHelp, Info, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { SmartLink } from "@/components/layout/smart-link";
import {
  aggregate,
  hasWeights,
  marksError,
  parseNumber,
  percentOf,
  ruleCheck,
  type MarksError,
  type RuleCheck,
} from "@/lib/merit";
import type { DepartmentMeritFormula, MeritFormula } from "@/lib/strapi/admissions";

/** An undergraduate program the applicant can pick, so their department's confirmed formula applies. */
export interface CalculatorProgram {
  slug: string;
  name: string;
  /** Language of the name when it differs from the page. */
  lang?: string;
  departmentSlug: string;
}

export interface CalculatorRule {
  programs: { name: string; href: string | null }[];
  requirement: string;
}

interface MeritCalculatorProps {
  formula: MeritFormula;
  /** Confirmed formulas of single departments, used for their programs instead of `formula`. */
  departmentFormulas: DepartmentMeritFormula[];
  programs: CalculatorProgram[];
  rules: CalculatorRule[];
  /** Language of the rules when it differs from the page (English rules on the Urdu page). */
  rulesLang?: string;
  /** Where the eligibility table was published. */
  rulesSource: { label: string; href: string } | null;
  advancedHref: string;
}

type Level = "undergraduate" | "advanced";
type Part = "ssc" | "hssc" | "test";
type Values = Record<Part, { obtained: string; total: string }>;

const EMPTY: Values = { ssc: { obtained: "", total: "" }, hssc: { obtained: "", total: "" }, test: { obtained: "", total: "" } };

interface Result {
  ssc: number;
  hssc: number;
  test: number | null;
}

/** Merit from HSSC (FSc) marks alone: the HSSC weight is the only one above zero. */
const hsscOnly = (f: MeritFormula) => (f.hssc ?? 0) > 0 && !((f.ssc ?? 0) > 0) && !((f.test ?? 0) > 0);

const control =
  "h-12 w-full rounded-xl border border-field-line bg-field px-4 text-body text-fg tabular shadow-xs transition-colors outline-none placeholder:text-fg-subtle hover:border-fg-subtle focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/40";

/**
 * Undergraduate merit estimate. Everything happens in the browser: nothing typed here is stored (not even
 * in the browser) or sent. The weightages are the Admissions Directorate's (Strapi); without them, or
 * until they are confirmed with a source, the page says "Formula to be confirmed by the Admissions
 * Directorate". Eligibility is checked against the advertised minimum HSSC marks of each program group.
 */
export function MeritCalculator({ formula: general, departmentFormulas, programs, rules, rulesLang, rulesSource, advancedHref }: MeritCalculatorProps) {
  const t = useTranslations("meritCalculator");
  const locale = useLocale();
  const programId = useId();
  const [level, setLevel] = useState<Level>("undergraduate");
  const [programSlug, setProgramSlug] = useState("");
  const program = programs.find((p) => p.slug === programSlug);
  // The program's department has a confirmed formula of its own: use it, else the general one.
  const department = program ? departmentFormulas.find((f) => f.departmentSlug === program.departmentSlug) : undefined;
  const formula: MeritFormula = department ?? general;
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Part, MarksError>>>({});
  const [result, setResult] = useState<Result | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const weighted = hasWeights(formula);
  const pct = (n: number) => new Intl.NumberFormat(locale === "ur" ? "ur-PK" : "en-PK", { maximumFractionDigits: 2 }).format(n);

  const setValue = (part: Part, key: "obtained" | "total", value: string) => {
    setValues((v) => ({ ...v, [part]: { ...v[part], [key]: value } }));
    setResult(null);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<Part, MarksError>> = {};
    for (const part of ["ssc", "hssc", "test"] as const) {
      const err = marksError(values[part].obtained, values[part].total, part !== "test");
      if (err) next[part] = err;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      setResult(null);
      // Focus the first field with a problem.
      const first = (["ssc", "hssc", "test"] as const).find((p) => next[p]);
      document.getElementById(`merit-${first}-obtained`)?.focus();
      return;
    }
    const marks = (p: Part) => ({ obtained: parseNumber(values[p].obtained) ?? 0, total: parseNumber(values[p].total) ?? 1 });
    const hasTest = Boolean(values.test.obtained.trim() || values.test.total.trim());
    setResult({ ssc: percentOf(marks("ssc")), hssc: percentOf(marks("hssc")), test: hasTest ? percentOf(marks("test")) : null });
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setResult(null);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6" aria-labelledby="merit-form-title">
        <h2 id="merit-form-title" className="text-heading-md text-fg">
          {t("formTitle")}
        </h2>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-body-sm font-semibold text-fg">{t("level")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["undergraduate", "advanced"] as const).map((l) => (
              <label
                key={l}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-body-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  level === l ? "border-primary bg-primary-soft text-primary-soft-fg" : "border-line-strong text-fg-muted hover:border-primary-text/50",
                )}
              >
                <input
                  type="radio"
                  name="level"
                  value={l}
                  checked={level === l}
                  onChange={() => {
                    setLevel(l);
                    setResult(null);
                  }}
                  className="size-4 accent-[var(--color-primary)]"
                />
                {t(`levels.${l}`)}
              </label>
            ))}
          </div>
        </fieldset>

        {level === "advanced" ? (
          <div role="note" className="flex gap-3 rounded-xl bg-canvas-subtle p-4 text-body-sm text-fg-muted">
            <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary-text" />
            <div className="flex flex-col gap-2">
              <p>{t("advancedNote")}</p>
              <Link href={advancedHref} className="inline-flex items-center gap-1.5 font-semibold text-primary-text hover:underline">
                {t("advancedLink")}
                <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {programs.length ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={programId} className="text-body-sm font-semibold text-fg">
                  {t("program")}
                  <span className="ms-1.5 font-normal text-fg-subtle">({t("optional")})</span>
                </label>
                <div className="relative">
                  <select
                    id={programId}
                    value={programSlug}
                    onChange={(e) => {
                      setProgramSlug(e.target.value);
                      setResult(null);
                    }}
                    className={cn(control, "appearance-none pe-10")}
                  >
                    <option value="">{t("programAny")}</option>
                    {programs.map((p) => (
                      <option key={p.slug} value={p.slug} lang={p.lang}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
                </div>
                {departmentFormulas.length ? <p className="text-caption text-fg-subtle">{t("programHint")}</p> : null}
              </div>
            ) : null}
            {(["ssc", "hssc", "test"] as const).map((part) => (
              <MarksFieldset
                key={part}
                part={part}
                legend={t(`parts.${part}`)}
                hint={part === "test" ? t("optional") : undefined}
                values={values[part]}
                error={errors[part] ? t(`errors.${errors[part]}`) : undefined}
                onChange={(key, value) => setValue(part, key, value)}
                labels={{ obtained: t("obtained"), total: t("total") }}
              />
            ))}
            <p className="text-caption text-fg-subtle">{t("privacy")}</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" size="lg" leadingIcon={<Calculator aria-hidden />}>
                {t("calculate")}
              </Button>
              <Button type="button" variant="ghost" size="lg" onClick={reset}>
                {t("reset")}
              </Button>
            </div>
          </>
        )}
      </form>

      <div className="flex flex-col gap-6">
        <FormulaCard formula={formula} department={department} weighted={weighted} pct={pct} />

        {/* Results: announced and focused after "Calculate". */}
        <div ref={resultRef} tabIndex={-1} aria-live="polite" className="flex flex-col gap-6 outline-none empty:hidden">
          {result && level === "undergraduate" ? (
            <>
              <ResultCard result={result} formula={formula} department={department} weighted={weighted} pct={pct} locale={locale} />
              <Eligibility hssc={result.hssc} rules={rules} rulesLang={rulesLang} rulesSource={rulesSource} pct={pct} />
            </>
          ) : null}
        </div>

        <p className="text-body-sm text-fg-muted">{t("closingMerit")}</p>
        <p role="note" className="flex gap-3 rounded-xl border border-accent-text/25 bg-accent-soft px-4 py-3 text-body-sm font-semibold text-fg">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-text" />
          {t("disclaimer")}
        </p>
      </div>
    </div>
  );
}

function MarksFieldset({
  part,
  legend,
  hint,
  values,
  error,
  onChange,
  labels,
}: {
  part: Part;
  legend: string;
  hint?: string;
  values: { obtained: string; total: string };
  error?: string;
  onChange: (key: "obtained" | "total", value: string) => void;
  labels: { obtained: string; total: string };
}) {
  const errorId = useId();
  const field = (key: "obtained" | "total") => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={`merit-${part}-${key}`} className="text-caption font-medium text-fg-muted">
        {labels[key]}
      </label>
      <input
        id={`merit-${part}-${key}`}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        dir="ltr"
        value={values[key]}
        onChange={(e) => onChange(key, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(control, "text-start")}
      />
    </div>
  );
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body-sm font-semibold text-fg">
        {legend}
        {hint ? <span className="ms-1.5 font-normal text-fg-subtle">({hint})</span> : null}
      </legend>
      <div className="grid grid-cols-2 gap-3">
        {field("obtained")}
        {field("total")}
      </div>
      {error ? (
        <p id={errorId} className="flex items-center gap-1.5 text-caption font-medium text-danger">
          <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function FormulaCard({
  formula,
  department,
  weighted,
  pct,
}: {
  formula: MeritFormula;
  department?: DepartmentMeritFormula;
  weighted: boolean;
  pct: (n: number) => string;
}) {
  const t = useTranslations("meritCalculator");
  const parts = (["ssc", "hssc", "test"] as const).filter((p) => (formula[p] ?? 0) > 0);
  const confirmedBy = department
    ? department.confirmedBy === "admissions_directorate"
      ? t("confirmedByDirectorate")
      : t("confirmedByDepartment", { department: department.departmentName })
    : null;
  return (
    <section aria-labelledby="merit-formula" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
      <h2 id="merit-formula" className="text-heading-sm text-fg">
        {department ? t("formulaFor", { department: department.departmentName }) : t("formulaTitle")}
      </h2>
      {weighted ? (
        <p className="rounded-xl bg-canvas-subtle px-4 py-3 text-body text-fg tabular">
          {t("merit")} ={" "}
          {parts.map((p, i) => (
            <span key={p}>
              {i ? " + " : null}
              {t(`short.${p}`)} % × {pct(formula[p] ?? 0)}%
            </span>
          ))}
        </p>
      ) : null}
      {department && hsscOnly(department) ? <p className="text-body-sm text-fg">{t("hsscOnlyRanking")}</p> : null}
      {department ? (
        <p className="flex items-start gap-2 text-body-sm font-semibold text-success-soft-fg">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
          {department.source ? (
            <SmartLink href={department.source.href} external={department.source.external} className="hover:underline">
              {confirmedBy}
            </SmartLink>
          ) : (
            <span>{confirmedBy}</span>
          )}
        </p>
      ) : formula.confirmed && formula.source ? (
        <SmartLink href={formula.source.href} external={formula.source.external} className="inline-flex w-fit items-center gap-1.5 text-body-sm font-semibold text-primary-text hover:underline">
          {t("source")}: {formula.source.label}
        </SmartLink>
      ) : (
        <p role="note" className="flex gap-3 rounded-xl border border-accent-text/25 bg-accent-soft px-4 py-3 text-body-sm text-fg">
          <CircleHelp aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-text" />
          <span>
            <strong className="font-semibold">{t("toBeConfirmed")}</strong>
            <span className="mt-1 block text-fg-muted">{weighted ? t("toBeConfirmedWeighted") : t("toBeConfirmedEmpty")}</span>
          </span>
        </p>
      )}
    </section>
  );
}

function ResultCard({
  result,
  formula,
  department,
  weighted,
  pct,
  locale,
}: {
  result: Result;
  formula: MeritFormula;
  department?: DepartmentMeritFormula;
  weighted: boolean;
  pct: (n: number) => string;
  locale: string;
}) {
  const t = useTranslations("meritCalculator");
  const agg = weighted ? aggregate(formula, result) : null;
  // A department's confirmed formula: "Your merit score", always with two decimals (e.g. 87.45%).
  const score = (n: number) => new Intl.NumberFormat(locale === "ur" ? "ur-PK" : "en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const rows: { part: Part; value: number | null }[] = [
    { part: "ssc", value: result.ssc },
    { part: "hssc", value: result.hssc },
    { part: "test", value: result.test },
  ];
  return (
    <section aria-labelledby="merit-result" className="flex flex-col gap-4 rounded-2xl bg-forest-900 p-5 text-white shadow-lg sm:p-6">
      <h2 id="merit-result" className="text-heading-sm">
        {t("resultTitle")}
      </h2>
      {department && agg?.value !== null && agg?.value !== undefined ? (
        <p className="flex flex-col">
          <span className="text-body-sm text-white/80">{t("meritScore")}</span>
          <span className="text-display-lg font-bold tabular">{score(agg.value)}%</span>
          {hsscOnly(department) ? <span className="text-body-sm text-white/90">{t("basedOnFsc")}</span> : null}
        </p>
      ) : agg?.value !== null && agg?.value !== undefined ? (
        <p className="flex flex-col">
          <span className="text-body-sm text-white/80">{formula.confirmed ? t("aggregate") : t("aggregateUnconfirmed")}</span>
          <span className="text-display-lg font-bold tabular">{pct(agg.value)}%</span>
        </p>
      ) : null}
      {agg?.needsTest ? <p className="text-body-sm text-white/90">{t("needsTest")}</p> : null}
      <dl className="grid grid-cols-3 gap-3">
        {rows.map(({ part, value }) => (
          <div key={part} className="rounded-xl bg-white/10 px-3 py-2.5">
            <dt className="text-caption text-white/80">{t(`short.${part}`)}</dt>
            <dd className="text-heading-sm tabular">{value === null ? "—" : `${pct(value)}%`}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Eligibility({
  hssc,
  rules,
  rulesLang,
  rulesSource,
  pct,
}: {
  hssc: number;
  rules: CalculatorRule[];
  rulesLang?: string;
  rulesSource: { label: string; href: string } | null;
  pct: (n: number) => string;
}) {
  const t = useTranslations("meritCalculator");
  const checked = rules.map((r) => ({ rule: r, check: ruleCheck(r.requirement) }));
  const meets = checked.filter((c): c is { rule: CalculatorRule; check: Extract<RuleCheck, { kind: "total" }> } => c.check.kind === "total" && hssc >= c.check.min);
  const subject = checked.filter((c) => c.check.kind === "subject");
  const below = checked.filter((c) => c.check.kind === "total" && hssc < c.check.min);
  const count = (list: { rule: CalculatorRule }[]) => list.reduce((n, c) => n + c.rule.programs.length, 0);

  return (
    <section aria-labelledby="merit-eligibility" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="merit-eligibility" className="text-heading-sm text-fg">
          {t("eligibilityTitle")}
        </h2>
        <p className="text-body-sm text-fg-muted">{t("eligibilityIntro", { hssc: pct(hssc) })}</p>
        {rulesSource ? (
          <SmartLink href={rulesSource.href} external className="w-fit text-caption text-fg-subtle underline underline-offset-3 hover:text-primary-text">
            {t("rulesSource", { source: rulesSource.label })}
          </SmartLink>
        ) : null}
      </div>
      {rules.length ? (
        <>
          <RuleGroup tone="ok" icon={<CheckCircle2 aria-hidden className="size-5" />} title={t("meets", { count: count(meets) })} items={meets} lang={rulesLang} />
          <RuleGroup tone="check" icon={<CircleHelp aria-hidden className="size-5" />} title={t("subject", { count: count(subject) })} items={subject} lang={rulesLang} />
          <RuleGroup tone="no" icon={<XCircle aria-hidden className="size-5" />} title={t("below", { count: count(below) })} items={below} lang={rulesLang} collapsed />
        </>
      ) : (
        <p className="text-body-sm text-fg-muted">{t("noRules")}</p>
      )}
    </section>
  );
}

function RuleGroup({
  tone,
  icon,
  title,
  items,
  lang,
  collapsed = false,
}: {
  tone: "ok" | "check" | "no";
  icon: ReactNode;
  title: string;
  items: { rule: CalculatorRule }[];
  lang?: string;
  collapsed?: boolean;
}) {
  if (!items.length) return null;
  const tones = {
    ok: "border-success-soft-fg/25 bg-success-soft text-success-soft-fg",
    check: "border-accent-text/25 bg-accent-soft text-fg",
    no: "border-line bg-surface text-fg-muted",
  } as const;
  return (
    <details open={!collapsed} className={cn("group rounded-2xl border", tones[tone])}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 text-body-sm font-semibold [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="flex-1">{title}</span>
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <ul className="flex flex-col gap-3 border-t border-current/10 px-4 py-3">
        {items.map(({ rule }) => (
          <li key={rule.requirement + rule.programs[0]?.name} className="flex flex-col gap-1.5">
            <p className="text-caption text-fg-muted" lang={lang}>
              {rule.requirement}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {rule.programs.map((p) => (
                <li key={p.name} lang={/^[\x20-\x7E]+$/.test(p.name) ? "en" : undefined}>
                  {p.href ? (
                    <Link href={p.href} className="inline-flex rounded-full bg-surface px-2.5 py-1 text-caption font-medium text-primary-text ring-1 ring-line hover:underline">
                      {p.name}
                    </Link>
                  ) : (
                    <span className="inline-flex rounded-full bg-surface px-2.5 py-1 text-caption font-medium text-fg ring-1 ring-line">{p.name}</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}

