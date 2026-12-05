import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { routing, type Locale } from "@/i18n/routing";
import type { Block } from "./blocks";
import type { Localized } from "./academics-model";
import { fetchAll, fetchPairs, guarded, loads, safely, pick, populateImage, selectFields, toRealImage, type Doc, type Loaded, type Pair } from "./query";
import { normalizeHref, type SiteImage } from "./site";
import type { StrapiMedia } from "./types";

/*
 * Department microsite sections that live in their own Strapi types: publications, labs & facilities,
 * alumni stories, achievements and gallery photos, each linked to a department. One cached loader per
 * department and language, tagged "academics" (the webhook expires it when any of these types changes).
 * Programs, people, news and events come from the existing academics and posts loaders.
 */

export const PUBLICATION_TYPES = ["journal_article", "conference_paper", "book", "book_chapter", "report", "thesis", "other"] as const;
export type PublicationType = (typeof PUBLICATION_TYPES)[number];
export const LAB_STATES = ["operational", "under_establishment", "planned"] as const;
export type LabState = (typeof LAB_STATES)[number];
export const ACHIEVEMENT_CATEGORIES = ["award", "grant", "ranking", "competition", "accreditation", "other"] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export interface Publication {
  id: string;
  title: string;
  authors: string;
  year: number | null;
  type: PublicationType;
  venue: string | null;
  details: string | null;
  doi: string | null;
  /** DOI link, else the publisher URL. */
  href: string | null;
  /** The University of Swat author's profile slug, for "by" links. */
  memberSlug: string | null;
  /** Every department teacher who lists the paper (several when uniquePublications() merged their entries). */
  memberSlugs: string[];
}

export interface Lab {
  id: string;
  name: Localized<string>;
  state: LabState;
  summary: Localized<string> | null;
  description: Localized<Block[]> | null;
  inauguratedOn: string | null;
  image: SiteImage | null;
  sourceUrl: string | null;
}

export interface AlumniStory {
  id: string;
  name: string;
  graduationYear: number | null;
  program: string | null;
  currentRole: Localized<string> | null;
  organization: string | null;
  story: Localized<Block[]> | null;
  photo: SiteImage | null;
  sourceUrl: string | null;
}

export interface Achievement {
  id: string;
  title: Localized<string>;
  category: AchievementCategory;
  date: string | null;
  summary: Localized<string> | null;
  image: SiteImage | null;
  /** More photos of the same achievement, shown as thumbnails. */
  photos: SiteImage[];
  sourceUrl: string | null;
}

export interface GalleryPhoto {
  id: string;
  caption: Localized<string>;
  image: SiteImage;
  takenOn: string | null;
  sourceUrl: string | null;
}

export interface DepartmentSections {
  publications: Publication[];
  labs: Lab[];
  alumni: AlumniStory[];
  achievements: Achievement[];
  gallery: GalleryPhoto[];
}

/* ---------- Strapi shapes ---------- */

export interface StrapiPublication extends Doc {
  title: string;
  authors: string;
  year: number | null;
  publicationType: PublicationType;
  venue: string | null;
  details: string | null;
  doi: string | null;
  url: string | null;
  facultyMember: { slug: string } | null;
}
export interface StrapiLab extends Doc {
  name: string;
  state: LabState;
  summary: string | null;
  description: Block[] | null;
  inauguratedOn: string | null;
  image: StrapiMedia | null;
  sourceUrl: string | null;
}
interface StrapiAlumni extends Doc {
  name: string;
  graduationYear: number | null;
  program: string | null;
  currentRole: string | null;
  organization: string | null;
  story: Block[] | null;
  photo: StrapiMedia | null;
  sourceUrl: string | null;
}
interface StrapiAchievement extends Doc {
  title: string;
  category: AchievementCategory;
  date: string | null;
  summary: string | null;
  image: StrapiMedia | null;
  photos: StrapiMedia[] | null;
  sourceUrl: string | null;
}
interface StrapiGallery extends Doc {
  caption: string;
  image: StrapiMedia | null;
  takenOn: string | null;
  sourceUrl: string | null;
}

