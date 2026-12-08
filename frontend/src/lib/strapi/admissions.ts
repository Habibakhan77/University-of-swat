import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { routing, type Locale } from "@/i18n/routing";
import type { Block } from "./blocks";
import { StrapiError, strapiGet } from "./client";
import { fetchPairs, guarded, loads, safely, pick, populateImage, selectFields, toRealImage, type Doc, type Localized, type Pair, type Loaded } from "./query";
import { isExternalHref, normalizeHref, toNavLink, type NavLink, type SiteImage } from "./site";
import type { StrapiContact, StrapiLink, StrapiMedia } from "./types";

/*
 * Admissions hub: the Admissions Page single type, its contact offices, the admissions / fees /
 * scholarships FAQs, and per-program fee and eligibility flags. English is the base; on Urdu pages each
 * field (or each list, for repeatable components) uses the translation when an editor has written one.
 * Cached with the "admissions" tag, which the Strapi webhook expires for these types and for programs.
 *
 * Nothing here is ever filled in by the frontend: a section without official figures in Strapi renders
 * the "Check the latest admission advertisement" notice instead.
 */

const en = routing.defaultLocale;

/** The CMS admission portal, only used when Strapi is unreachable and a notice has no button of its own. */
export const CMS_PORTAL_FALLBACK = "https://cms1.uswat.edu.pk/";

/* ---------- View models ---------- */

export interface ActionLink {
  label: string;
  href: string;
  external: boolean;
}

export interface AdmissionsCallout {
  title: string;
  text: string | null;
  action: ActionLink | null;
}

export interface ImportantDate {
  label: string;
  start: string;
  end: string | null;
  note: string | null;
}

/** One advertised intake's dates, with where they were published. */
export interface AdmissionSchedule {
  title: string;
  note: string | null;
  source: ActionLink | null;
  dates: ImportantDate[];
}

/** A row of the advertised eligibility table. */
export interface EligibilityRule {
  programs: string[];
  requirement: string;
}

/**
 * Weightages (%) of the undergraduate merit calculator, as the Admissions Directorate entered them.
 * `confirmed` is false until they come from an official advertisement or policy (then `source` links it).
 */
export interface MeritFormula {
  ssc: number | null;
  hssc: number | null;
  test: number | null;
  confirmed: boolean;
  source: ActionLink | null;
}

/**
 * A formula confirmed for one department's undergraduate programs: the calculator uses it instead of the
 * general one for that department's programs. Weightages are shared by both languages.
 */
export interface DepartmentMeritFormula extends MeritFormula {
  departmentSlug: string;
  /** In the page's language when translated. */
  departmentName: string;
  /** Who confirmed it: the department itself or the Admissions Directorate. */
  confirmedBy: "department" | "admissions_directorate";
}

/** One item of the applicants' documents checklist, with where it is stated. */
export interface DocumentItem {
  label: string;
  detail: string | null;
  sourceUrl: string | null;
}

export interface ApplicationStep {
  title: string;
  description: string | null;
  icon: string | null;
  action: ActionLink | null;
}

export interface OfficeContact {
  slug: string;
  name: Localized<string>;
  headName: Localized<string> | null;
  headDesignation: Localized<string> | null;
  email: string | null;
  phone: string | null;
  address: Localized<string> | null;
  website: string | null;
}

export const FAQ_CATEGORIES = ["admissions", "fees", "scholarships"] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export interface Faq {
  id: string;
  category: FaqCategory;
  question: Localized<string>;
  answer: Localized<Block[]>;
}

/** Official fee figures an editor has entered on a program (never estimated). */
export interface ProgramFee {
  slug: string;
  feePerSemester: number | null;
  admissionFee: number | null;
}

