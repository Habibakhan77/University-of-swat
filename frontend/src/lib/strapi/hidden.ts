import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { strapiGet } from "./client";

/**
 * Where the website address of an entry that is not published should go, e.g. /news/provisional-status → /news
 * for the posts hidden because they list students' personal data. Read from the Old Website Redirect map
 * (tools/wp-migrate/src/redirects.ts writes these entries), and asked only when no published post, tender or
 * job has the slug: once an editor publishes the entry again, its page shows as usual. null when there is no
 * entry (the page then shows the 404) or Strapi can't be reached.
 */
export async function hiddenEntryTarget(path: string): Promise<string | null> {
  "use cache";
  cacheTag("posts", "tenders", "jobs");
  cacheLife("minutes");

  try {
    const res = await strapiGet<{ data: { newPath: string }[] }>("/legacy-redirects", {
      "filters[oldPath][$eq]": path,
      "fields[0]": "newPath",
      "pagination[pageSize]": 1,
    });
    return res.data[0]?.newPath ?? null;
  } catch {
    return null;
  }
}