const en = routing.defaultLocale;
const https = (url: string | null | undefined) => (url ? normalizeHref(url) : null);
const byDepartment = (slug: string) => ({ "filters[department][slug][$eq]": slug });

/** Newest first; shared by the department page and each member's profile. */
export const PUBLICATION_QUERY = {
  "sort[0]": "year:desc",
  "sort[1]": "title:asc",
  ...selectFields("fields", ["title", "authors", "year", "publicationType", "venue", "details", "doi", "url"]),
  "populate[facultyMember][fields][0]": "slug",
};

export const toPublication = (p: StrapiPublication): Publication => ({
  id: p.documentId,
  title: p.title,
  authors: p.authors,
  year: p.year,
  type: p.publicationType,
  venue: p.venue,
  details: p.details,
  doi: p.doi,
  href: p.doi ? `https://doi.org/${p.doi}` : https(p.url),
  memberSlug: p.facultyMember?.slug ?? null,
  memberSlugs: p.facultyMember?.slug ? [p.facultyMember.slug] : [],
});

const ARTICLES = new Set(["a", "an", "the"]);
const titleWords = (title: string): Set<string> =>
  new Set(
    title
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w && !ARTICLES.has(w)),
  );

/** Share of words two titles have in common (Jaccard), so CV spellings like "Stegnography" still match. */
function similarity(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared += 1;
  return shared / (a.size + b.size - shared || 1);
}

/**
 * Each paper once, when several of a department's teachers list it (one entry per teacher, so each profile shows
 * it). Same paper: the same DOI, or titles sharing at least 80% of their words with years at most one apart (CVs
 * cite the online and the print year). The entry with a DOI wins, else the first; the order is kept. The kept entry
 * lists every teacher in `memberSlugs`, so filtering by either teacher still finds it.
 */
export function uniquePublications<T extends Publication>(list: T[]): T[] {
  const kept: { item: T; words: Set<string>; members: Set<string> }[] = [];
  for (const item of list) {
    const words = titleWords(item.title);
    const twin = kept.find(
      (k) =>
        (item.doi && k.item.doi && item.doi.toLowerCase() === k.item.doi.toLowerCase()) ||
        ((item.year === null || k.item.year === null || Math.abs(item.year - k.item.year) <= 1) && similarity(words, k.words) >= 0.8),
    );
    if (!twin) {
      kept.push({ item, words, members: new Set(item.memberSlugs) });
      continue;
    }
    for (const slug of item.memberSlugs) twin.members.add(slug);
    if (item.doi && !twin.item.doi) twin.item = item;
  }
  return kept.map((k) => ({ ...k.item, memberSlugs: [...k.members] }));
}

/** Shared by the department page and the Research page. */
export const LAB_QUERY = {
  "sort[0]": "order:asc",
  ...selectFields("fields", ["name", "state", "summary", "description", "inauguratedOn", "sourceUrl"]),
  ...populateImage("image"),
};

export const toLab = (p: Pair<StrapiLab>, locale: Locale): Lab => ({
  id: p.en.documentId,
  name: pick(p, "name", locale) ?? { value: p.en.name, lang: en },
  state: p.en.state,
  summary: pick(p, "summary", locale),
  description: pick(p, "description", locale),
  inauguratedOn: p.en.inauguratedOn,
  image: toRealImage(p.en.image, p.en.name),
  sourceUrl: https(p.en.sourceUrl),
});

const EMPTY: DepartmentSections = { publications: [], labs: [], alumni: [], achievements: [], gallery: [] };