export interface AdmissionsPage {
  title: Localized<string>;
  intro: Localized<string> | null;
  heroImage: SiteImage | null;
  /** The banner: the main "apply online" call to action. */
  apply: AdmissionsCallout | null;
  advertisement: (NavLink & { lang: Locale }) | null;
  notice: AdmissionsCallout | null;
  schedules: Localized<AdmissionSchedule[]>;
  /** Label and source of the eligibility table, e.g. "Fall 2026 (as advertised)". */
  eligibilitySource: (NavLink & { lang: Locale }) | null;
  eligibilityRules: Localized<EligibilityRule[]>;
  steps: Localized<ApplicationStep[]>;
  meritFormula: MeritFormula;
  /** Confirmed formulas of single departments (only those ticked Confirmed and linked to a department). */
  departmentFormulas: DepartmentMeritFormula[];
  documents: Localized<DocumentItem[]>;
  /** The CMS admission portal (Admissions Page → applyUrl). */
  applyUrl: string | null;
  /** Where the steps were published, e.g. "Fall 2026 (as advertised)". */
  stepsSource: (NavLink & { lang: Locale }) | null;
  meritLists: Localized<NavLink[]>;
  eligibility: Localized<Block[]> | null;
  feeNote: Localized<Block[]> | null;
  feeLinks: Localized<NavLink[]>;
  scholarships: Localized<Block[]> | null;
  offices: OfficeContact[];
  faqs: Faq[];
  programFees: ProgramFee[];
  /** Programs whose own page has eligibility text. */
  programsWithEligibility: string[];
  seo: { title: string | null; description: string | null; image: SiteImage | null };
}

/* ---------- Strapi shapes ---------- */

interface StrapiCta {
  isVisible: boolean | null;
  title: string;
  text: string | null;
  buttonLabel: string | null;
  buttonUrl: string | null;
}

interface StrapiOffice extends Doc {
  slug: string;
  name: string;
  headName: string | null;
  headDesignation: string | null;
  websiteUrl: string | null;
  contact: StrapiContact | null;
}

interface StrapiAdmissionsPage extends Doc {
  title: string;
  intro: string | null;
  heroImage: StrapiMedia | null;
  banner: StrapiCta | null;
  advertisement: StrapiLink | null;
  missingInfoNotice: StrapiCta | null;
  schedules:
    | {
        title: string;
        note: string | null;
        sourceLabel: string | null;
        sourceUrl: string | null;
        dates: { label: string; startDate: string; endDate: string | null; note: string | null }[] | null;
      }[]
    | null;
  eligibilitySource: StrapiLink | null;
  howToApplySource: StrapiLink | null;
  eligibilityRules: { programs: string; requirement: string }[] | null;
  howToApply: { title: string; description: string | null; icon: string | null; linkLabel: string | null; linkUrl: string | null }[] | null;
  applyUrl: string | null;
  meritFormula: {
    sscWeight: number | string | null;
    hsscWeight: number | string | null;
    testWeight: number | string | null;
    confirmed: boolean | null;
    sourceLabel: string | null;
    sourceUrl: string | null;
  } | null;
  departmentMeritFormulas:
    | {
        sscWeight: number | string | null;
        hsscWeight: number | string | null;
        testWeight: number | string | null;
        confirmed: boolean | null;
        confirmedBy: "department" | "admissions_directorate" | null;
        sourceUrl: string | null;
        department: { documentId: string; slug: string; name: string } | null;
      }[]
    | null;
  documentsChecklist: { label: string; detail: string | null; sourceUrl: string | null }[] | null;
  meritLists: StrapiLink[] | null;
  eligibility: Block[] | null;
  feeNote: Block[] | null;
  feeLinks: StrapiLink[] | null;
  scholarships: Block[] | null;
  contactOffices: StrapiOffice[] | null;
  seo: { metaTitle: string | null; metaDescription: string | null; ogImage: StrapiMedia | null } | null;
}

interface StrapiFaq extends Doc {
  question: string;
  answer: Block[];
  category: string;
  order: number | null;
}

interface StrapiProgramFee extends Doc {
  slug: string;
  feePerSemester: number | null;
  admissionFee: number | null;
  eligibility: Block[] | null;
}

