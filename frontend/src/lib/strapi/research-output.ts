import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/routing";
import { loadAcademicIndex } from "./academics";
import { LAB_QUERY, PUBLICATION_QUERY, toLab, toPublication, uniquePublications, type Lab, type StrapiLab, type StrapiPublication } from "./department";
import { fetchAll, fetchPairs, guarded, safely, unwrap, type Loaded } from "./query";
import type { RelatedUnit } from "./notices-model";
import type { ListedPublication } from "./research-output-model";

/** Publications and labs of every department, for the Research page. */

export interface ListedLab extends Lab {
  department: RelatedUnit | null;
}

export interface ResearchOutput {
  publications: ListedPublication[];
  labs: ListedLab[];
}

const EMPTY: ResearchOutput = { publications: [], labs: [] };

async function loadResearchOutput(locale: Locale): Promise<Loaded<ResearchOutput>> {
  "use cache";
  cacheTag("academics", `academics:${locale}`);
  cacheLife("max");

  return guarded(`research output (${locale})`, async () => {
    const [index, publications, labs] = await Promise.all([
      loadAcademicIndex(locale).then(unwrap),
      fetchAll<StrapiPublication & { isFeatured: boolean | null; department: { slug: string } | null }>("/publications", {
        ...PUBLICATION_QUERY,
        "fields[8]": "isFeatured",
        "populate[department][fields][0]": "slug",
      }),
      fetchPairs<StrapiLab & { department: { slug: string } | null }>("/labs", { ...LAB_QUERY, "populate[department][fields][0]": "slug" }, locale),
    ]);
    const departments = new Map(index.departments.map((d) => [d.slug, d]));
    const unit = (slug: string | undefined): (RelatedUnit & { slug: string }) | null => {
      const d = slug ? departments.get(slug) : undefined;
      return d ? { slug: d.slug, name: d.shortName ?? d.name, href: d.href } : null;
    };
    return {
      publications: uniquePublications(
        publications.map((p): ListedPublication => ({ ...toPublication(p), featured: p.isFeatured === true, department: unit(p.department?.slug) })),
      )
        // Featured first; the sort is stable, so the newest stay first within each group.
        .sort((a, b) => Number(b.featured) - Number(a.featured)),
      labs: labs.map((p) => ({ ...toLab(p, locale), department: unit(p.en.department?.slug) })),
    };
  });
}

export const getResearchOutput = (locale: Locale) => safely(`research output (${locale})`, EMPTY, () => loadResearchOutput(locale));