async function loadSections(slug: string, locale: Locale): Promise<Loaded<DepartmentSections>> {
  "use cache";
  cacheTag("academics", `academics:${locale}`);
  cacheLife("max");

  return guarded(`department sections ${slug} (${locale})`, async () => {
    const [publications, labs, alumni, achievements, gallery] = await Promise.all([
      // Not localized: titles stay in the language they were published in.
      fetchAll<StrapiPublication>("/publications", { ...byDepartment(slug), ...PUBLICATION_QUERY }),
      fetchPairs<StrapiLab>(
        "/labs",
        { ...byDepartment(slug), ...LAB_QUERY },
        locale,
      ),
      fetchPairs<StrapiAlumni>(
        "/alumni-stories",
        {
          ...byDepartment(slug),
          "sort[0]": "order:asc",
          "sort[1]": "graduationYear:desc",
          ...selectFields("fields", ["name", "graduationYear", "program", "currentRole", "organization", "story", "sourceUrl"]),
          ...populateImage("photo"),
        },
        locale,
      ),
      fetchPairs<StrapiAchievement>(
        "/achievements",
        {
          ...byDepartment(slug),
          "sort[0]": "date:desc",
          ...selectFields("fields", ["title", "category", "date", "summary", "sourceUrl"]),
          ...populateImage("image"),
          ...populateImage("photos"),
        },
        locale,
      ),
      fetchPairs<StrapiGallery>(
        "/gallery-items",
        {
          ...byDepartment(slug),
          "sort[0]": "order:asc",
          ...selectFields("fields", ["caption", "takenOn", "sourceUrl"]),
          ...populateImage("image"),
        },
        locale,
      ),
    ]);

    return {
      publications: uniquePublications(publications.map(toPublication)),
      labs: labs.map((p) => toLab(p, locale)),
      alumni: alumni.map((p) => ({
        id: p.en.documentId,
        name: p.en.name,
        graduationYear: p.en.graduationYear,
        program: p.en.program,
        currentRole: pick(p, "currentRole", locale),
        organization: p.en.organization,
        story: pick(p, "story", locale),
        photo: toRealImage(p.en.photo, p.en.name),
        sourceUrl: https(p.en.sourceUrl),
      })),
      achievements: achievements.map((p) => ({
        id: p.en.documentId,
        title: pick(p, "title", locale) ?? { value: p.en.title, lang: en },
        category: p.en.category,
        date: p.en.date,
        summary: pick(p, "summary", locale),
        image: toRealImage(p.en.image, p.en.title),
        photos: (p.en.photos ?? []).flatMap((m) => toRealImage(m, p.en.title) ?? []),
        sourceUrl: https(p.en.sourceUrl),
      })),
      gallery: gallery.flatMap((p): GalleryPhoto[] => {
        const image = toRealImage(p.en.image, p.en.caption);
        if (!image) return [];
        return [
          {
            id: p.en.documentId,
            caption: pick(p, "caption", locale) ?? { value: p.en.caption, lang: en },
            image,
            takenOn: p.en.takenOn,
            sourceUrl: https(p.en.sourceUrl),
          },
        ];
      }),
    };
  });
}

export const getDepartmentSections = (slug: string, locale: Locale) =>
  safely(`department sections ${slug} (${locale})`, EMPTY, () => loadSections(slug, locale));

/* ---------- Faculty member profile ---------- */

export interface MemberProfile {
  bio: Localized<Block[]> | null;
  publications: Publication[];
}

interface StrapiMemberBio extends Doc {
  bio: Block[] | null;
}

const EMPTY_PROFILE: MemberProfile = { bio: null, publications: [] };

/** The parts of a profile page the directory listing doesn't load: the biography and publications. */
async function loadMemberProfile(slug: string, locale: Locale): Promise<Loaded<MemberProfile>> {
  "use cache";
  cacheTag("academics", `academics:${locale}`);
  cacheLife("max");

  return guarded(`member profile ${slug} (${locale})`, async () => {
    const [bio, publications] = await Promise.all([
      fetchPairs<StrapiMemberBio>("/faculty-members", { "filters[slug][$eq]": slug, ...selectFields("fields", ["bio"]) }, locale),
      fetchAll<StrapiPublication>("/publications", { "filters[facultyMember][slug][$eq]": slug, ...PUBLICATION_QUERY }),
    ]);
    return { bio: bio[0] ? pick(bio[0], "bio", locale) : null, publications: publications.map(toPublication) };
  });
}

export const getMemberProfile = (slug: string, locale: Locale) =>
  safely(`member profile ${slug} (${locale})`, EMPTY_PROFILE, () => loadMemberProfile(slug, locale));
export const memberProfileLoaded = (slug: string, locale: Locale) => loads(() => loadMemberProfile(slug, locale));