/* ---------- Mapping ---------- */

/** A weightage: a finite number from 0 to 100, else null (Strapi decimals can arrive as strings). */
function weight(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

function meritFormulaOf(raw: StrapiAdmissionsPage["meritFormula"]): MeritFormula {
  const source = toAction(raw?.sourceLabel || raw?.sourceUrl, raw?.sourceUrl);
  return {
    ssc: weight(raw?.sscWeight),
    hssc: weight(raw?.hsscWeight),
    test: weight(raw?.testWeight),
    // Only "confirmed" with a source to show for it.
    confirmed: Boolean(raw?.confirmed && source),
    source,
  };
}

/**
 * Confirmed department formulas. Weightages come from the English entry (shared); the department's name from
 * the page's language when translated. A formula needs at least one weightage to be used.
 */
function departmentFormulasOf(base: StrapiAdmissionsPage, translated: StrapiAdmissionsPage | null | undefined): DepartmentMeritFormula[] {
  const names = new Map((translated?.departmentMeritFormulas ?? []).map((f) => [f.department?.documentId, f.department?.name]));
  return (base.departmentMeritFormulas ?? []).flatMap((f) => {
    if (!f.confirmed || !f.department?.slug) return [];
    const ssc = weight(f.sscWeight);
    const hssc = weight(f.hsscWeight);
    const test = weight(f.testWeight);
    if (!((ssc ?? 0) + (hssc ?? 0) + (test ?? 0))) return [];
    return [
      {
        departmentSlug: f.department.slug,
        departmentName: names.get(f.department.documentId) || f.department.name,
        ssc,
        hssc,
        test,
        confirmed: true,
        confirmedBy: f.confirmedBy === "admissions_directorate" ? "admissions_directorate" : "department",
        source: f.sourceUrl && /^https:\/\/\S+$/.test(f.sourceUrl) ? toAction(f.sourceUrl, f.sourceUrl) : null,
      },
    ];
  });
}

/** "#section" stays an in-page anchor; everything else is normalised (https) like other links. */
export function toAction(label: string | null | undefined, url: string | null | undefined): ActionLink | null {
  if (!label?.trim() || !url?.trim()) return null;
  const href = url.trim().startsWith("#") ? url.trim() : normalizeHref(url);
  return { label: label.trim(), href, external: isExternalHref(href) };
}

function toCallout(cta: StrapiCta | null | undefined): AdmissionsCallout | null {
  if (!cta || cta.isVisible === false || !cta.title?.trim()) return null;
  return { title: cta.title, text: cta.text || null, action: toAction(cta.buttonLabel, cta.buttonUrl) };
}

/** A repeatable component: the translated list when it has entries, else the English one. */
function pickList<T, R>(pair: Pair<T>, read: (doc: T) => R[] | null | undefined, locale: Locale): Localized<R[]> {
  const translated = pair.tr ? read(pair.tr) : undefined;
  if (translated?.length) return { value: translated, lang: locale };
  return { value: read(pair.en) ?? [], lang: en };
}

/** A single component: the translation when present and visible, else English. */
function pickOne<T, C>(pair: Pair<T>, read: (doc: T) => C | null | undefined, locale: Locale): { value: C; lang: Locale } | null {
  const translated = pair.tr ? read(pair.tr) : undefined;
  if (translated) return { value: translated, lang: locale };
  const english = read(pair.en);
  return english ? { value: english, lang: en } : null;
}

function officeOf(base: StrapiOffice, tr: StrapiOffice | undefined, locale: Locale): OfficeContact {
  const pair: Pair<StrapiOffice> = { en: base, tr };
  const contact = tr?.contact ?? null;
  const address = contact?.address
    ? { value: contact.address, lang: locale }
    : base.contact?.address
      ? { value: base.contact.address, lang: en }
      : null;
  return {
    slug: base.slug,
    name: pick(pair, "name", locale) ?? { value: base.slug, lang: en },
    headName: pick(pair, "headName", locale),
    headDesignation: pick(pair, "headDesignation", locale),
    email: contact?.email || base.contact?.email || null,
    phone: contact?.phone || base.contact?.phone || null,
    address,
    website: base.websiteUrl ? normalizeHref(base.websiteUrl) : null,
  };
}

const linkPopulate = (field: string) => ({ [`populate[${field}]`]: true });

const PAGE_QUERY = {
  ...populateImage("heroImage"),
  ...linkPopulate("banner"),
  ...linkPopulate("advertisement"),
  ...linkPopulate("missingInfoNotice"),
  "populate[schedules][populate][dates]": true,
  ...linkPopulate("eligibilitySource"),
  ...linkPopulate("howToApplySource"),
  ...linkPopulate("eligibilityRules"),
  ...linkPopulate("howToApply"),
  ...linkPopulate("meritFormula"),
  "populate[departmentMeritFormulas][populate][department][fields][0]": "slug",
  "populate[departmentMeritFormulas][populate][department][fields][1]": "name",
  ...linkPopulate("documentsChecklist"),
  ...linkPopulate("meritLists"),
  // Fee links can carry our copy of the document (Link.file).
  "populate[feeLinks][populate][file][fields][0]": "url",
  "populate[contactOffices][fields][0]": "slug",
  "populate[contactOffices][fields][1]": "name",
  "populate[contactOffices][fields][2]": "headName",
  "populate[contactOffices][fields][3]": "headDesignation",
  "populate[contactOffices][fields][4]": "websiteUrl",
  "populate[contactOffices][populate][contact]": true,
  "populate[seo][populate][ogImage][fields][0]": "url",
  "populate[seo][populate][ogImage][fields][1]": "name",
  "populate[seo][populate][ogImage][fields][2]": "width",
  "populate[seo][populate][ogImage][fields][3]": "height",
};

async function getSingle(locale: Locale): Promise<StrapiAdmissionsPage | null> {
  try {
    return (await strapiGet<{ data: StrapiAdmissionsPage }>("/admissions-page", { ...PAGE_QUERY, locale })).data;
  } catch (error) {
    // Not published (or not translated yet): 404.
    if (error instanceof StrapiError && error.status === 404) return null;
    throw error;
  }
}

const isFaqCategory = (c: string): c is FaqCategory => (FAQ_CATEGORIES as readonly string[]).includes(c);

async function loadAdmissions(locale: Locale): Promise<Loaded<AdmissionsPage | null>> {
  "use cache";
  cacheTag("admissions", `admissions:${locale}`);
  cacheLife("max");

  return guarded(`admissions page (${locale})`, async () => {
    const [base, translated, faqs, programs] = await Promise.all([
      getSingle(en),
      locale === en ? Promise.resolve(null) : getSingle(locale),
      fetchPairs<StrapiFaq>(
        "/faqs",
        {
          ...selectFields("fields", ["question", "answer", "category", "order"]),
          "filters[category][$in][0]": "admissions",
          "filters[category][$in][1]": "fees",
          "filters[category][$in][2]": "scholarships",
          "sort[0]": "order:asc",
        },
        locale,
      ),
      fetchPairs<StrapiProgramFee>("/programs", selectFields("fields", ["slug", "feePerSemester", "admissionFee", "eligibility"]), en),
    ]);
    if (!base) return null;

    const pair: Pair<StrapiAdmissionsPage> = { en: base, tr: translated ?? undefined };
    const advertisement = pickOne(pair, (d) => d.advertisement, locale);
    const eligibilitySource = pickOne(pair, (d) => d.eligibilitySource, locale);
    const stepsSource = pickOne(pair, (d) => d.howToApplySource, locale);
    const banner = pickOne(pair, (d) => toCallout(d.banner), locale);
    const notice = pickOne(pair, (d) => toCallout(d.missingInfoNotice), locale);
    const trOffices = new Map((translated?.contactOffices ?? []).map((o) => [o.documentId, o]));
    const seo = translated?.seo ?? base.seo;

    return {
      title: pick(pair, "title", locale) ?? { value: base.title, lang: en },
      intro: pick(pair, "intro", locale),
      heroImage: toRealImage(base.heroImage),
      apply: banner?.value ?? null,
      advertisement: advertisement?.value.url ? { ...toNavLink(advertisement.value), lang: advertisement.lang } : null,
      notice: notice?.value ?? null,
      schedules: pickList(
        pair,
        (d) =>
          d.schedules
            ?.map((sc) => ({
              title: sc.title,
              note: sc.note || null,
              source: toAction(sc.sourceLabel, sc.sourceUrl),
              dates: (sc.dates ?? []).map((x) => ({ label: x.label, start: x.startDate, end: x.endDate || null, note: x.note || null })),
            }))
            .filter((sc) => sc.dates.length),
        locale,
      ),
      eligibilitySource: eligibilitySource?.value.url ? { ...toNavLink(eligibilitySource.value), lang: eligibilitySource.lang } : null,
      stepsSource: stepsSource?.value.url ? { ...toNavLink(stepsSource.value), lang: stepsSource.lang } : null,
      eligibilityRules: pickList(
        pair,
        (d) =>
          d.eligibilityRules
            ?.map((r) => ({
              programs: r.programs
                .split(/\r?\n/)
                .map((x) => x.trim())
                .filter(Boolean),
              requirement: r.requirement.trim(),
            }))
            .filter((r) => r.programs.length && r.requirement),
        locale,
      ),
      steps: pickList(
        pair,
        (d) =>
          d.howToApply?.map((s) => ({
            title: s.title,
            description: s.description || null,
            icon: s.icon || null,
            action: toAction(s.linkLabel, s.linkUrl),
          })),
        locale,
      ),
      meritFormula: meritFormulaOf(base.meritFormula),
      departmentFormulas: departmentFormulasOf(base, translated),
      documents: pickList(
        pair,
        (d) =>
          d.documentsChecklist
            ?.filter((x) => x.label?.trim())
            .map((x) => ({ label: x.label.trim(), detail: x.detail?.trim() || null, sourceUrl: x.sourceUrl ? normalizeHref(x.sourceUrl) : null })),
        locale,
      ),
      applyUrl: base.applyUrl ? normalizeHref(base.applyUrl) : null,
      meritLists: pickList(pair, (d) => d.meritLists?.filter((l) => l.url).map(toNavLink), locale),
      eligibility: pick(pair, "eligibility", locale),
      feeNote: pick(pair, "feeNote", locale),
      feeLinks: pickList(pair, (d) => d.feeLinks?.filter((l) => l.url).map(toNavLink), locale),
      scholarships: pick(pair, "scholarships", locale),
      offices: (base.contactOffices ?? []).map((o) => officeOf(o, trOffices.get(o.documentId), locale)),
      faqs: faqs.flatMap((p): Faq[] => {
        const question = pick(p, "question", locale);
        const answer = pick(p, "answer", locale);
        if (!question || !answer || !isFaqCategory(p.en.category)) return [];
        return [{ id: p.en.documentId, category: p.en.category, question, answer }];
      }),
      programFees: programs
        .filter((p) => p.en.feePerSemester || p.en.admissionFee)
        .map((p) => ({ slug: p.en.slug, feePerSemester: p.en.feePerSemester || null, admissionFee: p.en.admissionFee || null })),
      programsWithEligibility: programs.filter((p) => p.en.eligibility?.length).map((p) => p.en.slug),
      seo: {
        title: seo?.metaTitle || base.seo?.metaTitle || null,
        description: seo?.metaDescription || base.seo?.metaDescription || null,
        image: toRealImage(base.seo?.ogImage),
      },
    };
  });
}

export const getAdmissionsPage = (locale: Locale) => safely(`admissions page (${locale})`, null, () => loadAdmissions(locale));
export const admissionsLoaded = (locale: Locale) => loads(() => loadAdmissions(locale));
